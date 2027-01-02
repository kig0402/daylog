/* 데이로그(DayLog) v1.3.7 — 오프라인 PWA 서비스워커
 * v1.3.7 (asset — 웹 전용): 상세 일기 탐색 방향 최신순 [미래(더 최신) | 현재 | 과거(더 오래됨)] 통일 — 모바일 3패널 캐러셀 왼쪽 밀기=과거·오른쪽 밀기=미래 · PC ‹=최신/›=과거 버튼 · 키보드 ←=최신/→=과거 · 경계 토스트 방향 일치
 * v1.3.6 (asset — 웹 전용): PC 3단 우측 상세 상단 이전(‹)/다음(›) 일기 버튼 · 경계 disabled · 2열 목록 선택/스크롤 동기화 · PC에서 키보드 ←/→ 이동(입력창 포커스 시 양보)
 * v1.3.5 (asset — 웹 전용): 일기 하단 댓글(내 댓글) — 💬 내 댓글 (N) · 한 줄 입력 + [등록] · 인라인 수정(수정됨)/2단계 삭제 · 날짜 표기 · 목록/캘린더/추억 💬 N 배지 · Firestore/백업/IDB 동기화 · 스와이프 양보
 * v1.3.4 (asset — 웹 전용): R2 사진 동기화·재업로드 수정 — 미업로드 사진 자동 재업로드 큐(로그인/시작·online·visibilitychange·[지금 올리기]) · R2 업로드 완료 즉시 Firestore 강제 푸시 + rev/updatedAt 갱신 · 설정 › 저장소 '이 기기 R2 상태 · 미업로드 사진 N장 · 지금 올리기' · 사진 고유 id(pid) R2 키로 덮어쓰기 충돌 제거 · localOnly 사진 자리표시자 + pull 병합 무손실
 * v1.3.3 (asset — 웹 전용): 작성/수정창 스크롤 네이티브 구조 전면 교체(JS 미러·textarea 높이 계산·scrollTop 보정 전부 제거 · textarea 자체 스크롤 · 키보드 열림 시 .kb-compact 로 본문이 가시 영역을 전부 차지)
 * v1.3.2 (asset — 웹 전용): 일기 작성/수정 커서 스크롤 버그 수정(textarea height:"auto" 접힘 제거 → 단일 스크롤 컨테이너 · 미러로 높이·커서 측정 · 커서 줄이 안전 영역을 벗어날 때만 scrollTop 즉시 이동 · visualViewport/ResizeObserver 연동 · IME 조합 중 강제 스크롤 방지)
 * v1.3.1 (asset — 웹 전용): AI 삽화를 Cloudflare Workers AI 무료(POST {R2 Worker URL}/ai/illustrate · Firebase ID 토큰 Bearer)로 전환 · 설정 › AI 삽화 카드 키 입력칸 제거(Cloudflare Workers AI · 무료 · 하루 약 57장) · 미준비 안내(noworker/nologin) · Worker v1.4.0
 * v1.3.0 (asset — 웹 전용): PC 3단 패널(≥1024px · 1열 메뉴 · 2열 상세 목록 · 3열 인라인 일기 상세 · 설정·백업은 전체 폭) + 상세 사진 상단 잘림 수정(히어로 height:auto · img height:auto; max-height:70vh; object-fit:contain · 갤러리 contain)
 * v1.2.14 (asset — 웹 전용): 목록 검색·태그 바 스크롤 숨김
 * v1.2.13 (asset — 웹 전용): 설정·백업 상단 설명 삭제·제목 밸런스 조정
 * v1.2.12 (asset — 웹 전용): 일기 사진 터치 → 원본 전체 화면 뷰어
 * v1.2.11 (asset — 웹 전용): AI 삽화 429 무료 등급(limit 0)과 일시 한도 구분 안내
 * v1.2.10 (asset — 웹 전용): 목록 탭 상단 ‘과거의 오늘’ 추억 배너 삭제(별도 추억 탭 유지)
 * v1.2.9 (asset — 웹 전용): ① Day One .zip(JSON + photos/ 폴더) 사진 자동 가져오기 — 브라우저 내장 File.slice()+DecompressionStream('deflate-raw') 만으로
 *         EOCD·중앙 디렉터리만 먼저 읽어 인덱싱(ZIP64 지원) → 사진 1장씩 400px/1600px WebP → Cloudflare R2 업로드 → 기존 일기(uuid 일치·내용 100% 보존)에
 *         없는 사진만 연결(dayoneMd5 멱등) · 새 일기 생성 · 미리보기(새 일기/기존 일기(건너뜀)/연결할 사진/이미 연결된 사진/ZIP에 없는 사진) · 진행률 · 중단·이어받기 ·
 *         HEIC 등 디코딩 불가 형식은 건너뜀(지원 안 되는 형식) · Firestore에는 r2Key+dayoneMd5+thumb(900KB 안전 시도)+메타만.
 *         ② 상세 3패널 캐러셀 [이전 | 현재 | 다음] — 단일 시트 교체·스프링 튕김 폐기, 트랙이 손가락 dx 를 따라 이어지고
 *         cubic-bezier(0.22, 1, 0.36, 1) 220ms 정착 · transitionend 에서 패널 노드 한 칸 재사용·-100% 무깜빡임 리셋 · 양 끝 dx*0.25 + 토스트.
 * v1.2.8: ① 일기 상세 좌우 스와이프 '경량 1단계 전환' — (200ms 아웃 → 빈 화면 블랭크 133~483ms → 200ms 인) 2단계를 없애고,
 *         손을 뗀 현재 오프셋에서 DOM 을 먼저 교체한 뒤 transform+opacity 만 1번에 140~190ms(방향별 cubic-bezier(0.22,1,0.36,1))로 제자리로.
 *         출발 오프셋 = 손을 뗀 위치 그대로(튐 0) · 블랭크 0ms · 사진은 decoding="async" · R2 presign 로드는 슬라이드가 끝난 뒤 hydrate.
 *         ② 터치 씹힘 0 — 전환(스냅백·슬라이드) 중 새 터치가 들어오면 sheetMotionFreeze 로 현재 위치에서 즉시 이어받아 끌기(연속 3연타도 정확히 3편 도착).
 *         방향 락 첫 8px |dx|>|dy|*1.1·대각선은 16px 까지 보류 후 우세 축 · 좌측 엣지 양보 상세 전용 24px(시스템 제스처 존) · 실제 가로 스크롤(scrollWidth>clientWidth) 영역만 양보 ·
 *         touchmove 마다 전체 일기 재정렬 제거(제스처 시작 때 1회 order 캐시) · 드래그 중 backdrop-filter 끄기 · 스와이프 직후 220ms 클릭 차단에서 버튼류 예외(탭 즉시 동작).
 *         ③ v1.2.7 유지: 쓸어내려 닫기 260ms 스냅백 · 캘린더 헤더 1줄 · 추억 🎲 랜덤 바 · 상세 하단 바 제거. (웹 전용 · android/ 무변경)
 * v1.2.7: ① 캘린더 하단 미리보기 헤더(#dayPanel .dp-head, 모바일 <900px is-cal-view)를 항상 ‘한 줄’로 고정 —
 *         날짜 · 편수 · 날씨 칩 · [+ 쓰기] 를 flex-wrap: nowrap + align-items: center 로 같은 수평선에 세우고,
 *         날짜 글자 배율 상한 min(--font-scale, 1)·슬림 간격/패딩으로 360×780 · 130% 글자에서도 최장
 *         "2026년 12월 31일 (목) · 1편 ☀️ -12° 맑음 + 쓰기" 가 잘림 없이 한 줄에 들어간다.
 *         → 날씨 있는 날 ↔ 없는 날, 한 자리 일 ↔ 두 자리 일 전환 시 미리보기 헤더 38px 고정 · 달력 높이·폭 흔들림 0.00px.
 *         ② 일기 상세 좌우 스와이프 — 비휴지통 전체 일기를 날짜+시각 오름차순으로 정렬해 오른쪽 스와이프=이전(과거)·왼쪽 스와이프=다음(최신) 일기로 슬라이드 전환
 *         (첫 10px 방향 락 |dx|>|dy|*1.25 · 임계 64px/빠른 플릭 · 양 끝 고무줄+토스트 · 좌측 엣지<48px·가로 스크롤 사진 영역 양보 · scrollTop=0 리셋 · R2 사진 자동 로드 · 키보드 ←/→).
 *         ③ 상세 쓸어내려 닫기·좌우 스와이프 취소(snap-back) 끊김 0 — rAF 스로틀 + transition 260ms translate3d(0,0,0) 복귀 후 transitionend 때만 정리(키프레임 sheetUp 재실행·DOM 재렌더·스크림 점프 0).
 *         ④ 추억 탭 정리 — 오늘이 아닌 날의 중복 배너([📅 M월 D일의 추억 ↺ 오늘로 돌아가기]) 삭제 · 날짜 바 컨트롤 확대(높이 38px·화살표 38×38·글자/패딩 소폭 확대) ·
 *         좌측 묶음(‹ 날짜 › 📅 선택) + 우측 [🎲 랜덤](실제 일기가 있는 M-D 중 무작위, 현재 날짜 제외 · 0/1개는 토스트) · 360×780·130% 최장 라벨도 한 줄.
 *         ⑤ 일기 상세 하단 중복 [수정·삭제] 바 제거(상단 우측 ✏️/🗑️와 중복) — 본문이 하단 안전영역까지 스크롤. (웹 전용 · android/ 무변경)
 * v1.2.6: ① 캘린더 하단 미리보기(#dayPanel) 일기 카드 제목을 항상 1줄 말줄임(.dp-card-title nowrap+ellipsis) ·
 *         본문 요약은 2줄 고정 높이(빈 본문도 같은 높이) · .dp-card-body 최소 높이 82px(사진 유무 무관),
 *         카드·부모 flex 자식 min-width:0/width:100%/box-sizing:border-box — 제목이 1줄이든 2줄이든 달력(.cal-grid)·미리보기(#dayPanel) 폭·높이·날짜 칸 크기 변화 0.00px.
 *         ② 날씨 중복 표기 수정 — weatherSnapshot() 에서 temp:16, label:"", text:"16°" 같은 저장 날씨가 "16° 16°" 로 두 번 출력되지 않고 "16°" 한 번만. (웹 전용 · android/ 무변경)
 * v1.2.5: ① 목록 탭 년·월 헤더(.month-head) ‘밀어올리기’(sticky section header push · iOS 기본 / 하루투두 캘린더 목록뷰 방식)
 *         — 월마다 <section class="month-group"> 으로 묶고 헤더를 position: sticky; top: 0; z-index: 5 로 #listContainer(내부 스크롤 상자) 상단에 고정,
 *         월 사이 여백을 이전 섹션 ul.entry-list padding-bottom 으로 옮겨 다음 월 헤더가 이전 헤더를 빈틈 없이(0px) 위로 밀어 올린다.
 *         헤더 배경은 var(--bg) 불투명(라이트·다크) — 지나가는 카드 글자·썸네일 비침 0.
 *         ② 캘린더 세로 배분 역전(is-cal-view <900px) — 달력 그리드가 남은 공간을 차지(grid-auto-rows: 1fr · 날짜 칸·숫자 확대),
 *         #dayPanel 은 내용 높이만큼만(max-height 36dvh 내부 스크롤) → 5주 달 카드 아래 흰 여백 제거.
 *         ③ 추억 탭 사진 없는 글 히어로 카드(.is-text) — 연한 하늘색 그라데이션+진한 네이비 글자(다크는 딥 스카이), 사진 카드는 기존 그대로. (웹 전용 · android/ 무변경)
 * v1.2.4: ① 추억 탭 날짜 조작 줄(`< [M월 D일 오늘] > [📅 날짜 선택 ▾]`)을 항상 ‘한 줄’로 고정 — flex-wrap: nowrap · gap 6px,
 *         화살표 34px 정사각 · pill/필 패딩 슬림 · 날짜 바 글자는 --font-scale-datebar = min(--font-scale, 1.1) 로 최대 110%
 *         (360×780 뿐 아니라 130% 글자에서도 가장 긴 ‘12월 31일 오늘/목요일’ + ‘📅 날짜 선택 ▾’ 가 줄바꿈 0 · 가로 넘침 0)
 *         ② 날짜 바 슬림화 — 버튼 높이 40→34px, 날짜 바 위아래 여백(14/4→6/0px)·헤더 아래 여백을 줄여
 *         바로 아래 연도 칩·추억 카드가 여백 없이 딱 붙는다(추억 카드 시작 y 100% 248→206px · 130% 307→220px)
 *         ③ 모바일 전용(<900px) — PC(≥900px) 날짜 바는 기존 크기·여백 그대로 (웹 전용 · android/ 무변경)
 * v1.2.3: ① 작성/수정 모달 상단 슬림화 — 날짜·시간·날씨를 ‘한 줄’ 메타로 합치고(360×780·390×844 · 130%에서도 줄바꿈 0),
 *         상단 사진/AI 블록을 하단(위치·태그 위) 슬림 1줄 액션 바로 이동([사진 추가] · [AI 삽화]는 사진 0장일 때만 · 긴 안내문·[샘플 사진] 제거)
 *         ② 앱 상단 ‘데이로그’ 헤더(.topbar)를 전 탭 공통 position: fixed 로 고정(블러·하단 구분선·safe-area) + .main 여백 확보
 *            (캘린더 탭 100dvh 한 페이지 고정 유지)
 *         ③ 초기 자동 연결/로그인 복원 성공 토스트 제거(설정의 [지금 동기화] 결과·오류 경고는 유지) (웹 전용 · android/ 무변경)
 * v1.2.2: ① 모바일 캘린더 한 페이지 고정(100dvh) — 년월·요일·달력·범례는 상단 고정, 하단 인라인 미리보기(#dayPanel)가
 *         남은 세로 공간을 꽉 채우고 일기가 2편 이상일 때만 미리보기 내부만 스크롤(외부 세로 스크롤 0px · 달력 위치 고정)
 *         ② 6주 달력도 360×780 · 390×844 에서 날짜 셀 터치 영역 40px 이상 유지 + 세로 여백 압축 · 1편 미리보기는 스크롤 없이 한눈에
 *         ③ 캘린더 뷰 + FAB 숨김(미리보기 헤더의 [+ 쓰기]가 작성 입구) → 미리보기 카드 글자 가림 0px (웹 전용 · android/ 무변경)
 * v1.2.1: ① 키보드 여백 황금 비율 — 작성/수정 모달 커서 여유 130px→48px · 하단 여백 max(160px,35vh)→48px ·
 * v1.2.1: ① 키보드 여백 황금 비율 — 작성/수정 모달 커서 여유 130px→48px · 하단 여백 max(160px,35vh)→48px ·
 *         scroll-padding-bottom 130px→48px (앞 문단이 시원하게 보이고 위치 칸이 키보드 바로 위에 걸리는 높이)
 *         ② 지문 두 번 인식 수정 — 지문 창 진행 중·해제 직후 1.5초 쿨다운의 hidden/visible 무시 ·
 *         authenticateBiometric 동시/중복 호출 0 · 잠금 중·해제 후 SW controllerchange 자동 새로고침 차단
 *         ③ 캘린더 인라인 미리보기 — 모바일도 팝업 바텀시트 대신 캘린더·범례 아래 빈 공간에 선택한 날 미리보기
 *         (카드 탭 → 상세 모달 · 일기 없는 날 1줄 빈 상태 + [+ 일기 쓰기]) (웹 전용 · android/ 무변경)
 * v1.2.0: 작성/수정 모달 긴 글 · 키보드 커서 여유공간 — visualViewport 로 키보드 높이를 감지해
 *         모달을 키보드 위 가시 영역에 맞추고(.kb-open · 하단 여백 max(160px,35vh)),
 *         커서 미러로 측정한 커서가 키보드 상단 130px 안쪽으로 내려갈 때만 부드럽게 위로 스크롤
 *         (손으로 올려 둔 위치는 유지 · autoGrow 시 scrollTop 복원)
 *         + 설정·백업 카드 설명 6곳·목록 하단 요약 3블록 정리 (기능·버튼·스위치·입력칸 유지 · 웹 전용 · android/ 무변경)
 * v1.1.9: 지문(BiometricPrompt·WebAuthn) 잠금 해제 성공 시 토스트 제거 — 실패/취소 안내·잠금 기능은 유지
 *         (웹 전용 · android/ 무변경)
 * v1.1.8: 설정·백업 › 저장소 카드에 실제 R2 사용량(Worker GET /stats · v1.3.0 ListObjectsV2) 표시
 *         · 일기 상세 모달 긴 주소 가로 넘침 수정 (웹 전용 · android/ 무변경)
 * v1.1.7: 휴지통 영구 삭제·모두 비우기·30일 만료 자동 정리 시 R2 사진도 Worker /object/delete로 완전 삭제
 *         (휴지통 이동·30일 보관 중에는 삭제 안 함 · 웹 전용 · android/ 무변경)
 * v1.1.6: R2 업로드 1600px 본문용 WebP(fullSrc) · 업로드 성공/실패 토스트 · r2Key 사진 presignGet 자동 로드
 *         · 사진 [고화질 저장] 버튼 (웹 전용 · android/ 무변경)
 * v1.1.5: 캘린더 날짜 테두리 잘림 수정 · 년월 터치 날짜 이동 팝업 · 캘린더 탭 재터치 오늘 복귀
 *         · 추억 날짜(월·일) 선택 · Android 시스템 뒤로가기 통합 히스토리 가드 (웹 전용 · android/ 무변경)
 * v1.1.4: 앱 셸(index.html·app.js·styles.css·r2-client.js·manifest = HTML/JS/CSS/webmanifest·navigate)은
 *         Network-First로 전환 → 새 버전 배포 즉시 최신 파일을 내려받고 캐시도 갱신(구 버전 캐시 고착 방지).
 *         이미지(assets/*.jpg·icon*)만 Cache-First 유지. 네트워크 실패/오프라인일 때만 캐시 폴백.
 */
