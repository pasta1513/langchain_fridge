from langchain_core.tools import tool

from schemas.recipe_schema import RecipeCreate, RecipeIngredientRead, RecipeStepRead, RecipeIngredientIn, RecipeStepIn, RecipeRead
from db.connection import SessionLocal
from db.recipe_model import Recipe, RecipeIngredient, RecipeStep
from sqlalchemy.exc import IntegrityError

from sqlalchemy import select
import json

@tool(args_schema=RecipeCreate)
def create_recipe(name: str, ingredients: list[RecipeIngredientIn], steps: list[RecipeStepIn]) :
    '''
        레시피에 대한 정보를 구조화하여 한 번에 추출하여 저장한다.
        저장된 레시피 id를 반환한다.
    '''
    
    with SessionLocal() as db:
        try:
            recipe = Recipe(name=name)
            db.add(recipe)
            db.flush() # recipe.id를 가져오기 위해 flush

            db.add_all([RecipeIngredient(recipe_id=recipe.id, name=ingre.name, amount=ingre.amount, unit=ingre.unit)
                        for ingre in ingredients])
            db.add_all([RecipeStep(recipe_id=recipe.id, step_no=s.step_no, content=s.content) for s in steps])
            db.commint()
            result = f'레시피 저장 완료. id={recipe.id}'
        except IntegrityError as e:
            db.rollback()
            print(f'레시피 저장 실패: {e.orig}')

    return result

@tool
def get_recipe(id: int):
    '''
        레시피 하나의 상세 내용(이름, 재료, 조리 순서)을 반환한다.
        id를 모르면 먼저 search_recipe으로 찾는다.

        Args:
            id: 조회할 레시피의 id.
    '''
    with SessionLocal() as db:
        recipe = db.get(Recipe, id)
        if recipe is None:
            return f'id={id}인 레시피가 없습니다. search_recipe로 찾아보세요.'

        result = RecipeRead(id=recipe.id, name=recipe.name, ingredients=recipe.ingredients, steps=recipe.steps)
    return result.model_dump_json()

@tool(parse_docstring=True) # 전체 조회
def search_recipe(name: str | None = None, ingredient: str | None = None):
    '''
        레시피의 이름과 재료를 기준으로 검색하여 레시피 목록을 반환한다.
        레시피 이름과 재료를 모두 입력하면 둘 다 만족하는 레시피만 반환한다.
        모든 조건을 입력하지 않으면 전체 레시피 목록을 반환한다.
        
        Args:
            name: 레시피명. 일부만 일치해도 찾는다.
            ingredient: 재료명. 일부만 일치해도 찾는다.
    '''
    stmt = select(Recipe.id, Recipe.name)
    if name:
        stmt = stmt.where(Recipe.name.contains(name))
    if ingredient:
        stmt = stmt.join(RecipeIngredient).where(RecipeIngredient.name.contains(ingredient))
        stmt = stmt.distinct() # join으로 인해 중복된 레시피가 나올 수 있으므로 distinct로 중복 제거한다
        # join: Recipe 테이블엔 재료 이름 칸이 없어서 RecipeIngredient 테이블을 옆에 붙임
        #       → 김치찌개|김치, 김치찌개|두부 ... 이렇게 재료 수만큼 줄이 생김
        # where: 그중 재료 이름에 ingredient가 들어간 줄만 남김

    with SessionLocal() as db:
        rows = db.execute(stmt).all()

    if not rows:
        return '조건에 맞는 레시피가 없습니다.'

    recipes = [{'id': r.id, 'name': r.name} for r in rows]
    return json.dumps(recipes, ensure_ascii=False, default=str)

