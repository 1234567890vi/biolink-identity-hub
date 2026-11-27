import os
import sys
import asyncio
import uvicorn

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from main import public_app, admin_app


async def start_all():
    port1 = int(os.getenv("PORT", "3001"))
    port2 = int(os.getenv("ADMIN_PORT", "3002"))

    config1 = uvicorn.Config(
        public_app,
        host="0.0.0.0",
        port=port1,
        log_level="info",
        access_log=False
    )
    config2 = uvicorn.Config(
        admin_app,
        host="0.0.0.0",
        port=port2,
        log_level="info",
        access_log=False
    )

    server1 = uvicorn.Server(config1)
    server2 = uvicorn.Server(config2)

    print("=============================================================")
    print("   Unified Real-Time Python FastAPI Engine Started")
    print(f"   Public App & Real-Time Hub:   http://0.0.0.0:{port1}")
    print(f"   Admin Web App & Real-Time Hub: http://0.0.0.0:{port2}")
    print("   WebSocket Stream:             /api/realtime/ws")
    print("   SSE Fallback Stream:          /api/realtime/events")
    print("=============================================================")

    await asyncio.gather(server1.serve(), server2.serve())


if __name__ == "__main__":
    try:
        asyncio.run(start_all())
    except KeyboardInterrupt:
        print("Shutting down servers...")
