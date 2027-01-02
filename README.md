# 📓 데이로그 (DayLog) v1.3.7 — 상세 탐색 방향 최신순 통일(스와이프·PC 버튼‹›·키보드 ←→) · PC 3단 상세 버튼(v1.3.6) · 일기 하단 댓글(v1.3.5)

> Day One의 차분한 저널 감성을 바탕에 두고 **‘과거의 오늘’**·**사진이 꽉 찬 캘린더**·**기상청 날씨 스냅샷**·**3패널 스와이프 캘린더**·**전체 일기 PDF 내보내기**·**지문 잠금**·**Cloudflare R2 사진 보관**·**Day One JSON 이사 마법사**를 담은 정적 PWA입니다.
> 빌드 도구 없이 정적 HTML/CSS/JS로 동작하며, 오프라인에서도 100% 열립니다.

- **최신 버전**: **v1.3.7** (asset v1.3.7 · Worker v1.4.0) — 상세 일기 탐색 방향을 **최신순 `[미래(더 최신) | 현재 | 과거(더 오래됨)]`**으로 전면 통일(모바일 왼쪽 밀기=과거·오른쪽 밀기=미래 · PC `‹`=더 최신/`›`=더 오래된 · 키보드 `←`=더 최신/`→`=더 오래된) → 아래 **1.29 절** 참고. (v1.3.6: PC 상단 버튼 → 1.28 절 · v1.3.5: 댓글 → 1.27 절 · v1.3.4: R2 동기화 → 1.26 절)
- **버전/상태**: **v1.2.9** (asset **v1.2.9**) — v1.2.9(① **Day One `.zip`(JSON + `photos/` 폴더) 사진 자동 가져오기** — 외부 CDN 없이 브라우저 내장 **`File.slice()` 로 EOCD(중앙 디렉터리)만 먼저 읽어 인덱싱(ZIP64 EOCD64·로케이터·확장 필드 지원)** → 사진 1장씩 `slice()` + **`DecompressionStream('deflate-raw')`**(STORE=0 그대로) → **400px 썸네일(`src`) + 1600px WebP(`fullSrc`)** → **Cloudflare R2 `daylog/<uid>/photos/<entryId>_<pos>_1600.webp` 업로드**(기존 `r2.uploadBlob` presignPut 재활용) → **기존 일기(`uuid`/`id=do-uuid` 일치)는 새로 만들지 않고 글·날짜 100% 보존한 채 없는 사진만 연결**(`dayoneMd5` 이미 연결 시 건너뜀 = **재실행 멱등**) · 새 일기는 본문+사진 함께 생성 · `photos/<md5>.<ext>` **대소문자 무관·jpg↔jpeg/heif↔heic 별칭·`*/photos/` 접두 허용** · 미리보기(새 일기 N편 · 기존 일기(건너뜀) M편 · 연결할 사진 K장 · 이미 연결된 사진 J장 · ZIP에 없는 사진 L장) + **[가져오기 시작]/[취소]** + 진행 바 **`사진 12 / 145장 처리 중…`** + **[중단]**(이미 올린 사진 유지·같은 ZIP 재선택 시 이어받기) + **`새 일기 N편 · 사진 K장 R2 연결 완료`** · HEIC 등 디코딩 불가 형식은 크래시 없이 **`건너뜀(지원 안 되는 형식)`** 집계 · Firestore에는 **`r2Key` + `dayoneMd5` + `thumb`(400px dataURL, 문서 900KB 안전 한도일 때만) + 메타**만(**`fullSrc` 절대 없음**) · R2 미연결이면 **`먼저 설정 › 저장소에서 Cloudflare R2를 연결해 주세요`** 안내(JSON 텍스트 가져오기는 그대로) ② **상세 3패널 캐러셀 [이전 | 현재 | 다음]** — v1.2.8 의 단일 시트 교체·스프링 튕김을 폐기하고 `.detail-track`(폭 300%) 이 **손가락 `dx` 를 따라 1:1 로 이어지며 실제 이웃 일기 패널이 화면 안으로 그대로 따라 들어온다**(드래그 중 현재+다음 패널이 나란히) · 손을 놓으면 **`cubic-bezier(0.22, 1, 0.36, 1)` 220ms** 로 이웃(-200%/0%) 또는 제자리(-100%)에 **스프링·오버슈트 없이** 정착 · **`transitionend` 순간 패널 DOM 노드를 한 칸 재사용·이동하고 트랙을 즉시 `transition:none; translate3d(-100%,0,0)` 로 무깜빡임 리셋** + 새로 바깥에 생긴 인접 패널 1개만 quiet 렌더(R2 사진 비동기 hydrate) · 임계 `min(64px, 뷰포트×0.18)`/빠른 플릭 · **연속 3연타도 정확히 3편**(정착 중 새 터치는 그려진 위치에서 이어받아 앞선 이동을 먼저 반영) · 양 끝은 없는 쪽 패널을 밀 수 없어 **`dx×0.25` 감쇠 + 토스트(`가장 최근/오래된 일기예요 · 다음/이전 일기가 없어요`)** · 아래로 쓸어내려 닫기 `260ms` 스냅백·좌측 엣지 양보 24px·방향 락 8px/1.1·가로 스크롤 사진 영역만 양보·키보드 ←/→ 모두 공존) + v1.2.8(① **일기 상세 좌우 스와이프 경량 1단계 전환** — 실기기 영상에서 확인된 (200ms 아웃 → 빈 화면 **블랭크 133~483ms** → 200ms 인) 2단계를 없애고, 손을 뗀 현재 오프셋에서 DOM 을 먼저 교체한 뒤 **`transform`+`opacity` 만 1번에 140~190ms `cubic-bezier(0.22, 1, 0.36, 1)`** 로 제자리 복귀(블랭크 0ms·교체 시점 X = 손 뗀 위치 그대로·`decoding="async"`·R2 `presignGet` 로드는 슬라이드가 끝난 뒤 hydrate) ② **터치 씹힘 0** — 전환(스냅백·슬라이드) 중 새 터치가 오면 `sheetMotionFreeze` 로 현재 그려진 위치에서 즉시 이어받아 끌기(**연속 3연타도 정확히 3편 도착**)·방향 락 첫 `8px` `|dx|>|dy|×1.1`·애매한 대각선은 `16px` 까지 보류 후 우세 축·상세 좌측 엣지 양보 **24px**(시스템 제스처 존, 30~48px 엄지 스와이프도 먹힘)·**실제 가로 스크롤(`scrollWidth>clientWidth`) 영역만** 사진 양보(사진 1장 히어로·스크롤 안 되는 `.detail-photos` 위에서 일기 전환)·`touchmove` 마다 전체 일기 재정렬 제거(제스처 시작 때 1회 `order` 캐시)·드래그 중 `backdrop-filter` off·스와이프 직후 클릭 차단 220ms + **버튼류는 예외(탭 즉시 동작)** ③ v1.2.7 유지: 쓸어내려 닫기 260ms 스냅백·캘린더 헤더 1줄·추억 🎲 랜덤 바·상세 하단 바 제거) + v1.2.7(① 캘린더 하단 미리보기 헤더(`#dayPanel .dp-head`, 모바일 `<900px is-cal-view`) **항상 한 줄** — 날짜·편수·날씨 칩·`+ 쓰기` 를 같은 수평선에(글자 배율 상한 `min(--font-scale, 1)`·슬림 간격/패딩) → 날씨 있는 날↔없는 날, 한 자리 일↔두 자리 일 전환 시 헤더 38px 고정 · 달력·미리보기 크기 흔들림 **0.00px** · 360×780·130% 최장 `"2026년 12월 31일 (목) · 1편 ☀️ -12° 맑음 + 쓰기"` 잘림 0 ② **일기 상세 좌우 스와이프** — 오른쪽=이전(과거)·왼쪽=다음(최신) 일기로 슬라이드 전환(방향 락·임계 64px·양 끝 고무줄+토스트·엣지/사진 가로 스크롤 양보·scrollTop 0 리셋·R2 자동 로드·키보드 ←/→) ③ **스냅백 끊김 0** — 아래로 살짝 당겼다 놓기/좌우 스와이프 취소 시 rAF 스로틀 + `translate3d(0,0,0)` 260ms 복귀 · `transitionend` 뒤에만 정리(키프레임 `sheetUp` 재실행·DOM 재렌더·스크림 점프 0) ④ **추억 탭 정리** — 오늘이 아닌 날의 중복 배너 삭제 · 날짜 바 확대(높이 38px·화살표 38×38) + 좌측 묶음/우측 **🎲 랜덤**(실제 일기 있는 M-D 중 무작위·현재 날짜 제외) · 130% 최장 라벨도 한 줄 ⑤ **상세 하단 중복 [수정·삭제] 바 제거**(상단 우측 ✏️/🗑️ 유지 · 본문이 하단 안전영역까지 스크롤) · 웹 전용) + v1.2.6(캘린더 하단 미리보기 `#dayPanel` 일기 카드 제목을 항상 **1줄 말줄임**(`.dp-card-title` · 긴 제목·공백 없는 제목은 끝이 … · `.dp-card`/`#dayPanel` `min-width: 0` 고정) · 본문 요약 **2줄 고정 높이**(빈 본문도 같은 높이) + `.dp-card-body` 최소 높이 82px(사진 유무 무관) → **짧은 제목(5자) ↔ 긴 제목(50자+) 전환 시 `.cal-grid` 폭·높이 · `#dayPanel` 폭·높이 · 날짜 칸 크기 변화 0.00px** · 날씨 `16° 16°` 중복 표기 → `16°` 한 번만(`weatherSnapshot()` · `temp:16, label:"", text:"16°"`) · 웹 전용) + v1.2.5(목록 탭 년·월 헤더 `.month-head` **밀어올리기**(sticky section header push — 각 월 `<section class="month-group">` 안에서 헤더가 `#listContainer` 상단 top:0 에 붙고 다음 월 헤더가 이전 헤더를 빈틈 없이 밀어 올림 · 불투명 배경 var(--bg) 라이트·다크 비침 0 · PC ≥900px 는 v1.2.4 그대로) · 캘린더 세로 배분 역전(남은 공간은 달력 그리드가 차지 `grid-auto-rows: 1fr` 로 날짜 칸 확대 · `#dayPanel` 은 내용 높이만큼만 `max-height: 36dvh` 내부 스크롤 → 5주 달 카드 아래 큰 흰 여백 202→11px · 날짜 숫자 12.5px) · 추억 탭 사진 없는 글 히어로 카드 색을 검정에 가깝던 배경 → 앱 기본 하늘색 톤(라이트 `#F0F7FF→#DCEEFF→#C7E2FD`+진한 네이비 글자 · 다크 `#13263B→#1B3654`+밝은 글자 · 사진 카드는 기존 어두운 오버레이+흰 글자 유지)) + v1.2.4(모바일 상단 ‘데이로그’ 앱 제목 바(`.topbar` — 로고·제목 + 🔍 검색 + 🔒 잠금) 전 탭 삭제 · `.main` 상단 여백 = 상태바 안전영역 + 8px · 4탭 100dvh 계산에서 56px 헤더 제거 · 설정·백업 ‘설정 · 백업’ 제목 잘림 해결 · 추억 탭 날짜 바 `‹ [M월 D일 오늘] › [📅 날짜 선택 ▾]` 항상 한 줄(nowrap · gap 6px · 34px 버튼 · 글자 최대 110% 상한) + 슬림(위아래 여백·margin 축소, 헤더→연도 칩 8px) · 캘린더 칸 간격 4→6px · 칸 비율 1/1→1/1.1) + v1.2.3(작성/수정 모달 상단 슬림화 — 날짜·시간·날씨 한 줄 메타 · 사진/AI 하단 슬림 액션 바 · 샘플 사진/긴 안내문 제거 · 앱 상단 ‘데이로그’ 헤더 전 탭 fixed 고정 · 목록·추억·설정·백업 100dvh 고정 헤더 + 내부 스크롤 · 과거의 오늘 배너 슬림 · 초기 자동 연결 성공 토스트 제거) + v1.2.2(모바일 캘린더 한 페이지 고정 · 미리보기 내부 스크롤 · + FAB 가림 0px) + v1.2.1(키보드 여백 황금 비율 · 지문 두 번 인식 수정 · 캘린더 인라인 미리보기 · 설정 톤 정리 · 앱 최신 버전 새로고침) + v1.2.0(긴 글 작성 키보드 커서 여유공간·설명 문구 정리) + v1.1.0(Firebase 실연동·IndexedDB 캐시·3,032편+ 대용량·Android `BiometricPrompt`·R2 Worker) + **설정 › 화면**(시스템 자동 테마·글자 크기 80~130%·5% 단위 게이지) + **매월 1일 자동 JSON 백업** + **좌측 엣지 스와이프 뒤로가기** + **이탈 시 0ms 즉시 자동 저장** + **AI 삽화(사진 없는 일기 전용 · 미리보기 확인 모달 · AI 삽화 배지)** + **실기기 터치 쓸어내려 닫기/엣지 스와이프 보강 · 잠금 화면 자동 지문인식 · 서비스워커 Network-First 자동 갱신** + **캘린더 날짜 테두리 잘림 수정 · 년월 터치 날짜 이동 팝업 · 캘린더 탭 재터치 오늘 복귀 · 추억 날짜(월·일) 선택 · Android 시스템 뒤로가기 통합 가드 · 캘린더 셀 날씨 제거 · 캘린더 좌우 스와이프 최적화(touch·rAF·transitionend·패널 재사용)** + **R2 1600px 본문용 업로드·완료/실패 토스트 · r2Key 사진 presignGet 자동 로드 · 사진 [고화질 저장]** + **휴지통 영구 삭제·모두 비우기·30일 만료 자동 정리 시 R2 사진도 Worker `/object/delete`로 함께 완전 삭제(공유 키 보존 · 휴지통 보관 중에는 삭제 안 함)** + **실제 R2 사용량 표시(Worker v1.3.0 `GET /stats` · 실제 버킷 파일 수·바이트·10GB 대비 % · 30초 캐시 · [새로고침] · 미로그인/오프라인/실패 정직 표기)** + **일기 상세 모달 긴 주소 가로 넘침 수정(주소 칩 자연 줄바꿈 · 가로 넘침 0px)** + **지문 잠금 해제 성공 토스트 제거(성공 시 조용히 열림 · 실패/취소 안내 유지)** + **긴 글 작성 키보드 커서 여유공간(visualViewport 키보드 감지 · 모달을 키보드 위 가시 영역에 맞춤 · 하단 여백 max(160px,35vh) · 커서 키보드 상단 130px 안전 여백 · 손으로 올려 둔 위치 유지 · autoGrow scrollTop 복원)** + **설정·목록 설명 문구 정리(계정 기술정보 박스·잠금/날씨/AI/R2 안내 문단·매월 자동 백업 버튼 아래 설명·목록 하단 요약 3블록 삭제, 기능·버튼·스위치·입력칸 유지)**
- **공개 배포**: https://kig0402.github.io/daylog/ · 저장소: https://github.com/kig0402/daylog (GitHub Pages · `main` 루트 · HTTPS)
- **실행**: `python3 -m http.server 8080` 후 `http://localhost:8080/` (또는 아무 정적 서버)
- **v1.0.1 기능 100% 유지**: 기상청 날씨·일기별 스냅샷, 3패널 캘린더 스와이프, PDF 인쇄 미리보기(`window.print()` → PDF 저장), 휴지통 30일, 잠금 화면, Day One JSON 이사 마법사, JSON/ZIP/Markdown 내보내기

---

## 1. 파일 구조

```
daylog/
├── index.html                  # 앱 셸(4탭 · 3패널 캘린더 · PDF 미리보기 · 잠금 화면 · 아이콘 스프라이트 · Firebase compat SDK 10.14.1 로드)
├── styles.css                  # 디자인 시스템(라이트/다크, 모바일 390 / PC 1280) + @media print + v1.1.0 계정/R2/진행률 + v1.1.1 --font-scale·화면 카드·엣지 인디케이터 스타일
├── app.js                      # 상태·렌더링·상호작용 + IndexedDB 캐시 + Firebase 실연동 + DayLogNative 브리지 + 배치 가져오기
├── r2-client.js                # Cloudflare R2 Presigned PUT/GET + deleteObject(영구 삭제) 클라이언트 (Worker URL은 localStorage에만)
├── cloudflare-worker/
│   ├── worker.js               # 복사-붙여넣기 배포용 Worker v1.4.0 (Firebase ID 토큰 RS256 검증 → 5분 만료 R2 Presigned URL · POST /object/delete 서버-사이드 SigV4 DELETE · GET /stats 서버-사이드 SigV4 ListObjectsV2 읽기 전용 · POST /ai/illustrate Cloudflare Workers AI 무료 삽화)
│   ├── wrangler.toml.example   # wrangler.toml 예시(값만 채우기 · [ai] binding = "AI" 포함)
│   └── README.md               # R2 연결 3단계 + Workers AI 삽화(/ai/illustrate) 가이드
├── sample-data.js              # 한국어 샘플 일기 18편 + 사진 19장 매핑 (샘플 모드 전용)
├── samples/
│   ├── dayone-sample.json      # Day One JSON 표준 형식 샘플 (6편)
│   └── dayone-sample.js        # 샘플 Day One 데이터(로컬 검증용)
├── assets/p01.jpg ~ p19.jpg    # 오프라인 포스트카드 사진 19장
├── icon.svg · icon-192.png · icon-512.png
├── manifest.webmanifest        # PWA 매니페스트
├── sw.js                       # 서비스워커 (daylog-v1.2.9, 앱 셸 30개 캐시 · HTML/JS/CSS는 Network-First · 이미지만 Cache-First)
├── README.md                   # 이 문서
└── tools/                      # 로컬 검증 전용 (.gitignore로 저장소 제외)
    ├── harness.mjs             # 로컬 서버 + Playwright 오프라인 컨텍스트 하네스
    ├── verify.mjs              # v1.0.1 회귀 132체크 (v1.1.1에서도 132/132 PASS · 테마 토글 경로만 설정 › 화면으로 갱신)
    ├── verify-v110.mjs         # v1.1.0 신규 66체크 (IndexedDB·Firebase 목·3,032편·브리지·R2)
    ├── verify-v111.mjs         # v1.1.1 신규 109체크 (화면 설정·월간 백업·엣지 스와이프·이탈 즉시 자동 저장)
    ├── verify-v113.mjs         # v1.1.3(asset) 신규 63체크 (AI 삽화 노출 조건·미리보기 모달·붙이기/다시 만들기/취소·배지·삭제·키 설정·닫기 4종)
    ├── verify-v114.mjs         # v1.1.4(asset) 신규 72체크 (실제 터치(CDP)·쓸어내려 닫기·엣지 스와이프 x=36·잠금 자동 지문인식·SW Network-First·오프라인 폴백)
    ├── verify-v115.mjs         # v1.1.5(asset) 신규 90체크 (테두리 잘림 0px·날짜 이동 팝업·탭 재터치 오늘 복귀·추억 날짜 선택·시스템 뒤로가기 통합 가드·셀 날씨 제거·스와이프 최적화)
    ├── preview-v115.mjs · compose_previews_v115.py  # v1.1.5 미리보기 PNG 캡처/합성
    ├── preview-ai.mjs · compose_previews_v113.py · ai-mock1.png · ai-mock2.png  # AI 삽화 미리보기 PNG 캡처/합성(모의 응답)
    ├── firebase-mock.js        # 오프라인 Firebase compat 목 (실제 Firebase 무연결)
    ├── verify-v116.mjs         # v1.1.6(asset) 30체크 (1600px 업로드·토스트·r2Key 자동 로드·[고화질 저장])
    ├── verify-v117.mjs         # v1.1.7(asset) 29체크 (휴지통 이동/단건/비우기/30일 만료 R2 삭제·공유 키 보존·실패 토스트)
    ├── verify-v118.mjs         # v1.1.8(asset) 35체크 (실제 R2 사용량 /stats·30초 캐시·새로고침·실패 정직 표기 + 일기 상세 긴 주소 가로 넘침 0px)
    ├── verify-v119.mjs         # v1.1.9(asset) 17체크 (지문 잠금해제 성공 토스트 제거 — 네이티브·WebAuthn·폴백 성공 토스트 0 · 실패/취소 안내 유지 · 미리보기 안내 유지)
    ├── verify-v120.mjs         # v1.2.0(asset) 24체크 (키보드 420px 시뮬레이션 — 모달 가시 영역 맞춤·하단 여백·긴 글 34줄 커서 100px+ 여유·수동 스크롤 유지·130%·adjustResize·닫힘 복귀·회귀)
    ├── verify-v120-settings.mjs # v1.2.0(asset) 20체크 (설정·목록 설명 문구 7곳 삭제 — 로그인/APK·웹 샘플·목록 사이드 · 유지 컨트롤 동작 · pageerror 0 · 넘침 0px)
    ├── verify-v121.mjs         # v1.2.1(asset) 57체크 (키보드 84px 황금 비율·실기기 조건 재현·지문 두 번 인식 가드·캘린더 인라인 미리보기·설정 톤 정리·앱 최신 버전 새로고침)
    ├── verify-v122.mjs         # v1.2.2(asset) 43체크 (모바일 캘린더 100dvh 한 페이지 고정·6주/5주 달력·1편 미리보기 무스크롤·3편 내부 스크롤·+ FAB 가림 0px·스와이프·130%·PC 회귀)
    ├── verify-v123.mjs         # v1.2.3(asset) 136체크 (작성창 상단 한 줄 메타·하단 슬림 사진/AI 바·제목 200px+ 상승·사진/AI 동작·키보드 298px·4탭 고정 헤더+내부 스크롤·자동 연결 토스트 0건·PC 회귀)
    ├── verify-v124.mjs         # v1.2.4(asset) 183체크 (추억 날짜 바 한 줄 360×780·390×844 × 100/115/130% · 최장 라벨 12월 31일 오늘/목요일 · 버튼 5종 동작 · 슬림 카드 y · topbar 삭제 4탭 고정 헤더+내부 스크롤 · 설정·백업 제목 잘림 0 · 캘린더 간격 6px·1/1.1·6주 한 페이지·5주 페이저 · PC 회귀)
    ├── preview-v124.mjs · preview-datebar-v124.mjs · compose_previews_v124.py  # v1.2.4 미리보기 캡처/합성(4탭 한눈에 · 날짜 바 전/후)
    ├── verify-v125.mjs         # v1.2.5(asset) 98체크 (목록 월헤더 sticky 밀어올리기 좌표 실측·라이트/다크 배경 비침 0·130%·더 보기 월 합침·검색/태그/재터치 · 캘린더 빈 여백 제거·셀 확대·3편 내부 스크롤·스와이프·130% · 추억 글 카드 하늘색 대비 · PC 회귀)
    ├── preview-v125.mjs · compose_previews_v125.py  # v1.2.5 미리보기 캡처/합성(월헤더 밀어올리기 3단계 · 캘린더 전/후 · 추억 카드 하늘색)
    ├── verify-v126.mjs         # v1.2.6(asset) 51체크 (미리보기 제목 1줄 말줄임·카드 높이 고정·.cal-grid/#dayPanel 크기 변화 0.00px — 짧은/긴/공백없는/본문없는/사진/긴본문 날 × 390×844·360×780 × 100%·130% · 날씨 16° 한 번 · v1.2.5 회귀 · PC)
    ├── preview-v126.mjs · compose_previews_v126.py  # v1.2.6 미리보기 캡처/합성(짧은 제목 vs 긴 제목 전환 전/후 비교)
    ├── verify-v128.mjs         # v1.2.8(asset) 127체크 (경량 1단계 전환·블랭크 0·연속 3연타·대각선·엣지 24px·스크롤 없는 사진 영역·탭 즉시 동작·3,019편 order 캐시 + v1.2.7 회귀)
    ├── preview-v128.mjs · compose_previews_v128.py  # v1.2.8 미리보기 캡처/합성(영상 실측 전환 타임라인 vs v1.2.8 단일 슬라이드)
    ├── gen-v129-fixtures.py   # v1.2.9 검증용 Day One .zip 픽스처 생성(STORE+DEFLATE 혼합·HEIC 더미·ZIP64 변형·JSON 회귀)
    ├── verify-v129.mjs         # v1.2.9(asset) 63체크 (ZIP 리더·ZIP64·사진 자동 연결·1600px WebP→R2·Firestore thumb/900KB·기존 일기 보존·dayoneMd5 멱등·중단→이어받기·R2 미연결 안내·JSON 회귀 + 상세 3패널 캐러셀·연속 3연타·경계·쓸어내려 닫기·엣지·키보드 + v1.2.8 회귀)
    ├── preview-v129.mjs · compose_previews_v129.py  # v1.2.9 미리보기 캡처/합성(ZIP 미리보기/진행/완료/연결된 사진 상세 · 3패널 캐러셀 드래그 중간 프레임)
    ├── verify-v127.mjs         # v1.2.7(asset) 114체크 (캘린더 헤더 1줄·날씨 유무/한자리 일 전환 크기 변화 0.00px × 390×844·360×780 × 100%·130% · 상세 좌우 스와이프·엣지/사진 양보·경계 토스트·R2 자동 로드·키보드 · 스냅백 끊김 0 · 추억 배너 삭제·날짜 바 확대·🎲 랜덤 · 상세 하단 바 제거 · v1.2.6/v1.2.5 회귀 · PC)
    ├── preview-v127.mjs · compose_previews_v127.py  # v1.2.7 미리보기 캡처/합성(캘린더 헤더 1줄 전/후 · 상세 스와이프 전환 · 추억 날짜 바 정리+랜덤)
    ├── test-worker.mjs         # Cloudflare Worker 단위 테스트 17체크 (v1.3.0 · SigV4 독립 대조 포함)
    ├── test-worker-stats.mjs   # Worker GET /stats 단위 테스트 20체크 (v1.4.0 · ListObjectsV2 페이지네이션·SigV4 독립 대조·읽기 전용)
    ├── test-worker-ai.mjs      # Worker POST /ai/illustrate 단위 테스트 36체크 (v1.4.0 · Workers AI 모의 binding · 401/403/503/429/400/502 · 텍스트 폴백·뉴런 계산)
    ├── verify-v131.mjs         # v1.3.1(asset) 신규 검증 — Cloudflare Workers AI 전환(모의 /ai/illustrate · Firebase 목 · 390×844 · PC 1440×900 · 130%)
    ├── verify-v132.mjs         # v1.3.2(asset) 신규 검증 — 작성/수정 커서 스크롤(수정 50줄+가상 키보드 844→480 · adjustResize · 한글 IME · PC · 다크 · 회귀)
    ├── verify-v133.mjs         # v1.3.3(asset) 신규 검증 — 작성/수정창 네이티브 스크롤(JS 높이/스크롤 보정 0 · kb-compact · adjustResize · 이중 축소 · 한글 IME · PC · 다크 · 회귀)
    ├── ai-mock1.jpg · ai-mock2.jpg  # AI 삽화 모의 응답용 JPEG(640×480) — verify-v131/preview-v131 전용
    ├── test-worker-delete.mjs  # Worker POST /object/delete 단위 테스트 19체크 (401/403/400·서버-사이드 SigV4 DELETE 서명 대조·204/404/502)
    ├── verify-report.json / verify-v110-report.json / verify-v111-report.json / worker-test-report.json
    ├── offline-sw.mjs          # 서비스워커 오프라인 동작 확인
    ├── live-smoke.mjs          # 라이브 URL 스모크 체크
    ├── gen_images.py · previews*.mjs · compose_previews*.py · shot.mjs · pdf_text.py
```

