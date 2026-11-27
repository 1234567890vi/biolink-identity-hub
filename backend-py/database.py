import os
import json
import time
import secrets
import hashlib
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Optional
import threading

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DATA_DIR = os.path.join(ROOT_DIR, "data")
DB_FILE = os.path.join(DATA_DIR, "db.json")
PKG_FILE = os.path.join(ROOT_DIR, "package.json")


def get_package_version() -> str:
    try:
        if os.path.exists(PKG_FILE):
            with open(PKG_FILE, "r", encoding="utf-8") as f:
                pkg = json.load(f)
                return pkg.get("version", "1.0.0")
    except Exception:
        pass
    return "1.0.0"


INITIAL_CONFIG = {
    "app_version": get_package_version(),
    "project_enabled": True,
    "pause_links_when_project_stopped": False,
    "all_links_enabled": True,
    "maintenance_message_en": "Project is temporarily paused for scheduled maintenance. Please check back shortly.",
    "maintenance_message_ar": "المنصة متوقفة مؤقتاً لأعمال الصيانة المجدولة. يرجى العودة لاحقاً.",
    "enabled_themes": ["glassmorphism", "bento", "neon", "minimalist", "tactile", "aurora"],
    "default_theme": "glassmorphism",
    "announcement_text": "",
    "maintenance_mode": False
}

