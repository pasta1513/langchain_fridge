from langgraph.checkpoint.memory import InMemorySaver
from llm.agent import build_agent

# agent는 한 번만 만들어 재사용 (매 호출마다 만들면 대화 기억도 매번 초기화됨)


def create_ingre(user_msg: str):
    agent = build_agent(None)
    # checkpointer를 쓰면 대화 구분용 thread_id가 꼭 필요함
    # config = {'configurable': {'thread_id': thread_id}}
    res = agent.invoke(
        {'messages': [{'role': 'user', 'content': user_msg}]},
        # config=config,
    )
    return res


def get_ingre(id: int):
    agent = build_agent(None)
    res = agent.invoke(
        {'messages': [{'role': 'user', 'content': f"재료ID: {id}인 정보 알려줘"}]
         })
    return res


def search_ingre(user_msg: str):
    agent = build_agent(None)
    res = agent.invoke(
        {'messages': [{'role': 'user', 'content': user_msg}]
         })
    return res


if __name__ == "__main__":
    # res = get_ingre(6)
    # print(res)
    # for m in res['messages']:
    #     print(f'{type(__name__)}: {m.content}')
    res = search_ingre('사용 가능한 아채')
    for m in res['messages']:
        print(f'{type(__name__)}: {m.content}')
