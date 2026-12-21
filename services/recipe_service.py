from llm.agent import build_agent

def create_recipe(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':user_msg}]})

    return res

def get_recipe(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages': [{'role':'user', 'content':user_msg}]})

    return res

def search_recipe(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages': [{'role':'user', 'content':user_msg}]})

    return res

def update_recipe(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':user_msg}]})

    return res

def delete_recipe(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':user_msg}]})
    return res