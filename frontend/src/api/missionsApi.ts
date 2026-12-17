import type { Mission, BackendMissionStatus } from "../types/drone";

const BASE_URL = "http://localhost:8080/api/missions";

export async function getAllMissions(): Promise<Mission[]> {
  const response = await fetch(BASE_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch missions: ${response.statusText}`);
  }
  return response.json();
}

export async function getMissionById(missionId: string): Promise<Mission> {
  const response = await fetch(`${BASE_URL}/${missionId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch mission ${missionId}: ${response.statusText}`);
  }
  return response.json();
}

export async function getMissionStatus(missionId: string): Promise<any> {
  const response = await fetch(`${BASE_URL}/${missionId}/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch status for mission ${missionId}: ${response.statusText}`);
  }
  return response.json();
}

export async function getMissionProgress(missionId: string): Promise<any> {
  const response = await fetch(`${BASE_URL}/${missionId}/progress`);
  if (!response.ok) {
    throw new Error(`Failed to fetch progress for mission ${missionId}: ${response.statusText}`);
  }
  return response.json();
}

export async function createMission(data: {
  droneId: string;
  source: string;
  destination: string;
}): Promise<Mission> {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to create mission: ${response.statusText}`);
  }
  return response.json();
}

export async function startMission(missionId: string): Promise<Mission> {
  const response = await fetch(`${BASE_URL}/${missionId}/start`, {
    method: "POST",
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to start mission: ${response.statusText}`);
  }
  return response.json();
}

export async function abortMission(missionId: string, reason?: string): Promise<Mission> {
  const response = await fetch(`${BASE_URL}/${missionId}/abort`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ reason: reason || "Manual operator emergency abort" }),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to abort mission: ${response.statusText}`);
  }
  return response.json();
}

export async function updateMissionStatus(
  missionId: string,
  status: BackendMissionStatus
): Promise<Mission> {
  const response = await fetch(`${BASE_URL}/${missionId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to update status: ${response.statusText}`);
  }
  return response.json();
}
