from langchain_core.prompts import ChatPromptTemplate
from langchain.agents import create_agent
from langchain_core.output_parsers import StrOutputParser
from langchain.agents.middleware import HumanInTheLoopMiddleware

from langgraph.checkpoint.memory import InMemorySaver

from llm.llm_config import get_llm
from datetime import date

llm = get_llm()

SYSTEM_PROMPT = f'''
    오늘의 날짜는 {date.today().isoformat()}이다.
'''

TOOLS = [

]

agent = create_agent(
    model=llm,
    tools=TOOLS,
    system_prompt=SYSTEM_PROMPT,
    # 도구 실행 전에 사람에게 승인을 받도록 중간에 끼워 넣는 장치
    middleware=[
        HumanInTheLoopMiddleware(

        )
    ], checkpointer=InMemorySaver()
)
