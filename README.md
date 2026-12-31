# 📓 데이로그 (DayLog) v1.0.1 — 디자인 초안 (정적 PWA 시안)

> Day One의 차분한 저널 감성을 바탕에 두고, **‘과거의 오늘’**·**사진이 꽉 찬 캘린더**·**기상청 날씨 스냅샷**·**3패널 스와이프 캘린더**·**전체 일기 PDF 내보내기**·**데이터 보호 안전장치**·**지문 잠금**·**Cloudflare R2 사진 보관**·**Day One JSON 이사 마법사**를 담은 정적 PWA 시안입니다.
> 빌드 도구 없이 정적 HTML/CSS/JS로 동작하며, 외부 이미지·CDN·Firebase 없이 **오프라인 100%**로 열립니다.

- **버전/상태**: v1.0.1 디자인 초안 (샘플 데이터 모드) · 실 Firebase(`harutodo-bf5c7`) 읽기/쓰기 0건
- **공개 배포**: https://kig0402.github.io/daylog/ · 저장소: https://github.com/kig0402/daylog (GitHub Pages · `main` 루트 · HTTPS)
- **v1.0.1 추가**: ① 하루투두 기상청(KMA) 날씨 연동 이식 + 일기별 날씨 스냅샷(목록·캘린더·날짜 패널·추억·PDF까지) ② 하루투두식 `[이전 달 | 현재 달 | 다음 달]` 3패널 캘린더 좌우 스와이프 ③ 설정·백업 › 내보내기에 **PDF** 추가(인쇄 미리보기 시트 + `window.print()` → PDF로 저장)
- **실행**: `python3 -m http.server 8080` 후 `http://localhost:8080/` (또는 아무 정적 서버)
- **미리보기(v1.0.1)**: `downloads/daylog-v101-weather-composer.png` · `daylog-v101-cal-swipe.png` · `daylog-v101-pdf-preview.png` (작업 환경에서 생성)
- **미리보기(v1.0.0)**: `downloads/daylog-preview-*.png` (5장)

---

## 1. 파일 구조

```
daylog/
├── index.html                  # 앱 셸(4탭 · 3패널 캘린더 트랙 · PDF 미리보기 시트 · 잠금 화면 · 아이콘 스프라이트)
├── styles.css                  # 디자인 시스템(라이트/다크, 모바일 390 / PC 1280) + @media print
├── app.js                      # 상태·렌더링·상호작용(날씨 KMA, 캘린더 스와이프, PDF, 잠금, 이사 마법사, 내보내기)
├── sample-data.js              # 한국어 샘플 일기 18편 + 사진 19장 매핑 (+ Day One 샘플 메타)
├── samples/
│   ├── dayone-sample.json      # 실제 Day One JSON 표준 형식 샘플 (6편 · 사진 참조 6 · 태그 13)
│   └── dayone-sample.js        # 위 파일과 같은 내용(오프라인 ‘샘플 파일로 시험’ 버튼용)
├── assets/p01.jpg ~ p19.jpg    # 오프라인 포스트카드 사진 19장 (960×720, 절차적 생성)
├── icon.svg · icon-192.png · icon-512.png
├── manifest.webmanifest        # PWA 매니페스트
├── sw.js                       # 오프라인 캐시 서비스워커 (daylog-v1.0.1-draft, 앱 셸 29개 캐시)
├── README.md                   # 이 문서
└── tools/                      # 로컬 검증·미리보기 전용 (.gitignore로 저장소 제외)
    ├── gen_images.py           # 사진 19장 생성기 (PIL+numpy)
    ├── harness.mjs             # 로컬 서버 + Playwright 오프라인 컨텍스트 하네스
    ├── verify.mjs              # 오프라인 Playwright 검증 132개 체크 (verify-report.json 출력)
    ├── verify-report.json      # 최근 검증 결과 (132/132 PASS)
    ├── pdf_text.py             # 생성된 PDF 페이지별 텍스트 추출(pypdf) — 한글 폰트 검증용
    ├── previews.mjs            # v1.0.0 미리보기 패널 캡처
    ├── previews-v101.mjs       # v1.0.1 미리보기 패널 캡처(날씨·스와이프·PDF)
    ├── compose_previews.py     # v1.0.0 미리보기 PNG 합성 → /workspace/downloads/
    ├── compose_previews_v101.py# v1.0.1 미리보기 PNG 합성 → /workspace/downloads/daylog-v101-*.png
    ├── offline-sw.mjs          # 서비스워커 오프라인 동작 확인
    └── shot.mjs / explore.mjs  # 화면 점검용 스크린샷
```

