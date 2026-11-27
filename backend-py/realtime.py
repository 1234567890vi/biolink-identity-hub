import asyncio
import json
import time
from typing import Set, Dict, Any, Optional
from fastapi import WebSocket, WebSocketDisconnect


class RealtimeHub:
    """
    Dedicated async Connection Manager for instant real-time push synchronization.
    Supports concurrent WebSocket streaming and SSE fallback with heartbeat keep-alive.
    """
    def __init__(self):
        self._active_websockets: Set[WebSocket] = set()
        self._sse_queues: Set[asyncio.Queue] = set()
        self._heartbeat_task: Optional[asyncio.Task] = None
        self._lock = asyncio.Lock()
        self.broadcast_count = 0
        self.last_broadcast_time = 0.0

    async def register_ws(self, websocket: WebSocket, client_info: Optional[Dict[str, Any]] = None):
        await websocket.accept()
        async with self._lock:
            self._active_websockets.add(websocket)

        # Send initial confirmation handshake
        try:
            await websocket.send_text(json.dumps({
                "event": "CONNECTED",
                "transport": "websocket",
                "timestamp": time.time(),
                "client_info": client_info or {}
            }))
        except Exception:
            pass

    async def unregister_ws(self, websocket: WebSocket):
        async with self._lock:
            self._active_websockets.discard(websocket)

    async def register_sse(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=100)
        async with self._lock:
            self._sse_queues.add(q)
        # Send initial connected event
        await q.put({
            "event": "CONNECTED",
            "transport": "sse",
            "timestamp": time.time()
        })
        return q

    async def unregister_sse(self, queue: asyncio.Queue):
        async with self._lock:
            self._sse_queues.discard(queue)

    async def broadcast(self, event_type: str, data: Dict[str, Any]):
        """
        Broadcasts structured JSON event with payload to 100% of connected clients
        concurrently across both WebSocket and SSE channels.
        """
        now = time.time()
        self.broadcast_count += 1
        self.last_broadcast_time = now

        payload = {
            "event": event_type,
            "data": data,
            "timestamp": now,
            "broadcast_id": self.broadcast_count
        }
        text_payload = json.dumps(payload, ensure_ascii=False)

        # 1. Broadcast to WebSockets concurrently
        dead_ws = set()
        async with self._lock:
            active_ws = list(self._active_websockets)
            active_sse = list(self._sse_queues)

        if active_ws:
            async def send_ws(ws: WebSocket):
                try:
                    await ws.send_text(text_payload)
                except Exception:
                    dead_ws.add(ws)

            await asyncio.gather(*(send_ws(ws) for ws in active_ws), return_exceptions=True)

        if dead_ws:
            async with self._lock:
                for ws in dead_ws:
                    self._active_websockets.discard(ws)

        # 2. Broadcast to SSE Queues
        for q in active_sse:
            try:
                q.put_nowait(payload)
            except asyncio.QueueFull:
                try:
                    q.get_nowait()
                    q.put_nowait(payload)
                except Exception:
                    pass

    async def start_heartbeat(self):
        """
        Periodic ping every 25 seconds to prevent cloud proxy timeouts (Render, Cloudflare, Railway).
        """
        if self._heartbeat_task and not self._heartbeat_task.done():
            return
        self._heartbeat_task = asyncio.create_task(self._heartbeat_loop())

    async def stop_heartbeat(self):
        if self._heartbeat_task:
            self._heartbeat_task.cancel()
            try:
                await self._heartbeat_task
            except asyncio.CancelledError:
                pass

    async def _heartbeat_loop(self):
        while True:
            try:
                await asyncio.sleep(25)
                # Send ping heartbeat
                await self.broadcast("PING", {"server_time": time.time()})
            except asyncio.CancelledError:
                break
            except Exception as e:
                print("Error in heartbeat loop:", e)

    @property
    def total_connections(self) -> int:
        return len(self._active_websockets) + len(self._sse_queues)


realtime_hub = RealtimeHub()