## 1.5 v1.1.1 핵심 — 화면 설정 · 월간 자동 백업 · 뒤로가기 자동 저장

- **설정 › 화면 카드** (설정·백업 첫 섹션)
  - **화면 테마**: `시스템 자동`(기본) / `라이트` / `다크` 3단 세그먼트 · 상단 헤더의 🌙 토글 제거(검색·잠금만 유지)
  - `window.matchMedia('(prefers-color-scheme: dark)')` `change` 리스너로 폰 주간/야간 변경 시 앱 테마·`meta[theme-color]`·`DayLogNative.setSystemTheme()` 실시간 자동 전환 (v1.1.0에서 저장된 테마는 1회만 시스템 자동으로 마이그레이션)
  - **글자 크기 게이지**: `−` / 슬라이더 / `+`, **80%~130% · 5% 단위 · 기본 100%**, `:root --font-scale`로 모든 글자 크기(`calc(Npx * var(--font-scale))`) 확대·축소, `localStorage daylog.fontScale.v1` 영구 저장, PDF 종이(`#pdfPaper`)는 고정 100%
- **글자 밀림 근본 수정**: `.section-title`을 `flex-direction: column; align-items: flex-start; gap: 3px`로 세로 스택 + `h2 white-space: nowrap` → `저장 / 소`·`계정 · / 동기화` 낱글자 줄바꿈 0건. R2 카드 수치 카드는 `minmax(calc(130px * var(--font-scale)), 1fr)`로 큰 글자에서 자동 1열, 칩·헤더 줄바꿈, PC 계정 입력칸 그리드 넘침도 0으로 수정
- **매월 1일 자동 백업** (`설정·백업 › 백업 & 이사`): 스위치 ON/OFF(`localStorage daylog.monthlyBackup.v1`), 매달 처음 앱을 열 때(그 달 미백업 상태) 일기 전체를 **`daylog-latest-backup.json`**으로 1회 자동 다운로드(`lastMonthlyBackupYM`으로 같은 달 중복 방지 · 빈 일기장 0편이면 생략). 완료 토스트의 **[PDF 백업도 열기]** 원탭 버튼으로 PDF 인쇄 미리보기를 열고, *무인 자동 PDF·고정 파일명 덮어쓰기는 앱 네이티브 업데이트(versionCode 3)가 필요*하다고 카드에 안내
- **좌측 엣지 스와이프 뒤로가기**: `startX <= 28px`에서 오른쪽으로 `dx >= 65px` + 수평 우세(`dx > |dy| * 1.4`)이면 발동. 드래그 중 왼쪽 끝에 반투명 원형 `‹` 인디케이터가 따라 나오고 임계값 통과 시 강조. 우선순위: 확인창 → PDF 미리보기 → 날씨 보정 패널 → 작성/수정 모달 → 상세 → 휴지통 → 캘린더 날짜 시트 → 직전 탭(`tabHistory`) → 목록 탭. 지문 잠금 화면에서는 무시, 캘린더 3패널 스와이프는 `startX > 28px`에서만 시작해 충돌 0
- **이탈 시 0ms 즉시 자동 저장**: 작성/수정 모달에서 엣지 스와이프 · 바깥 여백(배경) 터치 · ESC · Android 뒤로가기(`popstate` 가드) · `visibilitychange` · `pagehide`로 나갈 때 2초 자동저장을 기다리지 않고 즉시 저장. 새 글은 제목·본문·위치·사진·태그 중 하나라도 있으면 **일기로 즉시 저장**(빈 글은 생성 0, 토스트 `작성 중인 글을 자동 저장했어요`), 수정 글은 **직전 원본을 `revs` 스냅샷에 먼저 보관**한 뒤 변경 내용을 즉시 저장(`변경 내용을 자동 저장했어요`)하고 IndexedDB까지 플러시

## 1.6 v1.1.3 (asset) 핵심 — AI 삽화 (사진 없는 일기 전용 · 미리보기 확인 모달)

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.3`, SW 캐시 `daylog-v1.1.3`.
- **노출 조건**: 일기 **상세 모달**과 **작성/수정 모달**에서 `photos.length === 0`(사진이 없는 일기)일 때만 조용한 보조 버튼 **`🎨 AI 삽화 만들기`**를 보여줍니다(사진이 있으면 숨김 · 사진을 빼면 다시 표시). 완전 빈 글(제목·본문 모두 없음)이면 모달을 열지 않고 짧은 안내 토스트, 제목만 짧아도 날짜·계절·날씨·장소를 바탕으로 기본 프롬프트가 만들어집니다.
- **Google Gemini 이미지 생성**: `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent`, 헤더 `x-goog-api-key`, 본문 `contents[0].parts[0].text`(제목·본문 발췌 480자·계절·날씨·장소·화풍·분위기) + `generationConfig.responseModalities ["IMAGE"]` · `imageConfig.aspectRatio "4:3"`. 응답 `candidates[].content.parts[].inlineData`/`inline_data`를 data URL로 읽습니다.
- **API 키 보관**: 브라우저 `localStorage daylog.geminiApiKey.v1` **에만** 저장(입력칸 password · 저장/해제). JSON·ZIP·PDF 백업 파일과 저장소·코드에는 포함되지 않습니다. 키가 없으면 안내 + **[설정 열기]** 버튼만 보여주고 **가짜 그림을 만들지 않습니다**(Gemini 요청 0건).
- **설정 › AI 삽화 카드**: 설정·백업 탭의 날씨 카드 아래 — 키 입력/저장/지우기, 상태 문구, 모델·화풍·압축 안내. (저장 시 `daylog.geminiApiKey.v1`, 삽화 생성 시 일기 제목·본문 일부·날씨·장소가 Google Gemini API로 전송됨을 명시)
- **화풍 3종 + 분위기 한 줄**: `수채화`(기본) · `필름 스케치` · `미니멀 일러스트` 칩 + 선택적 한 줄 분위기 입력. 마지막 선택은 같은 세션에서 유지됩니다.
- **미리보기 확인 모달 (핵심)**: 생성 중 스피너 → 완성 시 **바로 일기에 저장하지 않고** 큰 미리보기 + `[이 그림 붙이기]` · `[다시 만들기]` · `[취소]` 3버튼. 이 시점 일기 `photos`는 여전히 0장입니다. 미리보기 모달은 **좌측 엣지 스와이프 · 바깥 배경 터치 · ESC · 쓸어내려 닫기 · Android 뒤로가기** 모두 “취소 = 일기 무변경”. 오류(401/403 키, 429 한도, 404 모델, 5xx, 안전 필터 SAFETY, 네트워크)는 모달 안에 안내 + [다시 시도].
- **`[이 그림 붙이기]`**: 기존 사진 압축 파이프라인과 같은 **WebP 2벌(400px · 1600px, quality 0.82)**로 변환해 `photos[]`에 **`isAiIllustration: true`**(+ `aiStyle`·`aiStyleLabel`·`aiMood`·`aiModel`·`aiGeneratedAt`·`w400`·`w1600`) 메타로 추가. 상세에서 붙이면 직전 원본을 `revs` 스냅샷(최대 20건)에 보관하고 `rev` +1 · `updatedAt` 갱신 · `persistNow()` · 기존 `queueR2PhotoUpload()` 경로 그대로 호출(로그인+Worker 설정 시 R2 업로드). 작성 모달에서는 `ed.photos`에 들어가고 저장/이탈 자동 저장 시 함께 저장됩니다.
- **`AI 삽화` 배지**: 상세 히어로·갤러리, 목록 카드 썸네일, 캘린더 셀(아주 작게)·날짜 패널 카드, 추억(히어로 카드·타임라인 카드·사진 릴), 작성/수정 타일에서 은은한 유리질 `AI 삽화` 배지로 진짜 촬영 사진과 구분합니다(배지는 `pointer-events:none`).
- **삭제**: 상세의 **[AI 삽화 지우기]**(직전 원본은 이전 버전 스냅샷에 보관 → 즉시 `photos.length === 0` 복귀 · `🎨 AI 삽화 만들기` 버튼 다시 표시), 작성/수정 모달의 사진 빼기(`×`) — 언제든 삭제 가능.
- **동기화 메타**: `cloudPhotos()`·`cloudDocToEntry()`·JSON 내보내기(`exportPayload()`)에 `isAiIllustration`·`aiStyle`를 보존합니다. AI 이미지 원본(data URL)은 기존 사진과 동일하게 Firestore 문서에 넣지 않습니다.

## 1.7 v1.1.4 (asset) 핵심 — 실기기 터치 제스처 · 잠금 자동 지문인식 · 서비스워커 Network-First

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.4`, SW 캐시 `daylog-v1.1.4`.
- **쓸어내려 닫기(실기기 안드로이드 WebView) 보강**: `touchstart` / `touchmove { passive:false }` / `touchend` / `touchcancel` 기반으로 전환(데스크톱 마우스는 pointer 경로로 호환 · 터치 포인터는 무시해 중복 발동 0). `.sheet-grip`·`#dayGrip`에 `pointer-events:auto; touch-action:none` + 보이는 바는 그대로 두고 투명 패딩으로 상하 약 28px 터치 히트 영역 확보(40×33px 상자 · 40×5px 바). 헤더(`.comp-head`·`.dp-head`·`.ai-head`·`.detail-topbar`)에도 `touch-action:none`. 본문 스크롤 영역은 `scrollTop <= 0`에서 아래로 당기는 순간 `preventDefault()`로 브라우저 오버스크롤·`pointercancel`을 차단하고, `scrollTop > 0` 또는 위로 밀면 정상 스크롤. `input/textarea/select/contenteditable/[data-no-swipe]` 위 시작 제외. 임계값 `dy >= 80px` 또는 빠른 아래 플릭(`vy >= 0.45 px/ms && dy >= 28px`). 작성/수정 모달은 `flushComposerOnExit("swipe-down")`로 0ms 자동 저장.
- **좌측 엣지 스와이프 보강**: `EDGE_ZONE` 28px → **48px**, `EDGE_DIST` 65px → **55px**. 터치는 touch 이벤트(`touchmove { passive:false }`)로 수평 오른쪽 스와이프 순간 `preventDefault()` + `‹` 인디케이터 표시. 캘린더 3패널 스와이프(`calPager`)는 같은 `EDGE_ZONE`(48px) 상수로 자동 양보해 중앙 영역(`x > 48px`) 월 이동은 그대로. 지문 잠금 화면에서는 비활성.
- **잠금 화면 자동 지문인식**: `showLock()`이 열리면(앱 첫 실행·백그라운드 복귀 재잠금 포함) `[지문으로 열기]`를 누르지 않아도 **네이티브 `BiometricPrompt`(`requestNativeBiometric`)를 1회 자동 호출**(WebView 포커스 준비 뒤 120ms). 동일 잠금 세션에서 자동 호출은 딱 1회(`lock.autoPrompted`) — 취소/실패 후 자동 재호출 0회, 버튼으로 재시도. `lock.busy`(지문 창이 이미 떠 있음) 중복 호출 금지. `document.hidden`(백그라운드)에서 잠겼을 때는 즉시 호출하지 않고 `visibilitychange` 복귀 시 1회 자동 호출. 브라우저(네이티브 브리지 없음)에서는 자동 호출하지 않고 기존 WebAuthn·버튼 유지.
- **서비스워커 Network-First(구버전 캐시 고착 수정)**: `sw.js`가 앱 셸(`index.html`·`app.js`·`styles.css`·`r2-client.js`·`manifest`·navigate 요청)을 `fetch(req, { cache: "no-store" })` **Network-First**로 받아 성공 시 캐시를 갱신하고, 오프라인/실패 시에만 캐시 폴백(이미지 `assets/*`·`icon*`은 Cache-First 유지). `app.js`는 `register("./sw.js", { updateViaCache: "none" })` + `reg.update()`로 새 SW를 즉시 확인하고, `controllerchange`에서 **기존 SW → 새 SW 교체일 때만**(최초 설치/`clients.claim` 무시 · `swReloaded` 1회 가드 · 작성 모달 `state.editor` 열려 있으면 보류) `location.reload()`로 자동 새로고침.

## 1.8 v1.1.5 (asset) 핵심 — 캘린더·뒤로가기 5건 + 캘린더 셀 날씨 제거 + 스와이프 최적화

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.5`, SW 캐시 `daylog-v1.1.5`.
- **캘린더 날짜 테두리 잘림 수정**: 오늘·선택 셀의 바깥 `box-shadow` 링을 `.cal-cell.is-today::before`/`.is-selected::before`의 **inset 링**(`inset 0 0 0 2px var(--bg), inset 0 0 0 4px var(--accent)`)으로 변경 → `.cal-pager { overflow:hidden }` 경계에서도 1행·1열·7열·막행 어느 칸에서도 **테두리 잘림 0px**(`getBoundingClientRect` 경계 비교로 검증).
- **캘린더 상단 년월 터치 → 특정 날짜 이동 팝업**: `#calTitle`을 `<button>`(CSS `::after` ▾ 힌트 · `white-space:nowrap`)으로 바꿔 탭하면 바텀시트 `#calJumpRoot/#calJumpSheet`가 열려 **`<input type="date">`**(#calJumpDate) + **연/월 선택기**(#calJumpYear/#calJumpMonth 동기화) + 기록 힌트, **[오늘로 이동]**, **[이 날짜로 이동]** 제공. 선택 날짜는 그 달로 이동·하이라이트하고 토스트. ESC · 바깥 배경 · 쓸어내려 닫기 · 시스템 뒤로가기로 닫힘.
- **하단 캘린더 탭 재터치 → 오늘 복귀**: 활성 캘린더 탭을 한 번 더 누르면(`onTabClick` → `calendarTabRetap`) 다른 달/다른 날짜/날짜 시트 상태에서 **오늘 달 + 오늘 날짜**로 부드럽게 복귀 + 토스트 `"오늘(2027년 1월 1일)로 돌아왔어요"`. 이미 오늘이면 조용히 상단 스크롤.
- **추억 탭 날짜(월·일) 선택**: `.mem-datepicker`에 **`📅 날짜 선택 ▾`** 버튼(`#memPickerBtn`) 추가 → `#memPickRoot/#memPickSheet`에서 **월 1~12 × 일 1~31**(윤년 2월 29일까지 · 월별 비활성) 선택. 기록 있는 달·날에 점/건수 힌트(`memPickCounts`)를 보여주고, 날짜를 누르면 즉시 그 **M월 D일의 연도별 추억뷰**를 열어 상단 **`📅 5월 14일의 추억` + [오늘로 돌아가기]** 행이 그대로 동작.
- **Android 시스템 뒤로가기(좌측 엣지 제스처) 통합 히스토리 가드**: 앱 시작 시 `history.pushState({ daylogRoot: true })` **센티넬 1개만 상시 유지**(깊이 고정 · 새로고침 시 `replaceState`로 중복 0). `popstate`(`onNavPopstate`) 우선순위: **날짜 이동/추억 날짜 팝업 → 확인창 → AI 삽화 → PDF → 날씨 보정 → 작성/수정(0ms 자동 저장) → 상세 → 휴지통 → 날짜 시트 → 직전 탭(`tabHistory`) → 목록이면 즉시 종료 대신 `"한 번 더 뒤로가기 하면 앱이 닫혀요"` 토스트 + 2초 종료 창**(2초 안 재입력 시 종료 허용, 지나면 센티넬 자동 재푸시). 지문 잠금 화면에서는 닫지 않고 유지.
- **캘린더 셀 날씨 표기 제거**: 월간 그리드 `.cal-cell`의 날씨 배지(`.cal-wx`/`.has-wx`)를 제거(사진·날짜 숫자·글 점·오늘/선택 테두리만). 작성/수정 모달·일기 상세·목록 카드·추억 탭·날짜 패널 카드의 날씨 표기는 그대로 유지.
- **캘린더 좌우 스와이프 버벅임 수정**: `bindCalendarSwipe()`를 **터치 전담 경로**(`touchstart`/`touchmove{passive:false}`/`touchend`/`touchcancel` · 마우스 pointer 분리 · `EDGE_ZONE=48` 양보 유지)로 전환, 드래그 중에는 **`requestAnimationFrame`으로 `translate3d(px)`만 프레임당 1회 갱신**. `.cal-track`에 `backface-visibility:hidden`·`will-change:transform`, `.cal-panel`에 `contain: layout paint style`, 드래그 중 무거운 `box-shadow` 제거, 셀 이미지 `decoding="async"`. 전환 완료는 `setTimeout` 대신 **`transitionend`(+안전 타이머)**로 감지해 **이미 그려둔 패널 노드를 이동 재사용**(`moveCalNodes`)하고 먼 쪽 1개 패널만 렌더(`groupEntriesByMonth` 1회 순회 공유) → 무전환 위치 리셋 → `void track.offsetWidth` 리플로우로 깜빡임 0.

## 1.9 v1.1.6 (asset) 핵심 — R2 1600px 업로드 · 토스트 · r2Key 사진 자동 로드 · [고화질 저장]

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 데이터·기존 R2 버킷 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.6`, SW 캐시 `daylog-v1.1.6`.
- **1600px 본문용 WebP 업로드(원인 수정)**: `addPhotoFile()`이 400px 썸네일만 `FileReader`로 읽어 `src`에 넣고 1600px WebP(`b1600`)는 버려서 `queueR2PhotoUpload()`가 400px 썸네일(~20KB)을 `_1600.webp` 키로 올리고 있었습니다. 이제 400px는 `src`(목록·캘린더·추억·작성기 썸네일), **1600px는 `fullSrc`**(상세 히어로·갤러리·R2 업로드 원본·[고화질 저장])로 로컬(IndexedDB)에 함께 보관합니다. R2 업로드는 `fullSrc` 우선, 없을 때만 `src` 폴백. AI 삽화(`makeWebpPairFromDataUrl`)도 `fullSrc`를 함께 보관합니다.
- **업로드 토스트**: 실제 업로드가 전부 성공하면 `"사진 N장 R2 업로드 완료!"`(cloud/ok), 일부·전체 실패 시 `"R2 업로드 실패 (N건) · 기기에는 저장됨"`(info/warn). 이미 올라간 사진(0장)·R2 미설정·미로그인(skipped)은 조용히 넘어갑니다. 업로드 성공 시 `r2Key`·`r2UploadedAt`·`r2Bytes`를 사진에 남기고 `stampOfEntry`에 r2Key 지문을 넣어 IndexedDB에도 기록됩니다.
- **Firestore 안전**: `cloudPhotos()`는 허용 필드만 골라 담는 화이트리스트라 `fullSrc`(base64)는 Firestore 문서에 절대 들어가지 않습니다(원격에는 `r2Key`/`localOnly` 메타만). 리비전 스냅샷(`revs`)에는 `fullSrc`를 복제하지 않아 저장 용량을 아낍니다. 임시초안(localStorage)은 한도 초과 시 `fullSrc`만 빼고 400px로 보관합니다.
- **r2Key 사진 자동 로드(presignGet)**: 다른 기기·캐시 삭제 등으로 로컬 `src`가 없고 `r2Key`만 있는 사진은 상세·목록·캘린더·추억·날짜 패널에서 `DayLogR2.presignGet()`의 5분 만료 서명 GET URL로 R2 1600px WebP를 자동 로드합니다(같은 키는 in-flight 공유 + r2-client 45초 캐시 재사용, 로컬 `src`가 있으면 R2 GET 없음). 불러오는 동안 자리표시자(SVG)와 "R2에서 고화질 사진 불러오는 중…" 안내, 실패 시 실패 자리표시자와 "R2 사진을 불러오지 못했어요 · 연결·로그인 확인" 배지를 보여줍니다.
- **[고화질 저장]**: 상세 하단 `#detailPhotoBar`에 사진마다 버튼을 두고, `r2Key`+R2 사용 가능 시 `presignGet` URL로 받은 1600px WebP Blob(파일명 `daylog_YYYY-MM-DD_N.webp`) → 로컬 `fullSrc` → `src` 순으로 폴백해 기존 `triggerDownload(blob URL + a[download])`로 저장합니다(Android WebView 브리지 호환). 완료 시 `"고화질 저장 완료 · <파일명> (1600px WebP)"`, 실패 시 `"고화질 사진을 내려받지 못했어요 · 연결과 로그인을 확인해 주세요"` 토스트.

