# Meeting Summarizer

Transcribes meeting audio and generates action-oriented summaries: a
condensed narrative, a list of key decisions, and a structured action-item
list (task / owner / due date / priority) — all viewable from a React
frontend.

**Stack**
- Backend: Python, FastAPI, SQLAlchemy (SQLite)
- ASR: OpenAI Whisper API (`whisper-1`)
- Summarization: OpenAI GPT (`gpt-4o-mini` by default), JSON-mode structured output
- Frontend: React 18 + Vite, plain CSS (no framework)

## How it works

1. User uploads an audio file from the React frontend.
2. FastAPI saves the file, creates a `Meeting` row (`status=uploaded`), and
   kicks off a background task so the upload request returns immediately.
3. Background task:
   - Calls Whisper to transcribe the audio → `status=transcribing`
   - Sends the transcript to GPT with a prompt that requests a JSON object
     containing `summary`, `key_decisions`, and `action_items` →
     `status=summarizing`
   - Persists the results → `status=completed` (or `failed`, with the error
     message saved, if either API call throws)
4. The frontend polls `GET /api/meetings/{id}` every 2.5s while a meeting is
   processing and renders the transcript, summary, decisions, and action
   items once it's done.

## Project structure

```
backend/
  app/
    main.py                 FastAPI app, CORS, router registration
    config.py                Settings (env vars via pydantic-settings)
    database.py               SQLAlchemy engine/session
    models.py                  Meeting ORM model + status enum
    schemas.py                  Pydantic response models
    services/
      asr_service.py            Whisper transcription wrapper
      summarizer_service.py     GPT summarization wrapper + prompt
    routers/
      meetings.py                Upload / list / get / delete endpoints
  requirements.txt
  .env.example
frontend/
  src/
    App.jsx                    Layout, polling logic
    api.js                      Axios wrapper for the backend API
    components/
      UploadForm.jsx             Drag-and-drop / click-to-upload
      MeetingList.jsx             Sidebar list of past meetings
      SummaryView.jsx              Transcript + summary + decisions + tasks
      StatusBadge.jsx               Processing status pill
  package.json
```

## Running locally

### 1. Backend

```bash
cd backend
python3 -m venv venv && source venv/bin/activate   # optional but recommended
pip install -r requirements.txt
cp .env.example .env
# edit .env and set OPENAI_API_KEY=sk-...

uvicorn app.main:app --reload --port 8000
```

The API is now live at `http://localhost:8000` (interactive docs at
`http://localhost:8000/docs`).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api/*` requests
to `http://localhost:8000`, so no CORS configuration is needed locally.

## API reference

| Method | Path                  | Description                                  |
|--------|-----------------------|-----------------------------------------------|
| POST   | `/api/meetings`       | Upload an audio file, starts async processing |
| GET    | `/api/meetings`       | List all meetings (id, filename, status)       |
| GET    | `/api/meetings/{id}`  | Full meeting detail (transcript/summary/etc)   |
| DELETE | `/api/meetings/{id}`  | Delete a meeting and its audio file            |
| GET    | `/api/health`         | Health check                                   |

## LLM prompt

The summarizer uses a system prompt that requires the model to return JSON
matching a fixed schema (`summary`, `key_decisions`, `action_items`), which
avoids fragile regex/text parsing of a free-form response. The core
instruction:

> Summarize this meeting transcript into key decisions and action items,
> following the required JSON schema exactly.

The system prompt further constrains the model to only report decisions and
action items actually present in the transcript, and to infer an
owner/due-date/priority per action item where the transcript states them.
See `backend/app/services/summarizer_service.py` for the full prompt.

## Design notes / trade-offs

- **Background processing via FastAPI `BackgroundTasks`** rather than a
  queue (Celery/RQ) — appropriate for the scope of this assignment. For a
  production system handling concurrent/long files, swap this for a real
  task queue.
- **SQLite** for zero-setup persistence. `DATABASE_URL` is configurable, so
  swapping to Postgres only requires setting an env var and installing
  `psycopg2`.
- **ASR/LLM providers are isolated in `services/`** behind a small class
  interface (`transcribe()`, `summarize()`), so swapping Whisper for
  Azure/Google Speech, or GPT for another LLM, doesn't touch routing/DB
  code.
- **Polling over WebSockets** for status updates — simpler to implement and
  sufficient given transcription/summarization jobs run in seconds-to-low-
  minutes, not hours.

## Environment variables (`backend/.env`)

| Variable          | Default          | Description                          |
|-------------------|------------------|----------------------------------------|
| `OPENAI_API_KEY`  | —                | Required. Your OpenAI API key.         |
| `LLM_MODEL`       | `gpt-4o-mini`    | Chat model used for summarization.     |
| `ASR_MODEL`       | `whisper-1`      | Whisper model used for transcription.  |
| `MAX_UPLOAD_MB`   | `100`            | Max accepted audio file size.          |
| `DATABASE_URL`    | `sqlite:///./meetings.db` | SQLAlchemy DB URL.           |

## Known limitations

- Whisper's hosted API caps individual uploads at 25MB; very long recordings
  should be chunked before upload (not implemented here, out of scope).
- No auth/multi-user support — every meeting is visible to every client,
  which is fine for a demo/assessment but not for production.
