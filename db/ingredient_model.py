import enum
import datetime

from sqlalchemy import String, Integer, BigInteger, Enum, Date, Numeric
from sqlalchemy.orm import Mapped, mapped_column
from decimal import Decimal


from db.connection import Base


# str을 함께 상속해 값이 문자열처럼 비교되고 JSON으로도 바로 직렬화되게 함
class IngredientType(str, enum.Enum):
    VEGETABLE = "vegetable"   # 채소: 양파, 대파, 배추, 감자
    MUSHROOM = "mushroom"    # 버섯: 표고, 팽이, 새송이
    FRUIT = "fruit"       # 과일: 사과, 레몬, 바나나
    MEAT = "meat"        # 육류: 소, 돼지, 닭, 오리
    SEAFOOD = "seafood"     # 해산물: 생선, 새우, 오징어, 조개, 미역
    EGG_DAIRY = "egg_dairy"   # 달걀·유제품: 계란, 우유, 치즈, 버터
    BEAN_TOFU = "bean_tofu"   # 콩·두부: 두부, 콩나물, 병아리콩
    GRAIN = "grain"       # 곡류·면·떡: 쌀, 밀가루, 국수, 떡, 빵
    NUT_SEED = "nut_seed"    # 견과·씨앗: 호두, 아몬드, 깨
    SAUCE = "sauce"       # 장·소스: 간장, 고추장, 된장, 케첩, 굴소스
    SEASONING = "seasoning"   # 조미료·향신료: 소금, 설탕, 후추, 고춧가루
    OIL = "oil"         # 기름: 식용유, 참기름, 올리브유
    KIMCHI = "kimchi"      # 김치·절임: 김치, 단무지, 장아찌
    PROCESSED = "processed"   # 가공식품: 햄, 어묵, 참치캔, 만두
    ETC = "etc"         # 기타: 맛술, 와인, 젤라틴 등


# 재료를 지우지 않고 상태값으로 관리해 소비/폐기 이력을 남김
class IngredientStatus(str, enum.Enum):
    STORED = "stored"      # 보관 중 (사용 가능, 사용 불가능)
    CONSUMED = "consumed"    # 다 먹음
    DISCARDED = "discarded"   # 버림 (상함, 기한 초과 등)


# DB에 Enum 이름(VEGETABLE) 대신 값("vegetable")이 저장되도록 하는 헬퍼
def _enum_values(e):
    return [m.value for m in e]


# 냉장고에 들어있는 재료 한 건을 나타내는 테이블
class Ingredient(Base):
    __tablename__ = 'ingredient'

    id: Mapped[int] = \
        mapped_column(BigInteger, primary_key=True, autoincrement=True)

    name: Mapped[str] = \
        mapped_column(String(100), nullable=False,
                      index=True)  # recipe_ingredient.name과 매칭

    type: Mapped[IngredientType] = \
        mapped_column(
            Enum(IngredientType, values_callable=_enum_values), nullable=False)
    # values_callable로 Enum의 값 문자열을 DB 컬럼 값으로 사용

    amount: Mapped[Decimal | None] = \
        mapped_column(Numeric(10, 2),
                      nullable=True)  # 남은 양 (단위 없이 숫자만, 모르면 NULL)

    purchase_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)

    expiry_date: Mapped[datetime.date] = mapped_column(
        Date, nullable=False)  # 구매일로부터 소비 기한까지 일수

    status: Mapped[IngredientStatus] = \
        mapped_column(Enum(IngredientStatus, values_callable=_enum_values),
                      nullable=False,
                      default=IngredientStatus.STORED)  # 새로 등록한 재료는 기본 '보관 중'

    # 재료/양을 비교하려면 unit 컬럼 추가 고려