DEFAULT_SUB_ADMINS = [
    {
        "id": "sub_1",
        "username": "moderator_1",
        "name": "Alex Vance (Regional Ops)",
        "role": "editor",
        "status": "active",  # 'active' | 'suspended'
        "permissions": {
            "can_edit_switches": True,
            "can_manage_vip": True,
            "can_manage_profiles": True,
            "can_view_analytics": True
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    },
    {
        "id": "sub_2",
        "username": "viewer_1",
        "name": "Sarah Chen (Analytics Review)",
        "role": "analyst",
        "status": "active",
        "permissions": {
            "can_edit_switches": False,
            "can_manage_vip": False,
            "can_manage_profiles": False,
            "can_view_analytics": True
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }
]


class Database:
    def __init__(self):
        self.lock = threading.RLock()
        self.vip_sessions: Dict[str, Dict[str, Any]] = {}  # token -> session dict
        self._ensure_data_dir()
        self.data = self._load_data()

    def _ensure_data_dir(self):
        os.makedirs(DATA_DIR, exist_ok=True)

    def _load_data(self) -> Dict[str, Any]:
        with self.lock:
            if os.path.exists(DB_FILE):
                try:
                    with open(DB_FILE, "r", encoding="utf-8") as f:
                        data = json.load(f)
                        if "config" not in data:
                            data["config"] = INITIAL_CONFIG
                        if "vip_codes" not in data:
                            data["vip_codes"] = []
                        if "profiles" not in data:
                            data["profiles"] = []
                        if "analytics" not in data:
                            data["analytics"] = {
                                "project_views": 3120,
                                "project_unique_visitors": 2450,
                                "visitor_hashes": {},
                                "daily_history": self._generate_sample_daily_history()
                            }
                        if "sub_admins" not in data:
                            data["sub_admins"] = DEFAULT_SUB_ADMINS
                        return data
                except Exception as e:
                    print("Error loading db.json, initializing:", e)

            default_data = {
                "config": INITIAL_CONFIG,
                "vip_codes": [],
                "profiles": [],
                "analytics": {
                    "project_views": 3120,
                    "project_unique_visitors": 2450,
                    "visitor_hashes": {},
                    "daily_history": self._generate_sample_daily_history()
                },
                "sub_admins": DEFAULT_SUB_ADMINS
            }
            self._save_data(default_data)
            return default_data

    def _generate_sample_daily_history(self) -> List[Dict[str, Any]]:
        history = []
        now = datetime.now(timezone.utc)
        for i in range(6, -1, -1):
            d = now - timedelta(days=i)
            history.append({
                "date": d.strftime("%Y-%m-%d"),
                "views": 280 + int(i * 15),
                "uniques": 210 + int(i * 12),
                "clicks": 140 + int(i * 10)
            })
        return history

    def _save_data(self, data: Optional[Dict[str, Any]] = None):
        if data is None:
            data = self.data
        try:
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print("Error writing to db.json:", e)

    # -------------------------------------------------------------------------
    # System Config & Master Switches
    # -------------------------------------------------------------------------
    def get_config(self) -> Dict[str, Any]:
        with self.lock:
            cfg = dict(self.data.get("config", INITIAL_CONFIG))
            cfg["app_version"] = get_package_version()
            return cfg

    def update_config(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        with self.lock:
            self.data["config"] = {**self.data.get("config", INITIAL_CONFIG), **updates}
            self._save_data()
            return self.get_config()

    def bump_app_version(self) -> str:
        with self.lock:
            current = get_package_version()
            parts = current.split(".")
            try:
                parts[-1] = str(int(parts[-1]) + 1)
                new_ver = ".".join(parts)
            except Exception:
                new_ver = current + ".1"

            # Update package.json
            try:
                if os.path.exists(PKG_FILE):
                    with open(PKG_FILE, "r", encoding="utf-8") as f:
                        pkg = json.load(f)
                    pkg["version"] = new_ver
                    with open(PKG_FILE, "w", encoding="utf-8") as f:
                        json.dump(pkg, f, indent=2)
            except Exception as e:
                print("Error bumping version in package.json:", e)

            # Update in db.json
            self.data["config"]["app_version"] = new_ver
            self._save_data()
            return new_ver

    # -------------------------------------------------------------------------
    # VIP Code System
    # -------------------------------------------------------------------------
    def generate_vip_code(self, client_label: str = "", usage_limit: int = 1, expiration_hours: Optional[int] = None) -> Dict[str, Any]:
        with self.lock:
            chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
            part1 = "".join(secrets.choice(chars) for _ in range(4))
            part2 = "".join(secrets.choice(chars) for _ in range(4))
            code = f"VIP-{part1}-{part2}"

            expires_at = None
            if expiration_hours and expiration_hours > 0:
                expires_at = (datetime.now(timezone.utc) + timedelta(hours=expiration_hours)).isoformat()

            new_code = {
                "code": code,
                "client_label": client_label or "General VIP Pass",
                "usage_limit": usage_limit,
                "times_used": 0,
                "status": "active",
                "expires_at": expires_at,
                "created_at": datetime.now(timezone.utc).isoformat(),
                "linked_profiles": []
            }
            if "vip_codes" not in self.data:
                self.data["vip_codes"] = []
            self.data["vip_codes"].insert(0, new_code)
            self._save_data()
            return new_code

    def get_vip_codes(self) -> List[Dict[str, Any]]:
        with self.lock:
            return list(self.data.get("vip_codes", []))

    def verify_vip_code(self, raw_code: str) -> Dict[str, Any]:
        if not raw_code:
            return {"valid": False, "reason": "missing_code"}

        cleaned = raw_code.strip().upper()
        with self.lock:
            vip_item = None
            for item in self.data.get("vip_codes", []):
                if item["code"].upper() == cleaned:
                    vip_item = item
                    break

            if not vip_item:
                return {"valid": False, "reason": "invalid_code"}

            if vip_item.get("status") == "revoked":
                return {"valid": False, "reason": "code_revoked"}

            if vip_item.get("expires_at"):
                try:
                    exp = datetime.fromisoformat(vip_item["expires_at"].replace("Z", "+00:00"))
                    if datetime.now(timezone.utc) > exp:
                        return {"valid": False, "reason": "code_expired"}
                except Exception:
                    pass

            limit = vip_item.get("usage_limit", 1)
            used = vip_item.get("times_used", 0)
            if limit != 0 and used >= limit:
                return {"valid": False, "reason": "code_exhausted"}

            # Generate signed session token
            token = secrets.token_hex(32)
            self.vip_sessions[token] = {
                "code": vip_item["code"],
                "expires_at": time.time() + 7200,
                "created_at": time.time()
            }

            return {
                "valid": True,
                "token": token,
                "code": vip_item["code"],
                "client_label": vip_item.get("client_label", ""),
                "usage_limit": limit,
                "times_used": used
            }

    def validate_session_token(self, token: str) -> Optional[Dict[str, Any]]:
        if not token:
            return None
        session = self.vip_sessions.get(token)
        if not session:
            return None
        if time.time() > session["expires_at"]:
            del self.vip_sessions[token]
            return None
        return session

    def consume_vip_token(self, token: str, username: str) -> bool:
        session = self.validate_session_token(token)
        if not session:
            return False

        with self.lock:
            for item in self.data.get("vip_codes", []):
                if item["code"] == session["code"]:
                    item["times_used"] = item.get("times_used", 0) + 1
                    if "linked_profiles" not in item:
                        item["linked_profiles"] = []
                    if username not in item["linked_profiles"]:
                        item["linked_profiles"].append(username)

                    limit = item.get("usage_limit", 1)
                    if limit != 0 and item["times_used"] >= limit:
                        item["status"] = "used"

                    self._save_data()
                    break

            # Remove consumed session token
            if token in self.vip_sessions:
                del self.vip_sessions[token]
            return True

    def toggle_vip_code_status(self, code: str, new_status: str) -> Optional[Dict[str, Any]]:
        with self.lock:
            for item in self.data.get("vip_codes", []):
                if item["code"] == code:
                    item["status"] = new_status
                    self._save_data()
                    return item
            return None

    def delete_vip_code(self, code: str) -> bool:
        with self.lock:
            initial_len = len(self.data.get("vip_codes", []))
            self.data["vip_codes"] = [item for item in self.data.get("vip_codes", []) if item["code"] != code]
            if len(self.data["vip_codes"]) < initial_len:
                self._save_data()
                return True
            return False

    # -------------------------------------------------------------------------
    # Profiles Management
    # -------------------------------------------------------------------------
    def get_profiles(self) -> List[Dict[str, Any]]:
        with self.lock:
            return list(self.data.get("profiles", []))

    def get_profile(self, username: str) -> Optional[Dict[str, Any]]:
        if not username:
            return None
        lower = username.strip().lower()
        with self.lock:
            for p in self.data.get("profiles", []):
                if p.get("username", "").strip().lower() == lower:
                    return dict(p)
            return None

    def save_profile(self, profile_data: Dict[str, Any]) -> Dict[str, Any]:
        username = profile_data.get("username", "").strip().lower()
        if not username:
            raise ValueError("Username is required")

        with self.lock:
            profiles = self.data.setdefault("profiles", [])
            idx = next((i for i, p in enumerate(profiles) if p.get("username", "").strip().lower() == username), -1)

            now_iso = datetime.now(timezone.utc).isoformat()
            if idx >= 0:
                existing = profiles[idx]
                merged = {
                    **existing,
                    **profile_data,
                    "username": username,
                    "views": existing.get("views", 0),
                    "unique_visitors": existing.get("unique_visitors", 0),
                    "status": existing.get("status", "active"),
                    "updatedAt": now_iso
                }
                profiles[idx] = merged
                self._save_data()
                return merged
            else:
                new_profile = {
                    **profile_data,
                    "username": username,
                    "status": "active",
                    "views": 0,
                    "unique_visitors": 0,
                    "updatedAt": now_iso
                }
                profiles.append(new_profile)
                self._save_data()
                return new_profile

    def toggle_profile_status(self, username: str, status: str) -> Optional[Dict[str, Any]]:
        lower = username.strip().lower()
        with self.lock:
            for p in self.data.get("profiles", []):
                if p.get("username", "").strip().lower() == lower:
                    p["status"] = status
                    p["updatedAt"] = datetime.now(timezone.utc).isoformat()
                    self._save_data()
                    return dict(p)
            return None

    def toggle_profile_badge(self, username: str, verified: bool, verified_style: Optional[str] = None) -> Optional[Dict[str, Any]]:
        lower = username.strip().lower()
        with self.lock:
            for p in self.data.get("profiles", []):
                if p.get("username", "").strip().lower() == lower:
                    p["verified"] = verified
                    if verified_style:
                        p["verifiedStyle"] = verified_style
                    p["updatedAt"] = datetime.now(timezone.utc).isoformat()
                    self._save_data()
                    return dict(p)
            return None

    def toggle_link_status(self, username: str, link_id: str, active: bool) -> Optional[Dict[str, Any]]:
        lower = username.strip().lower()
        with self.lock:
            for p in self.data.get("profiles", []):
                if p.get("username", "").strip().lower() == lower:
                    for l in p.get("links", []):
                        if l.get("id") == link_id:
                            l["active"] = active
                            p["updatedAt"] = datetime.now(timezone.utc).isoformat()
                            self._save_data()
                            return dict(p)
            return None

    def delete_profile(self, username: str) -> bool:
        lower = username.strip().lower()
        with self.lock:
            profiles = self.data.get("profiles", [])
            initial = len(profiles)
            self.data["profiles"] = [p for p in profiles if p.get("username", "").strip().lower() != lower]
            if len(self.data["profiles"]) < initial:
                self._save_data()
                return True
            return False

    # -------------------------------------------------------------------------
    # Analytics Tracking (Deduplicated 24h Fingerprint)
    # -------------------------------------------------------------------------
    def record_project_visit(self, visitor_hash: str) -> Dict[str, Any]:
        with self.lock:
            analytics = self.data.setdefault("analytics", {})
            analytics["project_views"] = analytics.get("project_views", 0) + 1

            today_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            hashes = analytics.setdefault("visitor_hashes", {}).setdefault(today_key, [])

            is_unique = False
            if visitor_hash not in hashes:
                hashes.append(visitor_hash)
                analytics["project_unique_visitors"] = analytics.get("project_unique_visitors", 0) + 1
                is_unique = True

            # Prune old hashes older than 3 days
            keys = list(analytics["visitor_hashes"].keys())
            if len(keys) > 3:
                for k in sorted(keys)[:-3]:
                    del analytics["visitor_hashes"][k]

            self._save_data()
            return {
                "project_views": analytics["project_views"],
                "project_unique_visitors": analytics["project_unique_visitors"],
                "is_unique": is_unique
            }

    def record_profile_visit(self, username: str, visitor_hash: str) -> Optional[Dict[str, Any]]:
        lower = username.strip().lower()
        with self.lock:
            for p in self.data.get("profiles", []):
                if p.get("username", "").strip().lower() == lower:
                    p["views"] = p.get("views", 0) + 1
                    today_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
                    hashes = p.setdefault("visitor_hashes", {}).setdefault(today_key, [])
                    if visitor_hash not in hashes:
                        hashes.append(visitor_hash)
                        p["unique_visitors"] = p.get("unique_visitors", 0) + 1

                    self._save_data()
                    return {
                        "username": p["username"],
                        "views": p["views"],
                        "unique_visitors": p.get("unique_visitors", p["views"])
                    }
            return None

    def record_link_click(self, link_id: str) -> Optional[Dict[str, Any]]:
        with self.lock:
            for p in self.data.get("profiles", []):
                for l in p.get("links", []):
                    if l.get("id") == link_id:
                        l["clicks"] = l.get("clicks", 0) + 1
                        self._save_data()
                        return {
                            "link_id": link_id,
                            "clicks": l["clicks"],
                            "username": p.get("username")
                        }
            return None

    def get_analytics_summary(self) -> Dict[str, Any]:
        with self.lock:
            profiles = self.data.get("profiles", [])
            total_bio_views = sum(p.get("views", 0) for p in profiles)
            total_bio_uniques = sum(p.get("unique_visitors", 0) for p in profiles)
            total_clicks = sum(sum(l.get("clicks", 0) for l in p.get("links", [])) for p in profiles)

            active_p = sum(1 for p in profiles if p.get("status") == "active")
            suspended_p = len(profiles) - active_p

            vip_codes = self.data.get("vip_codes", [])
            active_v = sum(1 for v in vip_codes if v.get("status") == "active")

            top_profiles = sorted(
                [
                    {
                        "username": p.get("username"),
                        "displayName": p.get("displayName"),
                        "views": p.get("views", 0),
                        "clicks": sum(l.get("clicks", 0) for l in p.get("links", [])),
                        "status": p.get("status", "active")
                    }
                    for p in profiles
                ],
                key=lambda x: x["views"],
                reverse=True
            )[:5]

            analytics = self.data.get("analytics", {})
            return {
                "projectViews": analytics.get("project_views", 3120),
                "projectUniqueVisitors": analytics.get("project_unique_visitors", 2450),
                "totalBioViews": total_bio_views,
                "totalBioUniques": total_bio_uniques,
                "totalClicks": total_clicks,
                "totalProfiles": len(profiles),
                "activeProfiles": active_p,
                "suspendedProfiles": suspended_p,
                "totalVipCodes": len(vip_codes),
                "activeVipCodes": active_v,
                "config": self.get_config(),
                "dailyHistory": analytics.get("daily_history", self._generate_sample_daily_history()),
                "topProfiles": top_profiles
            }

    # -------------------------------------------------------------------------
    # Sub-Admins & Permission Management
    # -------------------------------------------------------------------------
    def get_sub_admins(self) -> List[Dict[str, Any]]:
        with self.lock:
            return list(self.data.get("sub_admins", DEFAULT_SUB_ADMINS))

    def update_sub_admin(self, admin_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        with self.lock:
            for sa in self.data.get("sub_admins", []):
                if sa.get("id") == admin_id or sa.get("username") == admin_id:
                    if "status" in updates:
                        sa["status"] = updates["status"]
                    if "permissions" in updates:
                        sa["permissions"] = {**sa.get("permissions", {}), **updates["permissions"]}
                    if "role" in updates:
                        sa["role"] = updates["role"]
                    self._save_data()
                    return dict(sa)
            return None


db = Database()
