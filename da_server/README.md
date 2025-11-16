# DA Server (FastAPI)

FastAPI 백엔드 서버입니다.

## 개발 환경 설정

### 1. 개발 모드 (React 개발 서버와 분리)

React 개발 서버와 FastAPI 서버를 별도로 실행합니다.

**FastAPI 서버 실행:**
```bash
cd da_server
uv run uvicorn main:app --reload
```
서버는 `http://localhost:8000`에서 실행됩니다.

**주의:** `uv`를 사용하는 경우 반드시 `uv run`을 사용하여 서버를 실행해야 합니다. 일반 `uvicorn` 명령어는 가상 환경의 패키지를 찾지 못할 수 있습니다.

**React 개발 서버 실행:**
```bash
cd da_frontend
npm start
```
React 앱은 `http://localhost:3000`에서 실행되며, `/api/*` 요청이 자동으로 FastAPI 서버로 프록시됩니다.

### 2. 프로덕션 모드 (바닐라 HTML처럼 FastAPI에서 직접 서빙)

React를 빌드하고 FastAPI가 빌드된 파일을 직접 서빙합니다.

**React 빌드:**
```bash
cd da_frontend
npm run build
```

**FastAPI 서버 실행 (프로덕션 모드):**
```bash
cd da_server
ENV=production uv run uvicorn main:app --host 0.0.0.0 --port 8000
```

이제 `http://localhost:8000`에서 React 앱과 API를 모두 제공합니다.

## API 엔드포인트

- `GET /api/` - 기본 엔드포인트
- `GET /api/health` - 서버 상태 확인

## 차이점

### 바닐라 HTML 방식
- FastAPI가 HTML 파일을 직접 서빙
- 단일 서버에서 모든 것을 제공

### React 개발 환경
- React 개발 서버(3000)와 FastAPI(8000) 분리
- 프록시를 통해 API 통신

### React 프로덕션 환경
- React를 빌드하면 정적 파일 생성
- FastAPI가 빌드된 파일을 직접 서빙 (바닐라 HTML과 유사)
- 단일 서버에서 모든 것을 제공

