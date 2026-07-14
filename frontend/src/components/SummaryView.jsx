import { useState } from "react";
import StatusBadge from "./StatusBadge";

const PRIORITY_COLOR = {
  high: "#b3491f",
  medium: "#c8722c",
  low: "#6b6f76",
};

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 10,
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
}

export default function SummaryView({ meeting }) {
  const [showTranscript, setShowTranscript] = useState(false);

  if (!meeting) {
    return (
      <div style={{ color: "var(--muted)", padding: 40, textAlign: "center" }}>
        Select a meeting from the left, or upload a new one, to see its summary.
      </div>
    );
  }

  const isProcessing = meeting.status === "uploaded" || meeting.status === "transcribing" || meeting.status === "summarizing";

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>{meeting.filename}</h2>
        <StatusBadge status={meeting.status} />
      </div>

      {meeting.status === "failed" && (
        <div
          style={{
            background: "#fbe9e2",
            border: "1px solid var(--warn)",
            color: "var(--warn)",
            borderRadius: 8,
            padding: 14,
            fontSize: 13,
            marginBottom: 24,
          }}
        >
          Processing failed: {meeting.error_message || "Unknown error."}
        </div>
      )}

      {isProcessing && (
        <div
          style={{
            background: "var(--panel)",
            border: "1px solid var(--line)",
            borderRadius: 8,
            padding: 14,
            fontSize: 13,
            color: "var(--muted)",
            marginBottom: 24,
          }}
        >
          This meeting is still being processed. The page refreshes automatically —
          transcription runs first, then summarization.
        </div>
      )}

      {meeting.summary && (
        <Section title="Summary">
          <p style={{ lineHeight: 1.6, fontSize: 15, margin: 0 }}>{meeting.summary}</p>
        </Section>
      )}

      {meeting.key_decisions?.length > 0 && (
        <Section title="Key Decisions">
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
            {meeting.key_decisions.map((d, i) => (
              <li key={i} style={{ fontSize: 14 }}>
                {d}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {meeting.action_items?.length > 0 && (
        <Section title="Action Items">
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {meeting.action_items.map((item, i) => (
              <div
                key={i}
                style={{
                  border: "1px solid var(--line)",
                  borderRadius: 8,
                  padding: "10px 14px",
                  background: "var(--panel)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{item.task}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                    {item.owner || "Unassigned"}
                    {item.due_date ? ` · Due ${item.due_date}` : ""}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: PRIORITY_COLOR[item.priority] || PRIORITY_COLOR.medium,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.priority || "medium"}
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {meeting.transcript && (
        <Section title="Full Transcript">
          <button
            onClick={() => setShowTranscript((s) => !s)}
            style={{
              border: "1px solid var(--line)",
              background: "var(--panel)",
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 13,
              cursor: "pointer",
              marginBottom: 10,
            }}
          >
            {showTranscript ? "Hide transcript" : "Show transcript"}
          </button>
          {showTranscript && (
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 13,
                lineHeight: 1.7,
                whiteSpace: "pre-wrap",
                background: "var(--panel)",
                border: "1px solid var(--line)",
                borderRadius: 8,
                padding: 16,
                maxHeight: 400,
                overflowY: "auto",
              }}
            >
              {meeting.transcript}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}
