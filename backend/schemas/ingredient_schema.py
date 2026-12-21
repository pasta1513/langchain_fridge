import datetime
from typing import Annotated
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, computed_field, model_validator

from db.ingredient_model import IngredientType, IngredientStatus

IngredientName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
    Field(description="수량·수식어·브랜드를 뺀 기본 재료명. 예: '햇양파 2개'→ '양파', 'CJ 두부'→'두부', '달걀'→'계란'"),
]

class IngredientCreate(BaseModel):
    name: IngredientName
    type: IngredientType = Field(description='재료 분류')
    purchase_date: datetime.date = Field(description='구매일(YYYY-MM-DD). 언급이 없으면 오늘')
    amount: Decimal = Field(default=Decimal('1'), ge=0, max_digits=8, decimal_places=2, description='보유량')
    shelf_life_days: int = Field(ge=0, description='구매일 기준 평균 보관 가능 일수. 사용자가 말하지 않아도 직접 추정해서 넣는다. 예. 양파 30. 두부 5. 우유 7.')
    expiry_date: datetime.date | None = Field(default=None, description='사용자가 소비 기한을 직접 말하지 않은 경우에는 구매일에 평균 보관 가능 일수를 더해서 계산한다.(YYYY-MM-DD)')

    @model_validator(mode='after')
    def _resolve_expiry_date(self):
        # 보관 가능 일수만 주어지면 구매일 기준으로 소비 기한 날짜를 계산해 저장한다
        if self.expiry_date is None:
            if self.shelf_life_days is None:
                raise ValueError('shelf_life_days와 expiry_date 중 하나는 필요합니다')
            self.expiry_date = self.purchase_date + datetime.timedelta(days=self.shelf_life_days)
        if self.expiry_date < self.purchase_date:
            raise ValueError('소비 기한은 구매일보다 앞설 수 없습니다')
        return self

class IngredientUpdate(BaseModel):
    id: int = Field(description='수정할 재료 id')
    amount: Decimal | None = Field(default=None, ge=0, max_digits=8, decimal_places=2)
    status: IngredientStatus | None = Field(
        default=None, description='다 먹었으면 consumed, 버렸으면 discarded'
    )

class IngredientRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: IngredientType
    purchase_date: datetime.date
    amount: Decimal
    expiry_date: datetime.date
    status: IngredientStatus

    @computed_field
    @property
    def is_expired(self) -> bool:
        return self.expiry_date < datetime.date.today()