# week_16_board

`show-gy-backend`의 디렉터리 구성을 참고한 FastAPI 기본 프로젝트입니다.
Python 3.12, SQLAlchemy + asyncmy(MariaDB), PyMongo Async(MongoDB)를 사용합니다.
기능 API, 모델, 테이블·컬렉션 생성은 포함하지 않습니다.

## 로컬 실행

프로젝트 루트에서 실행합니다. Python 3.12와 Docker Compose가 필요합니다.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
docker compose up -d --wait
python -m uvicorn main:app --reload
```

- Swagger: http://127.0.0.1:8000/docs
- OpenAPI: http://127.0.0.1:8000/openapi.json
- 서버 상태: http://127.0.0.1:8000/health

`.env.example`에는 로컬 개발용 계정만 들어 있습니다. 실제 접속 정보는 Git에서
제외되는 `.env`에서 관리합니다. 기존 DB를 사용한다면 `.env`의 DB 접속 정보를
변경하고 `docker compose up` 단계는 생략합니다.

| DB | 기본 주소 | 데이터베이스 | 인증 |
| --- | --- | --- | --- |
| MariaDB 11.4 | `127.0.0.1:3306` | `week_16_board` | `MARIADB_USERNAME`, `MARIADB_PASSWORD` |
| MongoDB 8.0 | `127.0.0.1:27018` | `week_16_board` | `MONGODB_USERNAME`, `MONGODB_PASSWORD`, `authSource=admin` |

MongoDB는 기존 로컬 서버와의 포트 충돌을 피하도록 호스트의 `27018`을 사용합니다.
컨테이너 내부 포트는 `27017`이며, 호스트 포트는 `.env`에서 변경할 수 있습니다.
Compose의 MongoDB 계정은 로컬 개발용 관리자 계정입니다. 배포 시에는 별도 DB
계정과 권한을 설정합니다. MongoDB의 데이터베이스와 컬렉션은 첫 데이터 저장 시
생성됩니다. MariaDB 데이터베이스는 Compose가 최초 초기화 시 생성합니다.
볼륨이 이미 있다면 `.env`의 계정·DB 이름 변경이 기존 DB에 자동 반영되지 않습니다.

서버는 시작할 때 MariaDB의 `SELECT 1`과 MongoDB의 `ping`을 확인합니다.
둘 중 하나라도 연결되지 않으면 시작에 실패하며, 종료 또는 시작 실패 시 연결을
정리합니다. `/health`는 프로세스의 응답 여부만 확인하며 DB 상태를 재조회하지 않습니다.

DB 중지:

```bash
docker compose down
```

데이터는 Docker 볼륨에 유지됩니다.

## DB 사용 방식

- MariaDB: `database.mariadb_session.get_db`를 FastAPI `Depends`로 주입합니다.
  서비스에서 쓰기 작업 후 `await session.commit()`을 호출합니다.
  요청 종료 시 세션이 닫히며 커밋하지 않은 트랜잭션은 롤백됩니다.
  ORM 모델은 `database.mariadb_session.Base`를 상속합니다.
- MongoDB: `database.mongodb_session.get_mongodb`를 `Depends`로 주입합니다.
  서버 수명 동안 클라이언트를 공유하고 요청마다 DB 핸들을 사용합니다.
- 두 DB 사이의 쓰기는 하나의 트랜잭션으로 묶이지 않습니다.
- CORS 허용 주소는 `.env`의 `CORS_ORIGINS`에 쉼표로 구분해 설정합니다.
- 기능 라우터는 `api/v1/api.py`에 등록하며 기본 경로는 `/api/v1`입니다.

## 검증

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

단위 테스트는 실제 DB 없이 설정과 연결 수명 관리(정상 종료·시작 실패)를 검증합니다.

## 구조

```text
.
├── main.py
├── api/
│   └── v1/
│       └── endpoints/
│           ├── admin/
│           └── business_router/
├── core/
├── database/
├── middleware/
├── schemas/
├── service/
└── test/
    ├── api/
    ├── core/
    ├── middleware/
    ├── repository/
    └── service/
```

| 디렉터리 | 용도 |
| --- | --- |
| `api/v1/endpoints/admin` | 관리 API 라우터 |
| `api/v1/endpoints/business_router` | 기능별 API 라우터 |
| `core` | 공통 설정, 예외 처리, 보안 등 |
| `database` | 데이터베이스 연결 및 세션 |
| `middleware` | 공통 미들웨어 |
| `schemas` | 요청·응답 스키마 |
| `service` | 기능별 서비스와 저장소(repository) |
| `test` | 계층별 테스트 |

빈 디렉터리는 Git에서 추적하지 않으며, 파일을 추가할 때 함께 저장됩니다.

## 참고

- [FastAPI lifespan](https://fastapi.tiangolo.com/advanced/events/)
- [SQLAlchemy MySQL/MariaDB 비동기 드라이버](https://docs.sqlalchemy.org/en/20/dialects/mysql.html#asyncmy)
- [PyMongo 비동기 클라이언트](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/connect/mongoclient/)
