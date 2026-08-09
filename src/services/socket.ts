import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    // Connect to VITE_BACKEND_URL if set (e.g. on Vercel), else connect to current origin
    const backendUrl = (import.meta as any).env?.VITE_BACKEND_URL || window.location.origin;
    socket = io(backendUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling']
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
