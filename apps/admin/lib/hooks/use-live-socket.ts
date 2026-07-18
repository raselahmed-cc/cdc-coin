'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { siteConfig } from '@/app/config';

export type SocketStatus = 'connecting' | 'live' | 'unauthenticated' | 'offline';

const TOKEN_STORAGE_KEY = 'cdc_admin_access_token';

interface LiveSocketState {
  status: SocketStatus;
  latencyMs: number | null;
}

/**
 * Connects to the real /events gateway in apps/api. The gateway requires a
 * signed JWT on the handshake and disconnects anonymous sockets immediately
 * (see apps/api/src/modules/shared/websocket.gateway.ts), so without a
 * stored access token this reports "unauthenticated" rather than faking a
 * live connection.
 */
export function useLiveSocket(): LiveSocketState {
  const [status, setStatus] = useState<SocketStatus>('connecting');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;

    if (!token) {
      setStatus('unauthenticated');
      return;
    }

    const socket = io(`${siteConfig.wsUrl}${siteConfig.wsNamespace}`, {
      auth: { token },
      reconnectionAttempts: 5,
      transports: ['websocket'],
    });
    socketRef.current = socket;
    setStatus('connecting');

    let pingSentAt = 0;
    const pingInterval = setInterval(() => {
      pingSentAt = Date.now();
      socket.emit('ping', { at: pingSentAt });
    }, 15000);

    socket.on('connect', () => {
      setStatus('live');
      pingSentAt = Date.now();
      socket.emit('ping', { at: pingSentAt });
    });

    socket.on('pong', () => {
      setLatencyMs(Date.now() - pingSentAt);
    });

    socket.on('disconnect', () => {
      setStatus((current) => (current === 'live' ? 'unauthenticated' : current));
    });

    socket.on('connect_error', () => {
      setStatus('offline');
    });

    return () => {
      clearInterval(pingInterval);
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return { status, latencyMs };
}
