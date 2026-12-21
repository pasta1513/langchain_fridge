import json

from services import ingredient_service
from fastapi import APIRouter, Query, HTTPException

from services import agent_service
from tool import ingredient_tools

ingre_router = APIRouter(prefix='/ingre', tags=['Ingredient'])

# service.create_ingre(user_msg)['messages'][-1].content
@ingre_router.post('')
def create_ingre(req: str):
    # res = ingredient_service.create_ingre(user_msg=req)
    # return res['messages'][-1].content
    return agent_service.run_agent(req)

@ingre_router.get('/search')
def search_ingre(req: str = Query(..., min_length=1, description='검색어')):
    # res = ingredient_service.search_ingre(user_msg=req)
    # return res['messages'][-1].content
    return agent_service.run_agent(req)

@ingre_router.get('/{id}')
def get_ingre(id: int):
    res = ingredient_tools.get_ingre.invoke({'id': id})
    # return res['messages'][-1].content
    try:
        return json.loads(res)
    except json.JSONDecodeError:
        raise HTTPException(status_code=404, detail=res)

@ingre_router.put('/update/{id}')
def update_ingre(id: int, req: str):
    # res = ingredient_service.update_ingre(f'id={id}인 재료: {req}')
    # return res['messages'][-1].content
    return agent_service.run_agent(f'id={id}인 재료: {req}')

@ingre_router.delete('/delete/{id}')
def delete_ingre(id: int):
    # res = ingredient_tools.delete_ingre.invoke({'id': id})
    # return res['messages'][-1].content
    # return ingredient_tools.delete_ingre.invoke({'id': id})
    return agent_service.run_agent(f'id={id}인 재료를 삭제해줘')