## 1.10 v1.1.7 (asset) 핵심 — 휴지통 영구 삭제 시 R2 사진 자동 완전 삭제

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 데이터·기존 R2 버킷 내 사용자 사진 5장 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.7`, SW 캐시 `daylog-v1.1.7`, Worker `v1.2.0`.
- **휴지통 이동(소프트 삭제)은 그대로 30일 보관** — R2 삭제를 호출하지 않아 복원하면 사진이 그대로 살아 있습니다. R2 삭제는 **영구 삭제(단건) · 휴지통 모두 비우기 · 30일 만료 자동 정리** 세 경로에서만 실행됩니다.
- **공유 키 보존**: 삭제되는 일기의 `photos[].r2Key` 중 **현재 살아 있는 일기(`state.entries`)나 남아 있는 휴지통 항목(`state.trash`)이 아직 참조 중인 키는 제외**하고 고유 키만 순차 삭제합니다(`collectExclusiveR2Keys` → `deleteR2PhotosForKeys`). 같은 일기의 중복 키는 1회만 지웁니다.
- **30일 만료 자동 정리**: `purgeAt`이 지난 휴지통 항목은 앱 시작·원격 pull 직후·휴지통 열기 시 자동으로 영구 삭제(로컬 + Firestore `deleteDoc` + R2). 기간이 남은 항목은 건드리지 않습니다. 토스트 `"보관 기간(30일)이 지난 일기 N편을 영구 삭제했어요"`.
- **R2 삭제는 Worker가 서버-사이드 SigV4 DELETE** — `r2-client.deleteObject({ idToken, key })` → `POST /object/delete`(Bearer Firebase ID 토큰). Worker가 본인 uid 폴더 키인지 검사한 뒤 `DELETE https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com/<bucket>/<key>`를 `x-amz-content-sha256`(빈 본문 해시)·`x-amz-date`·`Authorization: AWS4-HMAC-SHA256`으로 서명해 보냅니다. **브라우저에 R2 키가 전혀 노출되지 않고, R2 버킷 CORS에 DELETE를 추가할 필요도 없습니다.** R2 `204`/`404`(이미 없음) → `200 { ok:true, key, deleted }`, 그 외 → `502 r2-delete-failed`.
- **토스트**: 삭제된 R2 사진이 있으면 `"R2 사진 N장도 함께 완전 삭제했어요"`(cloud/ok), 일부·전체 실패 시 `"R2 사진 M장은 삭제하지 못했어요 · 연결/로그인을 확인해 주세요"`(info/warn). R2 미설정·미로그인은 조용히 건너뛰고 로컬/Firestore 삭제는 정상 진행합니다(사진은 R2에 남아 유실 없음).
- **Worker v1.2.0**: `POST /object/delete` 추가 — 기존 `/presign/*`와 동일하게 Origin 검사(허용 밖 403)·RS256 ID 토큰 검증(무토큰 401)·`ALLOWED_UIDS` 검사·키 형식(`^daylog/<uid>/photos/[A-Za-z0-9._-]{1,160}$`)·`..` 차단·uid 소유권 검사(타 uid 403 `key-uid-mismatch`). `/health`의 `version`이 `1.2.0`. 기존 `/health`·`/presign/put`·`/presign/get` 동작·바인딩은 그대로입니다.

## 1.29 v1.3.7 (asset) 핵심 — 상세 일기 탐색 방향 최신순 통일 (스와이프 · PC 버튼 · 키보드)

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js` 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.7`, SW 캐시 `daylog-v1.3.7`, `APP_VERSION = 1.3.7`.
- **방향 통일**: 상세 일기 탐색을 Day One 과 같은 **최신순 `[미래(더 최신) | 현재 | 과거(더 오래됨)]`**으로 전면 통일. 정렬을 `detailOrderDesc()`(날짜+시각 내림차순 · 최신→과거)로 바꿔 왼쪽 패널 = 더 최신, 오른쪽 패널 = 더 오래된 일기가 된다.
- **모바일 3패널 캐러셀**: 손가락을 **왼쪽으로 밀기(`dx < 0`) → 오른쪽에서 과거(더 오래된) 일기**가 들어오고, **오른쪽으로 밀기(`dx > 0`) → 왼쪽에서 미래(더 최신) 일기**가 들어온다. 드래그 중 실제 이웃 패널이 1:1로 따라 들어오고, 손을 놓으면 `cubic-bezier(0.22, 1, 0.36, 1)` 220ms 무바운스 정착 → `transitionend`에서 패널 DOM 재사용·`-100%` 무깜빡임 리셋(연속 3연타 유지). 양 끝은 `dx × 0.25` 감쇠 + 방향에 맞는 토스트 — **가장 오래된 일기에서 왼쪽 밀기 = `가장 오래된 일기예요 · 더 오래된 일기가 없어요`**, **가장 최신 일기에서 오른쪽 밀기 = `가장 최신 일기예요 · 더 최신 일기가 없어요`**.
- **PC 3단 상단 버튼(≥1024px)**: **`‹`(`#pcdPrevBtn`) = 더 최신 일기** (`aria-label`/`title` `최신 일기 (‹)`, 최신 일기에서 `disabled`) · **`›`(`#pcdNextBtn`) = 더 오래된 일기** (`aria-label`/`title` `이전(과거) 일기 (›)`, 가장 오래된 일기에서 `disabled`). 클릭 시 즉시 전환 + 2열 목록 선택 하이라이트·스크롤 동기화(`pcRevealSelection`).
- **키보드 `←`/`→`**: **`←` = 더 최신(미래) · `→` = 더 오래된(과거)** — 모바일 상세 모달·PC 3단 공통. 입력창·댓글 입력칸·수정칸 포커스 중이거나 모달/오버레이가 열려 있으면 양보.
- **검증**: `tools/verify-v137.mjs` — 모바일 `dx<0` → 과거·`dx>0` → 미래 진입, 드래그 중 우측 패널에 실제 과거 일기, 경계 감쇠·토스트 방향, 3연타, DOM 재사용·-100% 리셋·무바운스, PC `‹`/`›` 경계 disabled·2열 하이라이트, 키보드 `←`/`→`, 다크 모드·1024px 경계, 모바일 레이아웃 무영향, 이전 버전 회귀 → pageerror 0 · 가로 넘침 0px.
- **미리보기**: `downloads/daylog-v137-swipe-direction.png`.

## 1.28 v1.3.6 (asset) 핵심 — PC 3단 상세 이전/다음 일기 버튼

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js` 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.6`, SW 캐시 `daylog-v1.3.6`, `APP_VERSION = 1.3.6`.
- **PC 전용(≥1024px 3단 패널)**: `#pcDetailPane` 상단 바 왼쪽에 **`‹` 이전(더 오래된 일기)** · **`›` 다음(더 최신 일기)** 버튼 — 모바일 상세 스와이프와 같은 `detailOrderAsc()`(날짜+시각 오름차순) 순서. 툴팁·`aria-label` 명확화, 가장 오래된/최신 일기에서는 해당 버튼 `disabled`. *(v1.3.7에서 최신순 방향으로 통일 — 1.29 절)*
- **전환·동기화**: 클릭 시 즉시 해당 일기로 바꾸고 2열 목록의 선택 하이라이트 + 선택 항목이 보이도록 스크롤(`pcRevealSelection`; 목록 60편 페이지 밖이면 자동 확장, 캘린더/추억은 해당 날짜로 이동).
- **키보드 ←/→**: PC 3단 상세에서도 동작(기존 모바일 상세와 같은 방향 규칙 — `←` 다음/최신, `→` 이전/과거). 입력창·댓글 입력칸·수정칸에 포커스가 있거나 모달/오버레이가 열려 있으면 양보.
- **검증**: `tools/verify-v136.mjs` — PC 3단에서 ‹/› 클릭 전환·경계 disabled·2열 하이라이트/스크롤·댓글 입력 중 ←/→ 비간섭·모바일 레이아웃 무영향 → pageerror 0. 회귀: `verify-v135.mjs`·`verify-v134.mjs`·`verify-v133.mjs`·`verify-v130.mjs`.
- **함께 수정(PC 선택 카드 파란 테두리 잘림)**: 목록 맨 위 선택 카드·캘린더 미리보기 카드·연도별 비교 타임라인 선택 카드는 `box-shadow: inset 0 0 0 2px var(--accent-soft)`(카드 안쪽 링)으로, 추억 히어로 카드·사진 릴 선택 카드는 `outline: 3px solid var(--accent); outline-offset: -3px`(카드 안쪽)로 바꿔 스크롤/레일 컨테이너 `overflow` 경계에서 상·하·좌·우 테두리가 잘리지 않음(PC 1440×900 목록·추억 캡처로 확인).
- **미리보기**: `downloads/daylog-v136-pc-detail-nav.png` · `downloads/daylog-v136-selection-ring-fix.png`.

## 1.27 v1.3.5 (asset) 핵심 — 일기 하단 댓글(내 댓글)

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js` 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.5`, SW 캐시 `daylog-v1.3.5`, `APP_VERSION = 1.3.5`.
- **데이터**: `entry.comments: [{ id, text, createdAt, updatedAt? }]` — 선택 필드(기존 일기·Day One 가져오기·백업 JSON과 100% 하위 호환). IndexedDB 지문(`stampOfEntry`) · Firestore 화이트리스트(`cloudSerializeEntry` / `cloudDocToEntry`) · JSON 백업(`exportPayload`) · 가져오기 · 이전 버전 스냅샷 · 휴지통 이동/복원까지 그대로 보존·동기화된다.
- **UI(모바일 상세 시트 + PC 3단 우측 상세 공통)**: 일기 본문·사진 저장·AI 삽화 아래 **💬 내 댓글 (N)** 컴팩트 섹션. 각 댓글 카드: 줄바꿈 보존 내용(`white-space: pre-wrap`) · 작성 날짜(`YYYY-MM-DD HH:mm`) · 수정 시 `수정됨` · 우측 `수정`/`삭제`. 인라인 수정(저장/취소·`createdAt` 유지·`updatedAt` 갱신), 삭제는 인라인 2단계 확인(`지울까요?` → `삭제`). 하단 한 줄 입력칸(`지금의 생각을 한 줄 남겨 보세요...`) + `등록`(Enter, Shift+Enter 줄바꿈, 빈 문자열 무시). 댓글 추가/수정/삭제 시 `entry.rev`·`updatedAt`을 올리고 `persistAll()` + 즉시 Firestore 푸시.
- **배지**: 목록 행 · 캘린더 날짜 미리보기 카드 · 추억 히어로/타임라인 카드에 댓글이 있는 일기만 작게 `💬 N`.
- **스와이프/키보드**: 댓글 영역 `data-no-swipe`로 상세 좌우 스와이프 양보, 입력칸 포커스/visualViewport 리사이즈 시 `scrollIntoView`로 입력칸이 키보드에 가리지 않게 보임.
- **검증**: `tools/verify-v135.mjs` — 댓글 작성(날짜 표기) → 새로고침 유지 → 수정(`수정됨`·날짜 유지) → 삭제 → PC 3단 우측 패널 동일 동작 → 스와이프 양보/다크/가로 넘침 0px → pageerror 0. 회귀: `verify-v133.mjs`·`verify-v130.mjs`.
- **미리보기**: `downloads/daylog-v135-entry-comments.png`.

## 1.26 v1.3.4 (asset) 핵심 — R2 사진 동기화·재업로드 수정

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js` 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.4`, SW 캐시 `daylog-v1.3.4`, `APP_VERSION = 1.3.4`.
- **원인**: ① R2 업로드가 저장 시점에 1회만 시도되고 실패·오프라인·앱 종료 후 재시도가 없어 사진이 `localOnly:true`(원본은 기기에만)로 남았다. ② 업로드 성공 후 `persistAll()`의 700ms 디바운스 푸시만 기다려 앱을 닫으면 `r2Key`가 Firestore에 안 밀렸고, 같은 rev·updatedAt 로 `r2Key`만 보강된 문서를 다른 기기가 무시했다. ③ R2 키가 `entryId_idx_1600` 고정이라 사진을 지우고 새 사진을 같은 자리에 추가하면 이전 사진 키를 덮어썼다. ④ `pull`이 `localOnly` 사진을 버리고(photoRefs만 남김) 다른 기기가 수정 저장하면 `photos:[]`가 올라가 사진 참조가 사라졌다.
- **수정**:
  - **미업로드 사진 자동 재업로드 큐** `retryPendingR2Uploads` — `data:` 원본은 있는데 `r2Key`가 없는 사진을 로그인 + R2 연결 상태에서 순차 업로드(단일 잠금으로 동시 중복 방지). 트리거: 로그인/앱 시작 직후 · `online` 복귀 · `visibilitychange` 전면 복귀(8초 쿨다운) · 설정 저장소의 **[지금 올리기]**.
  - **업로드 완료 즉시 Firestore 푸시** — 성공 시 일기 `rev`/`updatedAt`을 올리고 `persistNow()` → `cloudPushNow()`로 700ms 대기 없이 `r2Key`를 반영(푸시 중이면 뒤이은 푸시 결과까지 waiter로 대기). 실패 시에도 로컬 원본 보존 + 실패 토스트.
  - **설정 › 저장소 UI** — `이 기기 R2 상태`(연결됨/미설정/오프라인/연결 실패) · `미업로드 사진 N장` 또는 `모든 사진이 R2에 동기화됨` · **[지금 올리기]** 버튼.
  - **사진 고유 id(`pid`) 키** — 새 업로드 키는 `daylog/<uid>/photos/<entryId>_<pid>_1600.webp`(기존 `r2Key`는 그대로 호환) → 삭제·추가 후에도 다른 사진 덮어쓰기 0.
  - **pull 병합 무손실 + localOnly 자리표시자** — `localOnly` 사진을 버리지 않고 `다른 기기에만 있는 사진 (그 기기에서 앱을 열면 R2로 자동 업로드)` 자리표시자로 표시. 원격이 `localOnly`면 이 기기 원본을 유지하고, 원격 `r2Key`는 이 기기 원본(fullSrc/src)과 병합하며, 같은 rev·updatedAt의 `r2Key` 보강도 반영한다. 편집 저장 시 `pid`·`localOnly`·`remoteThumb`를 보존한다.
- **검증**: `tools/verify-v134.mjs` **26/26 PASS · pageerror 0** — 업로드 실패→localOnly→설정 '미업로드 사진 1장'→[지금 올리기]→즉시 Firestore r2Key · 앱 재실행/online 자동 재업로드 · PC(빈 IndexedDB) presignGet 자동 로드 · localOnly 자리표시자·편집 유지·같은 rev r2Key 보강·로컬 원본 병합 · 삭제 후 추가 키 충돌 0. 회귀: `verify-v133.mjs` **29/29 PASS**, `verify-v130.mjs` **234/234 PASS**.
- **미리보기**: `downloads/daylog-v134-r2-sync-fix.png`.
- **바로 살리는 절차**: ① 사진을 올린 기기(폰)에서 데이로그를 열면 미업로드 사진이 자동으로 R2에 올라간다(안 되면 설정 › 저장소의 **[지금 올리기]**). ② PC에서 **[지금 동기화]**를 누르거나 앱을 다시 열면 같은 사진이 보인다.

## 1.25 v1.3.3 (asset) 핵심 — 작성/수정창 스크롤을 브라우저 네이티브 구조로 전면 교체

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js` 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.3`, SW 캐시 `daylog-v1.3.3`, `APP_VERSION = 1.3.3`.
- **증상 재발**(사용자 제보): "증상이 그대로야" + 실기기 영상(9.95초) — 수정 모달에서 키보드를 열고 입력하면 본문 영역이 통째로 빈 화면이 되고 `위치` 칸만 키보드 위에 남음 · 입력한 줄이 헤더 위로 사라졌다가 1~4줄만 잠깐 보였다가 다시 사라짐(빈 화면 반복).
- **영상 프레임 실측**(1080×2340 · CSS 360×780 · 글자 115% · 줄높이 33.1px):
  - 모달을 연 직후(키보드 닫힘)부터 본문 글 끝 아래에 **약 316px(약 9.5줄)의 빈 공간**이 textarea 안에 생겨 있었고(글 끝 y≈272 vs 구분선 y≈600),
  - 키보드가 열리면(가시 440px) 그 빈 공간이 화면을 가득 채워 **본문 전체가 빈 화면 + `위치` 칸만 키보드 위**로 남았고,
  - 입력할 때마다 textarea 높이가 조금씩 더 늘어 `위치` 칸이 키보드 뒤로 밀려남(빈 화면 ↔ 1~4줄 상단 걸침 반복).
- **원인 규명** — 데스크톱 Chromium(Playwright)에서는 v1.3.2 가 29/29 PASS(재현 실패). 실기기 Android WebView 에서만:
  - ① `compLayoutBody()` 가 **숨은 미러 div(`.comp-caret-mirror`)로 잰 높이**를 textarea 의 inline `height` 로 박고, 이어서 `textarea.scrollHeight > clientHeight + 1` 이면 `scrollHeight + 1` 로 다시 키우는 구조 — WebView 에서 미러 측정 높이가 실제 내용보다 커져 **textarea 끝에 큰 빈 공간**이 생겼다(실측 약 316px).
  - ② `ensureComposerCaretCushion()` 이 미러로 잰 커서 좌표(`caretRect`)로 **부모 `.comp-scroll` 의 `scrollTop` 을 직접 덮어쓰는** 보정을 입력·`selectionchange`·`visualViewport.resize`·ResizeObserver 마다 수행 — ①의 빈 공간과 겹쳐 커서 줄이 헤더 위/화면 밖으로 밀려나 **빈 화면**이 됐다.
  - ③ 즉 "커서 따라가기·스크롤"이라는 브라우저 엔진의 일을 JS 가 흉내 낸 구조 자체가 원인이었다(v1.3.2 의 `height:"auto"` 제거만으로는 미러 측정·scrollTop 보정이 남아 해결되지 않았다).
- **수정 (구조 전면 교체 — JS 높이 계산·미러·scrollTop 보정을 전부 삭제)**:
  - `.composer-sheet` / `.comp-scroll` 을 flex column 으로 두고 **`textarea` 가 flex 로 남은 높이를 차지하는 자체 스크롤 컨테이너**(`overflow-y:auto; flex:1 0 auto; min-height:190px`). `textarea.style.height` 조작 0 · 미러 div/`compMeasureBody`/`compLayoutBody`/`compCaretRect`/`compCaretBand`/`ensureComposerCaretCushion`/`compBindScrollerObserver`/ResizeObserver/`composition` 가드 전부 제거.
  - 키보드가 올라오면 `visualViewport` 로 `#composerRoot` 높이·top 을 가시 영역에 맞추고 `.kb-open`(터치 기기 `pointer: coarse` 에서만 · PC 창 리사이즈 오인 방지). 본문/위치 칸에 포커스가 있을 때만 **`.kb-compact`** — 메타·제목·구분선·태그·사진·자동저장 줄을 접고 `textarea { flex:1 1 0; min-height:0; height:0 }` 로 **헤더 아래 ~ `위치` 칸 위의 남은 높이를 전부 차지**(위치 칸은 v1.2.1 처럼 키보드 바로 위). 한글 IME 조합 중 커서 노출·스크롤은 Android WebView/Chrome 의 네이티브 스크롤이 100% 담당.
  - 제목·태그 칸에 포커스가 있으면 `.kb-compact` 를 붙이지 않고(그 칸들은 전체 레이아웃에만 존재) `scrollIntoView({block:"nearest"})` 로 그 칸만 최소한 보여 준다(`scroll-margin: 12px 0`).
  - `v1.2.3` 상단 슬림 디자인·`위치`·`태그` 편집·저장·사진 첨부·`v1.3.0` PC 3단 패널·`v1.3.1` AI 삽화 모두 그대로.
- **검증**: `tools/verify-v133.mjs` **29/29 PASS · pageerror 0** — 정적(미러/높이/scrollTop 보정 부재 · flex/overflow 구조) + 390×844·115% 수정 50줄+가상 키보드 844→480 15줄 · 360×780·115% 새 일기 780→440 20줄+저장 · 한글 IME 조합 8줄(CDP `imeSetComposition`→커밋→Enter) · adjustResize 실제 리사이즈 844→480 8줄 · **innerHeight 만 축소(visualViewport 그대로) 6줄** · visualViewport offsetTop 40(팬) 5줄 · 제목/태그/위치 포커스 + 키보드 · 키보드 닫힘 복귀 · 130% 10줄 · PC 1440×900 3단+수정 모달 10줄 · 다크 · AI 삽화 버튼 회귀. 모든 스텝에서 **textarea 높이 불변(JS height 0) · 바깥 `.comp-scroll` scrollTop 0 · 글 끝(커서 줄)이 textarea 가시 박스 안(빈 화면 0 · 상단 1줄 걸침 0)**.
  - 회귀: `verify-v130.mjs` **234/234 PASS** · `verify-v131.mjs` **53/56**(실패 3건은 버전 문자열 전용 정적 체크뿐).
- **미리보기**: `downloads/daylog-v133-composer-fix.png` — 가짜 긴 일기(다크·115%) · 키보드 열림(kb-compact) · 마지막 줄에 한글 조합 중인 글자가 캐럿과 함께 보이고 위 5~8줄이 시원하게 보이는 모습(가상 키보드 364px 합성, 780×1688). 원본 캡처 `tools/capture-v133.mjs`, 합성 `tools/compose_previews_v133.py`.

## 1.24 v1.3.2 (asset) 핵심 — 일기 작성/수정 커서 스크롤 버그 근본 수정

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js` 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.2`, SW 캐시 `daylog-v1.3.2`, `APP_VERSION = 1.3.2`.
- **증상**(사용자 제보): "일기 추가로 수정할 때 마지막에 커서 놓고 일기를 쓰면 글이 자꾸 위로 올라가서 결국 글자가 안보이는 현상까지 발생".
- **원인** (실측 확인):
  - ① 입력마다 `textarea.style.height = "auto"` 로 접었다 다시 키우면서 `.comp-scroll` 의 `scrollHeight` 가 순간적으로 수천px 줄어 `scrollTop` 이 클램프→복원됐고, textarea 내부에도 순간 스크롤(이중 스크롤 컨테이너)이 생겨 브라우저가 캐럿을 안으로 스크롤하며 부모 스크롤과 서로 밀어냈다.
  - ② 커서 유지가 `scrollTo({behavior:"smooth"})` 였는데 긴 글(수정 모드)에서 거리가 멀면 Blink smooth 애니메이션이 거리 비례(최대 1.5초+)로 길어지고, 다음 입력의 `scrollTop` 재기록이 애니메이션을 매번 취소해 다시 출발 → 글자가 위로 밀려 올라가며 정작 입력 중인 줄은 화면 밖에 남았다.
  - ③ 키보드(`visualViewport`) 보정이 180ms 타이머 의존이라 리사이즈 직후 브라우저 자체 캐럿 스크롤과 경쟁해 밀릴 수 있었다.
- **수정**:
  - **단일 스크롤 컨테이너 원칙**: `textarea` 는 `overflow:hidden` 이고 절대 접히지 않는다(`height:"auto"` 제거). 높이는 숨은 미러 div 로 내용 높이를 재서 바로 설정 → 부모 `scrollTop` 이 클램프·복원·급변하는 일 자체가 없다.
  - **즉시 커서 유지**: 같은 미러로 커서 줄 좌표를 재서 안전 영역(상단 헤더 아래 ~ 하단: 키보드 열림이면 키보드 상단에서 84px 위(v1.2.1 황금 비율), PC 는 스크롤 컨테이너 바닥 20px 위)을 벗어날 때만 `scrollTop` 을 그만큼 즉시 이동. smooth 추격·취소·재출발 없음 · 이미 안이면 아래로 끌어내리지 않음 · 한 줄당 한 줄 높이만 움직임.
  - **트리거 일원화**: `input`(같은 프레임에서 높이 맞춤+커서 유지) · `focus`(120/260/520ms) · `selectionchange` · `compositionend` · `visualViewport` resize/scroll · `window.resize` · `ResizeObserver(.comp-scroll)`.
  - **한글 IME**: `compositionstart/end` 로 조합 상태를 추적해 조합 중 `selectionchange` 에 따른 강제 스크롤을 무시(커서가 안전 영역 안이면 아무것도 하지 않음 · 포커스·선택 변경 0).
  - PC(≥900px)에서도 미러를 숨기지 않아(이전 `display:none` 해제) 수정 모달에서 같은 규칙으로 커서를 유지한다.
- **검증**: `tools/verify-v132.mjs` **29/29 PASS** · `pageerror 0` — 390×844 수정(긴 일기 50줄)+가상 키보드 844→480 15줄, 360×780 새 일기 115% 20줄, 390×844 130% 수정 10줄, adjustResize(뷰포트 844→480) 즉시 정착, 한글 IME 조합(CDP), PC 1440×900 3단 패널 수정 10줄, 다크 모드, v1.3.1 AI 삽화 버튼·v1.2.3 상단 슬림 회귀, 손으로 올린 위치 유지. 회귀: `verify-v130.mjs` 234/234 · `verify-v131.mjs` 53/56(버전 문자열 3건만 새 버전으로 실패).
- **미리보기**: `downloads/daylog-v132-composer-scroll-fix.png` (긴 일기 수정 중 맨 끝 커서가 키보드 위 84px 안전 영역에 보이는 모습).

## 1.23 v1.3.1 (asset) 핵심 — AI 삽화 Cloudflare Workers AI 무료 전환 (+ v1.3.0 PC 3단 패널)

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.3.1`, SW 캐시 `daylog-v1.3.1`, `APP_VERSION = 1.3.1`, Worker **v1.4.0**.
- **배경**: v1.1.3의 AI 삽화는 Google Gemini `gemini-2.5-flash-image` 를 불렀는데 이미지 생성 모델이 무료 등급에서 전부 막혀(`429 limit: 0`) 유료 결제(프로젝트 등급)를 켜야만 동작했다. → **Cloudflare Workers AI 무료 할당(매일 10,000 뉴런 · 00:00 UTC = 한국 09:00 초기화)** 으로 전환해 **별도 API 키·결제 없이** Firebase 로그인 + 설정 › 저장소의 Worker URL 만으로 동작하게 했다.
- **① Worker v1.4.0 — `POST /ai/illustrate`** (`cloudflare-worker/worker.js` · 기존 `/presign/*`·`/object/delete`·`/stats`·CORS·Firebase 검증 무변경)
  - `Authorization: Bearer <Firebase ID 토큰>` 필수(무토큰 401 · 허용 밖 Origin 403 · `ALLOWED_UIDS` 403). `env.AI` 바인딩이 없으면 `503 ai-not-configured`.
  - 본문 `{ style, stylePrompt, title, body, mood, date, location, weatherText, weatherIcon }` (제목·본문 모두 비면 `400 empty-entry`).
  - 무료 Workers AI **텍스트 모델**로 한글 일기를 짧은 **영어 이미지 프롬프트**로 다듬는다 — 1순위 `@cf/google/gemma-4-26b-a4b-it`(`messages` · `chat_template_kwargs.enable_thinking:false` · `max_completion_tokens 220`), 2순위 `@cf/ibm-granite/granite-4.0-h-micro`(`prompt`). 둘 다 실패하거나 쓸 만한 영어 문장이 아니면 **화풍 영어 키워드 + 계절·날씨 + 원문/제목 폴백**으로 항상 이미지 생성까지 간다. (은퇴한 `llama-3.1-8b-instruct-fp8`·`llama-3.2-1b-instruct`·`llama-3.2-3b-instruct` 는 쓰지 않음)
  - **`@cf/black-forest-labs/flux-1-schnell`** 에 `{ prompt, steps: 4 }` 만 보내 1024×1024 JPEG 1장 생성(스키마 `additionalProperties:false` · `seed` 등 미전송) → `{ ok:true, image:"data:image/jpeg;base64,…", mimeType:"image/jpeg", model, prompt, promptSource:'ai'|'fallback', textModel, neurons, neuronsBreakdown:{text,image}, freeNeuronsPerDay:10000, dailyImagesApprox:57, elapsedMs, uid }`.
  - **뉴런**: flux-1-schnell 1장 = 1024×1024(512 타일 4개×4.8 + 4스텝×타일 4개×9.6) = **172.8 뉴런** → 글 다듬기(실측 4.3 뉴런) 포함 **약 177 뉴런/장 = 하루 약 57장**.
  - **오류 구분**: Cloudflare `3036`(하루 10,000 뉴런 소진, HTTP 429) → `429 daily-limit` **"오늘 무료 AI 삽화 한도를 다 썼어요. 한국 시간 오전 9시에 초기화돼요."** · `3040`/기타 429(일시 용량) → `429 ai-busy` · `5035`(유료 전용) → `503 ai-paid-only` · 그 외 → `502 ai-failed` · 빈 이미지 → `502 ai-empty`.
  - 배포: 기존 Worker 에 **Workers AI 바인딩 `AI`** 추가(기존 평문 변수 5개·R2 시크릿 2개 그대로 보존) + 새 `worker.js` 업로드. `wrangler.toml.example` 에 `[ai] binding = "AI"` 추가.
- **② 앱 v1.3.1 — AI 삽화 공급자 전환** (UI·흐름은 v1.1.3 그대로: 사진 없는 일기에만 `🎨 AI 삽화 만들기` → 화풍 3종(수채화·필름 스케치·미니멀 일러스트)+분위기 한 줄 → 생성 중 → 미리보기 → `[이 그림 붙이기]`/`[다시 만들기]`/`[취소]` → WebP 400/1600px 2벌 · `isAiIllustration` · `AI 삽화` 배지 · 상세에서 지우기)
  - 호출: `POST {R2 Worker URL}/ai/illustrate` · `Authorization: Bearer <Firebase ID 토큰>` · JSON `{style, stylePrompt, title, body, mood, date, location, weatherText, weatherIcon}`. **Gemini 호출·API 키 입력칸·키 저장 코드 제거**(예전 `daylog.geminiApiKey.v1` 값은 읽지도 지우지도 않고 무시).
  - 붙인 사진 메타 `aiModel` = `@cf/black-forest-labs/flux-1-schnell` · 미리보기 칩 `FLUX.1 schnell` · 작업 화면 헤더 `Cloudflare`.
  - **미준비 상태 안내**(가짜 그림 없음 · Worker 호출 0회): Worker URL 없음 → `noworker` "Cloudflare Worker URL이 필요해요" / 로그인 전 → `nologin` "로그인이 필요해요" → 각각 `[설정 열기]` 로 설정 탭 이동(noworker 는 `#r2WorkerUrl`, nologin 은 `#fbEmail` 포커스).
  - **오류 한국어 안내**: 429 `daily-limit` → "오늘 무료 AI 삽화 한도를 다 썼어요. 한국 시간 오전 9시에 초기화돼요." · 429 `ai-busy` → "지금 AI 삽화 요청이 잠시 붐비고 있어요 · 잠시 후 다시 시도해 주세요" · 401 → "로그인이 필요해요 · 설정 › 백업에서 하루투두 계정으로 로그인해 주세요" · 503 `ai-not-configured` → "AI 삽화 기능이 아직 Worker에 연결되지 않았어요 · … Workers AI 바인딩(AI)을 추가해 주세요" · 404(구 Worker) → "Worker를 v1.4.0 이상으로 다시 배포해 주세요".
  - **설정 › AI 삽화 카드**: 키 입력칸 제거, 상태 한 줄(`켜짐 · Cloudflare Workers AI · 무료 (하루 약 57장)` / `로그인하면 켜져요 · 무료 (하루 약 57장)` / `R2 Worker URL을 넣으면 켜져요 · 무료 (하루 약 57장)`) + 칩 3종(`Cloudflare Workers AI` · `무료 (하루 약 57장)` · `FLUX.1 schnell`) + 하루 한도(10,000 뉴런 · 09:00 초기화) 안내.
  - 진단 훅 `__DAYLOG__.aiApi`: `get()`(phase·previewModel·previewNeurons·promptSource·…), `providerState()`, `payloadFor()`, `model`, `textModel`, `endpointPath`, `dailyImagesApprox`.
- **③ v1.3.0 (같은 계보 · PC 3단 패널)**: ≥1024px 에서 1열 사이드바 · 2열 상세 목록 · 3열 인라인 일기 상세(모달 대신 `#pcDetailPane`, 내부 스크롤, 선택 하이라이트, 최신 일기 자동 선택) + 상세 사진 상단 잘림 수정(히어로 `height:auto` + `object-fit:contain`). AI 삽화 버튼·배지·지우기도 3열 인라인 상세에서 그대로 동작.
- **검증**: `tools/verify-v131.mjs` (오프라인 Playwright · Firebase 목 · 모의 `/ai/illustrate` — 모바일 390×844 · PC 1440×900 · 130% 글자) · `tools/test-worker-ai.mjs` (Worker `/ai/illustrate` 36체크) · 기존 `verify-v130.mjs` 234/234 · `test-worker*` 17/19/20 회귀 PASS.
- **미리보기**: `downloads/daylog-v131-cloudflare-ai.png` (샘플 일기 → AI 삽화 만들기(화풍) → 미리보기 → 설정 › AI 삽화 카드).

## 1.22 v1.2.9 (asset) 핵심 — Day One .zip 사진 자동 가져오기 · 상세 3패널 캐러셀

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·`r2-client.js`·실제 Firebase/R2 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.9`, SW 캐시 `daylog-v1.2.9`, `APP_VERSION = 1.2.9`.
- **① Day One `.zip` 사진 자동 가져오기** (설정·백업 › Day One 이사 마법사 — 파일 선택이 `accept=".json,.zip,…"` 로 확장)
  - **브라우저 내장 ZIP 리더(외부 CDN·JSZip 없음)**: `File.slice()` 로 끝부분 **EOCD(중앙 디렉터리)** 만 먼저 읽어 엔트리 목록을 인덱싱하고(`ZIP64` EOCD64 레코드·로케이터·확장 필드 지원, 중앙 디렉터리 64MB 상한), **사진 1장씩 `slice()` → `DecompressionStream('deflate-raw')`(STORE=0 은 그대로) → WebP 압축 → R2 업로드 후 메모리 해제**. ZIP 전체를 `readAsArrayBuffer` 로 올리지 않는다.
  - **Day One 구조 매칭**: ZIP 안 `*.json`(예: `Journal.json`)을 찾아 `entries` 를 읽고(여러 개면 합침), 각 일기의 `photos[]` 항목 `md5` + `type`/`fileExtension` → ZIP 안 `photos/<md5>.<ext>`(대소문자 무관 · `jpg↔jpeg`·`heif↔heic` 별칭 · `*/photos/` 경로 접두 허용 · `identifier`/`filename` 폴백) 매칭.
  - **기존 일기(이미 옮긴 3,112편) 스마트 병합**: `uuid` 또는 `id === "do-"+uuid` 가 이미 있으면 **새 일기를 만들지 않고** 제목·본문·날짜·시간·태그·장소·날씨를 100% 보존한 채 **없는 사진만 연결**(`photoRefs` 감소). 이미 같은 `dayoneMd5` 사진이 붙어 있으면 재업로드·중복 연결을 건너뛴다(**재실행 멱등**). 새 `uuid` 는 `do-<uuid>` 일기로 본문+사진 함께 생성.
  - **압축·R2·Firestore**: `v1.1.6` 규칙 그대로 **400px(`src`) + 1600px(`fullSrc`) WebP(0.82)** → `r2.uploadBlob(presignPut)` 로 `daylog/<uid>/photos/<entryId>_<pos>_1600.webp` 업로드(순차 1장씩) → Firestore 문서에는 **`r2Key` + `dayoneMd5` + `dayoneType` + `thumb`(400px dataURL) + `alt`/`badge`** 만. `thumb` 은 문서 전체가 **900KB(`FIRESTORE_DOC_SAFE_BYTES`)** 를 넘으면 큰 것부터 떼고 `r2Key` 만 남긴다(`fullSrc` 는 절대 미포함). 다른 기기에서는 `thumb` 로 목록 썸네일을 바로 보고 상세는 R2 1600px 를 불러온다(`remoteThumb`).
  - **UI**: 선택 직후 미리보기 — `새 일기 N편 · 기존 일기(건너뜀) M편 · 연결할 사진 K장 · 이미 연결된 사진 J장 · ZIP에 없는 사진 L장` + `[가져오기 시작]`/`[취소]` · 진행 중 진행 바 + **`사진 12 / 145장 처리 중…`** + `[중단]`(이미 올라간 사진 유지, 같은 `.zip` 재선택 시 이어받기) · 완료 **`새 일기 N편 · 사진 K장 R2 연결 완료`** + 정직한 칩(건너뜀·실패·누락·Firebase). HEIC 등 디코딩 불가 형식은 **`건너뜀(지원 안 되는 형식)`** 으로 집계. R2 미연결이면 **`먼저 설정 › 저장소에서 Cloudflare R2를 연결해 주세요`** 안내(JSON 단일 파일 가져오기는 기존대로 동작). 설정 카드 문구는 v1.2.1 기조대로 1줄 유지(`Day One JSON·ZIP(사진 포함)을 골라 가져와요`).
  - **한계·권장**: 사진 수천 장 ZIP 은 수백 MB~수 GB 가 될 수 있어 **한 번에 한 ZIP(수백 장 단위)씩 나눠** 가져오길 권장(중단·이어받기 가능). HEIC/HEIF 는 브라우저(Android Chrome/WebView)가 디코딩하지 못해 건너뜀으로 집계된다. `DecompressionStream('deflate-raw')` 미지원 브라우저는 안내 후 중단(최신 Chrome 권장).
- **② 상세 3패널 캐러셀 [이전 | 현재 | 다음]** — v1.2.8 단일 시트 교체(블랭크는 없앴지만 손을 놓는 순간 DOM 을 바꿔 새 일기가 밀린 위치에서 제자리로 들어오는·임계 미달이면 튕겨 돌아오는)를 폐기하고, `#detailSheet` 안에 `.detail-viewport`(overflow hidden) → `.detail-track`(flex · 폭 300% · `translate3d(-100%,0,0)`) → `.detail-panel` 3개(`prev|curr|next`)를 둔다. 상단 ✕/✏️/🗑️(`.detail-topbar`)는 시트에 고정이라 패널이 움직여도 제자리다.
  - **드래그 중**: 손가락 `dx` 에 1:1 로 트랙 전체가 `translate3d(-100% + dx)` 이동 → 왼쪽으로 밀면 **실제 다음 일기 패널**이 오른쪽에서 그대로 따라 들어오고 오른쪽으로 당기면 **실제 이전 일기**가 왼쪽에서 따라 들어온다(dx=-120px 에서 현재 270px + 다음 120px 가 화면에 나란히).
  - **손을 놓으면**: 임계 `min(64px, 뷰포트×0.18)` 또는 빠른 플릭(0.45px/ms)이면 이웃 패널 위치(-200% 또는 0%)로, 아니면 제자리(-100%)로 **`cubic-bezier(0.22, 1, 0.36, 1)` 220ms**(오버슈트 0 · 스프링 없음) 정착. **`transitionend` 순간** 패널 DOM 노드를 한 칸 재사용·이동(옛 `next`→`curr`, 옛 `curr`→`prev`, 옛 `prev` 제거, 새 `next` 1개만 렌더)하고 트랙을 즉시 `transition:none; translate3d(-100%,0,0)` 로 리셋 → 시각 깜빡임 0px.
  - **연속 스와이프**: 정착 중 새 터치가 오면 `detailCarFreeze` 가 그려진 위치에서 멈추고 앞선 이동을 논리적으로 먼저 반영(`detailCarShift`+`x+=dir·W`)해 이어 끌 수 있다 → **연속 3연타도 정확히 3편**. 아래로 쓸어내려 닫기(시트 translateY + `260ms` 복귀) · 좌측 엣지 `DETAIL_EDGE_YIELD=24` · 방향 락 8px/`|dx|>|dy|×1.1` · 실제 가로 스크롤 사진만 양보 · 키보드 ←/→(연타 포함) 모두 공존.
  - **양 끝(가장 오래된/가장 최근)**: 없는 쪽 패널은 `is-blank` 로 두고 그 방향 드래그는 **`dx×0.25` 감쇠**만 일어나며 놓으면 제자리로 돌아오고 **토스트 `가장 최근 일기예요 · 다음 일기가 없어요` / `가장 오래된 일기예요 · 이전 일기가 없어요`** 로 알려 준다.
