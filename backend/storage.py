import json
from uuid import uuid4

from fastapi import APIRouter, Response
from pydantic import BaseModel, Field
from workspace import read_notes, write_notes

notes_router = APIRouter(prefix="/api/notes")


class Note(BaseModel):
    post_id: int
    text: str = Field(min_length=1, max_length=4000)


@notes_router.get("")
async def list_notes():
    return json.loads(await read_notes())


@notes_router.post("", status_code=201)
async def add_note(note: Note):
    notes = await list_notes()
    item = {"id": str(uuid4()), **note.model_dump()}
    notes.insert(0, item)
    await write_notes(json.dumps(notes, indent=2, ensure_ascii=False))
    return item


@notes_router.delete("/{note_id}", status_code=204)
async def delete_note(note_id: str):
    notes = await list_notes()
    kept = [n for n in notes if n["id"] != note_id]
    await write_notes(json.dumps(kept, indent=2, ensure_ascii=False))
    return Response(status_code=204)
