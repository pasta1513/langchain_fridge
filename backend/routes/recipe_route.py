import json

from services import agent_service
from fastapi import APIRouter, Query, HTTPException

from services import recipe_service
from tool import recipe_tools

recipe_router = APIRouter(prefix='/recipe', tags=['Recipe'])

@recipe_router.post('')
def create_recipe(req: str):
    # res = recipe_service.create_recipe(user_msg=req)
    # return res['messages'][-1].content
    return agent_service.run_agent(req)

@recipe_router.get('/search')
def search_recipe(req: str = Query(..., min_length=1, description='검색어')):
    # res = recipe_service.search_recipe(user_msg=req)
    # return res['messages'][-1].content
    return agent_service.run_agent(req)

@recipe_router.get('/{id}')
def get_recipe(id: int):
    res = recipe_tools.get_recipe.invoke({'id': id})
    # return res['messages'][-1].content
    try:
        return json.loads(res)
    except json.JSONDecodeError:
        raise HTTPException(status_code=404, detail=res)

@recipe_router.put('/update/{id}')
def update_recipe(id: int, req: str):
    # res = recipe_service.update_recipe(f'id={id}인 레시피: {req}')
    # return res['messages'][-1].content
    return agent_service.run_agent(f'id={id}인 레시피: {req}')

@recipe_router.delete('/delete/{id}')
def delete_recipe(id: int):
    # res = recipe_tools.delete_recipe.invoke({'id':id})
    # return res['messages'][-1].content
    # return recipe_tools.delete_recipe.invoke({'id': id})
    return agent_service.run_agent(f'id={id}인 레시피를 삭제해줘')