- **③ v1.2.8 사용자 영상(`1000273901-…mp4`, 120fps·5.47초) 재분석** — 656 프레임 전수로 트랙(시트) 좌우 오프셋을 계측한 결과 **9번의 스와이프(12-29↔12-28↔12-30) 모두 정상 이동**했고 경계(최신/오래된)·임계 미달·터치 씹힘으로 되돌아온 경우는 없었다. "밀렸다가 제자리로 돌아오는" 듯 보인 프레임은 v1.2.8 단일 시트 교체의 구조적 결과(드래그 중엔 현재 일기만 움직이고, 손을 놓는 순간 DOM 을 바꿔 **새 일기를 손 뗀 위치에서부터 0까지 140~190ms 로 밀어 넣는** 궤적: 예: f217 오프셋 -231px → f233 복귀)였다. 사용자 요청대로 스프링 튕김·단일 시트 교체를 없애고 3패널 캐러셀로 교체했다.
- **검증**: `tools/verify-v129.mjs` **63 / 63 PASS** (Z1~Z2 ZIP 리더·ZIP64 / Z3~Z21 미리보기·진행률·완료·기존 일기 100% 보존·1600px WebP PUT 6건·Firestore r2Key/dayoneMd5/thumb/900KB·상세 표시·멱등 / Z22~Z26 중단→이어받기 / Z27 R2 미연결 안내 / Z28 JSON 회귀 / C1~C16 3패널 캐러셀 — 드래그 중 2패널 동시 노출·노드 재사용·-100% 리셋·오버슈트 0·연속 3연타·임계 미달 스냅백·양 끝 감쇠+토스트·세로 스크롤·쓸어내려 닫기 260ms·가로 스크롤 양보·엣지 24px·키보드 / R1~R3 캘린더 헤더 1줄·추억 🎲 랜덤·가로 넘침 0 / PC1 마우스·키보드 / Z29 pageerror 0).
- **미리보기**: `downloads/daylog-v129-dayone-zip-import.png` (미리보기 → 진행 → 완료 → 연결된 사진 상세) · `downloads/daylog-v129-detail-3panel-carousel.png` (드래그 중 3패널이 붙어 넘어가는 중간 프레임).

## 1.21 v1.2.8 (asset) 핵심 — 상세 좌우 스와이프 경량 1단계 전환 · 터치 씹힘 0

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.8`, SW 캐시 `daylog-v1.2.8`, `APP_VERSION = 1.2.8`.
- **실기기 영상(`1000273795-…mp4`, 120fps 인코딩·30fps 실내용) 프레임 계측** — 9초에 일기 상세 좌우 스와이프 7회: 매 전환마다 **아웃 슬라이드(약 130ms) → 빈 화면 블랭크(133~167ms, 한 번은 483ms) → 인 슬라이드(약 67ms)** 의 2단계가 찍혔고, 블랭크 동안 시트가 화면에 없어 그 터치는 `swipeTargetOf` 가 nullptr → **터치가 통째로 버려짐**(7.35s→8.0s 무반응). 블랭크는 5fps 타임라인에서도 반복 포착될 만큼 길었다.
- **① 경량 1단계 전환(`swipeFinishDetailX`)** — 아웃(200ms·opacity .35)·타이머·2단계 `done`을 제거. 손을 뗀 순간 `detailStep(dir, { list, index, deferR2: true })` 로 DOM 을 **먼저** 교체하고 같은 오프셋 `startPx`(손 뗀 `px` 그대로, 최소 24px·최대 0.92w)에서 `transform`+`opacity`(.72→1) 만 **140~190ms** `cubic-bezier(0.22, 1, 0.36, 1)` 로 1번에 제자리로. `decoding="async"`·`hydrateR2Photos` 는 `transitionend` 뒤로 연기, `detail-swiping` 클래스는 전환 끝까지 유지.
- **② 터치 씹힘 0(`sheetMotionFreeze`)** — 전환(스냅백·슬라이드) 중 새 `touchstart` 가 오면 `getComputedStyle` 의 현재 `translate` 를 `baseX/baseY` 로 넘겨받아 **전환을 그 자리에서 멈추고 새 드래그로 연속**한다(`__sTok`·`detailSlideAnim.token` 으로 이전 콜백 무효화). 방향 락은 첫 `8px` 에서 `|dx| > |dy| × 1.1` → 가로, `dy > 0 && dy > |dx| × 1.1` → 세로, 애매한 대각선은 `16px` 까지 보류 후 우세 축(이전에는 첫 10px 에서 조건이 안 맞으면 제스처를 버렸다). 상세 시트가 열려 있을 때 좌측 엣지 뒤로가기 양보는 `DETAIL_EDGE_YIELD = 24px`(시스템 제스처 존)만 → **30~48px 엄지 스와이프도 이전/다음 일기로 동작**. 사진 양보는 `scrollWidth > clientWidth + 2` 인 실제 가로 스크롤 영역에서만. `touchmove` 마다 `detailOrderAsc()` 로 3,000편+를 다시 정렬하던 것을 제스처 시작 때 1회 `order/orderIdx` 캐시로 교체. 드래그 중 `.dt-btn`·`.hero-count` 의 `backdrop-filter` 를 끄고 반투명 단색으로. `swipeSuppressNextClick` 은 220ms 이하 + **버튼·링크류 탭은 절대 삼키지 않음**.
- **③ v1.2.7 100% 유지** — 쓸어내려 닫기 260ms 스냅백(`swipeSettleSnapBack` 동일, `__sTok` 안전장치만 추가) · 캘린더 헤더 1줄 · 추억 🎲 랜덤 바 · 상세 하단 바 제거 · 양 끝 고무줄+토스트 · 키보드 ←/→ · 마우스 드래그.
- **검증**: `tools/verify-v128.mjs` **127 / 127 PASS**(D18 단일 전환 20ms 만에 교체·190ms·블랭크 0·최대 프레임 이동 <140px / D19 연속 3연타 순번 14→15→16→17 / D19b 슬라이드 중 드러난 스크림 터치 이어받기 / D20 대각선 / D20b 느린 대각선 / D21 startX 34 / D22 사진 1장 히어로 / D23 스크롤 없는 `.detail-photos` / D24 스와이프 직후 ✏️ 탭 / D25 드래그 중 backdrop-filter off / D26 전환 중 되끌기 이어받기 / D27 3,019편 대용량 order 캐시 / D28 짧은 플릭 + v1.2.7 회귀 H·D1~D17·M·R·Z 전부). `verify-v127` 구 스위트는 버전 문자열 고정 4건만 실패(기능 110/110 PASS).
- **미리보기**: `downloads/daylog-v128-detail-swipe-smooth.png` (영상 실측 전환 타임라인 vs v1.2.8 단일 슬라이드 궤적).

## 1.20 v1.2.7 (asset) 핵심 — 캘린더 헤더 날씨 한 줄 · 상세 좌우 스와이프 · 스냅백 끊김 0 · 추억 날짜 바 정리+🎲랜덤 · 상세 하단 바 제거

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.7`, SW 캐시 `daylog-v1.2.7`, `APP_VERSION = 1.2.7`.
- **① 캘린더 미리보기 헤더 한 줄** — 사용자 제보: “날씨는 표시된것처럼 올려서 한줄로 만들어줘”. 모바일 `is-cal-view #dayPanel .dp-head`(·`.dp-head-main`)를 `flex-wrap: nowrap; align-items: center;` 로 세우고 날짜(`.dp-date`)는 `14px × min(--font-scale, 1)` + 1줄 말줄임, 편수는 `11.5px`, 날씨 칩은 `10.5px · 높이 22px · 패딩 0 5px`, `+ 쓰기` 는 `11.5px · 높이 30px · 패딩 0 8px` 로 컴팩트하게 조정했습니다. 헤더 높이는 항상 **38px** — 날씨 있는 날 ↔ 없는 날, 한 자리 일 ↔ 두 자리 일 전환에도 `.cal-grid`·`#dayPanel`·카드·날짜 칸 크기 변화 **0.00px**. 360×780·130% 에서도 최장 `"2026년 12월 31일 (목) · 1편 ☀️ -12° 맑음 + 쓰기"` 가 **잘림 0 · 줄바꿈 0**(날짜/날씨/버튼 `scrollWidth ≤ clientWidth`), 모든 요소가 같은 수평 중심선(Δ0px).
- **② 상세 좌우 스와이프** — 사용자 요청: “일기상세보기 화면에서 바로 좌우 스와이프로 이전날 다음날 볼수있게”. 비휴지통 전체 일기를 날짜+시각 오름차순으로 정렬(`detailOrderAsc`)해 **오른쪽 스와이프 = 이전(과거)**, **왼쪽 스와이프 = 다음(최신)** 일기로 슬라이드 전환(`detailStep` → `renderDetail` + `scrollTop=0` + `hydrateR2Photos` 로 R2 사진 자동 로드). 방향 락은 첫 10px 에서 `|dx| > |dy| × 1.25` 일 때만 가로, 세로 우세는 기존 스크롤/쓸어내려 닫기 그대로. 임계 **64px**(또는 빠른 플릭 0.45px/ms·28px), 첫/마지막 일기에서는 고무줄 저항(×0.32) + 토스트 `"가장 오래된 일기예요"`/`"가장 최근 일기예요"`. 좌측 엣지(`startX<48px`)와 가로 스크롤 사진 영역(`.detail-photos`·`overflow-x:auto/scroll` 넓은 요소)은 양보, 스크롤이 내려가 있어도 좌우 이동 가능. PC 키보드 `←`/`→` 도 지원.
- **③ 스냅백(취소/복귀) 끊김 0** — 사용자 제보: “일기상세보기 창에서 아래로 살짝 쓰러내렸다가 다시두면 화면이 새로고침처럼 끊기는데 부드럽게 돌아가고 안끊기게 해줘”. 원인은 취소 복귀 후 `animation` 인라인을 지워 시트 진입 키프레임(`sheetUp`, translateY 40px·opacity .4)이 다시 재생되던 것 + `transform` 즉시 제거. → 드래그 중 `touchmove` 는 **rAF 1프레임 1회**만 `translate3d`·스크림 opacity 갱신, 취소 시 `transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1)` 로 `translate3d(0,0,0)` 복귀, **`transitionend`(또는 460ms 폴백) 뒤에만** transition 정리(transform 은 `translate3d(0,0,0)` 유지 · `animation:none` 유지 → 키프레임 재실행 0 · DOM 재렌더 0 · 스크림 점프 0). 상세 좌우 스와이프 취소와 다른 시트(작성·AI·날짜 이동 등)에도 공통 적용, 시트를 새로 열 때 `resetSheetMotion()` 으로 인라인 스타일을 초기화해 진입 애니메이션은 정상.
- **④ 추억 탭 정리 + 날짜 바 확대 + 🎲 랜덤** — 사용자 요청: 중복 배너 삭제·날짜 선택 버튼 확대, 이어서 “날짜선택 버튼을 좌측으로 붙이고 우측공간에 랜덤 버튼”. 오늘이 아닌 날 뜨던 `[📅 M월 D일의 추억 ↺ 오늘로 돌아가기]` 배너(`#memFocusRow`)를 마크업·CSS·렌더 코드에서 삭제(날짜 라벨 터치 → 오늘 복귀, 서브타이틀 `"M월 D일 기준 · N년의 기록"` 유지). 날짜 바는 높이 **34→38px**, `‹`/`›` **34→38px**, 날짜 라벨 `15px × --font-scale-datebar`·패딩 0 8px, `[📅 선택]` 필 `12.5px × datebar`·패딩 0 7px(모바일 <900px 는 `날짜`·`▾` 컴팩트), `gap 4px`. `.mem-datepicker` 는 `justify-content: space-between` 으로 **좌측 묶음(`.mem-nav-group`: ‹ 날짜 › 📅 선택) + 우측 `[🎲 랜덤]`**(360px 이하에선 🎲 아이콘 38×38). 랜덤은 실제 일기가 있는 `M-D` 조합만 후보로, 현재 보는 날짜는 후보 2개 이상일 때 제외(연타해도 같은 날반복 0), 0개/1개는 가벼운 토스트. 360×780·130% 최장 `"12월 31일 목요일"`·`"12월 31일 오늘"` 도 **한 줄 · 넘침 0 · 가림 0**.
- **⑤ 상세 하단 중복 [수정·삭제] 바 제거** — 상단 우측 ✏️/🗑️ 아이콘과 중복이던 `.detail-actions-bottom` 을 렌더에서 삭제, `.detail-body-wrap` 하단 패딩에 `env(safe-area-inset-bottom)` 포함 → 본문 스크롤 영역이 시트 하단까지 확장. 상단 아이콘 수정(모달)·삭제(확인창) 동작 유지.
- **검증**: `tools/verify-v127.mjs` **114 / 114 PASS** (헤더 1줄 10체크×4구성 · 상세 스와이프 D1~D17 · 스냅백 D14/D15 · 추억 M1~M9×4구성 · v1.2.6/v1.2.5 회귀 · PC · pageerror 0) · `verify-v126` **47 / 51**(실패 4건은 버전 문자열 기대값 1.2.6 뿐) · 기존 v1.2.4/v1.1.x 스위트는 삭제된 배너·하단 바·날짜 바 구규격을 기대하는 구 체크만 실패(동작 회귀 아님).
- **미리보기**: `/workspace/downloads/daylog-v127-calendar-header-1line.png` · `/workspace/downloads/daylog-v127-detail-swipe.png` · `/workspace/downloads/daylog-v127-memories-clean-bar.png`.

