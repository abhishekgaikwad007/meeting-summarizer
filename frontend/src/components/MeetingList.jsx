import StatusBadge from "./StatusBadge";

export default function MeetingList({ meetings, activeId, onSelect }) {
  if (!meetings.length) {
    return (
      <div style={{ color: "var(--muted)", fontSize: 13, padding: "12px 4px" }}>
        No meetings yet. Upload one to get started.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {meetings.map((m) => (
        <button
          key={m.id}
          onClick={() => onSelect(m.id)}
          style={{
            textAlign: "left",
            border: "1px solid var(--line)",
            borderColor: activeId === m.id ? "var(--amber)" : "var(--line)",
            background: activeId === m.id ? "var(--amber-soft)" : "var(--panel)",
            borderRadius: 8,
            padding: "10px 12px",
            cursor: "pointer",
          }}
        >
          <div
            style={{
              fontWeight: 600,
              fontSize: 13,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {m.filename}
          </div>
          <div style={{ marginTop: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <StatusBadge status={m.status} />
            <span style={{ fontSize: 11, color: "var(--muted)" }}>
              {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}
