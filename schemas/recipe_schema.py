from pydantic import BaseModel, ConfigDict, Field
from db.recipe_model import Recipe


# 레시피 생성 시 받는 입력값
class RecipeCreate(BaseModel):
    name: str


class RecipeRead(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)  # ORM 객체(Recipe)에서 바로 변환 가능하게 함


# 레시피 조리 단계 추가 시 받는 입력값
class RecipeStepCreate(BaseModel):
    recipe_id: int
    step_no: int
    content: str


class RecipeStepRead(BaseModel):
    recipe_id: int
    step_no: int
    content: str
    model_config = ConfigDict(from_attributes=True)  # ORM 객체(RecipeStep)에서 바로 변환 가능하게 함


# 레시피에 필요한 재료·분량 추가 시 받는 입력값
class RecipeIngredientCreate(BaseModel):
    recipe_id: int
    ingredient_id: int
    amount: float
    unit: str


class RecipeIngredientRead(BaseModel):
    recipe_id: int
    ingredient_id: int
    amount: float
    unit: str
    model_config = ConfigDict(from_attributes=True)  # ORM 객체(RecipeIngredient)에서 바로 변환 가능하게 함
