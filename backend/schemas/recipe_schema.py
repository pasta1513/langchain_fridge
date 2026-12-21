from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from schemas.ingredient_schema import IngredientName

class RecipeIngredientIn(BaseModel):
    name: IngredientName
    amount: Decimal | None = Field(default=None, ge=0, description="수량. '약간', '적당량'이면 null")
    unit: str | None = Field(default=None, max_length=20, description='g, ml, 개, 큰술 등')

class RecipeStepIn(BaseModel):
    step_no: int = Field(description='레시피 순서')
    content: str = Field(description='레시피 순서에 맞게 수행해야 하는 내용')

def _check_names(v):
    if v is not None:
        names = [i.name for i in v]
        if len(names) != len(set(names)):
            raise ValueError('재료 이름이 중복됨')
    return v

def _check_steps(v):
    if v is not None:
        nos = [s.step_no for s in v]
        if len(nos) != len(set(nos)):
            raise ValueError('step_no가 중복됨')
    return v

class RecipeCreate(BaseModel):
    name: str = Field(max_length=100, description='요리 이름')
    ingredients: list[RecipeIngredientIn] = Field(min_length=1)
    steps: list[RecipeStepIn] = Field(min_length=1, description='조리 순서대로 나열. step_no는 1부터 차례대로 붙인다.')

    @field_validator('ingredients')
    @classmethod
    def no_duplicate_names(cls, v):
        return _check_names(v)

    @field_validator('steps')
    @classmethod
    def no_duplicate_steps(cls, v):
        return _check_steps(v)

class RecipeIngredientRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    amount: Decimal | None
    unit: str | None

class RecipeStepRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    step_no: int
    content: str

class RecipeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    ingredients: list[RecipeIngredientRead]
    steps: list[RecipeStepRead]

class RecipeUpdate(BaseModel):
    id: int = Field(description='수정할 레시피 id')
    name: str | None = Field(default=None, max_length=100)
    ingredients: list[RecipeIngredientIn] | None = Field(default=None, min_length=1)
    steps: list[RecipeStepIn] | None = Field(default=None, min_length=1)

    @field_validator('ingredients')
    @classmethod
    def no_duplicate_names(cls, v):
        return _check_names(v)

    @field_validator('steps')
    @classmethod
    def no_duplicate_steps(cls, v):
        return _check_steps(v)