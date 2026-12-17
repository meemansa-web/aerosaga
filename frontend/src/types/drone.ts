export type DroneStatus = "ONLINE" | "OFFLINE" | "RETURNING";
export type MissionStep = "TAKEOFF" | "NAVIGATE" | "DROP PACKAGE" | "RETURN TO BASE" | string;

export interface Drone {
  id: string;
  latitude: number;
  longitude: number;
  altitude: number;
  speed: number;
  battery: number;
  status: DroneStatus;
  mission: MissionStep;
  currentMissionId?: string;
}

export type BackendMissionStatus =
  | "PENDING"
  | "ACTIVE"
  | "IN_PROGRESS"
  | "RETURNING_TO_BASE"
  | "COMPLETED"
  | "FAILED"
  | "ABORT_REQUESTED"
  | "ABORTING"
  | "ABORTED";

export interface Mission {
  missionId: string;
  droneId: string;
  source: string;
  destination: string;
  status: BackendMissionStatus;
  progress?: number;
  currentStep?: string;
  recoveryStatus?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TelemetryPayload {
  droneId: string;
  missionId?: string;
  latitude: number;
  longitude: number;
  altitude: number;
  batteryLevel: number;
  timestamp?: string;
}