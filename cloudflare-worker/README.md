# 데이로그(DayLog) — Cloudflare Worker + R2 저장소 · Workers AI 삽화 연결 가이드

데이로그 v1.1.0부터 사진 원본은 **비공개 Cloudflare R2 버킷**에 보관하고, 앱은 Cloudflare Worker가 발급하는 **5분 만료 Presigned PUT/GET URL**로만 업로드·조회합니다. R2 API 키는 Worker 환경변수에만 있고, 브라우저(프런트엔드)에는 어떤 키도 내려가지 않습니다. v1.1.7(Worker **v1.2.0**)부터는 휴지통에서 **영구 삭제**한 일기의 사진을 `POST /object/delete`로 Worker가 **서버-사이드 SigV4 DELETE**로 완전히 지웁니다(브라우저에 키 미노출 · R2 버킷 CORS에 DELETE 추가 불필요). v1.1.8(Worker **v1.3.0**)부터는 `GET /stats`로 실제 R2 버킷(본인 uid 사진 폴더)의 파일 수·총 바이트를 **읽기 전용 서버-사이드 SigV4 ListObjectsV2**로 합산해 돌려줍니다(버킷 무변경 · 브라우저에 키 미노출). v1.3.1(Worker **v1.4.0**)부터는 **`POST /ai/illustrate`** 로 **Cloudflare Workers AI 무료 티어(매일 10,000 뉴런 · 한국 시간 09:00 초기화)** 안에서 일기 AI 삽화를 만듭니다 — 별도 API 키 없이 Firebase 로그인 + 이 Worker URL 하나면 동작합니다.

```
[브라우저/APK]  --(Firebase ID 토큰 Bearer)-->  [Worker: Firebase 토큰 검증]
      ^                                                 |-- /presign/* · /object/delete · /stats --> [비공개 R2 버킷]
      |  <-- 5분 만료 Presigned PUT/GET URL ------------+
      |                                                 |-- /ai/illustrate --> [Workers AI 바인딩 AI]
      +---- AI 삽화 JPEG data URL ----------------------+     · 텍스트 @cf/google/gemma-4-26b-a4b-it (→ @cf/ibm-granite/granite-4.0-h-micro → 폴백)
                                                            · 이미지 @cf/black-forest-labs/flux-1-schnell (1024×1024 · steps 4 · 172.8 뉴런/장)
```

## 파일

| 파일 | 설명 |
|---|---|
| `worker.js` | 복사-붙여넣기로 배포되는 Worker v1.4.0 본체 (Firebase ID 토큰 RS256 검증 + R2 SigV4 Presigned URL 발급 + `POST /object/delete` 서버-사이드 SigV4 DELETE + `GET /stats` 읽기 전용 SigV4 ListObjectsV2 + `POST /ai/illustrate` Workers AI 무료 삽화) |
| `wrangler.toml.example` | `wrangler.toml`로 복사해 값만 채우는 설정 예시 (`[ai] binding = "AI"` 포함) |
| `README.md` | 이 문서 (연결 3단계 · AI 삽화 · 보안 메모 · 트러블슈팅) |

## 연결 3단계

### 1단계 — 비공개 R2 버킷 만들기
1. Cloudflare 대시보드 → **R2 Object Storage** → `Create bucket` → 이름 `daylog-photos` (Public access는 **끄기/비공개 유지**).
2. **R2 API 토큰**을 만듭니다: `Manage R2 API Tokens` → `Create API token` → 권한 **Object Read & Write** → 버킷은 `daylog-photos`만 선택.
3. 발급 화면에 한 번만 보이는 값 두 개를 메모: **Access Key ID**, **Secret Access Key**, 그리고 대시보드의 **Account ID**.

