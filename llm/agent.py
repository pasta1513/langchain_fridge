from langchain.agents import create_agent
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain.agents.middleware import HumanInTheLoopMiddleware

from llm_config import get_llm
# from tool.ingredient_tools import 
# from tool.recipe_tools import 

TOOLS = [

]

llm = get_llm()
agent = create_agent(
    model=llm,
    tools=TOOLS,
    middleware=HumanInTheLoopMiddleware(

    )
)