import os
import sys
import json
import time
import hashlib
import asyncio
from contextlib import asynccontextmanager
from typing import Optional, Dict, Any, List

from fastapi import (
    FastAPI,
    WebSocket,
    WebSocketDisconnect,
    Request,
    Response,
    HTTPException,
    Header,
    Depends,
    status
)
from fastapi.responses import JSONResponse, StreamingResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware

try:
    from .database import db
    from .realtime import realtime_hub
except ImportError:
    from database import db
    from realtime import realtime_hub

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DIST_DIR = os.path.join(ROOT_DIR, "dist")
ADMIN_DIST_DIR = os.path.join(ROOT_DIR, "admin-dist")
ADMIN_PIN = os.getenv("ADMIN_PIN", "8888")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Launch background heartbeat for realtime push
    await realtime_hub.start_heartbeat()
    yield
    # Shutdown: Stop heartbeat cleanly
    await realtime_hub.stop_heartbeat()


app = FastAPI(
    title="BioLink Hub Unified Real-Time Engine",
    version=db.get_config().get("app_version", "1.0.0"),
    lifespan=lifespan
)

# Enable CORS for all origins, methods, and headers
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_visitor_hash(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "127.0.0.1")
    ua = request.headers.get("user-agent", "unknown")
    custom_id = request.headers.get("x-visitor-id", "")
    raw = f"{ip}-{ua}-{custom_id}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


async def require_admin(
    x_admin_pin: Optional[str] = Header(None, alias="x-admin-pin"),
    pin: Optional[str] = None
):
    received_pin = x_admin_pin or pin
    if not received_pin or received_pin != ADMIN_PIN:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Unauthorized", "message": "Invalid or missing Admin PIN"}
        )
    return True


# -----------------------------------------------------------------------------
# Real-Time Push Endpoints (WebSocket + SSE Fallback)
# -----------------------------------------------------------------------------
@app.websocket("/api/realtime/ws")
async def websocket_realtime_endpoint(
    websocket: WebSocket,
    client_type: str = "public",
    username: Optional[str] = None
):
    """
    Primary low-latency bi-directional WebSocket push stream.
    Receives real-time SYSTEM_CONFIG_UPDATED, PROFILE_UPDATED, REMOTE_APP_UPDATE,
    and ADMIN_PERMISSION_UPDATED events within milliseconds.
    """
    client_info = {
        "type": client_type,
        "username": username,
        "connected_at": time.time()
    }
    await realtime_hub.register_ws(websocket, client_info)

    # Send current system configuration immediately on connect
    try:
        await websocket.send_text(json.dumps({
            "event": "SYSTEM_CONFIG_UPDATED",
            "data": db.get_config(),
            "timestamp": time.time(),
            "initial": True
        }))
    except Exception:
        pass

    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "PING" or msg.get("event") == "PING":
                    await websocket.send_text(json.dumps({
                        "event": "PONG",
                        "timestamp": time.time()
                    }))
            except Exception:
                pass
    except WebSocketDisconnect:
        await realtime_hub.unregister_ws(websocket)
    except Exception:
        await realtime_hub.unregister_ws(websocket)


@app.get("/api/realtime/events")
async def sse_realtime_endpoint(request: Request):
    """
    Server-Sent Events fallback for mobile or proxy environments where
    WebSockets might be intercepted or blocked.
    """
    queue = await realtime_hub.register_sse()

    async def event_generator():
        try:
            initial_event = {
                "event": "SYSTEM_CONFIG_UPDATED",
                "data": db.get_config(),
                "timestamp": time.time(),
                "initial": True
            }
            yield f"event: SYSTEM_CONFIG_UPDATED\ndata: {json.dumps(initial_event['data'])}\n\n"

            while True:
                if await request.is_disconnected():
                    break
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=20.0)
                    yield f"event: {item['event']}\ndata: {json.dumps(item['data'])}\n\n"
                except asyncio.TimeoutError:
                    yield ": keep-alive\n\n"
        finally:
            await realtime_hub.unregister_sse(queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
            "Access-Control-Allow-Origin": "*"
        }
    )


