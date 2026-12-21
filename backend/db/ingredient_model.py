import enum, datetime

from sqlalchemy import String, BigInteger, Enum, Date, Numeric
from sqlalchemy.orm import Mapped, mapped_column
from decimal import Decimal

from db.connection import Base

class IngredientType(str, enum.Enum):
    VEGETABLE  = "vegetable"   # 채소: 양파, 대파, 배추, 감자
    MUSHROOM   = "mushroom"    # 버섯: 표고, 팽이, 새송이
    FRUIT      = "fruit"       # 과일: 사과, 레몬, 바나나
    MEAT       = "meat"        # 육류: 소, 돼지, 닭, 오리
    SEAFOOD    = "seafood"     # 해산물: 생선, 새우, 오징어, 조개, 미역
    EGG_DAIRY  = "egg_dairy"   # 달걀·유제품: 계란, 우유, 치즈, 버터
    BEAN_TOFU  = "bean_tofu"   # 콩·두부: 두부, 콩나물, 병아리콩
    GRAIN      = "grain"       # 곡류·면·떡: 쌀, 밀가루, 국수, 떡, 빵
    NUT_SEED   = "nut_seed"    # 견과·씨앗: 호두, 아몬드, 깨
    SAUCE      = "sauce"       # 장·소스: 간장, 고추장, 된장, 케첩, 굴소스
    SEASONING  = "seasoning"   # 조미료·향신료: 소금, 설탕, 후추, 고춧가루
    OIL        = "oil"         # 기름: 식용유, 참기름, 올리브유
    KIMCHI     = "kimchi"      # 김치·절임: 김치, 단무지, 장아찌
    PROCESSED  = "processed"   # 가공식품: 햄, 어묵, 참치캔, 만두
    ETC        = "etc"         # 기타: 맛술, 와인, 젤라틴 등

class IngredientStatus(str, enum.Enum):
    STORED    = "stored"      # 보관 중 (사용 가능, 사용 불가능)
    CONSUMED  = "consumed"    # 다 먹음
    DISCARDED = "discarded"   # 버림 (상함, 기한 초과 등)

def _enum_values(e):
    return [m.value for m in e]

class Ingredient(Base):
    __tablename__ = 'ingredient'

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)  # recipe_ingredient.name과 매칭
    type: Mapped[IngredientType] = mapped_column(
        Enum(IngredientType, values_callable=_enum_values), nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False, default=1)
    purchase_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    expiry_date: Mapped[datetime.date] = mapped_column(Date, nullable=False, index=True)  # 소비 기한
    status: Mapped[IngredientStatus] = mapped_column(
        Enum(IngredientStatus, values_callable=_enum_values),
        nullable=False,
        default=IngredientStatus.STORED,
    )
    # 재료/양을 비교하려면 unit 컬럼 추가도 고려!