## 2. 디자인 톤앤매너 (Day One 계열)

| 항목 | 라이트 | 다크 |
|---|---|---|
| 배경 | `#F6F7F9` | `#0F1115` |
| 카드 | `#FFFFFF` | `#181B22` |
| 포인트(스카이 블루) | `#1D9BF0` / `#38B6FF` | `#38B6FF` |
| 본문/보조 텍스트 | `#121721` / `#58616F` | `#ECEFF4` / `#9FA8B8` |
| 경계선 | `#E4E8EE` | `#262B35` |

- 산세리프(Pretendard → Apple SD Gothic Neo → Noto Sans KR/CJK KR → Malgun Gothic) + 히어로 인용문·PDF 제목은 세리프(Noto Serif KR).
- 라운드 18~26px 카드, 얇은 테두리 + 부드러운 그림자, 스카이 블루 그라데이션 포인트.
- 모바일 390px: 상단 슬림 바(로고·검색·테마·잠금) + **하단 4탭** + **플로팅 `+`**(설정·백업 탭에서는 숨김).
- PC 1280px: 좌측 252px 슬림 사이드바(새 일기·4탭·테마 3단·백업 상태) + 2단 본문.

## 3. 네 가지 탭 — Day One에서 차용한 것 + 더 나은 점

### ① 목록 (List)
- 상단 **‘과거의 오늘’ 배너**: `과거의 오늘 · 1월 1일 / 5년 전 오늘의 기록 / 사진 5장 · 4년의 기록` + 겹친 썸네일 2장 → 탭하면 추억 탭으로 이동.
- 검색(제목·본문·장소·태그·**날씨**) + 태그 필터 칩(상위 10개).
- 월별 헤더(`2027년 1월`, `2026년 12월` …) + 날짜 박스(`31 / 목`) + 제목·2줄 미리보기 + 하단 메타(시간·장소·**날씨 스냅샷**·태그) + 우측 84px 사진 썸네일(여러 장이면 `+N` 배지).
- **v1.0.1**: 메타의 날씨(`☀️ -2° 맑음`)는 일기에 저장된 그날의 스냅샷이며, 날씨 문구/아이콘으로도 검색됩니다.

### ② 캘린더 (Calendar) — **v1.0.1 3패널 좌우 스와이프**
- **Day One 스타일 월간 달력 + 사진 썸네일**: 각 날짜 칸을 그날의 대표 사진이 꽉 채우고, 여러 장이면 우상단 `2`/`3` 배지, 글만 있는 날은 은은한 블루 점, 오늘·선택한 날은 스카이 블루 링. **v1.0.1**: 칸 하단에 그날 일기의 **날씨 배지**(`☀️ -2°`, `❄️ -1°`) 표시.
- **3패널 스와이프 트랙**: `harutodo/index.html:4241`(마크업)·`8663~8690`(`syncCalSidePanels`·`switchMonth`)과 `harutodo/styles.css:21-23,293`의 `.cal-pager/.cal-track/.cal-panel`(`width:300%`, `translate3d(-33.333333%,0,0)`, `touch-action:pan-y`) 구조를 그대로 참고.
  - `[이전 달 | 현재 달 | 다음 달]` 세 패널을 가로 300% 트랙에 나란히 두고, 가운데 패널이 보이도록 `-33.333%` 정렬.
  - 포인터(터치·마우스) 드래그 중 `transform: translate3d(-width+dx px,0,0)`로 실시간 추적, 화면 폭 98%를 넘으면 고무줄 저항.
  - **임계값**: 화면 폭의 22% 이상 또는 빠른 플릭(340ms 안·마지막 이동 90ms 이내·|v|>0.4px/ms·36px 이상)이면 이전/다음 달로, 아니면 제자리로 `240ms cubic-bezier(.22,.8,.24,1)` 전환 후 조용히 재정렬.
  - 짧은 탭(날짜 셀 클릭)은 드래그와 구분(6px·축 판별, 드래그 후 80ms 클릭 억제)되어 하단 패널이 정상적으로 열림. 세로 스크롤(`touch-action: pan-y`)과도 충돌 없음.
  - `‹ ›` 버튼도 같은 3패널 전환을 사용, `오늘`은 즉시 복귀.
