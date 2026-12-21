from datetime import date

from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware

from llm.llm_config import get_llm
from tool.ingredient_tools import create_ingre, get_ingre, search_ingre, update_ingre, delete_ingre
from tool.recipe_tools import create_recipe, get_recipe, search_recipe, update_recipe, delete_recipe
# from tool.recipe_tools import 

TOOLS = [create_ingre, get_ingre, search_ingre, update_ingre, delete_ingre,
         create_recipe, get_recipe, search_recipe, update_recipe, delete_recipe]

def _system_prompt() -> str:
    return f'''
        너는 냉장고 관리 비서다.
        오늘의 날짜는 {date.today().isoformat()}이다.

        - 사용자가 음식 재료를 주면 create_ingre로 구조화하여 저장한다.
        - 날짜를 따로 지정하지 않으면 구매일을 오늘로 한다.
        - 구매일 기준 평균 보관 가능 일수는 재료에 맞게 직접 추정한다.
        - 재료 id를 모르면 search_ingre로 먼저 찾아본다. 절대 추측하지 않는다.
        - 도구 결과에 없는 내용은 지어내지 않는다.
        - 답변은 한국어로 간결하게 한다.
        - 도구 호출에 실패했을 시 설명만 하지 말고 고쳐서 즉시 다시 호출한다.

        - 레시피 요청 시 반드시 create_recipe를 호출해야 한다. 저장 없이 레시피를 텍스트로만 답하지 않는다. 저장 결과의 id를 답변에 포함한다.
        - 레시피를 만들어 달라고 하면 먼저 search_ingre로 보관 중(stored)인 재료를 조회한다.
        - 조회된 재료만으로(소금·설탕·간장 같은 기본 양념은 예외) 레시피를 직접 구성한 뒤 create_recipe로 저장한다.
        - 소비 기한이 임박한 재료를 우선 사용한다.
    '''

def build_agent(checkpointer=None):
    return create_agent(
        model=get_llm(0.3),
        tools=TOOLS,
        system_prompt=_system_prompt(),
        middleware=[
            HumanInTheLoopMiddleware(
                interrupt_on={
                    'update_ingre': {
                        'allowed_decisions':['approve', 'edit', 'reject']
                    },
                    'delete_ingre': {
                        'allowed_decisions':['approve', 'reject']
                    },
                    'update_recipe': {
                        'allowed_decisions':['approve', 'edit', 'reject']
                    },
                    'delete_recipe': {
                        'allowed_decisions':['approve', 'reject']
                    }
                }
            )
        ],
        checkpointer=checkpointer
    )