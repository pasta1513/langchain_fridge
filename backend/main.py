from routes import ingredient_route, recipe_route
import uvicorn

from fastapi import FastAPI

from routes import agent_route
# from db.connection import Base, engine
# import db.ingredient_model
# import db.recipe_model

# Base.metadata.create_all(engine)

app = FastAPI(title='냉장고 재료 관리 서비스')

app.include_router(ingredient_route.ingre_router)
app.include_router(recipe_route.recipe_router)
app.include_router(agent_route.agent_router)

if __name__ == '__main__':
    uvicorn.run('main:app', host='127.0.0.1', port=1218, reload=True)