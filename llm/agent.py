from datetime import date

from langchain.agents import create_agent
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langgraph.checkpoint.memory import InMemorySaver

from llm.llm_config import get_llm
# from tool.ingredient_tools import 
# from tool.recipe_tools import 

TOOLS = [

]

SYSTEM_PROMPT = f'''
    오늘의 날짜는 {date.today().isoformat()}이다.
'''

llm = get_llm()
agent = create_agent(
    model=llm,
    tools=TOOLS,
    middleware=[
        HumanInTheLoopMiddleware(

        )
    ],
    checkpointer=InMemorySaver()
)