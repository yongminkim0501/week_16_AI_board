import os
from langgraph.graph import StateGraph, START, END

if os.getenv("ENV", "local") == "production":
    from agents.workflows.redis_saver_config import checkpointer
else:
    from agents.workflows.local_memory_saver_config import checkpointer

from agents.nodes import *
from agents.routes.route import *
from agents.states.state import LangGraphState

graph = StateGraph(LangGraphState)

graph.add_edge(START, "여기가 첫 노드")

graph.add_edge("start",)
graph.add_conditional_edges(
    "dispathcer",
    dipatcher_router,
    {
        "MAIN_TOPIC":"selection_main_topic",
        "NEGATIVE_SELECTION":"negative_selection",
        "EDIT_DOCUMENT":"transform_to_edit",
        "EXCEPTION":"exception",
        "RESPONSE": "response_node"
    }
)
graph.add_edge("여기가 마지막 노드", END)

grpah = app.compile(checkpointer = checkpointer)