# -----------------------------------------------------------------------------
# Public API Endpoints
# -----------------------------------------------------------------------------
@app.get("/api/config")
async def get_config():
    return db.get_config()


@app.get("/api/profiles")
async def list_profiles():
    return db.get_profiles()


@app.get("/api/profiles/{username}")
async def get_profile(username: str):
    profile = db.get_profile(username)
    if not profile:
        raise HTTPException(status_code=404, detail={"error": "Profile not found"})

    cfg = db.get_config()
    if not cfg.get("project_enabled", True) and cfg.get("pause_links_when_project_stopped", False):
        return {
            **profile,
            "status": "suspended",
            "pause_reason": "project_paused",
            "maintenance_message_en": cfg.get("maintenance_message_en"),
            "maintenance_message_ar": cfg.get("maintenance_message_ar")
        }

    if not cfg.get("all_links_enabled", True):
        return {
            **profile,
            "status": "suspended",
            "pause_reason": "all_links_paused",
            "maintenance_message_en": "Bio links are temporarily suspended by the administrator.",
            "maintenance_message_ar": "الروابط التعريفية معطلة مؤقتاً بواسطة إدارة النظام."
        }

    return profile


@app.post("/api/vip/verify")
async def verify_vip(request: Request):
    body = await request.json()
    code = body.get("code", "")
    result = db.verify_vip_code(code)

    if not result["valid"]:
        messages = {
            "missing_code": "Please enter a VIP Access Code.",
            "invalid_code": "Invalid VIP Access Code. Please verify your code and try again.",
            "code_revoked": "This VIP Access Code has been revoked by the administrator.",
            "code_expired": "This VIP Access Code has expired.",
            "code_exhausted": "This single-use VIP Access Code has already been consumed."
        }
        return JSONResponse(
            status_code=403,
            content={
                "success": False,
                "error": result["reason"],
                "message": messages.get(result["reason"], "Invalid or unusable VIP code.")
            }
        )

    return {
        "success": True,
        "token": result["token"],
        "code": result["code"],
        "client_label": result.get("client_label", ""),
        "usage_limit": result.get("usage_limit", 1),
        "times_used": result.get("times_used", 0)
    }


@app.post("/api/profiles")
async def create_or_update_profile(
    request: Request,
    x_vip_token: Optional[str] = Header(None, alias="x-vip-token")
):
    body = await request.json()
    vip_token = x_vip_token or body.get("vip_token")

    session = db.validate_session_token(vip_token) if vip_token else None
    if not session:
        return JSONResponse(
            status_code=403,
            content={
                "error": "vip_required",
                "message": "A valid, unexpired VIP Access Code is required to publish a profile."
            }
        )

    try:
        profile = db.save_profile(body)
        db.consume_vip_token(vip_token, profile["username"])

        # Broadcast real-time updates
        await realtime_hub.broadcast("PROFILE_UPDATED", {
            "username": profile["username"],
            "profile": profile,
            "action": "published"
        })
        await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())

        host = request.headers.get("host", "localhost:3001")
        proto = request.headers.get("x-forwarded-proto", "https" if "trycloudflare" in host else "http")
        public_url = f"{proto}://{host}/u/{profile['username']}"

        return {
            "success": True,
            "profile": profile,
            "publicUrl": public_url,
            "message": "Profile published live successfully!"
        }
    except ValueError as ve:
        raise HTTPException(status_code=400, detail={"error": str(ve)})


@app.post("/api/analytics/project-visit")
async def record_project_visit(request: Request):
    v_hash = get_visitor_hash(request)
    res = db.record_project_visit(v_hash)
    if res.get("is_unique"):
        await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return res


@app.post("/api/analytics/profile-visit/{username}")
async def record_profile_visit(username: str, request: Request):
    v_hash = get_visitor_hash(request)
    res = db.record_profile_visit(username, v_hash)
    if not res:
        raise HTTPException(status_code=404, detail={"error": "Profile not found"})

    p = db.get_profile(username)
    if p:
        await realtime_hub.broadcast("PROFILE_UPDATED", {
            "username": username,
            "profile": p,
            "action": "visit_recorded"
        })
    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return res