### 2단계 — Worker 배포 (+ Workers AI 바인딩)
```bash
cd cloudflare-worker
cp wrangler.toml.example wrangler.toml     # <...> 부분을 내 값으로 수정 ([ai] binding = "AI" 포함)
npx wrangler login
npx wrangler deploy
npx wrangler secret put R2_SECRET_ACCESS_KEY   # 붙여넣기
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_ACCOUNT_ID
# (선택) 내 계정만 허용: npx wrangler secret put ALLOWED_UIDS   ← 내 Firebase uid
```
- **Workers AI 바인딩**: `wrangler.toml`의 `[ai] binding = "AI"`가 그대로 올라갑니다. 이미 배포된 Worker에 **대시보드에서 직접** 붙이려면: Worker → **Settings → Bindings → Add → Workers AI** → 변수 이름 `AI` → 저장·재배포. 기존 R2 변수·시크릿은 **그대로 두면 됩니다**(건드리지 않음).
- 바인딩이 없어도 `/health`·`/presign/*`·`/object/delete`·`/stats`는 그대로 동작하고, `/ai/illustrate`만 `503 ai-not-configured`로 안내합니다.
- 배포가 끝나면 `https://daylog-r2-worker.<내 서브도메인>.workers.dev` 주소가 나옵니다.
- 동작 확인: 브라우저에서 `…/health` → `{"ok":true,"service":"daylog-r2-worker","version":"1.4.0","ttl":300}`

### 3단계 — 데이로그 앱에 Worker URL 입력
1. 데이로그 → **설정·백업 › 저장소(Cloudflare R2 Standard)** 카드.
2. **R2 Worker URL** 칸에 `https://daylog-r2-worker.<내 서브도메인>.workers.dev` 입력 → **저장**.
3. **연결 테스트**:
   - 로그인 전: "로그인 후 연결 테스트가 가능해요" 안내(Worker가 Firebase ID 토큰을 검증하므로).
   - 로그인 후: `/health` 응답을 확인해 "연결됨 · Worker v1.4.0 · TTL 300초" 표시.
4. 이제 로그인한 상태에서 사진을 추가·저장하면 사진이 R2(`daylog/<내 uid>/photos/…webp`)로 업로드되고, **설정 › AI 삽화** 카드가 "켜짐 · Cloudflare Workers AI · 무료 (하루 약 57장)"로 바뀝니다. Worker URL을 비우거나 오프라인이면 앱은 **로컬(IndexedDB) 폴백**으로 아무 문제 없이 동작합니다.

## AI 삽화 — `POST /ai/illustrate` (v1.4.0)

- **인증**: `Authorization: Bearer <Firebase ID 토큰>` 필수. `/presign/*`와 같은 Origin 검사(허용 밖 403)·RS256 서명/aud/iss/exp 검증(무토큰 401)·`ALLOWED_UIDS`(403)를 거칩니다. 로그인한 본인만 호출할 수 있고, 입력 글은 응답 외에 어디에도 저장하지 않습니다.
- **요청 본문(JSON)**: `{ style, stylePrompt, title, body, mood, date, location, weatherText, weatherIcon }`
  - `style`: `watercolor` | `film-sketch` | `minimal` (모르는 값이면 `watercolor`로 처리) · `stylePrompt`: 앱이 보내는 한글 화풍 설명(선택)
  - `title` 80자 · `body` 400자 · `mood` 60자 · `location` 60자 로 잘라 씁니다. 제목·본문이 모두 비면 `400 empty-entry`.
- **동작**:
  1. 무료 Workers AI **텍스트 모델**로 한글 일기(제목·본문·계절·날씨·장소·분위기·화풍)를 **짧은 영어 이미지 프롬프트**로 다듬습니다 — 1순위 `@cf/google/gemma-4-26b-a4b-it`(`messages`, `chat_template_kwargs.enable_thinking:false`) → 2순위 `@cf/ibm-granite/granite-4.0-h-micro`(`prompt`). 둘 다 실패하거나 쓸 만한 영어 문장이 아니면 **화풍 영어 키워드 + 계절·날씨 + 원문/제목 폴백**으로 계속 진행합니다.
  2. **`@cf/black-forest-labs/flux-1-schnell`** 에 `{ prompt, steps: 4 }` 만 보내 그림 1장(1024×1024 JPEG)을 만듭니다(스키마가 `additionalProperties:false` 라 `prompt`·`steps` 외에는 보내지 않음).