const CACHE = "daylog-v1.3.7";
const CORE = [
  "./",
  "./index.html",
  "./styles.css?v=1.3.7",
  "./sample-data.js",
  "./samples/dayone-sample.js",
  "./r2-client.js?v=1.3.7",
  "./app.js?v=1.3.7",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/p01.jpg", "./assets/p02.jpg", "./assets/p03.jpg", "./assets/p04.jpg", "./assets/p05.jpg",
  "./assets/p06.jpg", "./assets/p07.jpg", "./assets/p08.jpg", "./assets/p09.jpg", "./assets/p10.jpg",
  "./assets/p11.jpg", "./assets/p12.jpg", "./assets/p13.jpg", "./assets/p14.jpg", "./assets/p15.jpg",
  "./assets/p16.jpg", "./assets/p17.jpg", "./assets/p18.jpg", "./assets/p19.jpg"
];

/* 이미지·아이콘·폰트 같은 정적 미디어만 Cache-First (그 외 HTML/JS/CSS/manifest/navigate 는 Network-First) */
function isMediaRequest(req, url) {
  if (req && req.destination === "image") return true;
  return /\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf)$/i.test(url.pathname);
}
/* 정확한 캐시 조회(저장은 요청 URL 그대로) → 없으면 구·신 쿼리 차이를 무시하고 폴백 */
async function cacheLookup(cache, req) {
  let hit = null;
  try { hit = await cache.match(req); } catch (e) {}
  if (hit) return hit;
  try { hit = await cache.match(req, { ignoreSearch: true }); } catch (e) {}
  return hit || null;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req, { cache: "no-store" });
    if (res && res.ok) {
      try { await cache.put(req, res.clone()); } catch (e) {}
      return res;
    }
    const hit = await cacheLookup(cache, req);
    if (hit) return hit;
    return res;
  } catch (e) {
    const hit = await cacheLookup(cache, req);
    if (hit) return hit;
    if (req.mode === "navigate") {
      const shell = (await cacheLookup(cache, new Request("./index.html"))) || null;
      if (shell) return shell;
    }
    return new Response("offline", { status: 503, statusText: "offline" });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cacheLookup(cache, req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      try { await cache.put(req, res.clone()); } catch (e) {}
    }
    return res;
  } catch (e) {
    return new Response("offline", { status: 503, statusText: "offline" });
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") { try { self.skipWaiting(); } catch (e) {} }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isMediaRequest(req, url)) {
    event.respondWith(cacheFirst(req));
    return;
  }
  /* v1.1.4 — HTML·JS·CSS·manifest·navigate(앱 셸)는 Network-First: 배포 즉시 새 버전 반영 */
  event.respondWith(networkFirst(req));
});
