from dotenv import load_dotenv
load_dotenv()

from routes import ingredient_route, recipe_route, agent_route
from llm.agent import build_agent
from langgraph.checkpoint.memory import InMemorySaver
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn


# from db.connection import Base, engine
# import db.ingredient_model
# import db.recipe_model

# Base.metadata.create_all(engine)

app = FastAPI(title='냉장고 재료 관리 서비스')

# 프론트(frontend/server.py) 주소. 지금은 프록시(/api) 경유라 없어도 되지만, 직접 호출 대비
app.add_middleware(
    CORSMiddleware,
    allow_origins=['http://127.0.0.1:5500', 'http://localhost:5500'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(ingredient_route.ingre_router)
app.include_router(recipe_route.recipe_router)
app.include_router(agent_route.agent_router)

# def main():
#     agent = build_agent(InMemorySaver())

if __name__ == '__main__':
    uvicorn.run('main:app', host='127.0.0.1', port=1218, reload=True)
