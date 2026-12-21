from enum import Enum
from pydantic import BaseModel


class NodeType(str, Enum):
    START = "start"
    TASK = "task"
    DECISION = "decision"
    APPROVAL = "approval"
    END = "end"


class Node(BaseModel):
    id: str
    type: NodeType
    label: str
    owner: str | None = None


class Edge(BaseModel):
    source: str
    target: str
    label: str | None = None


class Workflow(BaseModel):
    name: str
    nodes: list[Node]
    edges: list[Edge]