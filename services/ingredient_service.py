from llm.agent import build_agent

def create_ingre(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':user_msg}]})

    return res

def get_ingre(id: int):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':f'id={id} 재료 정보 알려줘'}]})
    return res

def search_ingre(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke({'messages':[{'role':'user', 'content':user_msg}]})

    return res

if __name__ == '__main__':
    # res = create_ingre('돼지고기 한 근')
    # for m in res['messages']:
    #     print(f'{type(m).__name__}: {m.content}')
    # res = get_ingre(6)
    # for m in res['messages']:
    #     print(f'{type(m).__name__}: {m.content}')
    res = search_ingre('사용 가능한 야채')
    for m in res['messages']:
        print(f'{type(m).__name__}: {m.content}')