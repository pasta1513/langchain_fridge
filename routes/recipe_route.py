from fastapi import APIRouter, Query

from services import recipe_service # 출처를 정확하게 불러야함
from tool import recipe_tools

recipe_router = APIRouter(prefix='/recipe', tags=(['Recipe']))

@recipe_router.post('')
def create_recipe(req: str):
    res = recipe_service.create_recipe(user_msg=req)
    return (res['messages'][-1].content)

@recipe_router.get('/search')
def search_recipe(req: str = Query()):
    res = recipe_service.search_recipe(user_msg=req)
    return res['messages'][-1].content

@recipe_router.get('/{id}')
def get_recipe(id: int):
    return recipe_tools.get_recipe.invoke({'id':id})

@recipe_router.put('/update/{id}')
def update_recipe(req: str, id: int):
    res = recipe_service.update_recipe(f'id={id}인 레시피: {req}')
    return res['messages'][-1].content

@recipe_router.delete('/delete/{id}')
def delete_recipe(id: int):
    res = recipe_service.delete_recipe(f'id={id}인 레시피를 삭제하세요.')
    return res['messages'][-1].content