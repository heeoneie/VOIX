# Vercel 배포

## 1. Supabase

SQL Editor에서 `supabase/migrations/20261229000000_init.sql`을 실행한다. 여러 번 돌려도 된다.
`voice-recordings` 버킷을 공개로 만들어 두었다면 비공개로 바뀌고, 예전에 저장된 공개 주소는 열리지 않는다.

## 2. 환경변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 예 | |
| `SUPABASE_SERVICE_ROLE_KEY` | 예 | 서버 전용. `NEXT_PUBLIC_`을 붙이지 않는다 |
| `ADMIN_PASSWORD` | 예 | 없으면 관리자 기능이 503으로 막힌다. 길고 무작위인 값을 쓴다 |
| `GEMINI_API_KEY` | `AI_PROVIDER`가 비었을 때 | 음성 인식과 질문 생성 |
| `ELEVENLABS_API_KEY` | `TTS_PROVIDER`가 비었을 때 | 질문 읽기 |
| `OPENAI_API_KEY` | 둘 중 하나가 `openai`일 때 | |

## 3. 호출 수 제한

설문 API는 로그인 없이 열려 있고 부를 때마다 AI 비용이 든다. 코드는 한 번에 보내는 크기만 제한한다.
공개하기 전에 Vercel Firewall에서 `/api/process-answer`, `/api/generate-question`, `/api/tts`,
`/api/responses`에 IP당 호출 수 제한을 걸고, 각 AI 서비스에 월 사용 한도를 정한다.

## 4. 배포 뒤 확인

비밀번호 없이 부르면 401이 나와야 한다.

```bash
curl -o /dev/null -w '%{http_code}\n' https://<주소>/api/responses
```

데모 데이터를 넣고 분석한다. 비밀번호는 실행하면 묻는다.

```bash
curl -u admin -X POST https://<주소>/api/seed
```

```bash
curl -u admin -X POST -H 'content-type: application/json' -d '{"survey_id":"demo-skincare-001"}' https://<주소>/api/analyze
```

그다음 PC Chrome과 iPhone Safari에서 `/survey/demo-skincare-001`을 끝까지 해 본다.
