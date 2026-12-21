from llm.agent import build_agent
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import Command

agent = build_agent(InMemorySaver())
CONFIG = {'configurable': {'thread_id': 'fridge'}}


def _result(res):
    if "__interrupt__" in res:
        actions = res['__interrupt__'][0].value['action_requests']
        return {'status': 'pending',
                'actions': [{'name': a['name'], 'args': a['args']} for a in actions]
                }
    return {'status': 'done', 'messages': res['messages'][-1].content}


def run_agent(user_msg: str):
    # agent = build_agent(None)
    res = agent.invoke(
        {'messages': [{'role': 'user', 'content': user_msg}]}, CONFIG)

    return _result(res)


def resume_agent(decision: str, args: dict | None = None, message: str | None = None):
    state = agent.get_state(CONFIG)
    if not state.interrupts:
        return {'status': 'error', 'messages': '승인 대기 중인 작업이 없습니다.'}
    actions = state.interrupts[0].value['action_requests']
    if decision == 'edit':
        if len(actions) != 1:
            return {'status': 'error', 'messages': '여러 작업이 대기 중일 땐 edit 불가. approve / reject만 가능'}

        a = actions[0]
        d = {'type': 'edit',
             'edited_action': {'name': a['name'], 'args': {**a['args'], **(args or {})}}}

    else:
        d = {'type': decision}
        if decision == 'reject' and message:
            d['message'] = message
    res = agent.invoke(
        Command(resume={'decisions': [d] * len(actions)}), CONFIG)
    return _result(res)
