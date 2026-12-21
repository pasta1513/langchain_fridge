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

class RecipeCreate(BaseModel):
    name: str = Field(max_length=100, description='요리 이름')
    ingredients: list[RecipeIngredientIn] = Field(min_length=1)
    steps: list[str] = Field(min_length=1, description='조리 순서대로 나열. 번호는 붙이지 말 것')

    @field_validator('ingredients')
    @classmethod
    def no_duplicate_names(cls, v: list[RecipeIngredientIn]):
        names = [i.name for i in v]
        if len(names) != len(set(names)):
            raise ValueError('재료 이름이 중복됨')
        return v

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