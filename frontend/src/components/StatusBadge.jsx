const STATUS_META = {
  uploaded: { label: "Queued", color: "#6b6f76" },
  transcribing: { label: "Transcribing…", color: "#c8722c" },
  summarizing: { label: "Summarizing…", color: "#c8722c" },
  completed: { label: "Completed", color: "#3a7a4e" },
  failed: { label: "Failed", color: "#b3491f" },
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, color: "#6b6f76" };
  const spinning = status === "transcribing" || status === "summarizing";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 12,
        fontWeight: 600,
        padding: "3px 10px",
        borderRadius: 999,
        color: meta.color,
        background: `${meta.color}1a`,
        fontFamily: "var(--font-mono)",
      }}
    >
      {spinning && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: meta.color,
            display: "inline-block",
            animation: "pulse 1s infinite ease-in-out",
          }}
        />
      )}
      {meta.label}
      <style>{`@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }`}</style>
    </span>
  );
}
