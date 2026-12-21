from fastapi import APIRouter, Query

from services import ingredient_service
from tool import ingredient_tools

ingre_router = APIRouter(prefix='/ingre', tags=['Ingredient'])

# service.create_ingre(user_msg)['messages'][-1].content
@ingre_router.post('')
def create_ingre(req: str):
    res = ingredient_service.create_ingre(user_msg=req)
    return res['messages'][-1].content

@ingre_router.get('{id}')
def get_ingre(id: int):
    return ingredient_tools.get_ingre.invoke({'id': id})

@ingre_router.get('/search')
def search_ingre(req: str = Query(..., min_length=1, description='검색어')):
    res = ingredient_service.search_ingre(user_msg=req)
    return res['messages'][-1].content

@ingre_router.put('/update/{id}')
def update_ingre(req: str, id: int):
    return ingredient_service.update_ingre(f'id={id}인 재료: {req}')

@ingre_router.delete('/delete/{id}')
def delete_ingre(req: str, id: int):
    return ingredient_service.delete_ingre(f'id={id}')