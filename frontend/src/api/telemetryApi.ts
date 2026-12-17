import type { TelemetryPayload } from "../types/drone";

const BASE_URL = "http://localhost:8080/api/telemetry";

export async function saveTelemetry(telemetry: TelemetryPayload): Promise<any> {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(telemetry),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to save telemetry: ${response.statusText}`);
  }
  return response.json();
}

export async function getAllTelemetry(): Promise<TelemetryPayload[]> {
  const response = await fetch(BASE_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch all telemetry: ${response.statusText}`);
  }
  return response.json();
}

export async function getTelemetryByDroneId(droneId: string): Promise<TelemetryPayload[]> {
  const response = await fetch(`${BASE_URL}/drone/${droneId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch telemetry for drone ${droneId}: ${response.statusText}`);
  }
  return response.json();
}

export async function getLatestTelemetry(droneId: string): Promise<TelemetryPayload | null> {
  const response = await fetch(`${BASE_URL}/drone/${droneId}/latest`);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Failed to fetch latest telemetry for drone ${droneId}: ${response.statusText}`);
  }
  return response.json();
}