## 1.19 v1.2.6 (asset) 핵심 — 캘린더 미리보기 제목 1줄 고정(달력 크기 흔들림 0px) · 날씨 중복 표기 수정

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.6`, SW 캐시 `daylog-v1.2.6`, `APP_VERSION = 1.2.6`.
- **사용자 제보**: “캘린더뷰 하단에 미리보이는 일기의 제목이 한줄일때와 두줄일때 달력전체 폭이 달라지네. 그냥 다 한줄로 통일해주고 두줄로 되면 말줄임으로 한줄로 만들어줘. 그래서 달력폭이랑 미리보기칸 폭이 안바뀌도록”.
- **원인**: `#dayPanel` 이 `flex: 0 0 auto` 로 내용 높이만큼 커지고 `.cal-wrap`(달력)이 남은 높이를 나눠 갖는 구조라, 제목이 2줄·3줄로 넘어가면 카드(82→102→141px)·미리보기(142→200px)가 커지고 달력 그리드(508→450px)·날짜 칸(96.9→85.2px)이 그만큼 줄어들었습니다. 공백 없는 긴 제목은 `overflow-wrap:anywhere` 로 3줄까지 늘어났습니다.
- **① 제목 1줄 말줄임** — `.dp-card-title { display:block; min-width:0; max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }` (PC·모바일 공통). `.dp-card` 에 `min-width:0; box-sizing:border-box`, 모바일 `is-cal-view #dayPanel`·`.dp-list`·`.dp-card` 에 `width:100%; min-width:0` 을 더해 긴 제목·공백 없는 영문/숫자가 달력·미리보기 폭을 밀지 못하게 했습니다.
- **② 카드 높이 고정(모바일 `is-cal-view`)** — 본문 요약 `.dp-card-excerpt` 는 `-webkit-line-clamp: 2` + **`height: calc(2 * 1.45em)`** 로 2줄 높이 고정(본문 없는 일기도 `is-empty` 로 같은 높이를 차지, PC 에서는 `display:none` 으로 기존 그대로) · `.dp-card-body { min-height: 82px }` 로 사진 있는 카드(썸네일 82px)와 없는 카드의 높이를 맞췄습니다. 결과적으로 1편인 날은 제목·본문·사진 유무와 상관없이 카드 102px(130% 122.6px)·미리보기 162px(130% 182.6px) 로 일정합니다.
- **실측(390×844 · 360×780 × 글자 100%·130%)** — 짧은 제목(5자)·긴 제목(50자+)·공백 없는 70자 제목·본문 없는 날·사진 있는 날·긴 본문 날로 **날짜를 순서대로 클릭**하며 측정:
  - 제목 높이 = line-height 1줄(100% 20.25px · 130% 26.31px), 긴 제목 scrollWidth 585/761 > 보이는 폭 316/286 → 말줄임(…) 확인.
  - **`.cal-grid` 폭·높이 · `#dayPanel` 폭·높이 · 카드 높이 · 날짜 칸 크기 변화 모두 0.00px** (390×844: 그리드 358×488.75 · 패널 358×162 · 카드 336×102 · 칸 46×92.94 / 360×780: 328×424.75 · 328×162 · 306×102 · 칸 41.72×80.14). 130%도 동일(390×844: 358×444.64 · 358×182.61 · 카드 122.61 · 칸 46×84.13).
  - 전(v1.2.5) → 후(v1.2.6) 390×844: 짧은 제목 → 긴 제목 → 공백 없는 제목 클릭 시 달력 그리드 **508.56 → 470.19 → 449.94px**(−58.6px 흔들림) → **488.75px 하나로 고정**, 미리보기 **142.19 → 180.56 → 200.81px** → **162px 고정**, 카드 **82.19 → 120.56 → 140.81px** → **102px 고정**.
  - 가로 넘침 0px · 외부 스크롤 0 · 미리보기 내부 가로 넘침 0 · 미리보기 내부 세로 스크롤 없음(1편) · 5주 달 하단 빈 여백 11px(≤16) · `body.is-cal-view` 유지.
- **③ 날씨 `☀️ 16° 16°` 중복 표기 수정** — `weatherSnapshot()` 의 `else if (!label && text)` 에서 `label = parsed2.label || (parsed2.temp !== null ? "" : text);` 1줄 수정. `temp:16, label:"", text:"16°"` / `{temp:16, text:"16°"}` / `{text:"16°"}` 모두 칩이 **`☀️ 16°` 한 번만**(`16° 16°` 0건) · `16° 맑음`·`16° 흐림` 등 일반 날씨 라벨은 그대로 · 목록 카드 메타에도 16° 1회.
- **v1.2.5 회귀 0**: 목록 월 헤더 sticky(고정 Δ0.00px · 밀어올리기 경계 gap 0px · 배경 불투명) · 추억 글 카드 연한 하늘색 그라데이션·테두리·어두운 오버레이 none·사진 카드 유지 · 캘린더 6주 1편(카드 bottom < 탭바 · 패널 ≤36dvh · 빈 여백 11px) · 달 전환 3패널 높이 동일 · PC(1200×900) 목록 2열·캘린더 1/1.06 · pageerror 0.
- **검증**: `tools/verify-v126.mjs` **51 / 51 PASS** · 기존 묶음 회귀 `verify-v125` **94 / 98**(실패 4건 전부 버전 문자열 기대값 1.2.5 — 동작 체크 전부 통과) · `verify-v124` **171 / 183**(v1.2.5 와 동일 12건) · `verify-v123` **127 / 136**(v1.2.5 와 동일 9건).
- **미리보기**: `/workspace/downloads/daylog-v126-calendar-stable.png` (v1.2.5 전 → v1.2.6 후 × 짧은/긴/공백 없는 제목 + 확대 크롭).
- **참고(기존 동작)**: 360×780 · 130% 글자에서 날짜가 두 자리(10월 10일 이후)이거나 날씨 칩이 붙으면 미리보기 헤더(`.dp-head-main`)가 두 줄로 접혀 달력 높이가 약 25px 달라집니다(v1.2.5 이전부터의 헤더 줄바꿈이며 이번 제목 수정과 무관 — 이번 검증의 비교 날짜는 모두 두 자리 일로 맞춰 제목·본문 효과만 측정).

## 1.18 v1.2.5 (asset) 핵심 — 목록 월 헤더 밀어올리기 · 캘린더 빈 여백 제거·날짜 칸 확대 · 추억 글 카드 연한 하늘색

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.5`, SW 캐시 `daylog-v1.2.5`, `APP_VERSION = 1.2.5`. **PC(≥900px) 레이아웃은 그대로**(사이드바 · 목록 월 헤더 정적·투명 · 날짜 바 40/40/36px · 캘린더 1/1.06).
- **① 목록 탭 년·월 헤더 ‘밀어올리기’(sticky section header push · iOS 기본 / 하루투두 캘린더 목록뷰 방식)**:
  - 한 달 = `<section class="month-group">` 하나(직속 `<header class="month-head">` + `<ul class="entry-list">`) — `position: sticky; top: 0; z-index: 5; background: var(--bg)` 로 `#listContainer`(내부 스크롤 상자) 상단에 붙습니다. 헤더 배경은 **테마 배경색 불투명**(라이트 `rgb(246,247,249)` · 다크 `rgb(15,17,21)`) + `box-shadow: 0 1px 0 var(--border)` 은은한 하단 구분선 — 지나가는 카드 글자·썸네일 비침 0.
  - **월 사이 여백을 margin → 이전 섹션 `ul.entry-list` 의 `padding-bottom`(14px · 마지막 달 0)** 으로 옮김: sticky 헤더의 하한 = 섹션 내용 상자 끝 = 다음 섹션 top → 다음 월 헤더가 올라오는 순간 **이전 헤더 bottom === 다음 헤더 top (빈틈 0px)** 으로 끊김 없이 밀려 올라갑니다. (margin·섹션 padding 으로 두면 14px 틈이 생겨 밀어올리기가 끊겨 보임)
  - 헤더: `padding: 6px 2px 7px` (높이 ≈ 37.8px) · 첫 달 섹션 `padding-top: 12px` · sticky 를 막는 조상 `overflow: hidden` 없음 확인.
  - **실측(390×844 · 360×780 × 라이트·다크)**: 현재 월 헤더 top = listContainer top (Δ0.00px) · 밀어올리기 경계 4곳 × 25/50/75% 지점 모두 이전 bottom − 다음 top = **0.00px** · 인계 후 다음 헤더 top = 0 · 양방향(아래→위) 고정 · 헤더 안 3점 `elementFromPoint` 모두 헤더 · 가로 넘침 0px · `window.scrollY 0`.
  - **기능 회귀 0**: `더 보기` 페이징(월 경계에 걸친 2026년 9월이 1페이지 15편 → 더 보기 후 한 섹션 20편으로 합쳐짐 · 헤더 중복 0 · scrollTop 유지) · 검색·태그 필터(헤더 중복 0 · 건수 = 카드 수) · 월별 건수/사진 수 집계 · 목록 탭 재터치 맨 위 복귀 · v1.2.4 100dvh 고정 영역·내부 스크롤 그대로.
- **② 캘린더 세로 배분 ‘역전’ — 하단 빈 흰 여백 제거 · 날짜 칸 확대 (`is-cal-view`, `<900px`)**:
  - 기존: `.cal-wrap` 고정 비율(1/1.1) · `#dayPanel` `flex: 1` → 1편인 날(특히 5주 달) 카드 아래 큰 흰 여백.
  - 변경: `.cal-wrap`·`.cal-pager`·`.cal-track`·`.cal-panel`·`.cal-grid` 를 세로 flex 로(`flex: 1 1 auto; min-height: 0`) · `.cal-grid { flex: 1; grid-auto-rows: 1fr; align-content: stretch }` · `.cal-cell { aspect-ratio: auto }` · `.cal-pager { height: auto !important }`(JS 높이 동기화 위에 flex 높이 우선) · **`#dayPanel { flex: 0 0 auto; max-height: 36vh; max-height: 36dvh; overflow-y: auto }`** — 1편·빈 날은 내용 높이만큼만, 3편 이상 길 때만 내부 스크롤.
  - 날짜 숫자 12.5px(칩 24×24) · 글 점 bottom 12px 로 커진 칸에 맞춰 확대.
  - **실측** — 5주(2026년 10월)+1편: 셀 41.7×**45.9→84.1px**(360×780) · 46×**50.6→96.9px**(390×844), 패널 333→**142px** / 374→**142px**, 카드→패널 bottom 여백 **202→11px** / **243→11px**. 6주(2027년 1월)+1편: 셀 41.7×**45.9→63.1px** · 46×**50.6→76.5px**, 패널 281→**178px** / 317→**162px**, 여백 **114→11px** / **166→11px**, 외부 세로 스크롤 0px · 31일+범례+카드 모두 탭바 위. 3편 날: 패널 높이 = 36dvh(303.8/280.8px) · 내용 375px > 창 → 내부 스크롤 동작. 스와이프/‹› 전환 시 세 패널 그리드 높이 동일(Δ0) · 130% 글자 · 다크 모드 · 가로 넘침 0px.
- **③ 추억 탭 히어로 카드 — 사진 없는 ‘글’ 카드를 연한 하늘색으로**:
  - 기존: 사진 없는 카드는 `#4CC0FF→#2B6FCB` 위에 어두운 `::after` 오버레이(.42~.84)가 덮여 화면에서는 거의 검정 네이비로 보임 → JS 가 사진 없는 카드에 **`.is-text`** 클래스를 붙이고(`hero-img-plain`), 오버레이 `::after { background: none }`.
  - **라이트**: `linear-gradient(155deg, #F0F7FF 0%, #DCEEFF 55%, #C7E2FD 100%)` + `1px solid #C2DDF8` · 글자 navy `#0F2540`/`#24405F`/`#4A6583` · `2년 전 오늘` 칩·날씨 배지 반투명 흰색+파랑(`#1560A8`).
  - **다크**: `linear-gradient(155deg, #13263B 0%, #1B3654 100%)` + `#27486B` 테두리 · 밝은 글자(`#F2F8FF`·`#C9DFF7`·`#A9C4E2`·`#BFE1FF` 칩).
  - **명도 대비 실측**: 라이트 최소 **4.52:1**(보조 meta) ~ 11.57:1(본문) · 배지 6.18:1 / 다크 최소 **6.86:1** ~ 11.54:1 · 배지 8.09:1 (모두 ≥ 4.5:1). **사진 있는 추억 카드는 기존 어두운 하단 그라데이션 + 흰 글자 그대로.**
- **검증**(`tools/verify-v125.mjs` · 오프라인 Playwright): **98 / 98 PASS** — S1~S13 정적 / L-390×844·360×780 × 라이트·다크 각 14체크(레이아웃 회귀 0 · 월별 섹션 구조 · sticky·불투명 배경 · 고정 · 헤더 3점 hit · 밀어올리기 경계 4곳 좌표 실측 · 인계 · 양방향 · 재터치 · 건수 집계 · 태그 · 검색 · 해제) + 130% 글자 1체크 / P 더 보기 페이징·합침 경계 3체크 / C-390×844·360×780 7체크(6주·5주·스와이프 전환·3편 내부 스크롤) + 130% 2체크 + 다크 1체크 / MH 추억 카드 5체크(라이트·다크 × 텍스트/사진·상세 열림) / PCP PC 회귀 2체크 / Z1 pageerror 0.
  - 기존 묶음 회귀: `verify-v124` **171/183**(실패 12건 전부 의도된 변경 — 버전 문자열 3 · 캘린더 셀 비율 1/1.1 정적 1 · 셀 비율 1.1 실측 4 · 5주 달 미리보기 패널이 커진다는 전제 4 → 이제 패널은 내용 높이만큼) · `verify-v123` **127/136**(v1.2.4 와 동일 9건 — 버전·topbar 56px 전제) · `verify-v122` **30/43**(v1.2.4 32/43 대비 +2: 5주 달 페이저 높이가 6주 달보다 작다는 전제 T7 ×2 — 이제 모든 달 그리드가 남은 높이를 채워 같은 높이).

## 1.17 v1.2.4 (asset) 핵심 — 모바일 상단 앱 제목 바 삭제 · 추억 날짜 바 한 줄·슬림 · 캘린더 여유

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.4`, SW 캐시 `daylog-v1.2.4`, `APP_VERSION = 1.2.4`. **PC(≥900px) 레이아웃은 그대로**(사이드바 · 날짜 바 40/40/36px · 캘린더 gap 8px·1/1.06).
- **① 모바일 상단 ‘데이로그’ 앱 제목 바(.topbar) 전 탭 삭제 (`<900px`)**:
  - `.topbar`(로고·제목 `데이로그` + 🔍 검색 + 🔒 잠금 바 전체)를 **`display: none`**. 검색은 `목록` 탭 상단 검색창(`#listSearch`), 즉시 잠금은 `설정·백업 › 잠금` 메뉴를 그대로 쓰면 됩니다. HTML·JS 제어 코드는 남아 있어 기능 삭제는 0(PC 는 원래 사이드바 사용 · `.topbar` 숨김).
  - **`.main` 위쪽 여백**: `calc(56px + safe-area + 6px)` → **`calc(env(safe-area-inset-top, 0px) + 8px)`**. 4개 탭 고정 `.main` 패딩(`is-list-view`·`is-cal-view`·`is-mem-view`·`is-backup-view`)의 `calc(56px + safe-area)` 도 모두 `calc(safe-area + 8px)` 로 교체 — `56px + env(safe-area-inset-top)` 이 남은 곳은 숨김 처리된 `.topbar` height 한 곳뿐.
  - **‘설정 · 백업’ 제목 잘림 해결**: `.backup-hero` top = 8px · h2 top = 10px(hero 안 2px 아래 · 가림 0 · elementFromPoint = h2) — v1.2.3에서 상단 헤더에 가리던 문제가 사라졌습니다. 그 아래 ‘화면’ 섹션부터 `#backupScroll` 내부 스크롤.
  - **4개 탭 모두 100dvh 고정**: 뷰 top 8px ~ bottom = 탭바 top(360×780: 718 · 390×844: 782) · 문서 `scrollHeight == clientHeight`(외부 세로 스크롤 0px) · 내부 스크롤 상자(`#listContainer`·`#memContent`·`#backupScroll`) bottom = 뷰 bottom · 800px 스크롤 후 상단 요소 Y 불변(Δ0) · `window.scrollY 0` · 가로 넘침 0px.
- **② 추억 탭 날짜 바 — 항상 딱 한 줄 + 슬림(아래 여백 없음)**:
  - `.mem-datepicker { display:flex; align-items:center; justify-content:center; flex-wrap:nowrap; gap:6px; margin:6px 0 0; min-width:0 }` — 기존 `flex-wrap: wrap; row-gap: 8px` 제거로 `[📅 날짜 선택 ▾]` 가 둘째 줄로 떨어지던 문제 해결.
  - 크기 슬림: `‹`/`›` **34×34px 정사각**(radius 11 · 아이콘 16px) · 날짜 라벨 **높이 34px · padding 0 8px · gap 4px · white-space: nowrap** · `오늘` 칩 높이 19px · padding 0 4px · `[📅 날짜 선택 ▾]` **높이 34px · padding 0 6px · gap 3px**.
  - **글자 배율 상한**: `--font-scale-datebar: min(var(--font-scale), 1.1)` — 라벨 14.5px → 최대 15.95px, 오늘 칩 11px → 최대 12.1px, 날짜 선택 필 12px → 최대 13.2px (100%는 그대로 · 115/130%는 110%에서 멈춤).
  - **검증 실측(360×780 · 390×844 × 100/115/130%)**: 4개 컨트롤 top/bottom 동일(Δ0) · 컨테이너 `scrollWidth == clientWidth` · 문서 가로 넘침 0px — 오늘 `1월 1일 오늘`: 좌우 여유 360×100 30.9px · 360×130 24.5px · 390×100 45.9px · 390×130 39.5px / 가장 긴 요일 라벨 `12월 31일 목요일`: 360×130 10.6px · 390×130 25.6px / 최장 `12월 31일 오늘`: 360×130 16px. 버튼 동작(이전날·다음날·날짜 라벨 오늘 복귀·날짜 선택 팝업 12월 31일 선택)과 elementFromPoint 가림 0 모두 통과.
  - **세로 슬림**: 날짜 바 높이 40→34px · 위/아래 margin 14/4→6/0px · `.mem-head` padding 4px 16px 8px→**2px 16px 6px** · `.mem-title` line-height 1.2→1.15 · `.mem-sub` margin-top 4→3px · `.mem-hero-wrap` margin-top 14→6px(PC 20 그대로) · `.mem-year-pills` padding 2px 16px 12px→**2px 16px 8px**(is-mem-view padding-top 8→2). 헤더 구분선→연도 칩 **8px**(v1.2.3 22px) · 연도 칩 바로 아래 카드.
  - **추억 카드 시작 y**: 100% 247.9→**157.7px**(−90.2) · 115% 299.3→**164.9px**(−134.4) · 130% 306.6→**172.1px**(−134.5) — 카드가 탭바 위에 훨씬 넉넉히 보입니다.
- **③ 캘린더 탭 — 칸 간격 여유(상단 헤더 삭제로 생긴 56px 활용)**:
  - `body.is-cal-view .cal-grid`·`.cal-weekdays` **gap 4→6px**(요일줄·날짜줄 열 폭 일치) · `.cal-cell` **aspect-ratio 1/1→1/1.1** · radius 12px.
  - 실측: 360×780 셀 43.4×43.4→**41.7×45.9px** · 그리드 280.6→**305.3px** / 390×844 셀 47.7×47.7→**46×50.6px** · 그리드 306.3→**333.6px**.
  - **6주 달력(2027년 1월) 한 페이지 유지**: 미리보기 패널 bottom = 탭바top − 4px(714/778) · 1편 카드 bottom 599.7(360×100) / 675.1(360×130) / 611.8(390×100) / 678.1(390×130) < 탭바 top · 패널 내부 넘침 0px · 문서 `scrollHeight == clientHeight` · 가로 넘침 0px.
  - **5주 달력(2027년 2월) 페이저 높이 동기화 유지**: 그리드 305.3→253.4px(360) / 333.6→277px(390) 로 줄고 미리보기 281.4→333.3 / 232.8→284.6(360), 317.2→373.8 / 293.7→350.3(390) 로 커짐 · 28일 · 여전히 한 페이지.
