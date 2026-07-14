from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class ActionItem(BaseModel):
    task: str
    owner: Optional[str] = "Unassigned"
    due_date: Optional[str] = None
    priority: Optional[str] = "medium"


class MeetingResponse(BaseModel):
    id: str
    filename: str
    status: str
    error_message: Optional[str] = None
    transcript: Optional[str] = None
    summary: Optional[str] = None
    key_decisions: List[str] = []
    action_items: List[ActionItem] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MeetingListItem(BaseModel):
    id: str
    filename: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
