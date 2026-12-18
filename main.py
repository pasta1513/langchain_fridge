# import db.recipe_model
# import db.ingredient_model
# from db.connection import Base, engine
from llm.agent import build_agent
from langgraph.checkpoint.memory import InMemorySaver
from fastapi import FastAPI
from routes.ingredient_route import ingre_router
import uvicorn

app = FastAPI(title="냉장고 재료 관리 서비스")

app.include_router(ingre_router)


def main():
    agent = build_agent(InMemorySaver())
    # config = {'configurable': {}}


if __name__ == "__main__":
    # Base.metadata.create_all(engine)
    main()
    uvicorn.run('main:app', host='127.0.0.1', port=1218, reload=True)