- **검증**(`tools/verify-v124.mjs` · 오프라인 Playwright): **183 / 183 PASS** — S1~S14 정적(버전 1.2.4·날짜 바 nowrap/34px/글자 상한·세로 슬림·모바일 topbar 삭제·`.main` safe+8·캘린더 gap 6px·1/1.1·PC 기존 크기 유지·android/ 무변경) / M-360×780·390×844 × 100/115/130% 15체크(오늘·12월 31일 목요일·최장 12월 31일 오늘 한 줄, 넘침 0, 가림 0, 글자 상한, 세로 슬림·카드 y, 이전날·다음날·날짜 라벨·날짜 선택 팝업, 내부 스크롤) / T-360×780·390×844 × 100/130% 4탭 9체크(topbar none·100dvh·외부 스크롤 0·뷰 top 8·가림 0·내부 스크롤 상자 꽉 참·스크롤 후 Δ0·설정·백업 제목 잘림 0·캘린더 6주 한 페이지·5주 페이저) / P1~P2 PC 회귀 / Z1 pageerror 0.
  - 기존 묶음 회귀: `verify-v123` **127/136**(실패 9건 전부 의도된 변경 — 버전 문자열 3 · topbar 고정 전제 4 · 캘린더 `.main` 56px 정적 1 · v1.2.1/v1.2.2 정적 1) · `verify-v122` **32/43**(버전 3 · 셀 1/1·gap 4 정적 1 · `.main` 56px 정적 1 · 목록 페이지 스크롤 전제 2 · 뷰=화면−56 전제 4 — 모두 이번 변경으로 바뀐 값) · `verify-v121` **51/57**(이전과 동일 6건).

## 1.16 v1.2.3 (asset) 핵심 — 작성창 상단 슬림화(날짜·시간·날씨 한 줄) · 앱 헤더 전 탭 고정 · 4탭 100dvh 내부 스크롤 · 자동 연결 토스트 제거

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.3`, SW 캐시 `daylog-v1.2.3`, `APP_VERSION = 1.2.3`. PC(≥900px) 레이아웃·흐름은 그대로.
- **① 작성/수정 모달 상단 슬림화**:
  - **날짜 · 시간 · 날씨가 딱 한 줄**(`.comp-meta-row` · `.cm-chip`, 높이 32px): `[2027.01.01] [오전 12:39] [☀️ -3° 맑음]`. `flex-wrap: nowrap; min-width: 0` + `min(--font-scale, 1.15)` 콤팩트 폰트로 **360×780 · 390×844 · 100/115/130% 모두 줄바꿈 0**. 날짜·시간은 칩 전체를 덮는 투명 `input[type=date|time]`으로 바꿔 중복 달력·시계 아이콘을 없앴고(탭 한 번에 기존 선택기 · 데스크톱은 `showPicker()` 보완), 표시는 `2027.01.01` · `오후 05:43` 형식. **날씨 배지는 그대로 탭 → 아이콘·상태·기온 보정 패널**(기존 동작·`data-source` 100% 유지).
  - 상단 사진/AI 블록을 완전히 제거해 **제목 바로 아래에서 본문이 시작** — 제목 시작 Y 가 v1.2.2 대비 **244~320px 상승**(390×844: 325→81px · 360×780: 375→81px).
  - 사진·AI 삽화는 **하단(위치·태그 아래) 슬림 1줄 액션 바**(v1.2.1 키보드 황금 비율을 위해 `위치` 칸은 본문 바로 아래 그대로 유지): `[사진 추가]`(항상) · `[AI 삽화]`(사진 0장일 때만) — 긴 안내 문구와 `[샘플 사진]` 버튼 삭제. 파일 업로드(`#compPhotoFile`)·EXIF 추출·400/1600px WebP 2벌 압축·R2 업로드·썸네일 삭제 버튼·압축 배지는 그대로이며, 사진이 1장 이상이면 썸네일 그리드가 액션 바 아래에 표시됩니다.
- **② 앱 상단 ‘데이로그’ 헤더 전 탭 고정**: `.topbar` 를 `position: sticky` → **`position: fixed; top: 0; left: 0; right: 0; z-index: 60`**(반투명+블러 배경 · 하단 1px 구분선 · `padding-top: env(safe-area-inset-top)`). `.main` 에 헤더 높이만큼 `padding-top` 을 확보해 첫 카드·제목이 헤더 밑에 가리지 않습니다(가림 0px).
- **③ 4개 탭 모두 100dvh 고정 헤더 + 내부 스크롤(모바일 `<900px`)**:
  - **목록**(`body.is-list-view`): 헤더 + **과거의 오늘 배너(슬림 2줄 ≈52px — 작은 아이콘 + `5년 전 오늘의 기록 · 4년의 기록` + › · 클릭 시 추억 이동 유지)** + 검색창 + 태그 칩까지 상단 고정, `#listContainer`(월 헤더·일기 카드)만 `overflow-y: auto; overscroll-behavior: contain`. 목록 탭 재터치 → 맨 위로 · ‘더 보기’는 스크롤 위치 유지.
  - **추억**(`body.is-mem-view`): 헤더 + `과거의 오늘` 제목·날짜 선택(`.mem-head`) 고정, `#memContent` 만 내부 스크롤(날짜를 바꾸면 맨 위로).
  - **설정·백업**(`body.is-backup-view`): 헤더 + `설정 · 백업` 제목(`.backup-hero`) 고정, `화면` 섹션부터 `#backupScroll` 내부 스크롤.
  - **캘린더**(`body.is-cal-view`): v1.2.2 한 페이지 고정 그대로 — `.main { height: 100dvh; padding-top: calc(56px + safe-area) }` 로 바뀐 헤더 구조와도 정확히 맞물려 외부 세로 스크롤 0px 유지.
  - 탭 전환은 `syncViewBodyClass()` 한곳에서 body 클래스 4종을 전환(첫 진입 목록 탭부터 적용).
- **④ 초기 자동 연결 성공 토스트 제거**: 앱 시작·로그인 복원·Firestore 자동 연결 성공 시 뜨던 `"실제 내 일기장으로 연결했어요 · …"` 토스트를 조용히 처리합니다. **설정 › 백업의 [지금 동기화] 결과 토스트와 오류·실패 경고 토스트는 그대로**.
- **검증**(`tools/verify-v123.mjs` · 오프라인 Playwright): **136 / 136 PASS** — 작성창 390×844·360×780 × 100/115/130% 메타 3요소 한 줄(높이 32px·행 넘침 0·최장 문구 `-12° 구름 많음` 말줄임 0)·샘플 사진 0·긴 안내 0·제목 244~320px 상승·하단 [사진 추가]/[AI 삽화] 동작(첨부→썸네일·AI 숨김→삭제→재노출→AI 미리보기 모달→붙이기)·키보드 298px(360×780·115%) 84px 여유·4탭 고정 헤더(스크롤 후 Δ0·window.scrollY 0·가로 넘침 0px)·캘린더 v1.2.2 회귀·자동 연결 토스트 0건/[지금 동기화] 토스트 유지·PC(1200×900) 회귀·pageerror 0.

## 1.15 v1.2.2 (asset) 핵심 — 모바일 캘린더 한 페이지 고정(100dvh) · 미리보기 내부 스크롤 · + FAB 가림 0px

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.2`, SW 캐시 `daylog-v1.2.2`, `APP_VERSION = 1.2.2`. PC(≥900px) 2열 레이아웃은 그대로.
- **① 모바일 캘린더 한 페이지 고정(<900px)**: 캘린더 탭이 활성일 때만 `body.is-cal-view` → `body { height: 100dvh; overflow: hidden }` · `.main { height: calc(100dvh - 56px); padding-bottom: calc(62px + safe-area); overflow: hidden }` · `#view-calendar.active { display: flex; flex-direction: column; height: 100%; overflow: hidden }`. 년월·이동·요일·달력 그리드·범례는 `flex: 0 0 auto` 로 상단 고정, 하단 인라인 미리보기 `#dayPanel { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain }` 이 남은 세로 공간을 꽉 채웁니다. **외부 페이지 세로 스크롤 0px** — 일기가 2편 이상일 때만 미리보기 내부만 스크롤되고 달력은 움직이지 않습니다. 다른 탭(목록·추억·설정)의 스크롤·하단 여백(158px)은 그대로.
- **② 세로 여백 압축 + 터치 영역 유지**: `.cal-grid` gap 5→4px, `.cal-cell` `aspect-ratio 1/1.12 → 1/1` · radius 12→11px, 범례 padding `13px 0 4px → 6px 0 2px`, `.cal-head` padding `6/14 → 2/8px`, `.cal-weekdays` padding-bottom 7→4px. 360×780 에서 셀 **43.4×43.4px**, 390×844 에서 **47.7×47.7px** (터치 영역 40px 이상 유지). **5주 달력(2026년 6월 등) 아래 빈 6번째 줄 제거** — `calPagerSyncSettled/Slide` 로 `#calPager` 높이를 현재 그리드 높이(스와이프 중에는 움직이는 옆 달과의 큰 값)에 맞춥니다(리사이즈·회전 시 재계산).
- **③ 컴팩트 미리보기**: 헤더 padding 10→8px · 날씨 배지 22px · `[+ 쓰기]` 30px · 카드 padding 9px·gap 10px · 썸네일 **82×82px** · 본문 요약 **2줄 클램프**(모바일 캘린더 뷰) · 메타(시각·장소·태그) **한 줄 말줄임**. 1편인 날은 미리보기 내부 스크롤 없이 헤더+카드가 한눈에 들어옵니다. `.dp-head` 의 `touch-action` 을 `pan-y` 로 되돌려 미리보기 내부 스크롤 제스처를 허용.
- **④ + FAB 가림 0px**: 캘린더 뷰에서는 미리보기 헤더의 `[+ 쓰기]`·빈 날 `[+ 일기 쓰기]` 가 작성 입구이므로 **+ FAB 를 `fab-off` 로 숨깁니다**(`setView`: `backup` 또는 `calendar`). 미리보기 카드 텍스트·미리보기 영역과 FAB 겹침 **0px**. 목록 탭으로 돌아오면 FAB 가 다시 나타납니다.
- **⑤ 기존 동작 유지**: 3패널 좌우 스와이프(안쪽 달이 잘리지 않게 높이 동기화) · `[오늘]` · 캘린더 탭 재터치 오늘 복귀 · 년월(날짜로 이동) 팝업 · 카드 탭 → 상세 모달 · 130% 큰 글자 가로 넘침 0px(헤더 `[오늘]` 버튼 한 줄 고정). 모바일에서는 `openDayPanel` 이 `scrollIntoView` 로 바깥 스크롤을 건드리지 않고 미리보기 내부만 맨 위로 되돌립니다(PC ≥900px 만 기존 끌어올림 유지).
- **검증**(`tools/verify-v122.mjs` · 오프라인 Playwright): **43 / 43 PASS** — 390×844·360×780: 2027년 1월(6주) `scrollHeight == clientHeight`, 31일 칸 bottom ≤ 범례 top ≤ 미리보기 top ≤ 탭바 top, 셀 47.7·43.4px, 1편 미리보기 무스크롤(헤더+카드 완전히 보임), FAB 겹침 0px · 3편인 날 달력 위치 고정 + `#dayPanel` 내부만 스크롤 · 2026년 6월(5주) 페이저 높이 = 그리드 높이(빈 줄 0px) + 1편 카드 완전히 보임 · 좌우 스와이프(2026-06 ↔ 2026-07) · 오늘/재터치 · 년월 팝업 · 카드→상세 · 130% 가로 넘침 0px · 목록 탭 복원 · PC 1200×900 회귀(2열·페이저 높이) · pageerror 0 · 가로 넘침 0px. 회귀: `verify-v121` 기능 PASS — 실패 6건은 모두 의도된 변경(버전 문자열 4건 · 미리보기 2줄 클램프 · 미리보기 패널이 남은 공간을 채워 빈 날 높이 297px). 미리보기 `downloads/daylog-v122-calendar-fixed-screen.png`.

## 1.14 v1.2.1 (asset) 핵심 — 키보드 여백 황금 비율 · 지문 두 번 인식 수정 · 캘린더 인라인 미리보기 · 설정 톤 정리

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.1`, SW 캐시 `daylog-v1.2.1`, `APP_VERSION = 1.2.1`.
- **① 키보드 여백 황금 비율(작성/수정 모달)**: `COMP_CARET_CUSHION` 130px → **84px**, `.comp-scroll` 하단 `padding-bottom` `max(160px, 35vh)` → **`calc(48px + env(safe-area-inset-bottom, 0px))`**, `scroll-padding-bottom` 130px → **84px**. 84px 는 사용자 실제 스크린샷(글자 115% · 키보드 298px) 실측값으로, 커서 줄 아래 **구분선 25px + `위치` 칸 44px + 여유 약 9px**가 키보드 위에 온전히 걸려 앞 문단 9~10줄이 시원하게 보이고 거대한 흰 공백이 사라집니다. `visualViewport` 높이 맞춤·`compAutoGrowBody()` scrollTop 복원·여유가 있으면 끌어내리지 않는 로직은 그대로.
- **② 지문 두 번 인식 수정**:
  - `lock.unlockedAt`·`LOCK_RELOCK_COOLDOWN_MS = 1500` 도입 — 해제 성공 직후 1.5초 쿨다운과 지문 창 진행 중(`lock.busy`·`bio.pending`)에는 `visibilitychange`(hidden/visible)를 재잠금 계산에서 무시합니다. 시스템 BiometricPrompt 창이 만드는 hidden→visible·포커스 깜빡임을 '백그라운드 다녀옴'으로 오인해 '즉시' 재잠금이 걸리던 문제를 차단합니다.
  - `scheduleAutoBiometric()`·`attemptUnlock()`·`showLock()` 에서 `bio.pending`(지문 창이 이미 떠 있음) 중복 호출 0 — 한 번의 잠금 세션에서 `authenticateBiometric` 은 딱 1회.
  - **SW `controllerchange` 자동 새로고침 가드** — 잠금 화면·인증 중·해제 직후에는 `location.reload()` 하지 않습니다(새 SW 는 Network-First 로 이미 활성화되어 다음 실행에 새 파일로 열림). 새로고침이 필요했던 경우를 대비해 `sessionStorage.daylog.swReloadAt` 1회용(60초) 플래그로 이어 열 때는 잠금을 다시 묻지 않습니다. 쿨다운이 지난 실제 백그라운드→복귀는 기존처럼 정상 재잠금됩니다.
- **③ 캘린더 인라인 미리보기**: 모바일에서도 날짜 셀을 탭하면 바텀시트 팝업(`#dayPanel` 오버레이/배경딤·뒤로가기 가드) 대신 **캘린더·범례 바로 아래 빈 공간의 인라인 미리보기**가 갱신됩니다(그리드 3패널 재렌더 0 → 스와이프 그대로). 헤더 `2026년 6월 23일 (화) · 1편` + 날씨 배지 + `[+ 쓰기]`, 카드(썸네일·시각·제목·본문 3줄·장소/태그)를 탭하면 `.detail-sheet` 상세 모달이 열립니다. 일기 없는 날은 `이 날 남긴 기록이 없어요` + `[+ 일기 쓰기]` 1줄 빈 상태. 캘린더 첫 진입·`오늘`·탭 재터치·년월 이동·스와이프 때 선택 날짜와 함께 자동 갱신되며 PC(≥900px) 2열 패널도 유지됩니다.
- **④ 설정·백업 톤 정리 + 삭제/추가 버튼**:
  - `매월 1일 자동 백업` → **`JSON · PDF 백업`** (+ 최근 기록이 있으면 `· 최근 YYYY-MM`), `Day One 이사 마법사` 파일 고르기 부제 → **`JSON 파일 선택`**, **`샘플 파일로 시험해보기` 버튼 삭제**.
  - 설정·백업 전체의 장황한 설명·개발자 용어(`WebP 2벌`·`egress 0`·`서명 URL`·`IndexedDB`·`SHA-256`·`setDoc merge`·`rev`·`harutodo-bf5c7` 등)를 1줄 일상어로 정리 — 기능·버튼·스위치·입력칸·실제 R2 사용량/새로고침·휴지통·무결성 검사·연결 방법 보기 버튼은 그대로.
  - **`[앱 최신 버전 새로고침]`** 버튼 추가(설정·백업 하단 `현재 v1.2.1` 영역): `daylog-*` 캐시만 삭제 → SW `update()` + 대기 SW `skipWaiting` → `?_r=` 캐시 버스팅 새로고침. **localStorage·IndexedDB·Firebase 로그인·기상청/Gemini/R2 키는 100% 보존**.
- **검증**(`tools/verify-v121.mjs` · 오프라인 Playwright): **57 / 57 PASS** — 390×844·키보드 420: 34줄 입력 중 최소 커서 여유 74.2px·안착 83.9px·보이는 줄 ≈9·`위치` 칸 371~415(키보드 상단 424) · 손으로 올린 뒤 추가 입력 scrollTop 변화 0 · 130% 30줄 최소 69.8px·안착 84.3px · adjustResize · 실기기 조건(360×780·키보드 298·글자 115%) 안착 84.4px·위치 칸 429.6~473.6(사용자 스크린샷 429~473과 일치)·최대 스크롤 하단 여백 48px · 캘린더 인라인(팝업 0·그리드 재사용·카드→상세·빈 날→작성·좌우 스와이프·오늘·재터치·PC 2열) · 설정 문구/버튼 · 지문 시나리오(진행 중 hidden→visible 호출 1회·해제 후 쿨다운 재잠금 0·쿨다운 후 정상 재잠금·중복 호출 0·SW 이어열기 플래그·취소 유지) · 최신 버전 새로고침(캐시 2개만 삭제·데이터 보존) · pageerror 0 · 가로 넘침 0px. `offline-sw` PASS(30개 캐시 · 오프라인 18편). 회귀: `verify-v119` 기능 PASS(버전 문자열 2건 제외), `verify-v113` 기능 60/60 PASS(버전·AI 문구 기대 3건 제외), `verify-v114` 기능 PASS(버전 3건·바텀시트 제거 2건 제외). 미리보기 `downloads/daylog-v121-composer-balance.png` · `downloads/daylog-v121-calendar-inline-preview.png` · `downloads/daylog-v121-clean-settings-full.png`.

## 1.13 v1.2.0 (asset) 핵심 — 긴 글 작성 키보드 커서 여유공간

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.2.0`, SW 캐시 `daylog-v1.2.0`.
- **원인**: 키보드가 올라와도 작성 모달(`.composer-sheet`, 95dvh)이 키보드 뒤까지 뻗어 있어, 브라우저가 커서를 스크롤 컨테이너 하단(키보드 상단)에 딱 붙여 스크롤했습니다. 또 `input`마다 textarea 높이를 `auto`로 줄였다가 다시 키우는 autoGrow 과정에서 `scrollTop`이 바닥으로 강제 클램프돼, 사용자가 손으로 올려 둔 위치도 다음 입력 때마다 다시 내려왔습니다.
- **visualViewport 키보드 감지**: `visualViewport.height/offsetTop` 변화(`resize`·`scroll`)와 `window resize`·`orientationchange`를 감지해 키보드 높이를 계산합니다. `adjustResize` WebView처럼 `window.innerHeight`가 함께 줄어드는 환경에서도 기준 높이를 잃지 않도록, 작성 모달을 열 때의 기준 높이를 유지합니다(회전 시에만 입력 중이 아닐 때 재설정).
- **키보드 위 가시 영역에 모달 맞춤(`.kb-open`)**: 키보드가 열리면 `#composerRoot`를 `top: offsetTop; height: visualViewport.height`로 맞추고 `.composer-sheet.kb-open { height: 100% }`로 시트 하단을 정확히 키보드 상단에 붙입니다. 이때 `.comp-scroll` 하단 여백을 **`max(160px, 35vh)`**(390×844·키보드 420px 기준 295px)로 넓히고 `scroll-padding-bottom: 130px`, `overflow-anchor: none`을 적용해 원하는 만큼 화면 가운데~위쪽까지 올려 쓸 수 있습니다.
- **커서 안전 여백 130px**: 숨은 미러 `div(#compCaretMirror)`에 textarea의 실제 폰트·줄 높이·`letter-spacing`·패딩·폭·`pre-wrap` 줄바꿈을 복사해 커서 위치를 측정합니다(130% 글자 크기에서도 정확). `input`·`selectionchange`(디바운스) 때 커서 바닥이 가시 영역 하단에서 **130px 안쪽으로 내려간 경우에만** 그 부족분만큼 부드럽게(`behavior: "smooth"`) 위로 스크롤합니다. 이미 여유가 있으면 스크롤하지 않아 **손으로 올려 둔 위치를 절대 아래로 끌어내리지 않습니다.**
- **autoGrow 튕김 차단**: `compAutoGrowBody()`가 높이를 줄이기 전 `scrollTop`을 기억해 다시 키운 뒤 복원합니다. 긴 글을 수정 모드로 열 때도 본문이 전체 높이로 먼저 펼쳐집니다.
- **키보드 닫힘 복귀**: 인라인 `top/height`·`.kb-open`·`--comp-kb-h`를 제거해 기존 95dvh 시트와 30px 하단 패딩으로 깔끔하게 돌아옵니다(작성 내용·스크롤 상태 유지).
- **같은 배포에 포함 — 설정·목록 설명 문구 정리(사용자 요청 7곳)**: 기능·버튼·스위치·입력칸은 그대로 두고 설명 문구만 삭제했습니다. ① 매월 1일 자동 백업 카드의 `[지금 JSON+PDF 덮어쓰기 백업]` 버튼 아래 설명 2종(Android 네이티브·웹 폴백) ② 목록 탭 하단 사이드 요약 3블록(`이번 달 기록`·`최근 사진`·`기록 지킴이`) — `[백업 · 안전장치 보기]` 버튼 카드는 유지하고 모바일 여백만 정돈 ③ 계정·동기화 카드의 기술 정보 박스(`계정 UID`·`동기화 경로`·`내 일기`·`로컬 캐시`)와 `setDoc(…, { merge: true })` 보호 설명 ④ 잠금 카드의 `WebAuthn/BiometricPrompt` 안내 문단 ⑤ AI 삽화 카드의 API 키 보관·모델/화풍 설명 2개 ⑥ 저장소 R2 Worker URL 카드의 URL 보관 안내 ⑦ 날씨·기상청 카드의 인증키 보관·Open-Meteo 폴백 안내. 미리보기 `downloads/daylog-v120-clean-settings.png`.
- **검증**(`tools/verify-v120.mjs` · 오프라인 Playwright 390×844 · `visualViewport` 키보드 420px 시뮬레이션): **24 / 24 PASS** — 정적 S1~S6 · K1/K1b 키보드 감지·가시 영역 맞춤·여백 295.4px · K2/K2b 34줄 연속 입력 중 최소 커서 여유 **120.2px**(키보드 상단 기준) · K3 손으로 올린 뒤 2줄 추가에도 `scrollTop` 변화 0 · K4 닫힘 복원 · K5 바깥 터치 0ms 자동 저장 · K6/K6b 130% 30줄 최소 여유 **115.8px** · K7 130% 수동 스크롤 유지 · K8~K10 adjustResize(innerHeight 동시 축소) 환경 · R1~R3 임시저장·날씨 배지·AI 삽화 버튼·수정 모드 긴 글 · pageerror 0 · 가로 넘침 0px. 회귀: `verify-v119` 기능 15/15(버전 문자열 2건만 변경), `verify-v114` 기능 PASS(버전·제거된 토스트 기대 5건 제외), `verify-v113` 기능 PASS(버전 문자열 2건 제외), `offline-sw` PASS. 미리보기 `downloads/daylog-v120-composer-keyboard-fix.png`. · 설정 정리 `tools/verify-v120-settings.mjs` **20 / 20 PASS**(로그인·Android APK/웹 샘플/목록에서 삭제 문구 0건 · 유지 컨트롤 동작 · pageerror 0 · 가로 넘침 0px).

## 1.12 v1.1.9 (asset) 핵심 — 지문 잠금해제 성공 토스트 제거