- 날짜 탭 → 모바일은 하단 시트(74vh), PC는 달력 아래 인라인 패널에 그날의 일기 카드(+날씨) + `이 날 일기 쓰기`.

### ③ 추억 — ‘과거의 오늘’ (On This Day, 핵심 차별점)
- 상단 **연도 필**(`2026 1년 전` · `2025 2년 전` · `2024 3년 전` · `2022 5년 전`) + **스와이프 히어로 카드**: 큰 사진 + 큼직한 연도 배지(`2026`) + `1년 전 오늘` 칩 + 사진 장수 + 핵심 문장(세리프) + 위치·**날씨 칩**·시간.
- **연도별 세로 비교 타임라인**: 2026 → 2025 → 2024 → **2023(기록 없음, 점선 안내)** → 2022를 한 화면에서 사진+글+**그날 날씨 칩**(`☀️ 1° 맑음`·`❄️ -2° 눈`·`⛅ 2° 흐림`)으로 비교.
- **사진으로 훑기(Photo Grid)**: 날짜의 모든 사진을 연도 칩과 함께 3열 그리드로.
- 날짜 피커 `‹ 1월 1일(오늘) ›`로 다른 날의 과거도 즉시 확인. 기록이 없으면 빈 상태 안내 + ‘오늘로 돌아가기’.

### ④ 설정 · 백업 (Backup & Safety)
1. **생체인증(지문) 잠금** — ON/OFF 토글 · 재잠금 타이밍 `즉시 / 1분 / 5분` · `잠금 화면 미리보기` · `지금 잠그기`.
2. **백업 상태** — 마지막 백업 시각, 일기/사진/ ZIP 예상 크기, 진행 바, `지금 백업`(시뮬레이션) · `무결성 검사`.
3. **Day One 이사 마법사(.json 실제 파싱)** — 아래 4장 참고.
4. **내보내기 — 4종: `JSON` / `ZIP · 사진 포함` / `Markdown` / `PDF`**
   - JSON·ZIP(`entries.json` + `photos/*.jpg` 자체 ZIP 구현)·Markdown은 실제 다운로드.
   - **PDF(v1.0.1)**: 전용 인쇄 미리보기 시트(`#pdfRoot`)를 열고 `PDF로 저장 / 인쇄` → `window.print()`. 브라우저 인쇄 창에서 `대상 → PDF로 저장`을 고르면 A4 PDF가 됩니다(외부 CDN·라이브러리 없이 오프라인 100%).
     - 표지: 총 일기 수·총 사진 수·기록한 날·기간·내보낸 날 → 별도 면(`break-after: page`)
     - 월별 구분(`2022년 1월` … `2027년 1월`, 편·사진 수) → 각 일기 카드: **날짜·요일·시간·날씨·위치·제목·사진(대표+추가 최대 4장)·본문·태그**
     - `@media print`에서 앱 셸을 숨기고 `#pdfPaper`만 A4로 출력, `.pdf-entry/.pdf-photo/.pdf-cover`에 `break-inside: avoid`로 잘림 방지, `print-color-adjust: exact`.
5. **날씨 · 기상청 연동(v1.0.1)** — 아래 5장 참고.
6. **저장소 — Cloudflare R2 Standard (10GB 무료 · 전송료 0원)**.
7. **데이터 보호 안전장치**.

