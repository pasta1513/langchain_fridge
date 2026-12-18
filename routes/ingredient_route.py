from fastapi import APIRouter, Query

from services import ingredient_service
from schemas.ingredient_schema import IngredientCreate

ingre_router = APIRouter(prefix='/ingre', tags=['Ingredient'])


@ingre_router.post('')
def create_ingre(req: str):
    res = ingredient_service.create_ingre(user_msg=req)
    return res['messages'][-1].content


@ingre_router.get('{id}')
def get_ingre(req: int):
    res = ingredient_service.get_ingre(id=req)
    return res['messages'][-1].content


@ingre_router.get('/search')
def search_ingre(req: str = Query(..., min_length=1, description="검색어")):
    res = ingredient_service.search_ingre(user_msg=req)
    return res['messages'][-1].content
