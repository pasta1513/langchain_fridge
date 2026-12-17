from datetime import date
from typing import Optional
from langchain_core.tools import tool

from schemas.ingredient_schema import IngredientType, IngredientStatus

@tool
def create_ingre(name: str,
                 type: IngredientType,
                 purchase_date: date,
                 shelf_life_days: Optional[int] = None,
                 expiry_date: Optional[date] = None,
                 amount: float = 1.0) -> int:
    # Ingredient(**data.model_dump(exclude={'shelf_life_days'})) 이렇게 해야 shelf_life_days 없이 매칭 가능
    '''
        재료에 대한 정보를 구조화하여 한 번에 추출하여 저장한다.
        저장된 재료 id를 반환한다.

        Args:
            name: 수량·수식어·브랜드를 뺀 기본 재료명. 예: '햇양파 2개'→'양파', 'CJ 두부'→'두부'.
            type: 재료 분류.
            purchase_date: 구매일.
            shelf_life_days: 구매일 기준 평균 보관 가능 일수. expiry_date가 없을 때 재료의 일반적인 보관 기간으로 추정한다.
            expiry_date: 사용자가 소비 기한 날짜를 직접 말한 경우에만 넣는다(YYYY-MM-DD).
            amount: 재료의 양. 언급이 없으면 1.
    '''
    pass

@tool
def get_ingre(ingre_id: int) -> dict:
    '''
        재료 하나의 상세 내용(타입, 구매일, 소비 기한(YYYY-MM-DD), 양, 상태)을 반환한다.
        재료 id를 모르면 먼저 search_ingre으로 찾는다.

        Args:
            ingre_id: 조회할 재료의 id.
    '''

@tool
def search_ingre(name: Optional[str] = None,
                 type: Optional[IngredientType] = None,
                 expires_within_days: Optional[int] = None,
                 status: Optional[IngredientStatus] = None) -> list[dict]:
    '''
        조건에 맞는 재료 목록(재료명, 타입, 소비 기한, 상태)을 반환한다.
        재료 id를 모를 때 가장 먼저 사용한다. 상세 내용은 get_ingre으로 조회한다.
        모든 조건을 비우면 전체 재료 목록을 반환한다.

        Args:
            name: 재료명. 일부만 일치해도 찾는다.
            type: 재료 분류.
            expires_within_days: 오늘부터 N일 안에 소비 기한이 끝나는 재료만 찾는다. 이미 기한이 지난 재료도 포함한다.
            status: stored(보관 중), consumed(다 먹음), discarded(버림). 비우면 전체.
    '''

@tool
def update_ingre(ingre_id: int,
                 amount: Optional[float] = None,
                 status: Optional[IngredientStatus] = None) -> dict:
    '''
        재료의 기본 정보(남은 양, 상태)를 수정한다.
        바꿀 항목만 값을 넣고 나머지는 비워 둔다.

        Args:
            ingre_id: 수정할 재료의 id.
            amount: 보유하고 있는 재료의 양.
            status: 재료 상태. 다 먹었으면 consumed, 버렸으면 discarded.
    '''
    pass

@tool
def delete_ingre(ingre_id: int) -> int:
    '''
        재료 하나를 삭제한다. 되돌릴 수 없으므로 삭제할 재료의 이름을 먼저 확인한다.
        잘못 등록한 재료를 지울 때만 사용한다.
        다 먹었거나 버린 재료는 update_ingre로 status를 바꾼다.

        Args:
            ingre_id: 삭제할 재료의 id.
    '''