import os
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy import create_engine
from dotenv import load_dotenv

load_dotenv()  # 어디서 import되든 .env를 먼저 읽도록 여기서 로드

DATABASE_URL = os.getenv('DATABASE_URL')
if not DATABASE_URL:
    raise RuntimeError('디비 없음')


# 모든 ORM 모델이 상속하는 공통 부모 (테이블 정보를 한곳의 metadata에 모음)
class Base(DeclarativeBase):
    pass


# DB 연결(커넥션 풀)을 관리하는 엔진, echo=False는 실행 SQL 로그를 끔
engine = create_engine(DATABASE_URL, echo=False)
# 호출할 때마다 engine에 묶인 새 세션을 만들어주는 세션 공장
SessionLocal = sessionmaker(bind=engine)


# 세션을 빌려주고 사용이 끝나면 반드시 닫아주는 제너레이터 (Depends 등에서 사용)
# def get_db():
#     with SessionLocal() as db:
#         yield db