- **응답(200)**:
```json
{ "ok": true, "image": "data:image/jpeg;base64,…", "mimeType": "image/jpeg",
  "model": "@cf/black-forest-labs/flux-1-schnell", "prompt": "…최종 영어 프롬프트…",
  "promptSource": "ai", "textModel": "@cf/google/gemma-4-26b-a4b-it",
  "neurons": 177.1, "neuronsBreakdown": { "text": 4.3, "image": 172.8 },
  "freeNeuronsPerDay": 10000, "dailyImagesApprox": 57, "elapsedMs": 2164, "uid": "…" }
```
- **무료 한도**: Workers AI 무료 할당은 **매일 10,000 뉴런**(00:00 UTC = 한국 시간 09:00 초기화, 이월 없음). flux-1-schnell 1장은 1024×1024(512 타일 4개×4.8 + 4스텝×타일 4개×9.6) = **172.8 뉴런** → 글 다듬기(약 3~6 뉴런)를 포함해 **하루 약 57장**. 초과하면 그날은 더 만들 수 없고 다음 날 09:00에 다시 열립니다.
- **오류(JSON `{ ok:false, code, error }`)**:

| HTTP | code | 의미 · 앱 안내 |
|---|---|---|
| 401 | `unauthorized` | ID 토큰 없음/만료/변조 → "로그인이 필요해요 · 설정 › 백업에서 하루투두 계정으로 로그인해 주세요" |
| 403 | `origin-not-allowed` / `uid-not-allowed` | 허용 밖 출처 · `ALLOWED_UIDS` 제한 |
| 400 | `empty-entry` | 제목·본문이 모두 빔 |
| 429 | `daily-limit` | **Cloudflare 3036**(하루 10,000 뉴런 소진) → "오늘 무료 AI 삽화 한도를 다 썼어요. 한국 시간 오전 9시에 초기화돼요." |
| 429 | `ai-busy` | **Cloudflare 3040 / 기타 429**(일시 용량·속도 제한) → "지금 AI 삽화 요청이 잠시 붐비고 있어요 · 잠시 후 다시 시도해 주세요" |
| 503 | `ai-not-configured` | Worker에 `env.AI` 바인딩이 없음 → Workers AI 바인딩(`AI`) 추가 안내 |
| 503 | `ai-paid-only` | Cloudflare 5035(유료 전용 모델) |
| 502 | `ai-failed` / `ai-empty` | 그 밖의 생성 실패·빈 이미지 |

## 보안 메모

- Worker는 Google 공개 JWK(`securetoken@system.gserviceaccount.com`)로 ID 토큰의 **서명·aud·iss·exp·iat**를 모두 검증합니다. `FIREBASE_PROJECT_ID`가 다르면 거부됩니다.
- 저장 키는 `daylog/<토큰의 uid>/photos/<파일명>`만 허용합니다. 다른 사용자의 폴더 키를 요청하면 403 (`key-uid-mismatch`).
- Presigned URL 만료는 최대 300초(5분)이며, `ALLOWED_ORIGINS`에 없는 출처의 요청은 403입니다.
- **`POST /object/delete` (v1.2.0)** — body `{ key }`, `Authorization: Bearer <Firebase ID 토큰>` 필수. `/presign/*`와 같은 Origin·토큰·`ALLOWED_UIDS` 검사를 거치고, 키가 `daylog/<토큰 uid>/photos/<파일명>`일 때만 Worker가 자기 시크릿으로 R2 S3 `DELETE https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com/<bucket>/<key>`를 SigV4 서명해 보냅니다. R2 204/404(이미 없음) → `200 { ok:true, key, deleted }`, 그 외 → `502 r2-delete-failed`. 앱은 **영구 삭제·휴지통 비우기·30일 만료 자동 정리**에서만 호출하며, 휴지통 보관 중에는 호출하지 않습니다.
- **`GET /stats` (v1.3.0 · `POST`도 허용)** — `Authorization: Bearer <Firebase ID 토큰>` 필수. 같은 Origin·토큰·`ALLOWED_UIDS` 검사를 거친 뒤 Worker가 자기 시크릿으로 S3 `GET https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com/<bucket>?list-type=2&prefix=daylog/<uid>/photos/`(SigV4, `host;x-amz-content-sha256;x-amz-date`)를 호출하고, `continuation-token`으로 최대 20페이지(1,000장 초과)까지 `<Contents><Size>`를 합산해 `{ ok:true, count, bytes, freeBytes:10737418240, freeGB:10, pct, truncated, pages, uid, checkedAt }`을 반환합니다. **읽기 전용(ListObjectsV2)만 수행하며 버킷을 변경하지 않습니다.** R2 500/예외 → `502 r2-stats-failed`. 앱 저장소 카드가 이 값으로 "실제 R2 사용량"을 표시합니다(30초 캐시 · [새로고침] · 업로드/영구 삭제 성공 시 캐시 무효화).
- **`POST /ai/illustrate` (v1.4.0)** — Origin·Bearer Firebase ID 토큰·`ALLOWED_UIDS` 검사를 통과한 **로그인 본인만** 호출할 수 있습니다(무토큰 401 · 허용 밖 Origin 403). Worker는 로그인 uid를 확인한 뒤에만 Workers AI(`env.AI`)를 호출하고, 일기 글은 응답 생성에만 쓰며 저장하지 않습니다. Workers AI는 Cloudflare **Zero data retention** 모델(flux-1-schnell · gemma-4-26b-a4b-it · granite-4.0-h-micro)만 사용합니다. 브라우저에는 어떤 Cloudflare 키·시크릿도 내려가지 않습니다.
- Worker URL은 브라우저 `localStorage`(`daylog.r2WorkerUrl.v1`)에만 저장되며 JSON/ZIP/PDF 백업 파일에 포함되지 않습니다. R2 키·시크릿은 저장소·앱 번들 어디에도 없습니다.
- 버킷은 비공개입니다. 서명 URL 없이 `https://<account>.r2.cloudflarestorage.com/daylog-photos/...`에 접근하면 403입니다.

