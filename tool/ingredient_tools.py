import json

from datetime import date, timedelta
from typing import Optional
from decimal import Decimal
from sqlalchemy import select

from langchain_core.tools import tool

from db.ingredient_model import IngredientType, IngredientStatus, Ingredient
from schemas.ingredient_schema import IngredientCreate, IngredientUpdate, IngredientRead
from db.connection import SessionLocal

@tool(args_schema=IngredientCreate)
def create_ingre(name: str,
                 type: IngredientType,
                 purchase_date: date,
                 shelf_life_days: int,
                 expiry_date: date,
                 amount: Decimal = Decimal('1')) -> int:
    '''
        재료에 대한 정보를 구조화하여 한 번에 추출하여 저장한다.
        저장된 재료 id를 반환한다.

        Args:
            name: 수량·수식어·브랜드를 뺀 기본 재료명. 예: '햇양파 2개'→'양파', 'CJ 두부'→'두부'.
            type: 재료 분류.
            purchase_date: 구매일.
            shelf_life_days: 구매일 기준 평균 보관 가능 일수. expiry_date가 없을 때 재료의 일반적인 보관 기간으로 추정한다.
            expiry_date: 사용자가 소비 기한 날짜를 말하지 않은 경우에는 구매일에 보관일수를 더해서 계산하여 넣는다(YYYY-MM-DD).
            amount: 재료의 양. 언급이 없으면 1.
    '''
    # 받은 값들로 Ingredient(db에 맞는) 객체를 생성, db에 추가(add), 커밋
    with SessionLocal() as db:
        ingredient = Ingredient(name=name, type=type, purchase_date=purchase_date,
                                expiry_date=expiry_date, amount=amount)
        db.add(ingredient)
        db.commit()
        print(f'재료 저장 완료: id={ingredient.id}, name={ingredient.name}')

        return ingredient.id

@tool
def get_ingre(id: int) -> str:
    '''
        재료 하나의 상세 내용(타입, 구매일, 소비 기한(YYYY-MM-DD), 양, 상태)을 반환한다.
        재료 id를 모르면 먼저 search_ingre으로 찾는다.

        Args:
            id: 조회할 재료의 id.
    '''
    # db.get으로 객체 가져옴 -> None이면 없다고 하기, 있으면 IngredientRead에 맞게 변환 후 반환
    with SessionLocal() as db:
        ingre = db.get(Ingredient, id)
        if ingre is None:
            return f'id={id}인 재료가 없습니다. search_ingre로 찾아보세요.'

        result = IngredientRead(id=ingre.id, name=ingre.name, type=ingre.type,
                                purchase_date=ingre.purchase_date, amount=ingre.amount,
                                expiry_date=ingre.expiry_date, status=ingre.status)
    return result.model_dump_json()

@tool(parse_docstring=True) # 전체 조회
def search_ingre(name: Optional[str] = None,
                 type: Optional[IngredientType] = None,
                 expires_within_days: Optional[int] = None,
                 status: Optional[IngredientStatus] = IngredientStatus.STORED) -> str:
    '''
        조건에 맞는 재료 목록(id, 재료명, 타입, 소비 기한, 상태)을 반환한다.
        재료 id를 모를 때 가장 먼저 사용한다. 상세 내용은 get_ingre으로 조회한다.
        모든 조건을 비우면 보관 중인 전체 재료 목록을 반환한다.

        Args:
            name: 재료명. 일부만 일치해도 찾는다.
            type: 재료 분류.
            expires_within_days: 오늘부터 N일 안에 소비 기한이 끝나는 재료만 찾는다. 이미 기한이 지난 재료도 포함한다.
            status: stored(보관 중), consumed(다 먹음), discarded(버림). 비우면 보관 중.
    '''
    stmt = select(Ingredient.id, Ingredient.name, Ingredient.type,
                  Ingredient.expiry_date, Ingredient.status)
    if name:
        stmt = stmt.where(Ingredient.name.contains(name))
    if type:
        stmt = stmt.where(Ingredient.type == type)
    if expires_within_days is not None:
        limit_date = date.today() + timedelta(days=expires_within_days) #날짜 계산은 파이썬이 한 다음에 sql로 넘김
        stmt = stmt.where(Ingredient.expiry_date <= limit_date)
    if status:
        stmt = stmt.where(Ingredient.status == status)

    stmt = stmt.order_by(Ingredient.name.asc())
        
    with SessionLocal() as db:
        rows = db.execute(stmt).all()

    if not rows:
        return '조건에 맞는 재료가 없습니다.'

    ingres = [{'id':r.id, 'name':r.name, 'type':r.type,
               'expiry_date':r.expiry_date, 'status':r.status}
              for r in rows]
    return json.dumps(ingres, ensure_ascii=False, default=str)

@tool(args_schema=IngredientUpdate)
def update_ingre(id: int,   
                 amount: Optional[Decimal] = None,
                 status: Optional[IngredientStatus] = None) -> str:
    '''
        재료의 기본 정보(남은 양, 상태)를 수정한다.
        바꿀 항목만 값을 넣고 나머지는 비워 둔다.

        Args:
            id: 수정할 재료의 id.
            amount: 보유하고 있는 재료의 양.
            status: 재료 상태. 다 먹었으면 consumed, 버렸으면 discarded.
    '''
    updates = {
        'amount': amount,
        'status': status
    }
    updates = {k: v for k, v in updates.items() if v is not None}
    if not updates:
        return '변경 사항이 없습니다. 바꿀 하나 이상 넣어주세요.'

    with SessionLocal() as db:
        ingre = db.get(Ingredient, id)
        if ingre is None:
            return f'id={id}인 재료가 없습니다. search_ingre로 찾아보세요.'

        changes, unchanged = [], []
        for k, v in updates.items():
            origin_value = getattr(ingre, k)
            if origin_value == v:
                unchanged.append(k)
                continue
            setattr(ingre, k, v)
            changes.append(k)

        if not changes:
            return (f'id={ingre.id}인 재료에서 변경된 내용이 없습니다.'
                    f'\n기존 값과 모두 동일: {', '.join(unchanged)}')
        db.commit()

    result = f'id={id} 재료의 [{', '.join(changes)}]에 해당하는 값들이 수정되었습니다.'
    if unchanged:
        result += f'\nid={id} 재료의 [{', '.join(unchanged)}]에 해당하는 값들은 수정되지 않았습니다.'
    return result

@tool
def delete_ingre(id: int) -> str:
    '''
        재료 하나를 삭제한다. 되돌릴 수 없으므로 삭제할 재료의 이름을 먼저 확인한다.
        잘못 등록한 재료를 지울 때만 사용한다.
        다 먹었거나 버린 재료는 update_ingre로 status를 바꾼다.

        Args:
            id: 삭제할 재료의 id.
    '''
    with SessionLocal() as db:
        ingre = db.get(Ingredient, id)
        if ingre is None:
            return f'id={id}인 재료가 없습니다. search_ingre로 찾아보세요.'
        db.delete(ingre)
        db.commit()
        
    return f'id={id}인 재료를 삭제했습니다.'