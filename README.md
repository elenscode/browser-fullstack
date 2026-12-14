# NativeStack · Web Browser Native Fullstack

브라우저 탭에서 FastAPI 코드를 편집하고 React 미리보기로 결과를 확인하는 개발 환경입니다. Python은 Pyodide 전용 Web Worker에서 실행됩니다. Vite는 정적 파일만 제공합니다.

## 실행

Node.js 22.12 이상과 npm, curl, 최신 데스크톱 Chromium을 권장합니다.

```sh
npm ci
npm run dev
```

로컬에서 http://localhost:3000 을 엽니다. OPFS와 Web Locks에는 localhost 또는 HTTPS가 필요합니다. 첫 실행 시 Pyodide 314.0.8의 npm 배포 파일을 복사하고 FastAPI 의존성을 jsDelivr에서 내려받아 잠금 파일의 SHA-256 값과 대조합니다. 이후 빌드에서는 로컬 캐시를 재사용합니다.

## 사용법

1. 상단에 **Running**이 표시되면 왼쪽 `main.py`의 `FastAPI(title="Post Explorer")`에서 제목을 바꿔 보세요.
2. **Save** 또는 **Ctrl/Cmd+S**는 수정한 Python 파일 전체를 OPFS에 저장한 뒤 새 Worker를 시작합니다. 새 앱이 준비되면 오른쪽 제목과 데이터가 자동으로 갱신됩니다. **Restart**는 저장된 버전을 실행하고 미저장 편집을 유지합니다.
3. 오류가 나면 표시된 파일과 줄을 수정하고 다시 저장하세요. 같은 탭에서 직전 실행 버전이 계속 요청을 처리합니다. 오류가 있는 소스도 저장되므로 새로고침하면 코드를 수정하거나 **Restore defaults**로 기본 소스를 복원해야 합니다. 메모는 보존됩니다.
4. 게시글을 열고 메모를 작성합니다. **My notes**에서 검색하거나 삭제할 수 있습니다. 왼쪽 `data/notes.json`은 읽기 전용입니다.
5. 개발자 도구의 Console에서 Python 출력, traceback, OPFS 쓰기, 요청 상태와 소요 시간을 확인합니다. 외부 연결이 느리거나 실패하면 예제 게시글 10개가 표시됩니다. **Retry**로 다시 요청할 수 있습니다.

## 구조와 API

- React 19, Tailwind CSS 4, Monaco Editor를 사용합니다. 소스 원본은 `backend/`에 있고 첫 방문에만 OPFS에 복사됩니다. 기본 파일을 수정한 뒤 기존 브라우저에서 새 원본을 읽으려면 기본 코드 복원을 사용하세요.
- React의 `apiFetch('/api/posts')`가 텍스트 또는 JSON 요청을 Worker로 보내고 표준 Response를 반환합니다. Worker에서 `httpx.ASGITransport`가 요청을 FastAPI 앱에 전달합니다. 네트워크에 노출된 HTTP 포트가 없으므로 주소창이나 외부 클라이언트에서 이 API에 직접 접속할 수 없습니다.
- Python 라우트는 `async def`를 사용하세요. `posts.py`의 `pyfetch`는 브라우저 CORS 정책을 따릅니다. `storage.py`는 등록된 `workspace` 모듈로 OPFS를 읽고 씁니다. 일반 Python 파일 쓰기는 Worker 메모리에 남아 재시작 때 사라집니다.
- 예제의 사용자 이름은 JSONPlaceholder 사용자 ID에 대응하는 표시용 목록입니다. 피드는 작성자를 번갈아 보여 줍니다.

| 메서드 | 경로 | 동작 |
| --- | --- | --- |
| GET | /api/health | 실행 상태와 앱 제목 |
| GET | /api/posts | JSONPlaceholder 게시글 목록 |
| GET | /api/posts/{post_id} | 게시글 상세 |
| GET | /api/notes | 로컬 메모 목록 |
| POST | /api/notes | JSON 본문 예시 `{"post_id": 1, "text": "메모"}` |
| DELETE | /api/notes/{note_id} | 메모 삭제, 204 반환 |

## 정적 배포와 검증

```sh
npm run build
npm run preview
```

빌드된 `dist/` 전체를 HTTPS 사이트 루트에 배포합니다. 서버가 .wasm, .mjs, .whl, .zip 파일을 그대로 제공해야 합니다. 브라우저에서 Python을 부팅할 때 외부 패키지 다운로드가 필요하지 않습니다.

```sh
# 로컬에 시스템 Chromium이 없는 경우
npx playwright install chromium
# 빌드 후 별도 4173 포트에서 검증
npm test
```

첫 번째 통합 테스트는 실제 JSONPlaceholder에 접근합니다. 두 번째 테스트는 네트워크 오류와 복구 응답을 재현합니다.

## 저장 범위와 보안

OPFS는 브라우저 프로필과 출처(프로토콜, 호스트, 포트)별로 분리됩니다. 사이트 데이터를 지우면 파일도 삭제됩니다. Worker에서 실행되는 코드는 동일 출처의 저장소와 네트워크에 접근할 수 있습니다. 신뢰하는 코드만 실행하고 비밀 키를 입력하지 마세요.