## 트러블슈팅

| 증상 | 확인 |
|---|---|
| `401 로그인이 필요해요` | 앱에서 하루투두 계정으로 로그인했는지 확인 (ID 토큰 필요) |
| `401 ID 토큰이 만료됐어요` | 앱이 자동으로 토큰을 갱신합니다. 잠시 후 다시 시도 |
| `500 Worker에 R2 환경변수…` | `wrangler secret put` 3개(R2_SECRET_ACCESS_KEY·R2_ACCESS_KEY_ID·R2_ACCOUNT_ID)와 `R2_BUCKET` 확인 |
| `403 origin-not-allowed` | `ALLOWED_ORIGINS`에 앱을 여는 주소(`https://kig0402.github.io` 등)가 있는지 확인 |
| 사진이 R2에 안 올라감 | 로그인 여부 + 설정 › 저장소의 Worker URL 저장 여부 확인 (미설정 시 로컬 폴백) |
| `502 r2-delete-failed` | R2 API 토큰 권한(Object Read & Write·해당 버킷)과 `R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` 확인. 실패한 사진은 R2에 남고 앱이 경고 토스트로 알려줍니다 |
| 영구 삭제했는데 사진이 R2에 남음 | Worker가 v1.2.0 이상인지 `/health`의 `version` 확인(구 v1.1.0에는 `/object/delete`가 없어 404) |
| 저장소 카드에 `조회 실패 · 로컬 추정치` | Worker가 v1.3.0인지 `/health`의 `version` 확인(구 버전에는 `/stats`가 없어 404). `502 r2-stats-failed`면 R2 API 토큰 권한(Object Read & Write·해당 버킷) 확인 후 [새로고침] |
| AI 삽화 모달에 "Cloudflare Worker URL이 필요해요" | 설정 › 저장소의 **R2 Worker URL** 이 비어 있음 (앱은 Worker URL 하나로 사진 보관과 AI 삽화를 함께 씀) |
| AI 삽화 모달에 "로그인이 필요해요" | 하루투두(Firebase) 계정 로그인 전에는 만들지 않음 |
| `503 ai-not-configured` | Worker에 Workers AI 바인딩이 없음 — Settings → Bindings → Workers AI, 변수 이름 `AI` 추가 후 재배포. `/health` version이 1.4.0인지 확인 |
| `429 daily-limit` "오늘 무료 AI 삽화 한도를 다 썼어요…" | 하루 무료 10,000 뉴런 소진(약 57장). 한국 시간 오전 9시(00:00 UTC)에 초기화 |
| `429 ai-busy` | Cloudflare 쪽 일시 용량 부족(3040) · 잠시 후 [다시 시도] |
| AI 삽화가 자꾸 옛 Gemini 오류를 냄 | 앱이 구버전(v1.3.0 이하) — 새로고침 후 v1.3.1 이상인지 확인. 예전 `daylog.geminiApiKey.v1` 값은 무시되며 지워도 되고 남아도 무해 |
