from langchain_core.tools import tool


# @tool: 함수를 LLM 에이전트가 호출할 수 있는 도구로 등록 (docstring·인자가 도구 설명이 됨)
@tool
def add_ingre():  # 냉장고에 재료 등록
    pass


@tool
def search_ingre():  # 보관 중인 재료 조회
    pass


@tool
def update_ingre():  # 재료 정보·상태 수정
    pass


@tool
def delete_ingre():  # 재료 삭제
    pass
