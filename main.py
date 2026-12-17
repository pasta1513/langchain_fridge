from db.connection import Base, engine
import db.ingredient_model
import db.recipe_model

Base.metadata.create_all(engine)