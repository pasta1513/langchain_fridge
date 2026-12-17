
from decimal import Decimal

from sqlalchemy import String, Integer, BigInteger, ForeignKey, Text, Numeric, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.connection import Base


# 레시피 기본 정보 (조리 단계·재료는 별도 테이블로 분리해 1:N 관계)
class Recipe(Base):
    __tablename__ = 'recipe'

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)

    # 레시피 삭제 시 단계도 함께 삭제되고, 불러올 때 항상 step_no 순으로 정렬
    steps: Mapped[list['RecipeStep']] = relationship(
        back_populates='recipe',
        cascade='all, delete-orphan',
        order_by='RecipeStep.step_no',
    )
    # 레시피 삭제 또는 목록에서 빠진 재료 행을 자동으로 삭제 (delete-orphan)
    ingredients: Mapped[list['RecipeIngredient']] = relationship(
        back_populates='recipe',
        cascade='all, delete-orphan',
    )


class RecipeStep(Base):
    __tablename__ = 'recipe_step'
    __table_args__ = (UniqueConstraint('recipe_id', 'step_no'),)  # 한 레시피 안에서 단계 번호 중복 방지

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, autoincrement=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey(
        'recipe.id', ondelete='CASCADE'), nullable=False)
    step_no: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    recipe: Mapped['Recipe'] = relationship(back_populates='steps')  # Recipe.steps와 양방향 연결


class RecipeIngredient(Base):
    __tablename__ = 'recipe_ingredient'
    __table_args__ = (UniqueConstraint('recipe_id', 'name'),)  # 한 레시피에 같은 재료가 두 번 들어가지 않게 함

    id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, autoincrement=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey(
        'recipe.id', ondelete='CASCADE'), nullable=False)
    name: Mapped[str] = mapped_column(
        String(100), nullable=False, index=True)  # ingredient.name과 매칭
    amount: Mapped[Decimal | None] = mapped_column(
        Numeric(8, 2))               # '약간', '적당량'이면 NULL
    unit: Mapped[str | None] = mapped_column(String(20))  # g, 개, 큰술 등 (amount가 없으면 비어 있을 수 있음)

    recipe: Mapped['Recipe'] = relationship(back_populates='ingredients')  # Recipe.ingredients와 양방향 연결
