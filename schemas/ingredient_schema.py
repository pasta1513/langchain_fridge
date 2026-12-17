import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, computed_field

from db.ingredient_model import IngredientType, IngredientStatus

# 재료명 공통 타입: 공백 제거·길이 제한 + LLM에게 이름 정규화 규칙을 description으로 안내
IngredientName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
    Field(description="수량·수식어·브랜드를 뺀 기본 재료명. 예: '햇양파 2개'→'양파', 'CJ 두부'→'두부', '달걀'→'계란'"),
]


# 재료 등록 입력값 (도구 인자 스키마로 쓰일 때 description이 LLM 안내문 역할)
class IngredientCreate(BaseModel):
    name: IngredientName
    type: IngredientType = Field(description='재료 분류')
    purchase_date: datetime.date = Field(
        description='구매일(YYYY-MM-DD). 언급이 없으면 오늘')
    use_date: int = Field(ge=0, description='구매일로부터 소비 기한까지 남은 일수')


# 재료 수정 입력값: id 외에는 모두 선택값이라 바꿀 필드만 보내면 됨
class IngredientUpdate(BaseModel):
    id: int = Field(description='수정할 재료 id')
    name: IngredientName | None = None
    type: IngredientType | None = None
    purchase_date: datetime.date | None = None
    use_date: int | None = Field(default=None, ge=0)
    status: IngredientStatus | None = Field(
        default=None, description='다 먹었으면 consumed, 버렸으면 discarded'
    )


# DB에서 조회한 재료를 응답용으로 변환하는 스키마
class IngredientRead(BaseModel):
    # ORM 객체(Ingredient)의 속성을 그대로 읽어 변환할 수 있게 함 (model_validate(orm_obj))
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: IngredientType
    purchase_date: datetime.date
    use_date: int
    status: IngredientStatus

    @computed_field
    @property
    # DB에 저장하지 않고 구매일 + 기한 일수로 계산해 응답에 포함되는 소비기한
    def expiry_date(self) -> datetime.date:
        return self.purchase_date + datetime.timedelta(days=self.use_date)

    @computed_field
    @property
    # 오늘 날짜 기준으로 소비기한이 지났는지 여부
    def is_expired(self) -> bool:
        return self.expiry_date < datetime.date.today()
