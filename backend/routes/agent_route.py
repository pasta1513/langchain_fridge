from typing import Literal
from fastapi import APIRouter
from services import agent_service
from pydantic import BaseModel

agent_router = APIRouter(prefix='/agent', tags=['Agent'])


class ResumeReq(BaseModel):
    decision: Literal['approve', 'reject', 'edit']
    args: dict | None = None
    message: str | None = None


@agent_router.post('/resume')
def resume(req: ResumeReq):
    return agent_service.resume_agent(req.decision, req.args, req.message)
