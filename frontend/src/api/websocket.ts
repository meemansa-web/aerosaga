import { Client } from "@stomp/stompjs";
import type { TelemetryPayload } from "../types/drone";

export type ConnectionStatus = "CONNECTED" | "CONNECTING" | "DISCONNECTED";

export function connectTelemetryWebSocket(
  onTelemetryReceived: (telemetry: TelemetryPayload) => void,
  onStatusChange?: (status: ConnectionStatus) => void
): () => void {
  const client = new Client({
    brokerURL: "ws://localhost:8080/ws/telemetry",
    reconnectDelay: 4000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    debug: (str) => {
      // console.log("[STOMP]", str);
    },
    onConnect: () => {
      if (onStatusChange) onStatusChange("CONNECTED");
      client.subscribe("/topic/telemetry", (message) => {
        try {
          const payload = JSON.parse(message.body);
          onTelemetryReceived(payload);
        } catch (err) {
          console.error("Failed to parse telemetry message", err);
        }
      });
    },
    onDisconnect: () => {
      if (onStatusChange) onStatusChange("DISCONNECTED");
    },
    onStompError: (frame) => {
      console.error("STOMP error", frame.headers["message"], frame.body);
      if (onStatusChange) onStatusChange("DISCONNECTED");
    },
    onWebSocketClose: () => {
      if (onStatusChange) onStatusChange("DISCONNECTED");
    },
  });

  if (onStatusChange) onStatusChange("CONNECTING");
  client.activate();

  return () => {
    try {
      client.deactivate();
    } catch (e) {
      console.error("Error deactivating STOMP client:", e);
    }
  };
}
