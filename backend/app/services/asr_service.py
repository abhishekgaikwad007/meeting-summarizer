"""
Speech-to-text service.

Wraps the OpenAI Whisper transcription API. Kept as a small, isolated
class so the ASR provider can be swapped (Azure Speech, Google STT, etc.)
without touching the rest of the app - callers only depend on
`transcribe(file_path) -> str`.
"""
from openai import OpenAI

from app.config import get_settings

settings = get_settings()


class ASRService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.openai_api_key)
        self.model = settings.asr_model

    def transcribe(self, file_path: str) -> str:
        """Transcribe an audio file on disk and return plain text."""
        with open(file_path, "rb") as audio_file:
            transcript = self.client.audio.transcriptions.create(
                model=self.model,
                file=audio_file,
                response_format="text",
            )
        # response_format="text" returns a raw string with the SDK's newer versions;
        # guard for the object-style response just in case.
        if isinstance(transcript, str):
            return transcript.strip()
        return getattr(transcript, "text", str(transcript)).strip()
