import os

from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy import create_engine

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    raise RuntimeError('디비 없지롱')

class Base(DeclarativeBase):
    pass

engine = create_engine(DATABASE_URL, echo=False) # 로그 찍을 거면 True
SessionLocal = sessionmaker(bind=engine)

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        print('db 닫을게염')
        db.close()