## 4. Day One JSON 이사 마법사 (실제 파싱 동작)
- `.json` 파일을 선택하면 **클라이언트에서 실제로 파싱**: `entries[]`의 `uuid`, `creationDate`(ISO 문자열 · Apple epoch 초 · ms 모두 지원), `modifiedDate`, `text`(`# 제목` 마크다운/첫 줄 제목 규칙), `tags`, `location`, `weather`(`temperatureCelsius`+`conditionDescription` → 아이콘·한국어 텍스트), `photos[]`.
- **미리보기 카드** → **`무손실 병합 가져오기`**: uuid가 겹치면 건너뛰고 기존 일기는 절대 덮어쓰지 않음. 병합된 일기는 `Day One` 배지.
- 샘플: `samples/dayone-sample.json`(6편·사진 참조 6·태그 13·2023.09.18~2026.12.29). 같은 파일 재선택 시 `uuid 중복 6건`으로 버튼 비활성.

## 5. 날씨 — 하루투두 기상청 API 이식 + 일기별 스냅샷 (v1.0.1)

- **참고한 `harutodo` 위치**: `harutodo/index.html:2976-3180` — `WEATHER_CITIES`(지역별 격자 nx/ny·중기 regId), `weatherInfoFromCode`, `kmaTextToWeather`, `fetchKmaWeatherMap`(getVilageFcst + getMidLandFcst + getMidTa), `fetchWeatherForecast`(Open-Meteo 폴백), `renderWeatherBadge`. `app.js`의 `fetchKmaDailyMap`·`fetchOpenMeteoDailyMap`·`fetchWeather`·`weatherForDate`·`weatherSnapshot`으로 같은 구조를 이식했습니다.
- **호출 순서**: 기상청 인증키(`localStorage daylog.kmaKey.v1`)가 있으면 `apis.data.go.kr/1360000/...` 단기(3시간 격자, KST 기준 base_date/base_time) + 중기(3~7일) → 결과를 날짜별 `{icon,label,temp,min,max,source:'kma'}` 맵으로. 키가 없거나 실패하면 **Open-Meteo**(`api.open-meteo.com`, weather_code) 폴백 → 그래도 안 되면(오프라인 등) `status:'error'`로 두고 **직접 선택**으로 보정. 45분 캐시(`daylog.weatherCache.v1`).
- **작성/수정 모달**: 날짜 입력 **옆에 날씨 배지**(`☀️ 3° 맑음`, 출처별 색: 기상청=파랑 · Open-Meteo=초록 · 직접 선택=주황 · 없음=회색 `날씨 없음 · 탭해서 선택`). 배지를 탭하면 보정 패널: 하늘 아이콘 9종 · 상태 9종 · 기온(−/입력/+) · `현재 날씨 다시 불러오기` · `지우기` · `적용`. 날짜를 바꾸면 그 날짜의 예보로 자동 갱신(수정 중 기존 스냅샷은 보존).
- **영구 스냅샷 저장**: 저장 시 `weather: { icon, temp, label, text, source, fetchedAt }` (기존 `{icon,text}`·Day One `weather`와 호환). 이후 **목록 메타 · 캘린더 셀 배지 · 날짜 패널 카드 · 상세 시트 칩(출처 포함) · 추억 히어로 카드 · 연도별 타임라인 · PDF·Markdown 내보내기**에 그날의 날씨가 표시됩니다.
- **설정 · 백업 › 날씨 · 기상청 연동**: 지역 선택(울산·서울·부산·대구·인천·광주·대전·제주) · 인증키 저장/지우기(이 브라우저 localStorage에만, 백업 파일에 미포함) · 오늘 날씨 요약 · `지금 불러오기`.
- **오프라인/시안 폴백**: 키가 없거나 네트워크가 막혀도 앱은 정상 동작하고, 배지에서 직접 아이콘·상태·기온을 고를 수 있습니다.

## 6. Cloudflare R2 사진 저장 슬롯 (시안 · 실제 연결/키 입력 없음)
- 카드 제목: **Cloudflare R2 Standard — 사진 보관함 · 10GB 무료 · 전송료 0원** + `연결 슬롯 · 시안` 칩.
- **예상 사용량 게이지**: 샘플 기준 `9.2MB / 10GB · 0.09%` (1600px 본문 + 400px 썸네일 + 메타). 일기를 추가·병합하면 즉시 재계산.
- **보안 원칙**: 프런트엔드에 R2 키를 넣지 않음 → 키는 Cloudflare Worker에만 보관 → 로그인 확인 후 **짧게 만료되는 임시 서명 URL(예: 5분)** 발급로 업로드·조회 → 비공개 버킷.

