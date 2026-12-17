import { useState } from "react";
import type { Drone, Mission } from "../types/drone";
import {
  createMission,
  startMission,
  abortMission,
} from "../api/missionsApi";
import { saveTelemetry } from "../api/telemetryApi";

const defaultSteps = [
  "TAKEOFF",
  "NAVIGATE",
  "DROP PACKAGE",
  "RETURN TO BASE",
];

interface Props {
  drone: Drone | null;
  activeMission: Mission | null;
  onMissionUpdated: () => void;
  onTelemetrySent?: () => void;
}

export default function WorkflowPanel({
  drone,
  activeMission,
  onMissionUpdated,
}: Props) {
  const [source, setSource] = useState("Warehouse-Alpha");
  const [destination, setDestination] = useState("Hospital-North");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  if (!drone) {
    return (
      <section className="workflow-panel">
        <div className="panel-title">Workflow & Mission Orchestration</div>
        <p>Select a drone from the list to view or control its mission.</p>
      </section>
    );
  }

  const handleCreateMission = async () => {
    try {
      setLoading(true);
      setMessage(null);
      const mission = await createMission({
        droneId: drone.id,
        source,
        destination,
      });
      setMessage({
        text: `Mission created successfully! ID: ${mission.missionId}`,
        type: "success",
      });
      onMissionUpdated();
    } catch (err: any) {
      setMessage({
        text: `Error creating mission: ${err.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleStartMission = async () => {
    if (!activeMission) return;
    try {
      setLoading(true);
      setMessage(null);
      await startMission(activeMission.missionId);
      setMessage({
        text: `Mission ${activeMission.missionId} started! Temporal workflow initiated.`,
        type: "success",
      });
      onMissionUpdated();
    } catch (err: any) {
      setMessage({
        text: `Error starting mission: ${err.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAbortMission = async () => {
    if (!activeMission) return;
    try {
      setLoading(true);
      setMessage(null);
      await abortMission(activeMission.missionId, "Emergency Stop triggered from UI");
      setMessage({
        text: `Emergency abort requested for mission ${activeMission.missionId}`,
        type: "success",
      });
      onMissionUpdated();
    } catch (err: any) {
      setMessage({
        text: `Error aborting mission: ${err.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendTelemetry = async () => {
    try {
      setLoading(true);
      setMessage(null);
      const nextLat = drone.latitude + (Math.random() - 0.5) * 0.005;
      const nextLng = drone.longitude + (Math.random() - 0.5) * 0.005;
      const nextBattery = Math.max(5, drone.battery - 1);

      await saveTelemetry({
        droneId: drone.id,
        missionId: activeMission?.missionId,
        latitude: parseFloat(nextLat.toFixed(5)),
        longitude: parseFloat(nextLng.toFixed(5)),
        altitude: drone.altitude,
        batteryLevel: nextBattery,
      });

      setMessage({
        text: `Live telemetry packet posted for ${drone.id} and broadcast via WebSocket!`,
        type: "success",
      });
      onMissionUpdated();
    } catch (err: any) {
      setMessage({
        text: `Telemetry error: ${err.message}`,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const progress = activeMission?.progress ?? (drone.status === "OFFLINE" ? 0 : 25);
  const currentStep = activeMission?.currentStep || (drone.status === "OFFLINE" ? "Offline" : "Taking off");

  return (
    <section className="workflow-panel">
      <div className="workflow-header">
        <div>
          <div className="panel-title">Workflow & Mission Orchestration</div>
          <h2>{drone.id}</h2>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <span className={`badge ${drone.status.toLowerCase()}`}>{drone.status}</span>
          {activeMission && (
            <span
              className="badge"
              style={{
                background:
                  activeMission.status === "COMPLETED"
                    ? "#10b981"
                    : activeMission.status === "ABORTED" || activeMission.status === "FAILED"
                    ? "#ef4444"
                    : activeMission.status === "PENDING"
                    ? "#64748b"
                    : "#38bdf8",
                color: "#fff",
              }}
            >
              {activeMission.status}
            </span>
          )}
        </div>
      </div>

      {message && (
        <div className={`action-msg ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Progress Bar */}
      <div className="mission-progress-box">
        <div className="progress-header">
          <span>Current Step: <strong>{currentStep}</strong></span>
          <span>Progress: <strong>{progress.toFixed(0)}%</strong></span>
        </div>
        <div className="progress-bar-container">
          <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Active Mission Details Card */}
      {activeMission ? (
        <div className="mission-details-card">
          <strong style={{ color: "#38bdf8", fontSize: "12px" }}>ACTIVE BACKEND MISSION</strong>
          <div className="mission-grid">
            <div className="mission-grid-item">
              <span>Mission ID</span>
              <strong title={activeMission.missionId}>{activeMission.missionId.slice(0, 18)}...</strong>
            </div>
            <div className="mission-grid-item">
              <span>Status</span>
              <strong>{activeMission.status}</strong>
            </div>
            <div className="mission-grid-item">
              <span>Route</span>
              <strong>{activeMission.source} → {activeMission.destination}</strong>
            </div>
            <div className="mission-grid-item">
              <span>Recovery Status</span>
              <strong>{activeMission.recoveryStatus || "N/A"}</strong>
            </div>
          </div>
        </div>
      ) : (
        <div className="mission-details-card">
          <strong style={{ color: "#94a3b8", fontSize: "12px" }}>CREATE NEW MISSION FOR {drone.id}</strong>
          <div style={{ display: "flex", gap: "10px", marginTop: "10px", flexWrap: "wrap" }}>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Source (e.g. Warehouse-A)"
              style={{
                flex: "1 1 140px",
                padding: "8px 10px",
                background: "#07111f",
                border: "1px solid #334155",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "12px",
              }}
            />
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Destination (e.g. Dropzone-B)"
              style={{
                flex: "1 1 140px",
                padding: "8px 10px",
                background: "#07111f",
                border: "1px solid #334155",
                borderRadius: "6px",
                color: "#fff",
                fontSize: "12px",
              }}
            />
            <button
              className="btn btn-primary"
              onClick={handleCreateMission}
              disabled={loading || !source || !destination}
            >
              + Create Mission
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="workflow-actions">
        {activeMission && activeMission.status === "PENDING" && (
          <button
            className="btn btn-success"
            onClick={handleStartMission}
            disabled={loading}
          >
            ▶ Start Mission (Temporal Workflow)
          </button>
        )}

        {activeMission &&
          (activeMission.status === "ACTIVE" ||
            activeMission.status === "IN_PROGRESS" ||
            activeMission.status === "RETURNING_TO_BASE") && (
            <button
              className="btn btn-danger"
              onClick={handleAbortMission}
              disabled={loading}
            >
              🚨 Emergency Abort
            </button>
          )}

        {!activeMission && (
          <button
            className="btn btn-primary"
            onClick={handleCreateMission}
            disabled={loading}
          >
            + Create Mission
          </button>
        )}

        <button
          className="btn btn-secondary"
          onClick={handleSendTelemetry}
          disabled={loading}
        >
          📡 Send Live Telemetry Packet
        </button>

        <button
          className="btn btn-secondary"
          onClick={() => onMissionUpdated()}
          disabled={loading}
        >
          🔄 Refresh Status
        </button>
      </div>

      <div className="workflow-steps">
        {defaultSteps.map((step) => {
          const isActive = currentStep.toLowerCase().includes(step.toLowerCase());
          return (
            <div
              className={`workflow-step ${isActive ? "active" : ""}`}
              key={step}
            >
              <span className="step-icon">
                {isActive ? "●" : "○"}
              </span>
              <span>{step}</span>
            </div>
          );
        })}
      </div>

      {drone.status === "OFFLINE" && (
        <div className="warning">
          ⚠ Drone is offline. Temporal workflow can remain durable while the drone reconnects.
        </div>
      )}
    </section>
  );
}