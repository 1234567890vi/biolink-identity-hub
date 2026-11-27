import asyncio
import json
import time
import sys
import httpx
import websockets

BASE_URL_PUBLIC = "http://127.0.0.1:3001"
BASE_URL_ADMIN = "http://127.0.0.1:3002"
WS_URL_PUBLIC = "ws://127.0.0.1:3001/api/realtime/ws?client_type=public&username=demo"
WS_URL_ADMIN = "ws://127.0.0.1:3002/api/realtime/ws?client_type=admin"
ADMIN_PIN = "8888"


async def drain_initial(ws):
    """Drains welcome and initial state events sent on connection open."""
    for _ in range(5):
        try:
            raw = await asyncio.wait_for(ws.recv(), timeout=0.4)
            data = json.loads(raw)
            if data.get("initial") is True:
                break
        except asyncio.TimeoutError:
            break


async def wait_for_event(ws, event_name, match_fn=None, timeout=3.0):
    start = time.time()
    while time.time() - start < timeout:
        remaining = timeout - (time.time() - start)
        if remaining <= 0:
            break
        raw = await asyncio.wait_for(ws.recv(), timeout=remaining)
        payload = json.loads(raw)
        if payload.get("event") == event_name:
            if match_fn is None or match_fn(payload):
                return payload
    raise TimeoutError(f"Did not receive {event_name} within {timeout}s")


