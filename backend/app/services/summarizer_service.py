"""
LLM summarization service.

Turns a raw meeting transcript into:
  - a short prose summary
  - a list of key decisions
  - a list of action items (task / owner / due_date / priority)

Uses OpenAI's structured JSON mode so downstream code gets a reliable
shape instead of parsing free text.
"""
import json
import logging

from openai import OpenAI

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

SYSTEM_PROMPT = """You are an expert executive assistant who summarizes meeting \
transcripts for busy teams. You are precise, avoid inventing information that \
is not in the transcript, and write in plain, action-oriented language.

Given a meeting transcript, produce a JSON object with exactly these fields:

{
  "summary": "A concise 3-6 sentence summary of what the meeting covered and its outcome.",
  "key_decisions": ["Decision 1 stated as a clear, complete sentence.", "..."],
  "action_items": [
    {
      "task": "Clear, specific action to be done.",
      "owner": "Name of the person responsible, or 'Unassigned' if not stated.",
      "due_date": "Due date if mentioned (e.g. 'Friday', '2026-07-20'), else null.",
      "priority": "high | medium | low, inferred from urgency of the discussion."
    }
  ]
}

Rules:
- Only include decisions and action items that are actually supported by the transcript.
- If the transcript contains no clear decisions, return an empty list for "key_decisions".
- If the transcript contains no clear action items, return an empty list for "action_items".
- Do not include any text outside the JSON object.
"""

USER_PROMPT_TEMPLATE = """Summarize this meeting transcript into key decisions and \
action items, following the required JSON schema exactly.

Transcript:
\"\"\"
{transcript}
\"\"\"
"""


class SummarizerService:
    def __init__(self):
        self.client = OpenAI(api_key=settings.openai_api_key)
        self.model = settings.llm_model

    def summarize(self, transcript: str) -> dict:
        """Call the LLM and return a dict with summary / key_decisions / action_items."""
        response = self.client.chat.completions.create(
            model=self.model,
            temperature=0.2,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": USER_PROMPT_TEMPLATE.format(transcript=transcript),
                },
            ],
        )

        raw = response.choices[0].message.content
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            logger.error("LLM returned non-JSON content: %s", raw)
            data = {"summary": raw, "key_decisions": [], "action_items": []}

        data.setdefault("summary", "")
        data.setdefault("key_decisions", [])
        data.setdefault("action_items", [])
        return data
