import { useEffect, useRef, useState } from "react";
import UploadForm from "./components/UploadForm";
import MeetingList from "./components/MeetingList";
import SummaryView from "./components/SummaryView";
import { listMeetings, getMeeting } from "./api";

export default function App() {
  const [meetings, setMeetings] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [activeMeeting, setActiveMeeting] = useState(null);
  const pollRef = useRef(null);

  const refreshList = async () => {
    try {
      const res = await listMeetings();
      setMeetings(res.data);
    } catch (err) {
      console.error("Failed to load meetings", err);
    }
  };

  useEffect(() => {
    refreshList();
  }, []);

  useEffect(() => {
    if (!activeId) {
      setActiveMeeting(null);
      return;
    }

    const fetchActive = async () => {
      try {
        const res = await getMeeting(activeId);
        setActiveMeeting(res.data);
        return res.data.status;
      } catch (err) {
        console.error("Failed to load meeting", err);
        return null;
      }
    };

    fetchActive();

    clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const status = await fetchActive();
      if (status === "completed" || status === "failed") {
        clearInterval(pollRef.current);
        refreshList();
      }
    }, 2500);

    return () => clearInterval(pollRef.current);
  }, [activeId]);

  const handleUploaded = (meeting) => {
    setMeetings((prev) => [meeting, ...prev]);
    setActiveId(meeting.id);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          borderBottom: "1px solid var(--line)",
          padding: "18px 32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <span style={{ fontSize: 20, fontWeight: 700 }}>Meeting Summarizer</span>
          <span style={{ fontSize: 12, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>
            Whisper + GPT
          </span>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "300px 1fr",
          gap: 32,
          padding: 32,
          maxWidth: 1200,
          width: "100%",
          margin: "0 auto",
        }}
      >
        <aside>
          <UploadForm onUploaded={handleUploaded} />

          <div
            style={{
              marginTop: 24,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--muted)",
              marginBottom: 10,
            }}
          >
            Meetings
          </div>
          <MeetingList meetings={meetings} activeId={activeId} onSelect={setActiveId} />
        </aside>

        <section
          style={{
            background: "var(--panel)",
            border: "1px solid var(--line)",
            borderRadius: 12,
            padding: 32,
          }}
        >
          <SummaryView meeting={activeMeeting} />
        </section>
      </main>
    </div>
  );
}