@app.post("/api/links/{link_id}/click")
async def record_link_click(link_id: str):
    res = db.record_link_click(link_id)
    if not res:
        raise HTTPException(status_code=404, detail={"error": "Link not found"})

    username = res.get("username")
    if username:
        p = db.get_profile(username)
        if p:
            await realtime_hub.broadcast("PROFILE_UPDATED", {
                "username": username,
                "profile": p,
                "action": "link_clicked"
            })
    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return res


# -----------------------------------------------------------------------------
# Admin API Endpoints
# -----------------------------------------------------------------------------
@app.post("/api/admin/verify-pin")
async def admin_verify_pin(request: Request):
    body = await request.json()
    pin = body.get("pin", "")
    if pin == ADMIN_PIN:
        return {"success": True, "valid": True}
    return JSONResponse(status_code=401, content={"success": False, "valid": False, "error": "Invalid PIN"})


@app.get("/api/admin/analytics")
async def admin_analytics(_: bool = Depends(require_admin)):
    return db.get_analytics_summary()


@app.get("/api/admin/profiles")
async def admin_profiles(_: bool = Depends(require_admin)):
    return db.get_profiles()


@app.post("/api/admin/master-switches")
async def admin_master_switches(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    updated_cfg = db.update_config(body)

    # INSTANT BROADCAST: Every browser currently open receives the change immediately
    await realtime_hub.broadcast("SYSTEM_CONFIG_UPDATED", updated_cfg)
    return {"success": True, "config": updated_cfg}


@app.post("/api/admin/toggle-profile-status")
async def admin_toggle_profile_status(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    username = body.get("username")
    new_status = body.get("status")

    if not username or new_status not in ["active", "suspended"]:
        raise HTTPException(status_code=400, detail={"error": "Invalid username or status"})

    updated = db.toggle_profile_status(username, new_status)
    if not updated:
        raise HTTPException(status_code=404, detail={"error": "Profile not found"})

    await realtime_hub.broadcast("PROFILE_UPDATED", {
        "username": username,
        "profile": updated,
        "action": "status_changed"
    })
    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return {"success": True, "profile": updated}


@app.post("/api/admin/toggle-badge")
async def admin_toggle_badge(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    username = body.get("username")
    verified = bool(body.get("verified"))
    verified_style = body.get("verifiedStyle")

    updated = db.toggle_profile_badge(username, verified, verified_style)
    if not updated:
        raise HTTPException(status_code=404, detail={"error": "Profile not found"})

    await realtime_hub.broadcast("PROFILE_UPDATED", {
        "username": username,
        "profile": updated,
        "action": "badge_changed"
    })
    return {"success": True, "profile": updated}


@app.post("/api/admin/toggle-link")
async def admin_toggle_link(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    username = body.get("username")
    link_id = body.get("linkId")
    active = bool(body.get("active"))

    updated = db.toggle_link_status(username, link_id, active)
    if not updated:
        raise HTTPException(status_code=404, detail={"error": "Profile or link not found"})

    await realtime_hub.broadcast("PROFILE_UPDATED", {
        "username": username,
        "profile": updated,
        "action": "link_toggled"
    })
    return {"success": True, "profile": updated}


@app.post("/api/admin/update-profile")
async def admin_update_profile(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    updated = db.save_profile(body)

    await realtime_hub.broadcast("PROFILE_UPDATED", {
        "username": updated["username"],
        "profile": updated,
        "action": "edited"
    })
    return {"success": True, "profile": updated}


@app.delete("/api/admin/profiles/{username}")
async def admin_delete_profile(username: str, _: bool = Depends(require_admin)):
    deleted = db.delete_profile(username)
    if not deleted:
        raise HTTPException(status_code=404, detail={"error": "Profile not found"})

    await realtime_hub.broadcast("PROFILE_UPDATED", {
        "username": username,
        "profile": None,
        "action": "deleted"
    })
    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return {"success": True}


@app.get("/api/admin/vip-codes")
async def admin_list_vip_codes(_: bool = Depends(require_admin)):
    return db.get_vip_codes()


@app.post("/api/admin/vip-codes/generate")
async def admin_generate_vip_code(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    label = body.get("client_label") or body.get("note", "")
    limit = int(body.get("usageLimit") or body.get("usage_limit", 1))
    hours = body.get("expiration_hours")
    if hours is not None:
        hours = int(hours)

    new_vip = db.generate_vip_code(client_label=label, usage_limit=limit, expiration_hours=hours)
    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return {"success": True, "vipCode": new_vip}


@app.post("/api/admin/vip-codes/toggle-status")
async def admin_toggle_vip_status(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    code = body.get("code")
    status_val = body.get("status")
    updated = db.toggle_vip_code_status(code, status_val)
    if not updated:
        raise HTTPException(status_code=404, detail={"error": "VIP code not found"})

    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return {"success": True, "vipCode": updated}


@app.delete("/api/admin/vip-codes/{code}")
async def admin_delete_vip_code(code: str, _: bool = Depends(require_admin)):
    deleted = db.delete_vip_code(code)
    if not deleted:
        raise HTTPException(status_code=404, detail={"error": "VIP code not found"})

    await realtime_hub.broadcast("ANALYTICS_UPDATED", db.get_analytics_summary())
    return {"success": True}


@app.post("/api/admin/bump-version")
async def admin_bump_version(_: bool = Depends(require_admin)):
    new_version = db.bump_app_version()
    await realtime_hub.broadcast("REMOTE_APP_UPDATE", {
        "new_version": new_version,
        "force_refresh": True,
        "message_en": f"System updated to version {new_version}. Refreshing...",
        "message_ar": f"تم تحديث النظام للإصدار {new_version}. جارٍ التحديث..."
    })
    return {"success": True, "new_version": new_version}


@app.post("/api/admin/force-refresh")
async def admin_force_refresh(_: bool = Depends(require_admin)):
    cfg = db.get_config()
    ver = cfg.get("app_version", "1.0.0")
    await realtime_hub.broadcast("REMOTE_APP_UPDATE", {
        "new_version": ver,
        "force_refresh": True,
        "message_en": "Synchronizing latest system update...",
        "message_ar": "جارٍ مزامنة التحديث الأحدث..."
    })
    return {"success": True}


@app.get("/api/admin/sub-admins")
async def admin_list_sub_admins(_: bool = Depends(require_admin)):
    return db.get_sub_admins()


@app.post("/api/admin/sub-admins/update")
async def admin_update_sub_admin(request: Request, _: bool = Depends(require_admin)):
    body = await request.json()
    admin_id = body.get("id") or body.get("admin_id")
    updates = body.get("updates", {})
    updated = db.update_sub_admin(admin_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail={"error": "Sub-admin not found"})

    await realtime_hub.broadcast("ADMIN_PERMISSION_UPDATED", {
        "admin_id": admin_id,
        "sub_admin": updated,
        "action": "permission_updated"
    })
    return {"success": True, "sub_admin": updated}


# -----------------------------------------------------------------------------
# Host-Based Static Asset & SPA Routing
# -----------------------------------------------------------------------------
def is_admin_request(request: Request) -> bool:
    host = request.headers.get("host", "").lower()
    return (
        ":3002" in host or
        "fairy-participated" in host or
        request.headers.get("x-admin-app") == "1"
    )


@app.get("/assets/{asset_path:path}", include_in_schema=False)
async def serve_assets(request: Request, asset_path: str):
    admin_mode = is_admin_request(request)
    base_dir = ADMIN_DIST_DIR if admin_mode else DIST_DIR
    file_path = os.path.join(base_dir, "assets", asset_path)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail="Asset not found")


@app.get("/{full_path:path}", include_in_schema=False)
async def universal_spa_router(request: Request, full_path: str):
    admin_mode = is_admin_request(request)
    target_dir = ADMIN_DIST_DIR if admin_mode else DIST_DIR

    # Strict 404 for /admin on public app
    if not admin_mode and (full_path == "admin" or full_path.startswith("admin/")):
        raise HTTPException(status_code=404, detail="Not Found")

    # Direct static file check
    candidate = os.path.join(target_dir, full_path)
    if os.path.isfile(candidate):
        return FileResponse(candidate)

    # Fallback to SPA index.html
    index_file = os.path.join(target_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return JSONResponse(status_code=404, content={"error": "index.html not found"})
