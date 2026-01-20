# 🔍 StudyAI 인프라 트러블슈팅 가이드 (Troubleshooting)

이 문서는 서비스 접속이 안 되거나(1033, 502 에러 등) 데이터베이스 연결 오류가 발생할 때 해결 방법을 안내합니다.

---

## 🛑 주요 에러 코드 및 해결 방안

### 1. Cloudflare Error 1033 (Tunnel Connection Error)
*   **증상**: 브라우저에 "Error 1033" 및 "Tunnel not found" 메시지 출력
*   **원인**: 로컬 PC의 `cloudflared.exe` 프로세스가 실행 중이지 않음
*   **해결**: 
    1. PM2를 사용하는 경우: `pm2 restart studyai-tunnel`
    2. 수동 실행: `backend` 폴더에서 `cloudflared.exe` 실행 여부 확인

### 2. Cloudflare Error 502 (Bad Gateway)
*   **증상**: 브라우저에 "Bad Gateway" 메시지 출력
*   **원인**: 터널은 연결되었으나, 터널이 바라보는 로컬 서버(프론트엔드/백엔드)가 응답하지 않음
*   **체크포인트**:
    - 프론트엔드 서버(5173)가 실제로 켜져 있는가? (`netstat -ano | findstr :5173`)
    - `vite.config.ts`의 `host`가 `0.0.0.0`으로 설정되어 있는가?
    - 터널 `config.yml`의 주소가 `127.0.0.1:5173`으로 정확한가? (localhost 대신 IP 권장)

### 3. Database Connection Error
*   **증상**: 백엔드 로그에 "Error during Data Source initialization" 또는 "Connection refused" 출력
*   **원인**: PostgreSQL Docker 컨테이너가 중단됨
*   **해결**: `npm run db:start` 명령어로 컨테이너 재시작

---

## 🛠️ 상태 확인 명령어 (Cheat Sheet)

| 대상 | 명령어 | 정상 출력 예시 |
| :--- | :--- | :--- |
| **전체 프로세스** | `pm2 status` | 모든 항목이 `online` 상태 |
| **포트 점유 확인** | `netstat -ano \| findstr :5173` | `LISTENING` 상태 확인 |
| **백엔드 헬스체크** | `curl http://localhost:4000/health` | `{"status":"OK", ...}` |
| **터널 로그 확인** | `pm2 logs studyai-tunnel` | `Registered tunnel connection` |

---

## 🚀 자가 진단 스크립트 실행
프로그램이 스스로 전체 상황을 체크하도록 만든 스크립트를 실행해 보세요.
```bash
# backend 폴더에서 실행
npm run check:system
```
