interface Props {
  online: number;
  total: number;
  wsStatus?: "CONNECTED" | "CONNECTING" | "DISCONNECTED";
}

export default function Header({ online, total, wsStatus }: Props) {
  return (
    <header className="topbar">
      <div>
        <div className="eyebrow">AUTONOMOUS DRONE MISSION CONTROL</div>
        <h1>AeroSaga.io</h1>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        {wsStatus && (
          <span className={`ws-badge ws-${wsStatus.toLowerCase()}`}>
            ● STOMP WS: {wsStatus}
          </span>
        )}
        <div className="fleet-summary">
          <span className="live-dot" />
          <strong>{online}</strong> / {total} online
        </div>
      </div>
    </header>
  );
}