async def main():
    print("\n=================================================================")
    print("   Automated Real-Time Push & Latency Verification Test")
    print("=================================================================\n")

    measured_latencies = {}

    async with httpx.AsyncClient(timeout=10.0) as http_client:
        # Check basic HTTP health
        res = await http_client.get(f"{BASE_URL_PUBLIC}/api/config")
        assert res.status_code == 200, f"Expected 200 from config, got {res.status_code}"
        print("[✓] FastAPI Backend is healthy and responding.")

        # ---------------------------------------------------------------------
        # 1. Connect Public and Admin WebSockets
        # ---------------------------------------------------------------------
        print("\n[Step 1/5] Establishing WebSocket connections to RealtimeHub...")
        async with websockets.connect(WS_URL_PUBLIC) as ws_public, \
                   websockets.connect(WS_URL_ADMIN) as ws_admin:

            await drain_initial(ws_public)
            await drain_initial(ws_admin)
            print("  [✓] Public and Admin WebSocket clients connected & handshaked.")

            # -----------------------------------------------------------------
            # 2. Test SYSTEM_CONFIG_UPDATED Latency (< 500ms required)
            # -----------------------------------------------------------------
            print("\n[Step 2/5] Testing SYSTEM_CONFIG_UPDATED broadcast latency...")

            # Toggle project_enabled = False
            t0 = time.perf_counter()
            resp = await http_client.post(
                f"{BASE_URL_ADMIN}/api/admin/master-switches",
                headers={"x-admin-pin": ADMIN_PIN},
                json={"project_enabled": False}
            )
            assert resp.status_code == 200

            msg = await wait_for_event(
                ws_public,
                "SYSTEM_CONFIG_UPDATED",
                lambda d: d.get("data", {}).get("project_enabled") is False
            )
            t1 = time.perf_counter()
            latency_ms = (t1 - t0) * 1000
            measured_latencies["SYSTEM_CONFIG_UPDATED (Pause Project)"] = latency_ms
            assert latency_ms < 500.0, f"Latency {latency_ms:.2f}ms exceeded 500ms threshold!"
            print(f"  [✓] Project Paused event received in: {latency_ms:.2f} ms (< 500ms target)")

            # Toggle project_enabled = True (Restore)
            t0 = time.perf_counter()
            resp = await http_client.post(
                f"{BASE_URL_ADMIN}/api/admin/master-switches",
                headers={"x-admin-pin": ADMIN_PIN},
                json={"project_enabled": True}
            )
            assert resp.status_code == 200

            msg = await wait_for_event(
                ws_public,
                "SYSTEM_CONFIG_UPDATED",
                lambda d: d.get("data", {}).get("project_enabled") is True
            )
            t1 = time.perf_counter()
            latency_restore_ms = (t1 - t0) * 1000
            measured_latencies["SYSTEM_CONFIG_UPDATED (Restore Project)"] = latency_restore_ms
            assert latency_restore_ms < 500.0
            print(f"  [✓] Project Restored event received in: {latency_restore_ms:.2f} ms (< 500ms target)")

            # -----------------------------------------------------------------
            # 3. Test PROFILE_UPDATED Latency (Profile Suspend & Verified Badge)
            # -----------------------------------------------------------------
            print("\n[Step 3/5] Testing PROFILE_UPDATED broadcast latency...")

            # Suspend profile "demo"
            t0 = time.perf_counter()
            resp = await http_client.post(
                f"{BASE_URL_ADMIN}/api/admin/toggle-profile-status",
                headers={"x-admin-pin": ADMIN_PIN},
                json={"username": "demo", "status": "suspended"}
            )
            assert resp.status_code == 200

            msg = await wait_for_event(
                ws_public,
                "PROFILE_UPDATED",
                lambda d: d.get("data", {}).get("username") == "demo" and d.get("data", {}).get("profile", {}).get("status") == "suspended"
            )
            t1 = time.perf_counter()
            latency_prof_ms = (t1 - t0) * 1000
            measured_latencies["PROFILE_UPDATED (Suspend Profile)"] = latency_prof_ms
            print(f"  [✓] Profile Suspended push received in: {latency_prof_ms:.2f} ms")

            # Toggle verified badge style to emerald
            t0 = time.perf_counter()
            resp = await http_client.post(
                f"{BASE_URL_ADMIN}/api/admin/toggle-badge",
                headers={"x-admin-pin": ADMIN_PIN},
                json={"username": "demo", "verified": True, "verifiedStyle": "emerald"}
            )
            assert resp.status_code == 200

            msg = await wait_for_event(
                ws_public,
                "PROFILE_UPDATED",
                lambda d: d.get("data", {}).get("username") == "demo" and d.get("data", {}).get("profile", {}).get("verifiedStyle") == "emerald"
            )
            t1 = time.perf_counter()
            latency_badge_ms = (t1 - t0) * 1000
            measured_latencies["PROFILE_UPDATED (Toggle Badge)"] = latency_badge_ms
            print(f"  [✓] Verified Badge Toggled push received in: {latency_badge_ms:.2f} ms")

            # Restore demo status to active
            await http_client.post(
                f"{BASE_URL_ADMIN}/api/admin/toggle-profile-status",
                headers={"x-admin-pin": ADMIN_PIN},
                json={"username": "demo", "status": "active"}
            )

            # -----------------------------------------------------------------
            # 4. Test REMOTE_APP_UPDATE Latency (App Version Bump)
            # -----------------------------------------------------------------
            print("\n[Step 4/5] Testing REMOTE_APP_UPDATE broadcast latency...")
            t0 = time.perf_counter()
            resp = await http_client.post(
                f"{BASE_URL_ADMIN}/api/admin/bump-version",
                headers={"x-admin-pin": ADMIN_PIN}
            )
            assert resp.status_code == 200

            msg = await wait_for_event(
                ws_public,
                "REMOTE_APP_UPDATE",
                lambda d: "new_version" in d.get("data", {})
            )
            t1 = time.perf_counter()
            latency_ver_ms = (t1 - t0) * 1000
            measured_latencies["REMOTE_APP_UPDATE (Bump Version)"] = latency_ver_ms
            print(f"  [✓] Remote App Update push received in: {latency_ver_ms:.2f} ms (v{msg['data']['new_version']})")

        # ---------------------------------------------------------------------
        # 5. Test Reconnection & Server-Sent Events (SSE) Fallback
        # ---------------------------------------------------------------------
        print("\n[Step 5/5] Testing Reconnect Resilience and SSE Fallback Stream...")

        # Reconnect WebSocket
        async with websockets.connect(WS_URL_PUBLIC) as ws_reconnect:
            welcome = json.loads(await ws_reconnect.recv())
            assert welcome.get("event") in ["CONNECTED", "SYSTEM_CONFIG_UPDATED"]
            print("  [✓] WebSocket reconnection succeeded immediately.")

        # Test SSE stream
        async with http_client.stream("GET", f"{BASE_URL_PUBLIC}/api/realtime/events") as sse_stream:
            assert sse_stream.status_code == 200
            assert "text/event-stream" in sse_stream.headers.get("content-type", "")
            assert sse_stream.headers.get("x-accel-buffering") == "no"
            print("  [✓] SSE Fallback endpoint verified with required no-buffer headers.")

    print("\n=================================================================")
    print("   LATENCY BENCHMARK RESULTS")
    print("=================================================================")
    for test_name, lat in measured_latencies.items():
        print(f"   {test_name:<42} : {lat:6.2f} ms")
    avg_lat = sum(measured_latencies.values()) / len(measured_latencies)
    print(f"   --------------------------------------------------------------")
    print(f"   AVERAGE BROADCAST LATENCY                : {avg_lat:6.2f} ms")
    print("=================================================================\n")

    return avg_lat


if __name__ == "__main__":
    avg = asyncio.run(main())
    sys.exit(0)
