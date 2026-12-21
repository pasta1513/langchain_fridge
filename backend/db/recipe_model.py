from decimal import Decimal

from sqlalchemy import String, Integer, BigInteger, ForeignKey, Text, Numeric, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from db.connection import Base

class Recipe(Base):
    __tablename__ = 'recipe'

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)

    steps: Mapped[list['RecipeStep']] = relationship(
        back_populates='recipe',
        cascade='all, delete-orphan',
        order_by='RecipeStep.step_no',
    )
    ingredients: Mapped[list['RecipeIngredient']] = relationship(
        back_populates='recipe',
        cascade='all, delete-orphan',
    )

class RecipeStep(Base):
    __tablename__ = 'recipe_step'
    __table_args__ = (UniqueConstraint('recipe_id', 'step_no'),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey('recipe.id', ondelete='CASCADE'), nullable=False)
    step_no: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    recipe: Mapped['Recipe'] = relationship(back_populates='steps')

class RecipeIngredient(Base):
    __tablename__ = 'recipe_ingredient'
    __table_args__ = (UniqueConstraint('recipe_id', 'name'),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey('recipe.id', ondelete='CASCADE'), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)  # ingredient.name과 매칭
    amount: Mapped[Decimal | None] = mapped_column(Numeric(8, 2))               # '약간', '적당량'이면 NULL
    unit: Mapped[str | None] = mapped_column(String(20))

    recipe: Mapped['Recipe'] = relationship(back_populates='ingredients')