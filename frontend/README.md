# 냉장고 비서 — Frontend

`langchain_fridge`(FastAPI + LangChain + Bedrock) 백엔드용 프론트엔드입니다.
HTML / CSS / JavaScript + jQuery만 사용하고 빌드 과정은 없습니다. 백엔드 코드는 수정하지 않습니다.

## 실행

```bash
# 1) 백엔드 (langchain_fridge 폴더에서)
python main.py                 # http://127.0.0.1:1218

# 2) 프론트 (이 폴더에서)
python3 server.py              # http://127.0.0.1:5500
```

백엔드에 CORS 설정이 없어서 브라우저가 다른 포트에서 `127.0.0.1:1218`을 직접 호출하면 차단됩니다.
`server.py`는 정적 파일을 제공하고 `/api/*` 요청을 백엔드로 그대로 전달하는 Python 표준 라이브러리 기반 프록시입니다.
(`PORT`, `FRIDGE_API` 환경변수로 포트와 백엔드 주소를 바꿀 수 있습니다.)

## 구조

```
index.html          한 페이지 구성 (헤더 메뉴는 섹션으로 스크롤 이동)
                    #home    — 히어로(오늘의 현황) · AI 컨시어지 채팅 · 오늘 챙길 재료 · 냉장고 현황
                    #fridge  — 소비기한 게이지 · 재료 추가(POST /ingre) · 검색/상태/분류 필터 · 정렬 · 카드/목록 보기 · 상세(수정·삭제)
css/style.css       유일한 스타일시트 (01 RESET ~ 11 RESPONSIVE 구역으로 나뉨, prefers-reduced-motion 지원)
js/api.js           FastAPI 호출 (기존 API 명세 그대로, 변경 없음)
js/main.js          디자인 데이터(분류·사진·아이콘) · 유틸 · 섹션 이동·스크롤 메뉴 표시 · 모달 · 토스트 · 드롭다운 · 모션(등장·카운트업·패럴랙스·틸트·타이핑)
js/chat.js          홈 채팅 · 의도 구분 → 등록/조회 API 연결 · 상태 변경·삭제 문장은 재료 카드로 안내
js/ingredient.js    재료 데이터 · 내 냉장고 섹션 · 홈 재료 영역
js/shell.js         통합 검색(/ · ⌘K) · 이용 가이드 · 서버 끊김 배너
server.py           정적 파일 + /api 프록시 (개발용)
```

모든 화면이 index.html 한 페이지에 있으며, 각 모듈은 해당 요소가 있을 때만 그립니다.
사진은 Unsplash 대표 이미지(재료 이름 기준)이며, 실패하면 이름 첫 글자 타이포로 대체됩니다.

## API 처리 원칙

| 요청 | API | 응답 처리 |
|---|---|---|
| 재료 등록 / 조회 / 수정 | `POST /ingre`, `GET /ingre/search`, `PUT /ingre/update/{id}` | AI 문자열 그대로 표시 |
| 삭제 | `DELETE /ingre/delete/{id}` | 문자열 표시 |
| 상세 | `GET /ingre/{id}` | JSON 객체 |

- FastAPI는 문자열 반환값을 JSON 문자열 리터럴(`"..."`)로 보내므로, 따옴표와 이스케이프만 풀어서 **문자열로만** 사용합니다.
- **사용자는 ID를 몰라도 됩니다.** ID를 입력하거나 화면에 표시하는 UI는 없습니다.
  - 채팅의 재료 등록 문장은 `POST /ingre`, 조회 문장은 `GET /ingre/search`로 보냅니다.
  - 상태 변경·삭제("두부 다 먹었어")는 백엔드에 id 기반 API만 있으므로 채팅에서 보내지 않고, 해당 재료 카드로 안내합니다.
  - 재료 카드에서의 수정·삭제는 카드가 가진 ID로 `PUT /.../update/{id}`, `DELETE /.../delete/{id}`를 호출합니다.
- 전체 목록 API가 없기 때문에 "냉장고 불러오기"는 AI 조회 응답에 나온 항목을 상세 API로 하나씩 확인해서, 확인된 실제 데이터만 보여줍니다.
  AI 응답에 섞인 `id=3` 같은 표기는 화면에서만 숨깁니다.
- 예시(가짜) 데이터, 알림, 최근 활동, 설정처럼 백엔드에 없는 기능은 두지 않습니다.
- 응답에 승인 대기(HumanInTheLoopMiddleware) 상태의 도구 호출이 담겨 오면 "아직 반영되지 않았어요" 안내만 표시합니다. 승인 API가 없으므로 승인 UI는 없습니다.
- 목록 API가 추가되면 `ingredient.js`의 `sync()`만 교체하면 됩니다.