- **웹 전용 수정** (`android/`·`.github/`·`cloudflare-worker/`·실제 Firebase 데이터 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.9`, SW 캐시 `daylog-v1.1.9`.
- **성공 토스트 제거**: 지문(BiometricPrompt·WebAuthn·웹 폴백)으로 잠금을 풀었을 때 뜨던 `BiometricPrompt 지문이 확인되어 잠금을 풀었어요` · `WebAuthn 지문이 확인되어 잠금을 풀었어요` · `지문이 확인되어 잠금을 풀었어요` 토스트를 모두 제거해 **조용히 잠금이 열립니다**(`unlockSucceeded()`에서 성공 `toast(...)` 호출 제거, 잠금 해제 흐름 `hideLock()` → `maybeRunMonthlyBackup()`은 그대로).
- **유지되는 것**: 잠금 기능 자체(잠금 화면·자동 지문 호출·재잠금), 실패/취소 안내 문구와 경고 토스트(`지문 확인을 취소했어요` · `지문 확인 시간이 초과됐어요` · `기기에 등록된 지문이 없어요` 등), 잠금 화면 미리보기의 안내 토스트(`잠금 화면 미리보기였어요 · 지문 확인 시 이렇게 열려요`).
- **검증**(`tools/verify-v119.mjs` · 오프라인 Playwright 390×844): 17 / 17 PASS — 정적 S1~S6 · 네이티브 자동 지문 성공 R1~R3(해제 정상 · 성공 토스트 0건) · 취소 C1~C2(잠금 유지·경고 토스트 유지 → 재시도 성공 시 성공 토스트 0건) · WebAuthn W1~W2 · 웹 폴백 D0~D1 · 미리보기 P1 · pageerror 0 · 가로 넘침 0px.

## 1.11 v1.1.8 (asset) 핵심 — 실제 R2 사용량 표시 + 일기 상세 긴 주소 가로 넘침 수정

- **웹 전용 수정** (`android/`·`.github/`·실제 Firebase 데이터·실제 R2 버킷 내 사용자 사진 5장 무변경 — APK 재설치 불필요). 에셋 쿼리 `?v=1.1.8`, SW 캐시 `daylog-v1.1.8`, Worker `v1.3.0`.
- **저장소 카드 — 실제 R2 사용량**: R2 Worker 연결 + 로그인(실제 내 일기장) 상태면 Worker `GET /stats`로 실제 버킷(`daylog/<uid>/photos/`)의 파일 수·총 바이트를 조회해 `설정·백업 › 저장소`에 표시합니다. 예: **`실제 R2 사용량`** / **`0.50 MB (507.7 KB) / 10GB · 0.005%`** (1MB 미만은 KB 병기, 1MB 이상은 `1.50 MB`처럼 MB 소수 2자리, 1GB 이상은 GB). 이전의 가상 추정치(`예상 사용량` — 사진 수×0.40MB + 일기 수×0.02MB, 3,112편 기준 81.4MB 등)는 **R2 사용량에서 완전히 제거**했습니다(글은 Firestore라 R2 사용량이 아님).
- **하단 요약 2칸**: 왼쪽 **`R2 업로드 사진`** → `5장 · 실제 버킷 기준`(1,000장 이상 일부 집계 시 `truncated` 표시), 오른쪽 **`로컬·Firestore`** → `일기 X편 · 사진 Y장 · 글은 별도 무료 한도`.
- **캐시·새로고침**: `renderBackup` 시 자동 조회 1회 + **30초 캐시**, **[새로고침]** 버튼(`#r2StatsRefreshBtn`)으로 즉시 재조회. 사진 **업로드 성공**·**영구 삭제 성공** 시 캐시를 무효화해 다음 조회(있으면 즉시)에 새 수치를 반영합니다.
- **정직한 상태 표기**: 미로그인 `조회 대기 중 · 로그인 후 자동 조회`, 오프라인 `조회 대기 중 · 오프라인`, R2 미설정 `R2 미설정 · 로컬 폴백`, 조회 실패 `조회 실패 · 로컬 추정치`(값은 `—`, 사진 수 자리에만 `로컬 추정 ≈ X KB` — 실제 버킷 값처럼 보이는 가짜 `0MB`를 표시하지 않음). 실패 후 30초 안에는 자동 재시도하지 않고 [새로고침]으로 다시 시도합니다.
- **Worker v1.3.0 — `GET /stats`**(`POST`도 허용): 기존 `/presign/*`·`/object/delete`와 같은 Origin 검사(허용 밖 403)·Bearer Firebase ID 토큰 RS256 검증(무토큰 401)·`ALLOWED_UIDS`(403) 검사를 거친 뒤, Worker가 자기 시크릿으로 **서버-사이드 S3 SigV4 `GET /<bucket>?list-type=2&prefix=daylog/<uid>/photos/`**(읽기 전용 ListObjectsV2)을 호출하고 `continuation-token` 페이지네이션 최대 20페이지(1,000장 초과)까지 `<Contents><Size>`를 합산해 `{ ok:true, count, bytes, freeBytes: 10737418240, freeGB: 10, pct, truncated, pages, uid, checkedAt }`을 돌려줍니다. XML에서는 `<KeyCount>`·`<Contents><Size>`·`<IsTruncated>`·`<NextContinuationToken>`만 파싱합니다. R2 500/예외 → `502 r2-stats-failed`, 환경변수 누락 → `500 worker-not-configured`. 버킷은 일절 변경하지 않습니다.
- **r2-client.js**: `fetchStats({ idToken })` 추가 — `GET /stats`(`Authorization: Bearer <idToken>`) 응답을 검증해 `{ ok, count, bytes, freeBytes, freeGB, pct, truncated, checkedAt }`을 반환하고 `DayLogR2.fetchStats`로 노출합니다.
- **(같은 배포에 포함된 긴급 수정) 일기 상세 모달 가로 넘침**: 긴 주소 칩(`white-space: nowrap`)이 한 줄로 늘어나며 상세 화면 본문 전체가 가로로 밀리고 좌우가 잘리던 문제를 수정했습니다. `.detail-sheet`·`.detail-scroll`(overflow-x: hidden)·`.detail-body-wrap`·`.detail-hero`와 모든 자식에 `box-sizing: border-box; min-width: 0; max-width: 100%; overflow-wrap: anywhere`를 적용하고, `.detail-meta .chip`(주소·위치·태그 칩)은 `white-space: normal; word-break: keep-all; overflow-wrap: anywhere; height: auto`로 자연스럽게 2줄 줄바꿈되게 했습니다. 긴 제목·긴 URL 문단도 모달 폭 안에서 줄바꿈되며, 목록·캘린더 날짜 패널·추억 카드의 긴 주소도 함께 예방 수정했습니다. 130% 글자·390px에서 상세 모달 가로 넘침 0px·hero 폭 == 모달 폭을 검증했습니다(`downloads/daylog-v118-detail-address-fix.png` 미리보기).

## 2. v1.1.0 핵심 — Firebase 실연동 (하루투두 계정 그대로)

- **같은 프로젝트**: 하루투두와 동일한 `harutodo-bf5c7` Firebase 프로젝트·같은 웹 SDK **compat 10.14.1**(gstatic, `defer`) 설정을 그대로 사용합니다. 새 계정을 만들 필요 없이 **하루투두 이메일·비밀번호로 로그인**하면 됩니다(계정 만들기·Google 로그인 버튼도 함께 제공, Google 제공자가 꺼져 있으면 안내 메시지).
- **데이터 경로(기존 7개 앱과 충돌 없음)**:
  - 일기: `haru_users/{uid}/daylog_entries/{entryId}` (문서 ID는 `entryId`의 `/ . # $ [ ]`만 `_`로 치환)
  - 메타: `haru_users/{uid}/daylog_meta/state` (`{app:'DayLog', appVersion, schema:1, entryCount, trashCount, updatedAt}`)
  - 휴지통: 별도 컬렉션이 아니라 `daylog_entries` 문서의 **`deletedAt`·`purgeAt` 소프트 삭제 필드**로 표현합니다.
- **샘플 모드 ↔ 실제 내 일기장 모드 철저 분리**:
  - 로그인 전: `scope='sample'` — 기존 샘플 18편으로 동작, **Firebase 쓰기 0건**(코드 가드: 실 scope가 아니면 push 자체가 실행되지 않고, `sample:true` 문서는 업로드에서 제외).
  - 로그인 후: `scope='real:<uid>'` — 빈 실제 일기장(또는 이전에 이 기기에 캐시된 내 일기장) + 원격 pull 병합. 로그아웃하면 샘플 모드로 돌아가고 실제 일기장은 기기(IndexedDB)에 남습니다.
  - 로컬 저장소도 scope별로 분리(`entries`/`trash`/`revs` 복합키 `[scope, id]`).
- **계정 UI**: `설정·백업 › 계정 · 동기화` 카드 — 로그인/계정 만들기/Google, 로그인 후 이메일·UID·동기화 경로·마지막 동기화·충돌 보관 수, `지금 동기화`(pull+push), `로그아웃`.
- **동기화 동작**:
  - 로그인/재로그인·`지금 동기화` 시 `daylog_entries` 컬렉션을 서버에서 pull → 로컬과 **무손실 병합**.
  - 로컬 변경(저장·수정·삭제·복원·가져오기)은 700ms 디바운스 후 push. **모든 원격 쓰기는 `setDoc(…, { merge: true })`**.
  - 사진 원본(dataURL)은 Firestore 문서에 넣지 않습니다(1MB 문서 제한·용량 보호). 원격에는 `{ref}`(샘플/내장 사진) 또는 `{r2Key}`·`{localOnly:true}` 메타만 보관합니다.
  - `online` 이벤트에서 대기 중 push 재시도, 재시도 실패 시 상태 문구·`동기화 오류` 표시.

### 데이터 보호 안전장치 (실 Firebase 기준)
| 장치 | 동작 |
|---|---|
| 빈 상태 가드 | `entries=0 && trash=0 && pendingDeletes=0`이면 push가 `skipped(empty-local)`로 끝나고 원격 문서를 절대 덮어쓰거나 삭제하지 않습니다. pull에서 원격이 비어 있어도 로컬을 지우지 않습니다. |
| rev/updatedAt 버전 비교 | 각 일기에 `rev`(정수)·`updatedAt`·`baseRev`(마지막으로 확인한 원격 rev). push 시 원격 문서를 읽어 **원격 rev > baseRev && updatedAt 다름**이면 **덮어쓰지 않고** 원격 최신 내용을 `state.revs[id]`에 **`conflict:true` 충돌 리비전**으로 보관합니다. pull에서도 원격이 더 최신이면 내 로컬 버전을 충돌 리비전으로 보관한 뒤 원격을 채택합니다. |
| 소프트 삭제 | 일기 삭제(2단계 확인) → `deletedAt`·`purgeAt(+30일)`을 merge 저장(문서 유지). 복원 → `deletedAt:null` merge. **영구 삭제(휴지통의 `영구 삭제`/`모두 비우기`, 2단계 확인)만 `deleteDoc`**이며, 삭제 의사는 `localStorage daylog.cloud.pendingDeletes.v1` 대기열에 명시적으로 기록해 오프라인이면 다음 동기화 때 처리합니다. |
| 리비전 스냅샷 | 수정 저장·되돌리기·충돌 시 이전 본문/날씨/태그/사진 스냅샷을 `state.revs[id]`에 **최대 20건/엔트리** 보관(IndexedDB `revs` 스토어). 상세 화면 `되돌리기`. |
| 마이그레이션 | v1.0.1의 `localStorage daylog.entries.v1/trash/revs` 데이터는 첫 실행 시 IndexedDB로 옮기고 레거시 키를 정리합니다. 설정(`daylog.prefs.v1`)·작성 초안(`daylog.draft.v1`)·기상청 키는 소형이라 localStorage 유지. |

## 3. 대용량(3,032편+) 최적화

- **IndexedDB 메인 캐시**: `daylog-db` (version 1) — `entries`/`trash`/`revs` 스토어(복합키 `[scope,id]`) + 변경분만 put/delete하는 증분 저장(70ms 디바운스). localStorage 5MB 제한에서 해방되어 오프라인에서도 3,000편+을 즉시 엽니다. IndexedDB를 못 여는 환경에서는 localStorage 폴백.
- **목록 페이지네이션**: 초기 **60편**만 DOM으로 렌더 + **`이전 일기 더 보기`**(남은 편수 표시) → 60편씩 추가. 검색·태그 필터를 바꾸면 60편으로 초기화. 캘린더(월 단위)·추억(날짜 단위)은 구조적으로 해당 월/일만 계산합니다.
- **Day One JSON 배치 가져오기**: 미리보기 파싱(3,032편 약 0.87초) → 병합은 **250편 청크**마다 IndexedDB flush + 이벤트 루프 양보 + **진행률 바**(`#importProgress`, `aria-valuenow`·편수·%) → 로그인 상태면 **Firestore `writeBatch` 450건 단위**(최대 500건 안전 상한, 3,032편 = 7배치) + **실패 배치 3회 재시도**(180ms·360ms 백오프). 실패해도 로컬에는 저장되며 결과 카드에 `실패 N편 · 재시도 N회 · batch N회`를 표시합니다.
- 측정(오프라인 목): 3,032편 파싱 0.87초 · 병합+IndexedDB+목 batch 업로드 0.42초 · 캘린더/추억/설정/목록 렌더 각 1~6ms · 새로고침 후 복원 0.2초.

## 4. Android APK `BiometricPrompt` JS 브리지 (`DayLogNative`) 명세

앱(`app.js`)은 Android APK WebView가 아래 브리지를 노출하면 **진짜 `BiometricPrompt`**로 잠금을 풉니다(브리지가 없으면 일반 웹 PWA 폴백).

```
// Android WebView → JS (addJavascriptInterface 또는 evaluateJavascript)
window.DayLogNative = {
  isBiometricAvailable(): boolean | Promise<boolean>,   // 기기 생체인증 사용 가능 여부
  authenticateBiometric(reason: string): void | Promise<boolean>  // reason 예: "데이로그 잠금을 풀려면 지문을 확인해 주세요"
}
// JS → Android 콜백 (앱이 미리 window.onDayLogBiometricResult 를 정의해 둠)
window.onDayLogBiometricResult(ok: boolean, err?: string)
```
- **성공**: `window.onDayLogBiometricResult(true, '')` → 앱이 `#lockOverlay`를 닫고 **토스트 없이 조용히** 잠금을 풉니다(v1.1.9에서 성공 토스트 제거 · 미리보기 안내 토스트만 유지).
- **실패/취소**: `window.onDayLogBiometricResult(false, code)` — 앱이 거부 코드로 안내: `user-cancel`/`cancelled`(취소), `no-biometric`/`not-enrolled`(미등록), `timeout`(60초 초과, 앱 자체 타이머도 있음), 그 외(실패). 잠금 화면은 유지되고 `busy`가 풀려 재시도 가능.
- 브리지가 있으면 `isBiometricAvailable()`이 false를 반환하지 않는 한 **시안용 해제 버튼(`#lockUnlockBtn`)은 자동 숨김**됩니다.
- Android 구현 메모: `FragmentActivity` + `BiometricPrompt.Builder().setTitle("데이로그").setNegativeButtonText("취소")` + `BiometricManager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG or BIOMETRIC_WEAK)`; 결과 콜백에서 `webView.post { webView.evaluateJavascript("window.onDayLogBiometricResult(true,'')", null) }`. WebView는 `javaScriptEnabled=true`, `domStorageEnabled=true`, `databaseEnabled=true`(Firebase Auth 로컬 세션 유지)로 설정하고, 가능하면 `https://kig0402.github.io/daylog/`을 그대로 로드하세요(출처가 같으면 Worker CORS·인증 저장이 그대로 동작). 로컬 asset(`https://appassets.androidplatform.net`)으로 감쌀 경우 `wrangler.toml`의 `ALLOWED_ORIGINS`에 그 출처를 추가해야 합니다.
- **일반 웹(PWA) 폴백**: 플랫폼 인증기가 있는 브라우저에서 잠금을 켜면 `navigator.credentials.create`로 WebAuthn credential을 등록하고, 잠금 해제 시 `navigator.credentials.get`(userVerification required)으로 확인합니다. WebAuthn을 지원하지 않는 환경·잠금 화면 미리보기에서는 기존 시안 애니메이션 안내로 폴백합니다.
- 상세: `app.js`의 `requestNativeBiometric`·`attemptUnlock`·`enrollWebAuthn`·`webAuthnAssert`·`showLock`.

## 5. Cloudflare R2 연결 (클라이언트 + Worker 템플릿)

```
[브라우저/APK] --(Firebase ID 토큰 Bearer)--> [Worker: RS256 검증·aud/iss/exp/iat] --(SigV4 Presign)--> 5분 만료 PUT/GET URL
       └──────────────── 사진 PUT/GET ───────────────────────────────────────────────→ [비공개 R2 버킷]
```
- **앱**: `설정·백업 › 저장소` 카드의 **`R2 Worker URL` 입력칸**(저장/연결 테스트/해제).
  - Worker URL은 `localStorage daylog.r2WorkerUrl.v1`에만 저장되며 JSON/ZIP/PDF 내보내기와 GitHub 저장소에 포함되지 않습니다.
  - 미설정·로그인 전·오프라인이면 `r2-client.js`는 아무 요청도 하지 않고 앱은 **로컬(IndexedDB) 폴백**으로 안전하게 동작합니다.
  - 연결 테스트: Worker `/health` → `연결됨 · daylog-r2-worker v1.4.0 · TTL 300초`.
  - **AI 삽화(v1.3.1)**: 같은 Worker URL 로 `POST /ai/illustrate` (Firebase ID 토큰 Bearer) → Workers AI 무료 삽화. 자세한 스펙·오류표는 `cloudflare-worker/README.md` · 아래 Worker 항목.
  - 저장소 카드의 **실제 R2 사용량**(v1.1.8): 로그인+R2 연결 상태에서 `GET /stats`로 실제 버킷 파일 수·바이트·10GB 대비 %를 표시합니다(30초 캐시 · [새로고침] 즉시 재조회 · 업로드/영구 삭제 성공 시 캐시 무효화).
  - 사진 저장 시 로그인+Worker URL이 있으면 `queueR2PhotoUpload`가 사진을 `daylog/<uid>/photos/<entryId>_<idx>_1600.webp` 키로 업로드하고 사진 객체에 `r2Key`를 남깁니다(실패해도 로컬 원본 유지).
- **r2-client.js**: `getWorkerUrl/setWorkerUrl/validWorkerUrl/isConfigured`, `keyForPhoto`, `health`, `presignPut`, `presignGet`(45초 안전 캐시), `uploadBlob`, `getBlobUrl({asBlob})`, `deleteObject({idToken,key})`(v1.1.7 · 성공 시 같은 키의 presignGet 메모리 캐시도 제거), `fetchStats({idToken})`(v1.1.8 · `GET /stats` 실제 R2 사용량 · count/bytes/pct/truncated 검증). 키 형식(`daylog/<uid>/photos/<파일명>`)을 클라이언트에서도 검증하고, Firebase ID 토큰이 없으면 `no-token`으로 거부합니다.
- **Worker(`cloudflare-worker/worker.js`)**:
  - `GET /health` → `{ok, service:'daylog-r2-worker', version:'1.4.0', ttl:300}`
  - `POST /presign/put` · `POST /presign/get` — `Authorization: Bearer <Firebase ID 토큰>` 필수.
  - `POST /object/delete` (v1.2.0) — body `{key}` · 같은 인증/권한 검사 후 Worker가 서버-사이드 SigV4 `DELETE`로 R2 객체를 지웁니다(R2 204/404 → `200 {ok:true, key, deleted}`, 그 외 → `502 r2-delete-failed`).
  - `GET /stats` (v1.3.0 · `POST`도 허용) — 같은 인증/권한 검사 후 Worker가 **읽기 전용 SigV4 `ListObjectsV2`**(`list-type=2&prefix=daylog/<uid>/photos/`, `continuation-token` 최대 20페이지)로 본인 사진의 실제 파일 수·총 바이트를 합산해 `{ok:true, count, bytes, freeBytes:10737418240, freeGB:10, pct, truncated, pages, uid, checkedAt}`을 반환합니다(R2 500/예외 → `502 r2-stats-failed`).
  - `POST /ai/illustrate` (v1.4.0) — 같은 인증/권한 검사(무토큰 401 · 허용 밖 Origin 403 · `ALLOWED_UIDS` 403) + `env.AI` 바인딩 확인(없으면 `503 ai-not-configured`). 무료 텍스트 모델(gemma-4-26b-a4b-it → granite-4.0-h-micro → 폴백)로 한글 일기를 영어 프롬프트로 다듬어 `@cf/black-forest-labs/flux-1-schnell`(`{prompt, steps:4}` · 172.8 뉴런/장)로 JPEG 1장을 만들어 `data:image/jpeg;base64,…` 로 반환합니다. 3036(하루 10,000 뉴런 소진) → `429 daily-limit` "오늘 무료 AI 삽화 한도를 다 썼어요. 한국 시간 오전 9시에 초기화돼요.", 3040 → `429 ai-busy`, 5035 → `503 ai-paid-only`, 그 외 → `502 ai-failed`.
  - 토큰 검증: Google 공개 JWK(`securetoken@system.gserviceaccount.com`, Cache-Control max-age로 메모리 캐시)로 **RS256 서명·aud·iss·exp·iat·sub** 검증, `FIREBASE_PROJECT_ID` 불일치 거부, `ALLOWED_UIDS`(선택) 제한.
  - 키 검증: `daylog/<토큰 uid>/photos/<파일명>`만 허용(다른 uid → 403 `key-uid-mismatch`, 형식 오류 → 400 `invalid-key`).
  - R2 Presigned URL: 순수 WebCrypto **AWS SigV4**(`AWS4-HMAC-SHA256`, `X-Amz-Expires` 최대 300초, `X-Amz-SignedHeaders=host`, `UNSIGNED-PAYLOAD`), 호스트 `<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`, path-style `/<bucket>/<key>`.
  - `ALLOWED_ORIGINS`에 없는 출처는 403, 허용 출처는 ACAO 에코·preflight 204.
  - R2 키/시크릿은 Worker 환경변수(`wrangler secret`)에만 있고 응답·프런트엔드에 내려가지 않습니다.
- **연결 3단계 요약**(자세히는 `cloudflare-worker/README.md`):
  1. Cloudflare R2 → **비공개 버킷 `daylog-photos`** 생성 + Object Read & Write R2 API 토큰 발급(Access Key ID·Secret·Account ID 메모).
  2. `cd cloudflare-worker && cp wrangler.toml.example wrangler.toml` → 값 채우기(`[ai] binding = "AI"` 포함) → `npx wrangler deploy` → `npx wrangler secret put R2_SECRET_ACCESS_KEY` 등 시크릿 등록. (이미 배포된 Worker 라면 대시보드 Settings → Bindings → Workers AI · 변수 이름 `AI` 추가 + 새 `worker.js` 배포)
  3. 데이로그 `설정·백업 › 저장소`에 `https://daylog-r2-worker.<서브도메인>.workers.dev` 입력 → **저장** → **연결 테스트**.

## 6. 나머지 기능 (v1.0.1에서 그대로·일부 보강)

### ① 목록·② 캘린더·③ 추억
- 목록: 오늘 배너(과거의 오늘) · 검색(제목/본문/장소/태그/날씨) · 태그 필터 · 월별 그룹 · 날씨 메타 · **60편 더 보기**.
- 캘린더: 사진 썸네일 월간 그리드 · 날씨 배지 · `[이전 달 | 이번 달 | 다음 달]` 3패널 스와이프(22% 임계값/빠른 플릭) · 날짜 탭 → 하단 시트(모바일)/인라인 패널(PC).
- 추억: 연도 필 · 스와이프 히어로 카드 · 연도별 비교 타임라인 · 사진 릴 · 날짜 피커.
- 작성/수정: 날씨 배지 + 보정 패널(아이콘·상태·기온), WebP 2벌(400/1600px), EXIF 날짜, 2초 자동 임시저장, 태그.
- 내보내기: JSON · ZIP(사진 포함) · Markdown · **PDF**(인쇄 미리보기 → `window.print()` → PDF로 저장, 표지·월별·일기 카드, 오프라인 100%).
- 날씨: 기상청(KMA) 단기·중기 + Open-Meteo 폴백 + 직접 선택 보정. 키는 `localStorage daylog.kmaKey.v1`에만.
- 휴지통: 2단계 삭제 확인 → 30일 D-day → 복원/영구 삭제/모두 비우기. 영구 삭제·모두 비우기·30일 만료 자동 정리 시 그 일기의 **R2 사진도 함께 완전 삭제**(공유 키는 보존, v1.1.7).

## 7. 검증 결과 (오프라인 Playwright · 2027-01-01 KST 고정)

| 묶음 | 결과 | 내용 |
|---|---|---|
| `tools/verify.mjs` (v1.0.1 회귀) | **132 / 132 PASS** | 목록·캘린더·추억·작성/수정/삭제/리비전/임시저장·설정·잠금·백업·Day One 병합·JSON/ZIP/MD·PC 레이아웃 + 날씨(D1~D23, K1~K12) + 3패널 스와이프 + PDF(F1~F14, 실제 A4 PDF 텍스트 추출) |
| `tools/verify-v110.mjs` (v1.1.0 신규) | **66 / 66 PASS** | V1~V7 IndexedDB 마이그레이션·영속성 / F1~F24 Firebase 목 실연동(샘플 분리·merge·rev·충돌 리비전·빈 상태 가드·소프트/영구 삭제·로그아웃/재로그인) / B1~B13 3,032편 파싱·진행률·writeBatch 450×7·더 보기·렌더 성능·새로고침 복원·재업로드 0 / B14~B16 500편 배치 실패 재시도 / N1~N6 DayLogNative 브리지 성공·실패·재시도 / R1~R10 R2 Worker URL·health·Presigned PUT/GET·캐시·토큰/키 거부·로컬 폴백 |
| `tools/verify-v111.mjs` (v1.1.1 신규) | **144 / 144 PASS** | S1~S7 버전·정적 / T1~T17 테마 시스템 자동·실시간 전환·상태바·마이그레이션·첫 페인트 / F1~F11 글자 크기 게이지 80~130%·저장·넘침 / H1~H10 섹션 헤더 낱글자 0건(100%·130%·22px·PC) / M1~M14 매월 1일 자동 백업(1회 다운로드·중복 0·[PDF 백업도 열기]·빈 일기장 가드) / E1~E25 좌측 엣지 스와이프(인디케이터·우선순위·tabHistory·캘린더 비충돌·잠금 차단) / A1~A22 이탈 즉시 자동 저장(엣지·배경 터치·ESC·pagehide·visibilitychange·popstate·새 글/수정/빈 글·새로고침 보존) — v1.1.3(asset)·v1.1.4(asset)에서 S2·S3 정적 버전 문자열만 갱신 |
| `tools/verify-v113.mjs` (v1.1.3 asset 신규) | **63 / 63 PASS** | S1~S6 버전·Gemini 스펙·키 저장소·CSS / V1~V7 노출 조건(사진 0장에만 · 빈 글 토스트 · 짧은 글 오픈 · 수정 모달 숨김) / D1~D21 상세 플로우(화풍 3종+분위기 → 생성 중 → 미리보기 photos 0장 → [취소] 무변경 → [다시 만들기] → [이 그림 붙이기] → WebP 2벌·isAiIllustration·rev/스냅샷 → 상세·목록·캘린더·날짜 패널·추억 배지 → 새로고침 유지 → 상세에서 지우기 → 버튼 복귀) / C1~C7 작성 모달 플로우(작성 중 미리보기·붙이기·빼기 복귀·저장·목록 배지) / E1~E7 키 미설정 안내+설정 열기·저장(Enter)·JSON 백업 키 미포함·해제·형식 차단 / F1~F6 미리보기 닫기 4종(ESC·배경·엣지·쓸어내려) 무변경·작성 모달 유지·130% 넘침 0 / G1~G3 401·SAFETY 오류 안내와 다시 시도 / Z1~Z3 오류·넘침 0 — v1.1.4(asset)에서 S1·S2 정적 버전 문자열만 갱신 |
| `tools/verify-v114.mjs` (v1.1.4 asset 신규) | **72 / 72 PASS** | S1~S8 정적(버전·상수·터치 핸들러·CSS·자동 지문·SW Network-First·SW 등록) / C1~C4 런타임 CSS(.sheet-grip 40×33·바 40×5·#dayGrip·헤더 touch-action:none) / D1~D24 실제 터치(CDP `Input.dispatchTouchEvent`·hasTouch)로 detail·composer·ai·dayPanel 손잡이/헤더/본문(scrollTop 0·>0·위로 스크롤)/textarea/짧은 드래그/touchcancel/플릭 → 닫힘·0ms 자동 저장·원위치 / E1~E17 x=36 엣지 스와이프(인디케이터·60px 닫힘·40px 미발동·세로 우세·x=60 미발동·탭 복귀·캘린더 비충돌·날짜 시트·잠금 차단·자동 저장·touchcancel) + 캘린더 중앙 터치 월 이동 / M1~M13 잠금 자동 지문인식(첫 실행 자동 1회·취소 후 재호출 0·버튼 재시도·백그라운드→복귀 1회·복귀 재잠금·lock.busy 중복 금지·브라우저 자동 0) / W1~W5 서비스워커(구 캐시 daylog-v1.1.0 + 낡은 index/app/styles 심은 뒤 온라인 새로고침 → Network-First 최신 로드·캐시 교체 → 오프라인 폴백 18편·썸네일) |
| `tools/verify-v115.mjs` (v1.1.5 asset 신규) | **90 / 90 PASS** | S1~S14 정적(버전·inset 링 CSS·년월 버튼·날짜 팝업·탭 재터치·추억 날짜 선택·통합 히스토리 가드·셀 날씨 제거·스와이프 touch/rAF/transitionend/패널 재사용) / R1~R6 오늘·7열·막행 테두리 잘림 0px / W1~W9 셀 날씨 0개 + 다른 화면 날씨 유지 / C1~C11 날짜 이동 팝업 / T1~T6 캘린더 탭 재터치 오늘 복귀 / M1~M8 추억 날짜 선택 / H1~H25 시스템 뒤로가기 가드(우선순위·직전 탭·2초 종료 창·깊이 고정·새로고침 유지) / P1~P10 스와이프 최적화(터치 경로·rAF·transitionend·노드 재사용·연속 스와이프·엣지 양보) / PC 점검·넘침 0·pageerror 0 |
| `tools/verify-v116.mjs` (v1.1.6 asset 신규) | **30 / 30 PASS** | S1~S5 정적(버전·fullSrc·토스트 문구·presignGet·[고화질 저장]·CSS) / P1~P17 사진 추가(실제 해상도 400/1600 분리)·mock R2 PUT이 1600px WebP(해상도 1600 · 바이트 == w1600)·업로드 성공/실패 토스트·0장/스킵 침묵·Firestore에 fullSrc 없음·IndexedDB r2Key·목록 400px/상세 1600px·[고화질 저장] R2/ fullSrc 폴백 / N1~N4 새 기기 r2Key만 → presignGet 자동 로드(presignGet 1회 공유·상세 1600px) / E1~E4 presignGet 실패 → 실패 자리표시자·안내 배지·실패 토스트 |
| `tools/verify-v118.mjs` (v1.1.8 asset 신규) | **35 / 35 PASS** | S1~S7 정적(버전·Worker 1.3.0 `/stats`·r2-client fetchStats·app.js 실제 R2 사용량·캐시 무효화·CSS 상세 넘침 방지) / R1~R7 `/stats` 5장·519,904 bytes → "실제 R2 사용량"·"0.50 MB (507.7 KB)"·"0.005%"·"5장" · 옛 81.4MB 미표시 · 자동 조회 1회 · 30초 캐시(탭 왕복 재조회 0) · [새로고침] → 7장·1,572,864 bytes "1.50 MB" 즉시 반영 · 아주 작은 값(1장·46,324 bytes) "0.04 MB (45.2 KB)"·"< 0.001%" / F1~F3 `/stats` 500 → "조회 실패 · 로컬 추정치"(가짜 0MB 아님)·크래시 0·새로고침 복구 / N1 미로그인 "조회 대기 중"·0회 / U1 R2 미설정 "R2 미설정 · 로컬 폴백"·0회 / O1 오프라인 "조회 대기 중 · 오프라인"·0회 / I1~I2 영구 삭제 성공 → 캐시 무효화·자동 재조회로 "0.25 MB (256.0 KB)"·"1장" 반영 / D1~D12 긴급 수정: 긴 주소+긴 제목+긴 URL+130% 글자 일기 상세 — `.detail-sheet`·`.detail-scroll`·`.detail-body-wrap` 가로 넘침 0px · 주소 칩 자연 줄바꿈(white-space: normal · 3줄) · 양끝 잘림 0px · 파란/사진 hero 폭 == 모달 폭 · 목록·날짜 패널·추억 · 미리보기 PNG(`downloads/daylog-v118-detail-address-fix.png`) |
| `tools/verify-v119.mjs` (v1.1.9 asset 신규) | **17 / 17 PASS** | S1~S6 정적(버전 `?v=1.1.9`·SW `daylog-v1.1.9`·성공 토스트 문자열 0·실패/취소 안내 유지·잠금 기능 유지) / R1~R3 네이티브 BiometricPrompt 모의 성공 → 잠금 정상 해제·성공 토스트 0건(0.8초 추가 대기 포함) / C1~C2 취소 → 잠금 유지·`지문 확인을 취소했어요` 경고 토스트 유지 → 버튼 재시도 성공 → 새 성공 토스트 0건 / W1~W2 WebAuthn 모의 성공 → 해제·성공 토스트 0건 / D0~D1 웹 폴백(시안) 성공 → 해제·성공 토스트 0건 / P1 미리보기 안내 토스트 1건 유지 / pageerror 0 · 가로 넘침 0px |
| `tools/verify-v117.mjs` (v1.1.7 asset 신규) | **29 / 29 PASS** | S1~S7 정적(버전·공유 키 보존·토스트 문구·만료 자동 정리·소프트 삭제 무호출·r2-client deleteObject·Worker 1.2.0) / T1~T3 휴지통 이동 2단계 확인 → `/object/delete` **0회**·R2 보존 / T4~T7 단건 영구 삭제 → 그 일기 r2Key만 정확히 삭제·ok 토스트·Firestore deleteDoc / E1~E5 휴지통 비우기 → 고유 키 3개만 삭제(중복 1회)·활성 일기 공유 키 보존·ok 토스트 / A1~A4 30일 만료 자동 정리(만료 항목만 · 남은 항목 보존) / F1~F4 삭제 API 500 → warn 토스트·앱 정상·Firestore 삭제 정상 / N1 R2 미설정 → 조용히 건너뜀 · 넘침 0px · pageerror 0 |
| `tools/test-worker-ai.mjs` (v1.4.0 신규) | **36 / 36 PASS** | S0~S3 정적(v1.4.0 · `/ai/illustrate` · flux-1-schnell steps 4 · 활성 텍스트 모델 2종 · 은퇴 모델 0 · 시크릿 하드코딩 0) / A1~A7 OPTIONS 204 CORS · 무토큰 401 · 잘못된 토큰 4종 401 · 허용 밖 Origin 403 · ALLOWED_UIDS 403/200 · env.AI 없음 503 ai-not-configured · 빈 글 400 empty-entry (AI 0회) / B1~B8 성공 경로(gemma messages·enable_thinking:false → flux `{prompt,steps}` 만 → JPEG data URL · promptSource ai · 뉴런 178.1 · 시크릿 미노출) / C1~C5 텍스트 실패 체인(gemma 3040 → granite → 폴백 프롬프트 · 한글 응답 버림 · 추론 태그 제거 · 빈 응답 · 텍스트 단계 3036 → 429 daily-limit) / D1~D7 flux 3036 → 429 daily-limit · 3040 → 429 ai-busy · 5035 → 503 ai-paid-only · 기타 502 ai-failed · 빈 이미지 502 ai-empty · 바이트 배열 변환 / E1~E5 헬퍼 분류 · 입력 정규화 · 1900자 상한 · 기존 `/health`·`/presign/*`·`/object/delete`·`/stats` 회귀·404 |
| `tools/verify-v131.mjs` (v1.3.1 asset 신규) | `verify-v131-report.json` | S1~S10 정적(버전 1.3.1 · sw daylog-v1.3.1 · Cloudflare 상수 · Gemini 호출 잔존 0 · 예전 키 미사용 · 카드 · Worker v1.4.0 · 문서 · android 무변경) / A1~A17 모바일 390×844 메인 플로우(상세 → AI 삽화 → 화풍·분위기 → POST `/ai/illustrate` Bearer 헤더·본문 필드 → 생성 중 → 미리보기 640×480·FLUX.1 schnell → 다시 만들기 → 붙이기 WebP 2벌·aiModel·rev/리비전·배지 → 새로고침 유지 → 4탭 회귀) / B1~B8 오류 한국어 안내(429 daily-limit·429 ai-busy·401·503·404 → 다시 시도 성공) / C0~C3 noworker 안내·설정 이동`#r2WorkerUrl` 포커스 / D0~D3 nologin 안내·`#fbEmail` 포커스 / E1~E7 설정 카드 간결 표시·예전 Gemini 키 무시·130% 넘침 0 / F1~F5 PC 1440 3단 패널에서 AI 삽화 → 붙이기 → 3열 배지 / Z1 pageerror 0 |
| `tools/test-worker.mjs` | **17 / 17 PASS** | (v1.4.0) `/health` · 무토큰 401 · PUT/GET Presign(SigV4 **독립 계산 서명 일치**) · 5분 만료 상한 · uid 폴더 이탈 403 · 잘못된 키 400 · 만료/aud/iss/서명 변조 401 · JWK 캐시 · CORS · 환경변수 누락 500 · ALLOWED_UIDS · 404 |
| `tools/test-worker-delete.mjs` (v1.2.0 신규) | **19 / 19 PASS** | D1 `/health` v1.3.0 · D2 무토큰 401 · D3 허용 밖 Origin 403 · D4 타 uid 403 · D5 잘못된 키/`..` 400 · D6~D9 본인 키 → **서버-사이드 SigV4 DELETE 서명 독립 계산 일치**·204 → deleted:true · D10 404 → deleted:false 멱등 · D11~D12 R2 500/예외 → 502 · D13 환경변수 누락 500 · D14 ALLOWED_UIDS · D15 만료/변조 401 · D16 OPTIONS 204 CORS · D17~D19 presign 회귀·404 |
| `tools/test-worker-stats.mjs` (v1.3.0 신규) | **20 / 20 PASS** | S0 정적 v1.3.0·ListObjectsV2·20페이지 상한 / S1 OPTIONS 204 CORS / S2 무토큰 401·R2 0회 / S3 허용 밖 Origin 403 / S4 ALLOWED_UIDS 403·200 / S5 만료·변조 토큰 401 / S6~S9 단일 페이지 5개 519,904 bytes → `{count:5, bytes:519904, freeBytes:10737418240, freeGB:10, pct, truncated:false, checkedAt}` · GET `/daylog-photos?list-type=2&prefix=daylog/<uid>/photos/` · **SigV4 서명 독립 계산 일치** · 시크릿 미노출 / S10~S11 continuation-token 3페이지 합산·토큰 인코딩·2페이지 서명 일치 / S12 20페이지 상한 문서 `truncated:true` / S13 빈 버킷 0 / S14 POST /stats / S15 R2 500·예외 502·환경변수 누락 500 / S16 XML 파서 / S17~S19 기존 `/health`·`/presign/*`·`/object/delete` 회귀·404 |
| `tools/verify-v126.mjs` (v1.2.6 asset 신규) | **51 / 51 PASS** | S1~S6 정적(버전 1.2.6·제목 1줄 CSS·본문 없는 날 is-empty·날씨 수정 1줄·무변경) / 390×844·360×780 × 100%·130% 각 8체크(짧은/긴/공백없는/본문없는/사진/긴본문 날 클릭 → 제목 1줄 말줄임·카드 높이 동일·`.cal-grid`·`#dayPanel`·날짜 칸 변화 0.00px·빈 여백 ≤16px·날씨 16° 1회) / W1~W2 weatherSnapshot·목록 메타 / R1~R6 v1.2.5 회귀(목록 sticky Δ0·추억 하늘색 카드·캘린더 6주·달 전환·PC) / Z1 pageerror 0 |
| `tools/verify-v129.mjs` (v1.2.9 asset 신규) | **63 / 63 PASS** | S1~S12 정적(버전 1.2.9·ZIP 리더·Day One 매칭·스마트 병합·Firestore 900KB 가드·진행 UI·3패널 캐러셀·CSS·문구 1줄·무변경) / Z1~Z2 ZIP·ZIP64 픽스처 / Z3~Z21 ZIP 가져오기 전체 흐름·멱등 / Z22~Z26 중단→이어받기 / Z27~Z28 R2 미연결·JSON 회귀 / C1~C16 3패널 캐러셀 / R1~R3 v1.2.8 회귀 / PC1 / Z29 pageerror 0 |
| `tools/verify-v128.mjs` (v1.2.8 asset 신규) | **127 / 127 PASS** | S1~S9 정적(버전 1.2.8·경량 1단계 전환·2단계 outX 제거·sheetMotionFreeze·엣지 24px·방향 락 8px/1.1·16px 보류·order 캐시·실제 스크롤만 양보·버튼 클릭 예외·backdrop-filter off CSS·무변경) / D18~D28 v1.2.8(단일 전환 190ms·블랭크 0·연속 3연타 정확히 3편·스크림 이어받기·대각선·느린 대각선·startX 34·사진 1장 히어로·스크롤 없는 .detail-photos·스와이프 직후 ✏️ 탭·전환 중 되끌기·3,019편·짧은 플릭) / H1~H10 캘린더 헤더 · D1~D17·D13 v1.2.7 회귀 · M1~M9 · R1~R7 · PC · Z1 pageerror 0 |
| `tools/verify-v127.mjs` (v1.2.7 asset 신규) | **114 / 114 PASS** | S1~S9 정적(버전 1.2.7·헤더 1줄 CSS·상세 스와이프·스냅백·추억 배너 삭제/확대/랜덤·상세 하단 바 제거·무변경) / H1~H10 × 390×844·360×780 × 100%·130%(최장 날짜+`☀️ -12° 맑음`·날씨 없음·`☀️ 19°`·`☀️ 1° 맑음`·한자리 일·16° 중복 → 헤더 38px 고정·중심선 Δ0·잘림 0·`.cal-grid`/`#dayPanel` 변화 0.00px) / D1~D17 상세 좌우 스와이프(목록 클릭→상세·오른쪽=이전·왼쪽=다음·드래그 translate3d·scrollTop 0·양 끝 고무줄+토스트·세로 방향 락 쓸어내려 닫기·스크롤 중 유지·엣지 양보·사진 가로 스크롤 양보·마우스 드래그·R2 자동 로드·스냅백 transition/실제 그려진 Y·X·DOM 유지·sheetUp 재실행 0·하단 바 제거·상단 ✏️/🗑️ 동작) · D13 360×780 / M1~M9 × 4구성(배너 삭제·날짜 바 38px·좌측 묶음+우측 🎲 랜덤 한 줄·최장 라벨·라벨 터치 오늘 복귀·날짜 선택 팝업·랜덤 4연타 연속 회피·현재 날짜 제외·0/1개 토스트) / R1~R7 v1.2.5 회귀·PC(헤더 PC 스타일·키보드 ←/→) / Z1 pageerror 0 |
| `tools/verify-v124.mjs` (v1.2.4 asset 신규) | **183 / 183 PASS** | S1~S14 정적(버전 1.2.4·날짜 바 flex nowrap/34px/글자 `min(--font-scale,1.1)` 상한·세로 슬림·모바일 `.topbar` display none·`.main` safe-area+8px·캘린더 gap 6px·1/1.1·PC 날짜 바 기존 크기·android/ 무변경) / M-360×780·390×844 × 100/115/130% 15체크(오늘·12월 31일 목요일·최장 12월 31일 오늘 한 줄·top-bottom 동일·넘침 0·가림 0·글자 배율·세로 슬림·추억 카드 y·이전날/다음날/날짜 라벨/날짜 선택 팝업/연도 칩·내부 스크롤 Δ0) / T-360×780·390×844 × 100/130% 4탭(목록·캘린더·추억·설정·백업) topbar none·100dvh·외부 스크롤 0·뷰 top 8·안전영역·가림 0·내부 스크롤 상자 꽉 참·스크롤 후 Δ0·설정·백업 제목 잘림 0·캘린더 6주(31일·범례·1편 카드 완전 표시) 한 페이지·5주(2027년 2월) 페이저 높이 동기화 / P1~P2 PC 회귀 / Z1 pageerror 0 |
| `tools/verify-v123.mjs` (v1.2.3 asset 신규) | **136 / 136 PASS** | S1~S11 정적(버전 1.2.3·1줄 메타 마크업·샘플 사진/긴 안내 제거·사진 파이프라인 유지·자동 연결 토스트 제거·topbar fixed·4탭 100dvh 잠금·슬림 배너·v1.2.1/v1.2.2 유지·android/ 무변경) / C-390×844·360×780 × 100/115/130% 12체크(메타 한 줄·넘침 0·표시 텍스트·날씨 패널·날짜/시간 선택기·제목 244~320px 상승·하단 슬림 액션 바·최장 날씨 문구·사진 첨부/삭제·AI 숨김/재노출) / AI1~AI4 작성 모달 AI 삽화 미리보기·붙이기 / K1~K4 키보드 298px 모의(360×780·115%) / T-390×844·T-360×780 목록·추억·설정·백업·캘린더 고정 헤더 + 내부 스크롤(스크롤 후 Δ0·window.scrollY 0) + 탭 전환 / G1~G3 Firebase 목 자동 로그인 성공 토스트 0건·[지금 동기화] 결과 토스트 유지·경고 토스트 유지 / P1~P3 PC 회귀 / Z1 pageerror 0 |
| `tools/verify-v122.mjs` (v1.2.2 asset 신규) | **43 / 43 PASS** | S1~S7 정적(버전·100dvh 잠금·flex 고정·내부 스크롤·셀 정사각·페이저 높이 동기화·android/ 무변경) / M-390×844·M-360×780 L1 목록 뷰 그대로 · T1 한 페이지 고정(scrollHeight == clientHeight·뷰 높이 = 화면-56-62) · T2 6주 달력 31칸 + 범례 + 미리보기 모두 탭바 위 · T3 셀 47.7·43.4px(≥40) · T4 1편 미리보기 무스크롤(썸네일 82×82·2줄 요약) · T5 FAB 가림 0px · T6 3편인 날 달력 고정 + 내부만 스크롤 · T7 5주 달력(2026-06) 페이저=그리드 높이·빈 줄 0px·1편 카드 완전히 보임 · T8 좌우 스와이프 · T9 오늘/재터치 · T10 년월 팝업 · T11 카드→상세 · T12 130% 가로 넘침 0px · T13 목록 복원 / PC1~PC2 1200×900 회귀 / Z1~Z2 pageerror 0·가로 넘침 0px |
| `tools/offline-sw.mjs` | PASS | 서비스워커 `daylog-v1.1.9` 캐시(30개) → 네트워크 차단 후 새로고침 → 18편·썸네일 정상 |
| 오류·넘침 | 0 | pageerror 0 · 콘솔 에러 0(외부 날씨 API·gstatic Firebase SDK는 오프라인 목에서 차단되어 생기는 브라우저 네트워크 로그만 하네스에서 제외) · 가로 넘침 0px(모바일/PC·신규 카드·3,032편 목록 포함) |

> 실제 사용자 Firebase 데이터(`haru_users/{uid}`)에는 테스트 쓰기/삭제를 하지 않았습니다. 모든 Firebase 연동 검증은 `tools/firebase-mock.js`(localStorage 기반 가짜 Firestore/Auth) + 정적 코드 검증으로만 진행했습니다. Worker는 Node WebCrypto로 오프라인 단위 검증했습니다.

## 8. 샘플 데이터 (샘플 모드 전용 · 한국어)
- 일기 **18편**(사진 일기 16편 + 글만 있는 날 2편), 사진 **22참조 / 19장** — `2027-01-01`(태화강 일출) · `2026-01-01`(간절곶) · `2025-01-01`(눈) · `2024-01-01`(국밥) · `2022-01-01`(조용한 새해) → ‘과거의 오늘’ 4개 연도(+2023 없음).
- 사진 19장은 `tools/gen_images.py`로 만든 절차적 포스트카드(외부 URL 없음).

## 9. 배포 · 다음 단계 (Android APK)
- **GitHub Pages**: `main` 루트(`/`) → https://kig0402.github.io/daylog/ (HTTPS). `tools/`는 `.gitignore`로 제외.
- **다음 단계 — Android APK(`com.daylog.app`)**: 위 4장의 `DayLogNative` 브리지(`isBiometricAvailable`·`authenticateBiometric`·`onDayLogBiometricResult`)를 구현해 WebView에 주입하면 앱 코드 수정 없이 진짜 `BiometricPrompt`가 동작합니다. WebView 설정은 `javaScriptEnabled`·`domStorageEnabled`·`databaseEnabled` 필요.
- **R2 활성화**: 5장의 3단계(비공개 버킷 → Worker 배포·시크릿 → 앱에 Worker URL 입력·연결 테스트)를 사용자가 한 번 실행하면 됩니다.
- 보안 메모: Firebase 웹 API 키는 공개돼도 되는 식별자이며 접근 제어는 Firestore 보안 규칙·인증으로 합니다(기존 하루투두와 동일 관례). R2 API 키/시크릿은 Worker 환경변수에만 보관합니다.
