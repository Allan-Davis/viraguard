import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export function useSocket(token: string | null) {
  const connected = useRef(false);

  useEffect(() => {
    if (!token || connected.current) return;

    socket = io(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      connected.current = true;
      console.log('[WS] Connected');
    });

    socket.on('disconnect', () => {
      connected.current = false;
    });

    socket.on('emergency_alert', (data) => {
      toast.error(`🚨 EMERGENCY: Patient ${data.patientId}`, { duration: 8000 });
    });

    socket.on('patient_high_risk', (data) => {
      toast.error(`⚠️ High risk: ${data.patientName} — ${data.temperature}°C`, { duration: 6000 });
    });

    socket.on('new_message', (msg) => {
      toast(`💬 New message from ${msg.sender?.name || 'Unknown'}`, { duration: 4000 });
    });

    socket.on('patient_vitals_update', (data) => {
      toast(`🌡 Vitals update: ${data.patientName}`, { duration: 4000 });
    });

    socket.on('support_request', (data) => {
      toast(`🆘 Support request: ${data.type}`, { duration: 5000 });
    });

    return () => {
      socket?.disconnect();
      connected.current = false;
    };
  }, [token]);

  return socket;
}

export function emitEvent(event: string, data: any) {
  socket?.emit(event, data);
}

export { socket };
