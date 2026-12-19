import json

from langchain_core.tools import tool
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import Optional

from db.recipe_model import Recipe, RecipeIngredient, RecipeStep
from schemas.recipe_schema import RecipeCreate, RecipeIngredientIn, RecipeStepIn, RecipeRead, RecipeUpdate
from db.connection import SessionLocal

@tool(args_schema=RecipeCreate)
def create_recipe(name: str,
                  ingredients: list[RecipeIngredientIn],
                  steps: list[RecipeStepIn]) -> str:
    '''
        레시피에 대한 정보를 구조화하여 한 번에 추출하여 저장한다.
        저장된 레시피에 대한 정보를 반환한다.

        Args:
            name: 요리명.
            ingredients: 요리에 필요한 재료.
            steps: 요리 순서.
    '''
    with SessionLocal() as db:
        recipe = Recipe(
            name=name,
            ingredients=[RecipeIngredient(**i.model_dump()) for i in ingredients],
            steps=[RecipeStep(**s.model_dump()) for s in steps],
        )
        db.add(recipe)
        try:
            db.commit()
        except IntegrityError as e:
            db.rollback()
            return f'레시피 저장 실패: {e.orig}. 문제를 확인하고 다시 호출하세요.'

        return f'레시피 저장 완료. (id={recipe.id}, name={recipe.name})'

@tool
def get_recipe(id: int) -> str:
    '''
        레시피 하나의 상세 내용(요리명, 재료, 조리 순서)을 반환한다.
        레시피 id를 모르면 먼저 search_recipe으로 찾는다.

        Args:
            id: 조회할 레시피의 id.
    '''
    with SessionLocal() as db:
        recipe = db.get(Recipe, id)
        if recipe is None:
            return f'id={id}인 레시피가 없습니다. search_recipe로 찾아보세요.'
        return RecipeRead.model_validate(recipe).model_dump_json()

@tool
def search_recipe(name: Optional[str] = None,
                  ingredients: Optional[list[str]] = None) -> str:
    '''
        조건에 맞는 레시피 목록(id, 요리명, 재료)을 반환한다.
        레시피 id를 모를 때 가장 먼저 사용한다. 상세 내용은 get_recipe으로 조회한다.
        모든 조건을 비우면 전체 레시피 목록을 반환한다.

        Args:
            name: 요리명. 일부만 일치해도 찾는다.
            ingredients: 재료명 목록. 이 중 하나라도 사용하는 레시피를 찾는다.
    '''
    stmt = select(Recipe).options(selectinload(Recipe.ingredients))
    if name:
        stmt = stmt.where(Recipe.name.contains(name))
    if ingredients:
        names = set(ingredients)
        matched = (select(RecipeIngredient.recipe_id)
                   .where(RecipeIngredient.name.in_(names)))
        stmt = stmt.where(Recipe.id.in_(matched))
    stmt = stmt.order_by(Recipe.name.asc())

    with SessionLocal() as db:
        rows = db.scalars(stmt).all()
    
        if not rows:
            return '조건에 맞는 레시피가 없습니다.'
    
        recipes = [{'id':r.id, 'name':r.name,
                    'ingredients':[i.name for i in r.ingredients]} for r in rows]
        return json.dumps(recipes, ensure_ascii=False)

@tool(args_schema=RecipeUpdate)
def update_recipe(id: int,
                  name: Optional[str] = None,
                  ingredients: Optional[list[RecipeIngredientIn]] = None,
                  steps: Optional[list[RecipeStepIn]] = None) -> str:
    '''
        레시피의 요리명, 재료, 조리 순서를 수정한다.
        바꿀 항목만 넣는다. 재료와 조리 순서는 넣은 목록으로 통째로 교체되므로,
        get_recipe로 기존 내용을 먼저 조회한 뒤 수정된 전체 목록을 넣는다.

        Args:
            id: 수정할 레시피의 id.
            name: 요리명.
            ingredients: 요리에 사용되는 재료 목록.
            steps: 레시피 단계마다의 행동.
    '''
    updates = {
        'name': name,
        'ingredients': ingredients,
        'steps': steps
    }
    updates = {k: v for k, v in updates.items() if v is not None}
    if not updates:
        return '변경 사항이 없습니다. 바꿀 항목을 하나 이상 넣어주세요.'

    normalize = {   # 데이터 비교용 함수
        'name': lambda x:x,
        'ingredients': lambda xs: {(i.name, i.amount, i.unit) for i in xs},
        'steps': lambda xs: sorted((s.step_no, s.content) for s in xs)
    }
    to_orm = {      # ORM 객체 생성 함수
        'ingredients': lambda xs: [RecipeIngredient(name=i.name, amount=i.amount, unit=i.unit)
                                   for i in xs],
        'steps': lambda xs: [RecipeStep(step_no=s.step_no, content=s.content) for s in xs]
    }

    with SessionLocal() as db:
        recipe = db.get(Recipe, id)
        if recipe is None:
            return f'id={id}인 레시피가 없습니다. search_recipe로 찾아보세요.'

        try:
            changes, unchanged = [], []
            for k, v in updates.items():
                origin_value = getattr(recipe, k)
                if normalize[k](origin_value) == normalize[k](v):
                    unchanged.append(k)
                    continue
                if k in to_orm:
                    origin_value.clear()
                    db.flush()
                    origin_value.extend(to_orm[k](v))
                else:
                    setattr(recipe, k, v)
                changes.append(k)

            if not changes:
                return (f'id={recipe.id}인 레시피에서 변경된 내용이 없습니다.'
                        f'\n기존 값과 모두 동일: {', '.join(unchanged)}')
            db.commit()
        except IntegrityError as e:
            db.rollback()
            return f'레시피 수정 실패: {e.orig}. 재료명이나 step_no 중복을 확인하고 다시 호출하세요.'
        
    result = f'id={id} 레시피의 [{', '.join(changes)}]에 해당하는 값들이 수정되었습니다.'
    if unchanged:
        result += f'\nid={id} 레시피의 [{', '.join(unchanged)}]에 해당하는 값들은 수정되지 않았습니다.'
    return result

@tool
def delete_recipe(id: int) -> str:
    '''
        레시피 하나를 삭제한다. 되돌릴 수 없으므로 삭제할 레시피의 이름을 먼저 확인한다.

        Args:
            id: 삭제할 레시피의 id.
    '''
    with SessionLocal() as db:
        recipe = db.get(Recipe, id)
        if recipe is None:
            return f'id={id}인 레시피가 없습니다. search_recipe로 찾아보세요.'
        db.delete(recipe)
        db.commit()
        
    return f'id={id}인 레시피를 삭제했습니다.'