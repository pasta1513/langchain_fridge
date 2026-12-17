from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from schemas.ingredient_schema import IngredientName


# 레시피에 들어가는 재료 하나의 입력값 (이름·수량·단위)
class RecipeIngredientIn(BaseModel):
    name: IngredientName
    amount: Decimal | None = Field(
        default=None, ge=0, description="수량. '약간', '적당량'이면 null")
    unit: str | None = Field(default=None, max_length=20,
                             description="g, ml, 개, 큰술 등")


# 레시피 생성 시 받는 입력값
class RecipeCreate(BaseModel):
    name: str = Field(max_length=100, description="요리 이름")
    ingredients: list[RecipeIngredientIn] = Field(min_length=1)
    steps: list[str] = Field(
        min_length=1, description="조리 순서대로 나열. 번호는 붙이지 말 것")

    # 같은 재료가 두 번 들어오면 에러를 내는 검사 함수
    @field_validator('ingredients')
    @classmethod
    def no_duplicate_names(cls, v: list[RecipeIngredientIn]):
        names = [i.name for i in v]
        if len(names) != len(set(names)):
            raise ValueError('재료 이름이 중복됨')
        return v


# DB에서 조회한 레시피 재료를 응답용으로 변환하는 스키마
class RecipeIngredientRead(BaseModel):
    # ORM 객체(RecipeIngredient)에서 바로 변환 가능하게 함
    model_config = ConfigDict(from_attributes=True)

    name: str
    amount: Decimal | None
    unit: str | None


# DB에서 조회한 조리 단계를 응답용으로 변환하는 스키마
class RecipeStepRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # ORM 객체(RecipeStep)에서 바로 변환 가능하게 함

    step_no: int
    content: str


# 레시피 하나를 재료·조리 단계까지 묶어서 돌려주는 응답 스키마
class RecipeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # ORM 객체(Recipe)에서 바로 변환 가능하게 함

    id: int
    name: str
    ingredients: list[RecipeIngredientRead]
    steps: list[RecipeStepRead]
