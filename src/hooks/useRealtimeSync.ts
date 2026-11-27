import { useEffect, useRef, useState, useCallback } from 'react';

export interface RealtimeEvent {
  event: string;
  data: any;
  timestamp: number;
}

interface UseRealtimeSyncOptions {
  clientType?: 'public' | 'admin';
  username?: string;
  onSystemConfig?: (config: any) => void;
  onProfileUpdated?: (payload: { username: string; profile: any; action: string }) => void;
  onRemoteAppUpdate?: (payload: { new_version: string; force_refresh?: boolean; message_en?: string; message_ar?: string }) => void;
  onAdminPermissionUpdated?: (payload: any) => void;
  onAnalyticsUpdated?: (payload: any) => void;
}

export const useRealtimeSync = (options: UseRealtimeSyncOptions = {}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [transport, setTransport] = useState<'websocket' | 'sse' | 'none'>('none');
  const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const retryCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<any>(null);
  const isUnmountedRef = useRef(false);

  const {
    clientType = 'public',
    username = '',
    onSystemConfig,
    onProfileUpdated,
    onRemoteAppUpdate,
    onAdminPermissionUpdated,
    onAnalyticsUpdated,
  } = options;

  const handleMessage = useCallback((raw: string) => {
    try {
      const payload: RealtimeEvent = JSON.parse(raw);
      setLastEvent(payload);

      switch (payload.event) {
        case 'SYSTEM_CONFIG_UPDATED':
          onSystemConfig?.(payload.data);
          break;
        case 'PROFILE_UPDATED':
          onProfileUpdated?.(payload.data);
          break;
        case 'REMOTE_APP_UPDATE':
          onRemoteAppUpdate?.(payload.data);
          break;
        case 'ADMIN_PERMISSION_UPDATED':
          onAdminPermissionUpdated?.(payload.data);
          break;
        case 'ANALYTICS_UPDATED':
          onAnalyticsUpdated?.(payload.data);
          break;
        case 'PING':
          // Reply with PONG to keep connection fresh
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
          }
          break;
        default:
          break;
      }
    } catch (e) {
      // Ignore non-json frames
    }
  }, [onSystemConfig, onProfileUpdated, onRemoteAppUpdate, onAdminPermissionUpdated, onAnalyticsUpdated]);

  const connectSSE = useCallback(() => {
    if (isUnmountedRef.current) return;
    cleanup();

    try {
      const sse = new EventSource('/api/realtime/events');
      sseRef.current = sse;

      sse.onopen = () => {
        setIsConnected(true);
        setTransport('sse');
        retryCountRef.current = 0;
      };

      const bindSseEvent = (eventName: string) => {
        sse.addEventListener(eventName, (e: MessageEvent) => {
          handleMessage(JSON.stringify({ event: eventName, data: JSON.parse(e.data), timestamp: Date.now() }));
        });
      };

      bindSseEvent('SYSTEM_CONFIG_UPDATED');
      bindSseEvent('PROFILE_UPDATED');
      bindSseEvent('REMOTE_APP_UPDATE');
      bindSseEvent('ADMIN_PERMISSION_UPDATED');
      bindSseEvent('ANALYTICS_UPDATED');

      sse.onerror = () => {
        setIsConnected(false);
        setTransport('none');
        sse.close();
        scheduleReconnect();
      };
    } catch (err) {
      scheduleReconnect();
    }
  }, [handleMessage]);

  const connectWS = useCallback(() => {
    if (isUnmountedRef.current) return;
    cleanup();

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/realtime/ws?client_type=${clientType}&username=${encodeURIComponent(username)}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setTransport('websocket');
        retryCountRef.current = 0;
      };

      ws.onmessage = (event) => {
        handleMessage(event.data);
      };

      ws.onerror = () => {
        // Fall back to SSE on repeated WS failure
        if (retryCountRef.current >= 2) {
          connectSSE();
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setTransport('none');
        if (!isUnmountedRef.current) {
          scheduleReconnect();
        }
      };
    } catch (err) {
      scheduleReconnect();
    }
  }, [clientType, username, handleMessage, connectSSE]);

  const scheduleReconnect = useCallback(() => {
    if (isUnmountedRef.current) return;
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);

    const delay = Math.min(1000 * Math.pow(1.5, retryCountRef.current), 10000);
    retryCountRef.current += 1;

    reconnectTimeoutRef.current = setTimeout(() => {
      if (retryCountRef.current >= 3) {
        connectSSE();
      } else {
        connectWS();
      }
    }, delay);
  }, [connectWS, connectSSE]);

  const cleanup = () => {
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      wsRef.current.onmessage = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    isUnmountedRef.current = false;
    connectWS();

    // Mobile visibility instant re-sync
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          retryCountRef.current = 0;
          connectWS();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isUnmountedRef.current = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cleanup();
    };
  }, [connectWS]);

  return {
    isConnected,
    transport,
    lastEvent,
  };
};
