import { useCallback, useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import CesiumMap from "./components/CesiumMap";
import DroneList from "./components/DroneList";
import DroneDetails from "./components/DroneDetails";
import WorkflowPanel from "./components/WorkflowPanel";
import { initialDrones } from "./data/mockDrones";
import type { Drone, Mission, TelemetryPayload } from "./types/drone";
import { getAllMissions } from "./api/missionsApi";
import { connectTelemetryWebSocket, type ConnectionStatus } from "./api/websocket";

// Pre-seed backend drones (DR-01, DR-02, DR-03) alongside mock fleet
const baseDrones: Drone[] = [
  {
    id: "DR-01",
    latitude: 22.7196,
    longitude: 75.8577,
    altitude: 120,
    speed: 35,
    battery: 85,
    status: "ONLINE",
    mission: "NAVIGATE",
  },
  {
    id: "DR-02",
    latitude: 28.6139,
    longitude: 77.209,
    altitude: 120,
    speed: 40,
    battery: 80,
    status: "ONLINE",
    mission: "TAKEOFF",
  },
  {
    id: "DR-03",
    latitude: 12.9716,
    longitude: 77.5946,
    altitude: 110,
    speed: 30,
    battery: 92,
    status: "ONLINE",
    mission: "TAKEOFF",
  },
  ...initialDrones.filter(d => !["DR-01", "DR-02", "DR-03"].includes(d.id)),
];

export default function App() {
  const [drones, setDrones] = useState<Drone[]>(baseDrones);
  const [selectedId, setSelectedId] = useState<string | null>("DR-01");
  const [missions, setMissions] = useState<Mission[]>([]);
  const [wsStatus, setWsStatus] = useState<ConnectionStatus>("CONNECTING");

  // Fetch all missions from backend REST API
  const refreshMissions = useCallback(async () => {
    try {
      const data = await getAllMissions();
      setMissions(data);
    } catch (err) {
      console.warn("Could not fetch missions from backend:", err);
    }
  }, []);

  // Poll missions on mount and every 4 seconds
  useEffect(() => {
    refreshMissions();
    const interval = setInterval(refreshMissions, 4000);
    return () => clearInterval(interval);
  }, [refreshMissions]);

  // Connect STOMP WebSocket for real-time telemetry updates
  useEffect(() => {
    const disconnect = connectTelemetryWebSocket(
      (telemetry: TelemetryPayload) => {
        setDrones((prevDrones) => {
          const index = prevDrones.findIndex((d) => d.id === telemetry.droneId);
          if (index !== -1) {
            const updated = [...prevDrones];
            updated[index] = {
              ...updated[index],
              latitude: telemetry.latitude,
              longitude: telemetry.longitude,
              altitude: telemetry.altitude,
              battery: telemetry.batteryLevel,
              status: telemetry.batteryLevel < 15 ? "RETURNING" : "ONLINE",
            };
            return updated;
          } else {
            // New drone from telemetry
            const newDrone: Drone = {
              id: telemetry.droneId,
              latitude: telemetry.latitude,
              longitude: telemetry.longitude,
              altitude: telemetry.altitude,
              speed: 30,
              battery: telemetry.batteryLevel,
              status: "ONLINE",
              mission: "NAVIGATE",
            };
            return [newDrone, ...prevDrones];
          }
        });
      },
      (status) => {
        setWsStatus(status);
      }
    );

    return () => {
      disconnect();
    };
  }, []);

  const selectedDrone = useMemo(
    () => drones.find((d) => d.id === selectedId) ?? null,
    [drones, selectedId]
  );

  // Find active or most recent mission for selected drone
  const activeMissionForSelected = useMemo(() => {
    if (!selectedDrone) return null;
    const droneMissions = missions.filter((m) => m.droneId === selectedDrone.id);
    if (droneMissions.length === 0) return null;
    // Prefer non-completed/non-aborted missions, else most recent
    const active = droneMissions.find(
      (m) => m.status === "ACTIVE" || m.status === "IN_PROGRESS" || m.status === "PENDING"
    );
    return active || droneMissions[droneMissions.length - 1];
  }, [missions, selectedDrone]);

  const selectDrone = useCallback((id: string) => {
    setSelectedId(id);
  }, []);

  const online = drones.filter((d) => d.status !== "OFFLINE").length;

  return (
    <div className="app">
      <Header online={online} total={drones.length} wsStatus={wsStatus} />

      <main className="dashboard">
        <DroneList
          drones={drones}
          selectedId={selectedId}
          onSelect={selectDrone}
        />

        <section className="map-card">
          <div className="map-heading">
            <div>
              <span className="globe-icon">🌍</span>
              <strong>3D EARTH (CESIUM)</strong>
            </div>
            <span
              className="live-pill"
              style={{
                color: wsStatus === "CONNECTED" ? "#34d399" : "#f87171",
                borderColor: wsStatus === "CONNECTED" ? "#059669" : "#dc2626",
              }}
            >
              ● {wsStatus === "CONNECTED" ? "LIVE BACKEND TELEMETRY" : "OFFLINE / RECONNECTING"}
            </span>
          </div>
          <CesiumMap
            drones={drones}
            selectedId={selectedId}
            onSelect={selectDrone}
          />
        </section>

        <DroneDetails drone={selectedDrone} />
      </main>

      <WorkflowPanel
        drone={selectedDrone}
        activeMission={activeMissionForSelected}
        onMissionUpdated={refreshMissions}
      />

      <footer>
        AeroSaga Autonomous Drone Mission Control • Spring Boot 3 + Temporal Orchestration + React 19 + CesiumJS
      </footer>
    </div>
  );
}