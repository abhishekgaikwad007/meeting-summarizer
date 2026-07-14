import enum
import uuid
from datetime import datetime

from sqlalchemy import Column, String, Text, DateTime, Enum
from sqlalchemy.orm import relationship

from app.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


class MeetingStatus(str, enum.Enum):
    UPLOADED = "uploaded"
    TRANSCRIBING = "transcribing"
    SUMMARIZING = "summarizing"
    COMPLETED = "completed"
    FAILED = "failed"


class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(String, primary_key=True, default=gen_uuid)
    filename = Column(String, nullable=False)
    status = Column(Enum(MeetingStatus), default=MeetingStatus.UPLOADED, nullable=False)
    error_message = Column(Text, nullable=True)

    transcript = Column(Text, nullable=True)
    summary = Column(Text, nullable=True)
    key_decisions = Column(Text, nullable=True)   # stored as JSON string list
    action_items = Column(Text, nullable=True)    # stored as JSON string list of objects

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
