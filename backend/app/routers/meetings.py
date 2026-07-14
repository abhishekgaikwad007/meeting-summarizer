import json
import logging
import os
import uuid
from typing import List

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Meeting, MeetingStatus
from app.schemas import MeetingResponse, MeetingListItem
from app.services.asr_service import ASRService
from app.services.summarizer_service import SummarizerService

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/api/meetings", tags=["meetings"])

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".mp4", ".webm", ".mpeg", ".mpga"}


def _to_response(meeting: Meeting) -> MeetingResponse:
    return MeetingResponse(
        id=meeting.id,
        filename=meeting.filename,
        status=meeting.status.value if hasattr(meeting.status, "value") else meeting.status,
        error_message=meeting.error_message,
        transcript=meeting.transcript,
        summary=meeting.summary,
        key_decisions=json.loads(meeting.key_decisions) if meeting.key_decisions else [],
        action_items=json.loads(meeting.action_items) if meeting.action_items else [],
        created_at=meeting.created_at,
        updated_at=meeting.updated_at,
    )


def process_meeting(meeting_id: str):
    """Background job: transcribe audio, then summarize the transcript."""
    from app.database import SessionLocal

    db: Session = SessionLocal()
    try:
        meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
        if not meeting:
            return

        file_path = os.path.join(settings.upload_dir, f"{meeting.id}_{meeting.filename}")

        try:
            meeting.status = MeetingStatus.TRANSCRIBING
            db.commit()

            asr = ASRService()
            transcript = asr.transcribe(file_path)
            meeting.transcript = transcript

            meeting.status = MeetingStatus.SUMMARIZING
            db.commit()

            summarizer = SummarizerService()
            result = summarizer.summarize(transcript)

            meeting.summary = result.get("summary", "")
            meeting.key_decisions = json.dumps(result.get("key_decisions", []))
            meeting.action_items = json.dumps(result.get("action_items", []))
            meeting.status = MeetingStatus.COMPLETED
            db.commit()

        except Exception as exc:  # noqa: BLE001
            logger.exception("Failed to process meeting %s", meeting_id)
            meeting.status = MeetingStatus.FAILED
            meeting.error_message = str(exc)
            db.commit()
    finally:
        db.close()


@router.post("", response_model=MeetingResponse)
async def upload_meeting(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    os.makedirs(settings.upload_dir, exist_ok=True)

    meeting = Meeting(id=str(uuid.uuid4()), filename=file.filename, status=MeetingStatus.UPLOADED)
    db.add(meeting)
    db.commit()
    db.refresh(meeting)

    dest_path = os.path.join(settings.upload_dir, f"{meeting.id}_{meeting.filename}")
    size = 0
    max_bytes = settings.max_upload_mb * 1024 * 1024
    with open(dest_path, "wb") as out_file:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > max_bytes:
                out_file.close()
                os.remove(dest_path)
                db.delete(meeting)
                db.commit()
                raise HTTPException(
                    status_code=413,
                    detail=f"File exceeds max upload size of {settings.max_upload_mb} MB",
                )
            out_file.write(chunk)

    background_tasks.add_task(process_meeting, meeting.id)

    return _to_response(meeting)


@router.get("", response_model=List[MeetingListItem])
def list_meetings(db: Session = Depends(get_db)):
    meetings = db.query(Meeting).order_by(Meeting.created_at.desc()).all()
    return meetings


@router.get("/{meeting_id}", response_model=MeetingResponse)
def get_meeting(meeting_id: str, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return _to_response(meeting)


@router.delete("/{meeting_id}")
def delete_meeting(meeting_id: str, db: Session = Depends(get_db)):
    meeting = db.query(Meeting).filter(Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")

    file_path = os.path.join(settings.upload_dir, f"{meeting.id}_{meeting.filename}")
    if os.path.exists(file_path):
        os.remove(file_path)

    db.delete(meeting)
    db.commit()
    return {"detail": "Meeting deleted"}
