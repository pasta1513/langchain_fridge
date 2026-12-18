import datetime
from typing import Annotated
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, computed_field, model_validator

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
        description="구매일(YYYY-MM-DD). 언급 없으면 오늘. '어제/그저께' 같은 표현은 오늘 날짜에서 빼서 계산")
    amount: Decimal = Field(default=Decimal('1'), ge=0,
                            max_digits=10, decimal_places=2, description="보유량")
    shelf_life_days: int = Field(
        ge=0, description='구매일 기준 평균 보관 가능 일수. 사용자가 말하지 않아도 직접 추정해서 넣는다. 예)양파 30. 두부 5. 우유 7.')
    expiry_date: datetime.date | None = Field(
        default=None, description='사용자가 소비 기한을 직접 말하지 않은 경우에는 구매일에 평균 보관 가능 일 수를 더해서 계산한다.(YYYY-MM-DD)')

    # 모든 필드 검사가 끝난 뒤 실행되는 추가 검사 함수
    @model_validator(mode='after')
    def _resolve_expiry_date(self):
        # 보관 가능 일수만 주어지면 구매일 기준으로 소비 기한 날짜를 계산해 저장한다
        if self.expiry_date is None:
            if self.shelf_life_days is None:
                raise ValueError('shelf_life_days와 expiry_date 중 하나는 필요합니다')
            self.expiry_date = self.purchase_date + \
                datetime.timedelta(days=self.shelf_life_days)
        if self.expiry_date < self.purchase_date:
            raise ValueError('소비 기한은 구매일보다 앞설 수 없습니다')
        return self

# 재료 수정 입력값: id 외에는 모두 선택값이라 바꿀 필드만 보내면 됨


class IngredientUpdate(BaseModel):
    id: int = Field(description='수정할 재료 id')
    status: IngredientStatus | None = Field(
        default=None, description='다 먹었으면 consumed, 버렸으면 discarded'
    )
    amount: Decimal | None = Field(
        default=None, ge=0, max_digits=10, decimal_places=2, description="변경할 보유량")


# DB에서 조회한 재료를 응답용으로 변환하는 스키마
class IngredientRead(BaseModel):
    # ORM 객체(Ingredient)의 속성을 그대로 읽어 변환할 수 있게 함 (model_validate(orm_obj))
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: IngredientType
    purchase_date: datetime.date
    expiry_date: datetime.date
    status: IngredientStatus
    amount: Decimal

    @computed_field
    @property
    # 오늘 날짜 기준으로 소비기한이 지났는지 여부
    def is_expired(self) -> bool:
        return self.expiry_date < datetime.date.today()
