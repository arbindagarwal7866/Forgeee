import { useEffect, useRef, useState } from 'react';
import { type Junction, type TrafficEvent } from '@shared/schema';

interface WebSocketData {
  junctions: Junction[];
  events: TrafficEvent[];
  timestamp: string;
}

interface EmergencyAlert {
  junctionId: string;
  message: string;
}

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [dashboardData, setDashboardData] = useState<WebSocketData | null>(null);
  const [emergencyAlert, setEmergencyAlert] = useState<EmergencyAlert | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const connect = () => {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('Connected to WebSocket');
        setIsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          switch (message.type) {
            case 'dashboard_update':
              setDashboardData(message.data);
              break;
            case 'emergency_alert':
              setEmergencyAlert(message.data);
              break;
            case 'connected':
              console.log('WebSocket connection confirmed');
              break;
            default:
              console.log('Unknown message type:', message.type);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket connection closed');
        setIsConnected(false);
        // Attempt to reconnect after 3 seconds
        setTimeout(connect, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
      };
    };

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const sendMessage = (message: any) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  };

  const triggerEmergency = (junctionId: string) => {
    sendMessage({ type: 'emergency_trigger', junctionId });
  };

  const clearEmergencyAlert = () => {
    setEmergencyAlert(null);
  };

  return {
    isConnected,
    dashboardData,
    emergencyAlert,
    triggerEmergency,
    clearEmergencyAlert,
  };
}
