import { useDispatch, useSelector } from 'react-redux';
import { useEffect, useRef } from 'react';
import { addNotification, removeNotification } from '../redux/slices/notificationsSlice';

export const useNotifications = () => {
  const dispatch = useDispatch();
  const notifications = useSelector((state: any) => state.notifications.items);
  const socketRef = useRef<any>(null);

  useEffect(() => {
    let socket: any = null;
    
    const connectSocket = async () => {
      try {
        const { io } = await import('socket.io-client');
        const url = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        // Strip /api suffix if present for socket connection
        const socketUrl = url.replace(/\/api$/, '');
        
        socket = io(socketUrl, {
          autoConnect: true,
          reconnectionAttempts: 3,
          reconnectionDelay: 2000,
          timeout: 5000,
        });

        socket.on('connect', () => {
          console.log('Socket.IO connected for notifications');
        });

        socket.on('alert', (alert: any) => {
          dispatch(addNotification({
            id: `${Date.now()}`,
            type: alert.severity === 'Critical' ? 'error' : 'warning',
            message: alert.message,
            title: alert.alert_type,
          }));
        });

        socket.on('connect_error', (err: any) => {
          console.warn('Socket.IO connection failed (backend may not be running):', err.message);
        });

        socketRef.current = socket;
      } catch (err) {
        console.warn('Socket.IO initialization failed:', err);
      }
    };

    connectSocket();

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [dispatch]);

  const dismissNotification = (id: string) => {
    dispatch(removeNotification(id));
  };

  return { notifications, dismissNotification };
};