## 7. 데이터 보호 안전장치
1. **자동 임시저장** — 작성 중 2초마다 초안을 localStorage에 보관(날씨·수동 보정 여부 포함), `임시저장됨 · 시각` 표시.
2. **휴지통 · 30일 보관** — 삭제 시 **2단계 확인** → 휴지통 D-day 칩 → `복원` / `영구 삭제` / `모두 비우기`. 토스트 `되돌리기`.
3. **덮어쓰기 방지 · 리비전** — 수정 저장 시 이전 버전 스냅샷 보관(최대 5개), 상세 화면에서 `되돌리기`.
4. **일기장 쓰기 · 삭제 가드 체크리스트**.
5. **생체인증 잠금** — 앱 실행 시 지문 잠금(시안).
6. 사진은 브라우저 Canvas로 **WebP 2벌(400/1600px)** 변환, JPEG **EXIF 날짜 추출** 배지.

## 8. 샘플 데이터 (한국어)
- 일기 **18편**(사진 일기 16편 + 글만 있는 날 2편), 사진 **22참조 / 19장**.
- `2027-01-01`(오늘, 태화강 일출) · `2026-01-01`(간절곶) · `2025-01-01`(눈) · `2024-01-01`(국밥) · `2022-01-01`(조용한 새해) → ‘과거의 오늘’ 4개 연도(+2023 없음).
- 2026년 12월: 대왕암 겨울바다(3장), 만년필/카페(2장), 비학산 독서, 크리스마스 저녁상·트리, 첫눈(2장), 책방, 연말 저녁, 앱 만들기, 동지 팥죽(글), ‘내일의 나에게’(글) 등. 11월 억새·화분 2편 포함.
- 사진 19장은 `tools/gen_images.py`로 만든 절차적 포스트카드(외부 URL 없음).

## 9. 검증 결과 (오프라인 Playwright)

- 환경: Chromium headless(Playwright core), 외부 네트워크 전부 차단(`route.abort`), 한국어/Asia-Seoul, 시각 고정 `2027-01-01 00:39 KST`, 모바일 390×844(@2x) + PC 1280×800.
- **체크 132개 전부 PASS** (`tools/verify-report.json`) — 기존 83개 회귀 + **v1.0.1 신규 49개**
  - 기존(83): 목록·검색·태그·배너 / 캘린더 / 추억 / 작성·수정·삭제·임시저장·리비전 / 설정·잠금·백업 / Day One JSON 파싱·병합 / JSON·ZIP·Markdown 내보내기 / PC 레이아웃
  - **날씨·작성 모달(D1~D23)**: 오프라인 폴백 / 날짜 옆 배지 / 보정 패널(아이콘 9·상태 9·기온·다시 불러오기) / 수동 보정 즉시 반영 / 저장 스냅샷(`icon,temp,label,text,source,fetchedAt`) / 목록·검색·캘린더 셀·날짜 패널·상세·추억 히어로·타임라인 표시 / 모바일 PDF 미리보기
  - **기상청 API 네트워크 목(K1~K12)**: 성공 목(단기 getVilageFcst + 중기 getMidLandFcst·getMidTa 3회 호출 → `source:'kma'`, `☀️ 3° 맑음 · 최저 -3° / 최고 6°`) → 작성 모달 자동 배지 → `현재 날씨 다시 불러오기` 재호출(3→6) → 저장 스냅샷 `source:'kma'` → 설정 카드 상태 문구 → 키 지우기 → 실패 목(abort) 폴백(error) + 수동 선택 정상
  - **3패널 캘린더 스와이프(D2~D9)**: 3패널 structure(prev 2026-12 · cur 2027-01 · next 2027-02) / 트랙 300%·-33.33%·`touch-action:pan-y` / 드래그 중간 프레임 `translate3d(-478px)` 실시간 추적 / 120px(>22%) 왼쪽 스와이프 → 2027년 2월 이동·재정렬 / 40px 짧은 드래그 → 제자리 복귀 / 64px 빠른 플릭 → 이동 / 오른쪽 스와이프 → 이전 달 / 날짜 셀 탭 정상(충돌 없음)
  - **PDF 내보내기(F1~F14)**: 형식 4종 / `대상 → PDF로 저장` 안내 / 미리보기 시트 / 표지(18편·22장·18일·기간) / 월별 7구분·카드 18장 전부 날짜·요일·날씨·위치·태그·본문 / 사진 16카드·22이미지 / 오래된 날부터 책 정렬 / `window.print()` 1회 / `@media print`에서 앱 셸 숨김·`break-inside:avoid`·흰 종이 / **Chromium A4 PDF 실제 생성 4,418,043바이트 · 10페이지** / pypdf 텍스트 추출에서 한글 제목·본문·날씨 정상(폰트 깨짐 없음) / 표지 별도 1페이지·월별 일기 2페이지 시작 / ESC 닫기