@tool
def update_recipe(id: int, ingredients: list[RecipeIngredientIn] | None = None, steps: list[RecipeStepIn] | None = None):
    '''
        레시피의 재료 목록이나 조리 순서를 수정한다.
        넣은 목록이 기존 목록을 통째로 대체한다. 일부만 고치는 기능은 없다.

        반드시 먼저 get_recipe로 현재 재료와 조리 순서를 확인한 뒤,
        고친 결과를 반영한 "전체 목록"을 넣는다.
        목록에서 빠진 재료나 단계는 삭제된다.

        바꾸지 않을 항목은 비워 둔다(None).
        재료만 바꾸면 steps는 비워 두고, 조리 순서만 바꾸면 ingredients는 비워 둔다.

        예시) 현재 재료가 [김치 200g, 돼지고기 150g, 두부 1모]일 때
            "돼지고기를 200g으로 바꿔줘"
            → ingredients=[김치 200g, 돼지고기 200g, 두부 1모]  (O)
            → ingredients=[돼지고기 200g]                      (X, 김치와 두부가 삭제됨)

        Args:
            id: 수정할 레시피의 id. 모르면 search_recipe로 먼저 찾는다.
            ingredients: 수정 후의 전체 재료 목록.
                바꾸지 않는 재료도 모두 포함한다. 재료를 빼려면 목록에서 제외한다.
            steps: 수정 후의 전체 조리 순서.
                step_no는 1부터 빈 번호 없이 차례대로 다시 매긴다.
                중간에 단계를 끼우거나 뺐다면 뒤 단계 번호도 모두 고친다.
    '''

    with SessionLocal() as db:
        recipe = db.get(Recipe, id)
        if recipe is None:
            return f'id={id}인 레시피가 없습니다. search_recipe로 찾아보세요.'

        changes = []

        if ingredients is not None:
            recipe.ingredients = []   # 1) 기존 재료 비우기
            db.flush()                # 2) 기존 줄 실제로 삭제 (중복 에러 방지)
            recipe.ingredients = [    # 3) pydantic → DB 모델로 바꿔서 넣기
                RecipeIngredient(name=i.name, amount=i.amount, unit=i.unit)
                for i in ingredients
            ]
            changes.append('ingredients')

        if steps is not None:
            recipe.steps = []
            db.flush()
            recipe.steps = [
                RecipeStep(step_no=s.step_no, content=s.content)
                for s in steps
            ]
            changes.append('steps')

        if not changes:
            return '변경 사항 없습니다. 바꿀 값을 하나 이상 넣어주세요.'

        db.commit()

    return f'id={id} 레시피의 [{", ".join(changes)}]이(가) 수정되었습니다.'

    # 재료 update: amount, status 같은 "단순 값"(숫자, 글자)이라 setattr로 바로 넣어도 됐음
    # 레시피 update: ingredients, steps는 "다른 테이블의 줄 목록"(relationship)
    #   → DB 모델 객체(RecipeIngredient, RecipeStep)만 넣을 수 있음
    #   → LLM이 준 건 pydantic 객체(RecipeIngredientIn, RecipeStepIn)라서 그대로 넣으면 에러
    #   → 하나씩 RecipeIngredient(name=..., amount=..., unit=...)로 옮겨 담아서 넣어야 함

    # 테이블에 (recipe_id, step_no), (recipe_id, name) 중복 금지 조건이 있음
    # SQLAlchemy는 저장할 때 "새 줄 INSERT"를 "옛날 줄 DELETE"보다 먼저 함
    #   → 잠깐 동안 1번 단계가 두 개 → 중복 에러
    # 그래서: [] 로 비우기 → flush()로 DELETE 먼저 실행 → 그다음 새 리스트 넣기

    # 단순 값 수정(재료) → setattr로 바로 교체
    # 리스트(relationship) 수정(레시피) → 비우기 → flush → DB 모델로 바꿔서 통째로 넣기

@tool
def  delete_recipe(id: int):
    '''
        레시피를 삭제한다.
        되돌릴 수 없으므로 이름을 먼저 확인한다.

        Args:
            id: 삭제할 레시피의 id.
    '''
    with SessionLocal() as db:
        recipe = db.get(Recipe, id)
        if not recipe:
            return f'id={id}인 레시피가 없습니다. search_recipe로 찾아보세요.'
        db.delete(recipe)
        db.commit()
    return f'id={id}인 레시피를 삭제했습니다.'