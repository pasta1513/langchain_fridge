from langchain_core.prompts import ChatPromptTemplate
from langchain.agents import create_agent
from langchain_core.output_parsers import StrOutputParser

from llm_config import get_llm

llm = get_llm()  # 공통 설정으로 Bedrock LLM 생성

# LLM에 도구를 붙여 스스로 판단·호출하게 하는 에이전트 (tools·프롬프트 연결 예정)
agent = create_agent(
    model=llm,
)


# 에이전트 역할·규칙을 정의할 프롬프트 템플릿 (메시지 작성 예정)
PROMPT = ChatPromptTemplate([

])
