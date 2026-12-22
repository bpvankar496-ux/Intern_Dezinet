from typing import Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field

NodeType = Literal["start", "process", "condition", "approval", "fork", "join", "end"]


def new_id() -> str:
    return "WF-" + uuid4().hex[:6].upper()


class Node(BaseModel):
    id: str
    type: NodeType
    label: str
    role: Optional[str] = None
    description: Optional[str] = None
    sla: Optional[str] = None  # e.g. "2h", "3 days"


class Edge(BaseModel):
    source: str
    target: str
    condition: Optional[str] = None


class Workflow(BaseModel):
    workflow_id: str = Field(default_factory=new_id)
    name: str
    nodes: list[Node]
    edges: list[Edge]
    source: Optional[str] = None  # "rules" | "llm"