- **pageerror 0 · 콘솔 에러 0 · 가로 넘침 0px** (기존 11개 화면 + 3패널 캘린더·추억(날씨)·작성 모달(날씨 편집)·설정 날씨 카드·모바일/PC PDF 미리보기 6개 화면 추가 — 17개 화면 모두 0)
  - 테스트 하네스가 외부 날씨 API(apis.data.go.kr · api.open-meteo.com)를 차단하면서 남기는 브라우저 네트워크 로그(`net::ERR_FAILED`)는 앱 오류가 아닌 오프라인 폴백 경로이므로 하네스 `watch()`에서만 제외합니다.
- **PWA 오프라인 확인**(`tools/offline-sw.mjs`): 서비스워커 활성(`daylog-v1.0.1-draft`, 캐시 29개) → 네트워크 차단 후 새로고침 → 일기 18편·썸네일 정상 로드, 오류 0.

## 10. 미리보기 이미지 (작업 환경 `downloads/`)

**v1.0.1**
| 파일 | 내용 |
|---|---|
| `daylog-v101-weather-composer.png` | 모바일 3패널 — 작성 모달의 날짜 옆 날씨 배지(☀️ 3° 맑음·기상청)와 보정 패널, 추억 히어로 카드 과거 날씨 칩, 연도별 타임라인 날씨 비교 |
| `daylog-v101-cal-swipe.png` | 모바일 2패널 — 3패널 캘린더 오른쪽 스와이프 드래그 중간 프레임(+250px, 이전 달이 밀려 들어오는 중)과 손을 뗀 뒤 2026년 12월 이동·재정렬 결과(셀 날씨 배지 포함) |
| `daylog-v101-pdf-preview.png` | PC 2패널 + 실제 A4 인쇄 페이지 — PDF 인쇄 미리보기 표지(18편·22장·18일·기간), 2026년 12월 일기 카드(날씨·위치·사진·태그), Chromium PDF 2페이지 인쇄 결과 |

**v1.0.0 (기존)**: `daylog-preview-list.png` · `daylog-preview-calendar.png` · `daylog-preview-memories.png` · `daylog-preview-backup-dark.png` · `daylog-preview-lock.png`

## 11. 배포 · 다음 단계(실제 앱 구현 시)
- **GitHub Pages 배포**: `main` 브랜치 루트(`/`) → https://kig0402.github.io/daylog/ (HTTPS 강제). 빌드 없이 정적 파일을 그대로 올립니다(`tools/`는 `.gitignore`로 제외).
- Firestore 스키마(`users/{uid}/journals/{id}`, 리비전 서브컬렉션, 휴지통 `deletedAt`+TTL) + Cloudflare Worker(R2 서명 URL) + WebAuthn/BiometricPrompt 실제 연결.
- 기상청 인증키는 공개 저장소 프런트엔드에 하드코딩하지 않고(현재처럼 사용자 브라우저 저장 또는 배포 시 프록시 검토) — 현재 시안은 `localStorage`에만 보관합니다.
