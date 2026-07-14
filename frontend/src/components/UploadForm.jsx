import { useRef, useState } from "react";
import { uploadMeeting } from "../api";

export default function UploadForm({ onUploaded }) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    setProgress(0);
    try {
      const res = await uploadMeeting(file, (evt) => {
        if (evt.total) {
          setProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      });
      onUploaded(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      style={{
        border: `2px dashed ${dragOver ? "var(--amber)" : "var(--line)"}`,
        borderRadius: 12,
        padding: "40px 24px",
        textAlign: "center",
        background: dragOver ? "var(--amber-soft)" : "var(--panel)",
        transition: "all 0.15s ease",
        cursor: "pointer",
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".mp3,.wav,.m4a,.mp4,.webm,.mpeg,.mpga"
        style={{ display: "none" }}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!uploading ? (
        <>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🎙️</div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>
            Drop meeting audio here, or click to browse
          </div>
          <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 6 }}>
            MP3, WAV, M4A, MP4, WEBM — up to 100 MB
          </div>
        </>
      ) : (
        <>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>Uploading… {progress}%</div>
          <div
            style={{
              height: 6,
              background: "var(--line)",
              borderRadius: 3,
              overflow: "hidden",
              maxWidth: 300,
              margin: "0 auto",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: "var(--amber)",
                transition: "width 0.15s ease",
              }}
            />
          </div>
        </>
      )}

      {error && (
        <div style={{ color: "var(--warn)", marginTop: 12, fontSize: 13 }}>{error}</div>
      )}
    </div>
  );
}
