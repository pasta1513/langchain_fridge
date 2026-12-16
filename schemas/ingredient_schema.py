import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, computed_field

from db.ingredient_model import IngredientType, IngredientStatus

IngredientName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
    Field(description="수량·수식어·브랜드를 뺀 기본 재료명. 예: '햇양파 2개'→'양파', 'CJ 두부'→'두부', '달걀'→'계란'"),
]

class IngredientCreate(BaseModel):
    name: IngredientName
    type: IngredientType = Field(description='재료 분류')
    purchase_date: datetime.date = Field(description='구매일(YYYY-MM-DD). 언급이 없으면 오늘')
    use_date: int = Field(ge=0, description='구매일로부터 소비 기한까지 남은 일수')

class IngredientUpdate(BaseModel):
    id: int = Field(description='수정할 재료 id')
    name: IngredientName | None = None
    type: IngredientType | None = None
    purchase_date: datetime.date | None = None
    use_date: int | None = Field(default=None, ge=0)
    status: IngredientStatus | None = Field(
        default=None, description='다 먹었으면 consumed, 버렸으면 discarded'
    )

class IngredientRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: IngredientType
    purchase_date: datetime.date
    use_date: int
    status: IngredientStatus

    @computed_field
    @property
    def expiry_date(self) -> datetime.date:
        return self.purchase_date + datetime.timedelta(days=self.use_date)

    @computed_field
    @property
    def is_expired(self) -> bool:
        return self.expiry_date < datetime.date.today()