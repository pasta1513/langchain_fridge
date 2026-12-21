from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from services import agent_service

agent_router = APIRouter(prefix='/agent', tags=['Agent'])

class ResumeReq(BaseModel):
    decision: Literal['approve', 'edit', 'reject']
    args: dict | None = None
    messages: str | None = None

@agent_router.post('/resume')
def resume(req: ResumeReq):
    return agent_service.resume_agent(req.decision, req.args, req.messages)