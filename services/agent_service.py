from llm.agent import build_agent

def run_agent(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':user_msg}]})

    return res['messages'][-1].content