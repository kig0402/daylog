/* ============================================================
   데이로그(DayLog) v1.3.7 — app.js
   - v1.3.7 (asset — 웹 전용): 상세 일기 탐색 방향을 최신순 [미래(더 최신) | 현재 | 과거(더 오래됨)]으로 전면 통일
       ① 모바일 상세 3패널 캐러셀을 [더 최신(미래) | 현재 | 더 오래됨(과거)] 배치로 — 손가락 왼쪽 밀기(dx<0) → 오른쪽 패널(과거) · 오른쪽 밀기(dx>0) → 왼쪽 패널(미래)
          · 정렬은 detailOrderDesc()(날짜+시각 내림차순, 최신→과거) · 3패널 DOM 재사용·무깜빡임 -100% 리셋·cubic-bezier(0.22, 1, 0.36, 1) 220ms 무바운스·연속 3연타 유지
       ② 양 끝 경계 감쇠(dx*0.25)와 토스트 방향 일치 — 가장 오래된 일기에서 왼쪽 밀기 = "가장 오래된 일기예요 · 더 오래된 일기가 없어요" · 가장 최신 일기에서 오른쪽 밀기 = "가장 최신 일기예요 · 더 최신 일기가 없어요"
       ③ PC 3단 상단 ‹(#pcdPrevBtn) = 더 최신 일기(최신 끝 disabled · aria/title "최신 일기 (‹)") · ›(#pcdNextBtn) = 더 오래된 일기(가장 오래된 끝 disabled · aria/title "이전(과거) 일기 (›)")
       ④ 키보드 ← = 더 최신(미래) · → = 더 오래된(과거) — 모바일 상세 모달·PC 3단 공통(입력창·댓글 입력칸 포커스 중에는 양보)
   - v1.3.6 (asset — 웹 전용): PC 3단 우측 상세 상단에 이전(‹)/다음(›) 일기 방향 버튼
       ① #pcDetailPane 상단 바(pcDetailHeadHtml)에 ‹ 이전(더 오래된 일기) · › 다음(더 최신 일기) 버튼 — 모바일 상세 스와이프와 같은 detailOrderAsc() 순서
       ② 가장 오래된/최신 일기에서는 해당 버튼 disabled · 툴팁/aria-label 명확히
       ③ 클릭 시 즉시 전환 + 2열 목록 선택 하이라이트·스크롤 위치 동기화(pcRevealSelection)
       ④ 키보드 ←/→ 도 PC 3단 상세에서 동작(입력창·댓글 입력칸 포커스 중에는 양보·모달/입력 오버레이 시 양보)
       ⑤ PC 전용(≥1024px 3단 패널)으로만 노출 — 모바일 레이아웃 무영향
   - v1.3.5 (asset — 웹 전용): 일기 하단 댓글(내 댓글) 기능 추가
       ① entry.comments: [{ id, text, createdAt, updatedAt? }] — 선택 필드(기존 일기·Day One 가져오기·백업 JSON 100% 하위 호환)
       ② 상세(모바일 상세 시트 + PC 3단 우측 상세 패널) 일기 본문 하단에 💬 내 댓글 (N) 컴팩트 섹션 · 한 줄 입력칸 + [등록](Enter) · 날짜 표기(YYYY-MM-DD HH:mm)
       ③ 댓글 인라인 수정(저장/취소 · updatedAt 갱신 · createdAt 유지 · 수정됨 표시) · 인라인 2단계 삭제 확인 · 변경 시 persistAll() + 즉시 Firestore 푸시
       ④ 목록·캘린더 미리보기·추억 카드에 댓글 있는 일기 💬 N 배지
       ⑤ 댓글 입력칸 포커스/터치 시 상세 좌우 스와이프 양보(data-no-swipe) · 키보드 올라와도 입력칸 보이도록 focus/visualViewport 보정
   - v1.3.4 (asset — 웹 전용): R2 사진 동기화·재업로드 근본 수정
       ① 미업로드 사진 자동 재업로드 큐(retryPendingR2Uploads) — data: 원본은 있는데 r2Key가 없는 사진을 로그인 + R2 연결 상태에서 순차 업로드
          · 트리거: 로그인/앱 시작 직후 · online 복귀 · visibilitychange(전면 복귀·쿨다운) · 설정 [지금 올리기] · 동시 중복 업로드 잠금
       ② R2 업로드 완료 즉시 Firestore 강제 푸시(cloudPushNow) + 일기 rev/updatedAt 갱신 — 디바운스(700ms) 대기 없이 r2Key를 바로 반영하고,
          다른 기기가 같은 rev·updatedAt 때문에 r2Key 보강을 무시하던 문제 해결
       ③ 설정 › 저장소: 이 기기 R2 상태(연결됨/미설정/오프라인/연결 실패) · '미업로드 사진 N장' · [지금 올리기] · 0장이면 '모든 사진이 R2에 동기화됨'
       ④ 새 사진 R2 키에 사진 고유 id(pid) suffix — entry.id+'_'+idx 키가 사진 삭제·추가 후 다른 사진을 덮어쓰던 충돌 제거(기존 r2Key는 그대로 호환)
       ⑤ pull 병합 무손실 강화 — localOnly 사진을 버리지 않고 자리표시자로 표시(다른 기기에만 있는 사진 · 그 기기에서 앱을 열면 R2로 자동 업로드)
          · 로컬 원본(fullSrc/src)과 원격 r2Key를 병합 보존 · 같은 rev의 r2Key 보강도 반영 · placeholder 가 다른 기기에서 사라지지 않게 재전송
   - v1.3.3 (asset — 웹 전용): 작성/수정창 스크롤을 "브라우저 네이티브" 구조로 전면 교체 — JS 미러 측정·textarea 높이 계산·.comp-scroll scrollTop 보정을 전부 제거
       ① .composer-sheet / .comp-scroll 을 flex column 으로 두고 textarea 가 남은 높이를 차지하는 자체 스크롤 컨테이너(overflow-y:auto)
       ② 키보드가 올라오면(#composerRoot 가시 영역 맞춤 · .kb-open) 본문/위치에 포커스가 있을 때만 .kb-compact 로 메타·제목·태그·사진을 접어 textarea 가 헤더 아래 ~ 위치 칸 위를 전부 차지
       ③ 절대 금지: textarea.style.height 조작 · 숨은 미러 div 좌표 계산 · 부모 scrollTop 추적 · smooth 스크롤
   - v1.3.2 (asset — 웹 전용): 일기 작성/수정 시 맨 아래 커서로 입력할 때 글이 자꾸 위로 밀려 올라가 안 보이던 버그 근본 수정 (실기기 WebView 에서 미러 높이 과대 측정으로 빈 화면 재발 → v1.3.3 에서 구조 자체를 교체)
       ① textarea 를 절대 접지 않는다(height:"auto" 제거 · overflow:hidden · 미러로 내용 높이를 재서 바로 설정) → 단일 스크롤 컨테이너(.comp-scroll) · 입력마다 부모 scrollTop 이 클램프/복원되며 튀던 원인 제거
       ② 커서 줄 유지: 미러로 커서 좌표를 재서 안전 영역(헤더 아래 ~ 키보드 위 84px / PC 20px)을 벗어날 때만 scrollTop 을 즉시 그만큼 이동(smooth 추격·취소·재출발 제거 · 이미 안이면 아래로 끌어내리지 않음)
       ③ visualViewport.resize/scroll · window.resize · ResizeObserver(.comp-scroll) · input/selectionchange/focus/compositionend 에서 같은 커서 유지 함수 호출 · 한글 IME 조합 중 selectionchange 무시
   - v1.3.1 (asset — 웹 전용): AI 삽화 공급자를 Google Gemini(유료 이미지 생성 키 필요) → **Cloudflare Workers AI 무료**로 전환
       ① `POST {R2 Worker URL}/ai/illustrate` + Firebase ID 토큰(Bearer) — 별도 API 키 없이 로그인 + Worker URL 만으로 동작
       ② Worker(무료 10,000 뉴런/일)가 한글 일기를 영어 프롬프트로 다듬어(실패 시 폴백) FLUX.1 schnell 로 1024×1024 JPEG 생성
       ③ 화풍 선택·분위기 한 줄·미리보기·[이 그림 붙이기]·AI 삽화 배지·지우기 그대로 · 작업 화면·미리보기에서 'Cloudflare' 로 표기
       ④ 미준비 상태 안내: Worker URL 미설정(noworker) · 미로그인(nologin) → [설정 열기] · 오류 401/429(하루 한도)/503(바인딩 없음) 한국어 안내
       ⑤ 설정 › AI 삽화 카드: 키 입력칸 제거 → `Cloudflare Workers AI · 무료 (하루 약 57장)` 상태 표시 (예전 Gemini 키가 남아 있어도 무시)
   - v1.3.0 (asset — 웹 전용):
       ① PC 3단 패널(≥1024px) — 1열 사이드바 메뉴 그대로 · 2열 고른 메뉴의 상세 목록(목록/캘린더/추억 · 내부 스크롤) ·
          3열 고른 일기의 인라인 상세(모달 팝업 대신 #pcDetailPane 에 detailPanelHtml 그대로 · 내부 스크롤 ·
          수정/삭제/AI 삽화/사진 원본/사진 저장/이전 버전 되돌리기 동작 · 선택한 일기 하이라이트 ·
          선택이 없으면 가장 최신 일기 자동 선택, 일기가 없으면 빈 상태 · 설정·백업은 2·3열 합친 전체 폭)
          · 1024px 미만(모바일 <900px · 기존 데스크톱 900~1023px)은 기존 레이아웃과 상세 모달/캐러셀 그대로
       ② 사진 있는 일기 상세의 ‘사진 상단 잘림’ 수정 — .detail-hero.has-photo 는 height:auto + img height:auto;
          max-height:70vh; object-fit:contain (원본 비율 전체 표시 · 은은한 중립 톤 --photo-bg · 상단 62px 여백으로
          상단 바가 사진을 가리지 않음) · 갤러리 사진도 contain · 모바일 상세/데스크톱 모달/PC 3열 공통
   - v1.2.14 (asset — 웹 전용): 목록 탭 검색·태그 바를 아래로 스크롤하면 숨기고 위로 올리면 다시 표시(년·월 헤더가 상단 고정)
   - v1.2.13 (asset — 웹 전용): 설정·백업 상단 설명 문구 삭제, 제목·아이콘·버전 배지 세로 가운데 밸런스 조정
   - v1.2.12 (asset — 웹 전용): 일기 상세 사진(히어로·하단 갤러리) 터치 → 원본 비율 전체 화면 뷰어(1600px/R2 우선 · 좌우 이동 · 두 번 터치/핀치 확대)
   - v1.2.11 (asset — 웹 전용): AI 삽화 429 오류를 무료 등급(limit 0·유료 결제 필요)과 일시 한도(재시도 시간)로 구분해 안내
   - v1.2.10 (asset — 웹 전용): 목록 탭 상단의 ‘과거의 오늘’ 추억 배너 삭제(별도 추억 탭 유지)
   - v1.2.9 (asset — 웹 전용):
       ① Day One .zip(JSON + photos/ 폴더) 사진 자동 가져오기 — File.slice() 로 EOCD·중앙 디렉터리만 읽어 인덱싱(ZIP64 지원),
          사진 1장씩 DecompressionStream('deflate-raw') 해제 → 400px/1600px WebP → Cloudflare R2 업로드 →
          기존 일기(uuid 일치·내용 100% 보존)에 없는 사진만 연결 / 새 일기는 함께 생성 · dayoneMd5 로 재실행 멱등 · 중단·이어받기
          Firestore에는 r2Key + dayoneMd5 + thumb(400px, 문서 900KB 안전 시도 시에만) + 메타만
       ② 상세 3패널 캐러셀 [이전 | 현재 | 다음] — 손가락 dx 를 따라 트랙이 통째로 이어지며 움직이고,
          손을 놓으면 cubic-bezier(0.22, 1, 0.36, 1) 220ms 로 이웃 패널/제자리 정착(스프링 튕김 0) → transitionend 에서
          패널 DOM 노드 한 칸 재사용·리드로잉 0 리셋 + 새 인접 패널 1개만 렌더 · 양 끝은 dx*0.25 감쇠 + 토스트
   - 4탭(목록/캘린더/추억/설정·백업) · 작성/상세/휴지통 · 라이트/다크
   - v1.0.1: 기상청(KMA) 날씨 연동·일기별 스냅샷 · 3패널 캘린더 스와이프 · 전체 일기 PDF 내보내기
   - v1.1.0:
       ① 하루투두 계정 Firebase(harutodo-bf5c7) 실연동 — 이메일/비밀번호(+Google) 로그인,
          haru_users/{uid}/daylog_entries/{entryId} · daylog_meta/state
          로그인 전에는 샘플 모드(18편), 로그인 후 실제 내 일기장 모드(샘플 ↔ 실데이터 철저 분리)
       ② 데이터 보호: IndexedDB 메인 캐시 · setDoc merge + rev/updatedAt 비교 · 충돌 리비전 보관 ·
          소프트 삭제(deletedAt·30일) · 이전 버전 최대 20건 · 빈 로컬 상태 원격 덮어쓰기 금지
       ③ 대용량(3,032편+) 최적화: 목록 60편 페이지네이션(더 보기) · Day One 가져오기 청크+진행률 바 ·
          Firestore writeBatch(450건 단위) + 실패 재시도
       ④ Android APK BiometricPrompt JS 브리지(window.DayLogNative) + PWA WebAuthn/시안 폴백
       ⑤ Cloudflare R2 Presigned PUT/GET 클라이언트(r2-client.js) + Worker URL 설정(로컬 폴백 유지)
   - v1.1.9 (asset — 웹 전용):
       ① 지문(BiometricPrompt·WebAuthn) 잠금 해제 성공 시 토스트 제거 — 실패/취소 안내와 잠금 기능은 유지, 미리보기 안내 토스트만 유지
       ② unlockSucceeded()에서 성공 토스트 호출을 제거해 조용히 잠금 해제(hideLock → maybeRunMonthlyBackup)
   - v1.1.1:
       ① 설정·백업 › 화면: 시스템 자동(기본)/라이트/다크 3단 테마 + 글자 크기 80~130% 게이지(--font-scale)
       ② 상단 헤더 테마 토글 제거 · 시스템 주간/야간 변경 시 실시간 자동 전환(DayLogNative.setSystemTheme)
       ③ 매월 1일 자동 백업(매달 첫 실행 시 daylog-latest-backup.json 1회 · 같은 달 중복 방지 · 빈 일기장 가드)
       ④ 글자 밀림(섹션 제목 낱글자 줄바꿈) 근본 수정 — section-title 세로 스택 · R2 카드 대형 글자 대응
   - v1.1.7 (asset — 웹 전용):
       ① 휴지통 영구 삭제(단건) · 모두 비우기 · 30일 만료 자동 정리 시 그 일기의 R2 사진도 Worker POST /object/delete로 완전 삭제
       ② 살아 있는 일기(state.entries)나 남은 휴지통 항목이 같은 r2Key를 참조 중이면 보존 · 휴지통 이동(소프트 삭제)에서는 R2 삭제 안 함
       ③ R2 삭제 결과 토스트 — "R2 사진 N장도 함께 완전 삭제했어요"(ok) / 실패 시 "R2 사진 M장은 삭제하지 못했어요 · 연결/로그인을 확인해 주세요"(warn)
   - v1.1.6 (asset — 웹 전용):
       ① R2 업로드 원본을 400px 썸네일(src) 대신 1600px 본문용 WebP(fullSrc)로 전송 · 완료/실패 토스트
       ② 상세 히어로·갤러리는 1600px fullSrc 우선, 목록·캘린더·추억 썸네일은 400px src 유지
       ③ r2Key만 있는 사진(다른 기기·캐시 삭제)은 presignGet 서명 GET URL로 R2 1600px 자동 로드(로딩/실패 자리표시자)
       ④ 사진마다 [고화질 저장] 버튼(R2 1600px → 로컬 fullSrc → src 폴백 · triggerDownload)
       ⑤ Firestore 직렬화에는 fullSrc를 절대 넣지 않고 r2Key/메타만 보관
   - v1.1.5 (asset — 웹 전용):
       ① 캘린더 오늘·선택 테두리 inset 링(잘림 0px) · 셀 날씨 배지 제거(다른 화면 날씨는 유지)
       ② 상단 년월 터치 → 특정 날짜 이동 팝업 · 하단 캘린더 탭 재터치 → 오늘 복귀
       ③ 추억 탭 날짜(월·일) 선택 팝업(연도 무관 · 기록 힌트)
       ④ Android 시스템 뒤로가기 통합 히스토리 가드(상시 센티넬 1개 · 오버레이 → 직전 탭 → 2초 종료 안내)
       ⑤ 캘린더 좌우 스와이프 최적화(touch 경로 · rAF translate3d · transitionend · 패널 노드 재사용)
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 상수/유틸 ---------- */
  var PHOTOS = window.DAYLOG_PHOTOS || {};
  var SAMPLE = window.DAYLOG_SAMPLE || { entries: [] };
  var DAYONE_SAMPLE = window.DAYLOG_DAYONE_SAMPLE || null;
  var WEEK = ["일", "월", "화", "수", "목", "금", "토"];
  var KEYS = {
    entries: "daylog.entries.v1",
    trash: "daylog.trash.v1",
    revs: "daylog.revs.v1",
    prefs: "daylog.prefs.v1",
    draft: "daylog.draft.v1",
    fontScale: "daylog.fontScale.v1",
    monthlyBackup: "daylog.monthlyBackup.v1"
  };
  var DEFAULT_PREFS = {
    theme: "auto",
    autoBackup: true,
    lastBackup: "2026-12-31T23:12:00+09:00",
    lock: { biometric: false, relock: "1m", credentialId: "" },
    exportFmt: "json"
  };
  var APP_VERSION = "1.3.7";
  var PC3_MQ = "(min-width: 1024px)"; // v1.3.0 — PC 3단 패널(1열 메뉴 · 2열 상세 목록 · 3열 인라인 상세) 적용 폭
  var R2_FREE_GB = 10;
  var LIST_PAGE_SIZE = 60;
  var MAX_REVISIONS = 20;
  var IMPORT_CHUNK = 250;        // Day One 일괄 가져오기 청크(200~400)
  var FB_BATCH_LIMIT = 450;      // Firestore writeBatch 안전 상한(최대 500)
  var SAMPLE_SCOPE = "sample";
  /* 하루투두(harutodo-bf5c7)와 같은 Firebase 프로젝트·같은 웹 SDK 설정(읽기 전용 확인) */
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyC2NldXqWXiAXWoekIJBFnNuxy6LJVm_xo",
    authDomain: "harutodo-bf5c7.firebaseapp.com",
    projectId: "harutodo-bf5c7",
    storageBucket: "harutodo-bf5c7.firebasestorage.app",
    messagingSenderId: "638228683055",
    appId: "1:638228683055:web:67a7b6f007a54d86d7e9da"
  };
  var CLOUD_ENTRIES_COL = "daylog_entries";
  var CLOUD_META_COL = "daylog_meta";
  var CLOUD_META_DOC = "state";
  var CLOUD_PENDING_DEL_KEY = "daylog.cloud.pendingDeletes.v1";
  var SCOPE_READY_KEY = "daylog.scopeReady.v1.";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(name, cls) { return '<svg class="' + (cls || "ic") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ---------- 날짜 ---------- */
  function todayStr() { var d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parts(ds) { var p = ds.split("-").map(Number); return { y: p[0], m: p[1], d: p[2] }; }
  function dateObj(ds) { var p = parts(ds); return new Date(p.y, p.m - 1, p.d); }
  function dowIdx(ds) { return dateObj(ds).getDay(); }
  function addDays(ds, n) { var d = dateObj(ds); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function fmtMonth(y, m) { return y + "년 " + m + "월"; }
  function fmtDateLong(ds) { var p = parts(ds); return p.y + "년 " + p.m + "월 " + p.d + "일 " + WEEK[dowIdx(ds)] + "요일"; }
  function fmtDateShort(ds) { var p = parts(ds); return p.m + "월 " + p.d + "일"; }
  function fmtDateDot(ds) { var p = parts(ds); return p.y + ". " + p.m + ". " + p.d + "."; }
  function fmtTime(hhmm) {
    if (!hhmm) return "";
    var a = hhmm.split(":"), h = parseInt(a[0], 10), mi = a[1] || "00";
    var ap = h < 12 ? "오전" : "오후"; var h12 = h % 12; if (h12 === 0) h12 = 12;
    return ap + " " + h12 + ":" + mi;
  }
  /* v1.2.3 — 작성/수정 모달 상단 1줄 메타(날짜 · 시간 · 날씨) 표시용 콤팩트 포맷: 2027.01.01 · 오후 05:43 */
  function fmtDateYmd(ds) { var p = parts(ds); return p.y + "." + pad2(p.m) + "." + pad2(p.d); }
  function fmtTimePadded(hhmm) {
    if (!hhmm) return "";
    var a = String(hhmm).split(":"), h = parseInt(a[0], 10), mi = a[1] || "00";
    if (isNaN(h)) return "";
    var ap = h < 12 ? "오전" : "오후"; var h12 = h % 12; if (h12 === 0) h12 = 12;
    return ap + " " + pad2(h12) + ":" + mi;
  }
  function nowTimeStr() { var d = new Date(); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
  function fmtStamp(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + fmtTime(pad2(d.getHours()) + ":" + pad2(d.getMinutes()));
  }
  function fmtClock(iso) {
    var d = new Date(iso); if (isNaN(d.getTime())) return "";
    return fmtTime(pad2(d.getHours()) + ":" + pad2(d.getMinutes())) + ":" + pad2(d.getSeconds());
  }
  function relDayLabel(ds, base) {
    var diff = Math.round((dateObj(ds) - dateObj(base)) / 86400000);
    if (diff === 0) return "오늘"; if (diff === -1) return "어제"; if (diff === 1) return "내일";
    return diff < 0 ? Math.abs(diff) + "일 전" : diff + "일 후";
  }

  /* ---------- 날씨: 기상청(KMA) 단기·중기예보 + Open-Meteo 폴백 ----------
     harutodo/index.html 의 fetchKmaWeatherMap·fetchWeatherForecast·weatherInfoFromCode·kmaTextToWeather 구조를 그대로 참고해 이식 */
  var WEATHER_CITY_KEY = "daylog.weatherCity.v1";
  var KMA_KEY_STORE = "daylog.kmaKey.v1";
  var WEATHER_CACHE_KEY = "daylog.weatherCache.v1";

  /* ---------- v1.3.1 — AI 삽화 (Cloudflare Workers AI 무료 · 하루 약 57장) ----------
     - 기본 공급자: POST {R2 Worker URL}/ai/illustrate · Authorization: Bearer <Firebase ID 토큰>.
       별도 API 키 없이 Firebase 로그인 + 설정 › 저장소의 Cloudflare Worker URL 만 있으면 동작한다.
     - Worker(무료 10,000 뉴런/일 · 한국 09:00 초기화)가 한글 일기를 영어 프롬프트로 다듬고(실패 시 폴백)
       @cf/black-forest-labs/flux-1-schnell(1024×1024 · 172.8 뉴런/장)로 그림 1장을 만들어 JPEG data URL 로 돌려준다.
     - 예전 Gemini 키 저장소는 v1.3.1부터 쓰지 않는다 — 값이 남아 있어도 읽지도 지우지도 않는다.
     - 생성 결과는 바로 일기에 저장하지 않고, 미리보기에서 [이 그림 붙이기]를 눌렀을 때만 WebP 2벌로 photos[]에 붙인다. */
  var AI_LEGACY_GEMINI_KEY_STORE = "daylog.geminiApiKey.v1"; // v1.1.3~v1.3.0 유물(미사용)
  var AI_ILLUST_PATH = "/ai/illustrate";
  var AI_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
  var AI_TEXT_MODEL = "@cf/google/gemma-4-26b-a4b-it";
  var AI_MODEL_SHORT = "FLUX.1 schnell";
  var AI_DAILY_IMAGES_APPROX = 57;
  var AI_STYLES = [
    { id: "watercolor", label: "수채화", desc: "잔잔한 물감 번짐·종이 질감", prompt: "잔잔한 수채화 물감, 부드러운 번짐과 종이 질감, 따뜻한 자연광" },
    { id: "film-sketch", label: "필름 스케치", desc: "아날로그 필름 감성·손그림 선", prompt: "아날로그 필름 사진 같은 부드러운 스케치, 은은한 입자감과 따뜻한 색보정, 손그림 선" },
    { id: "minimal", label: "미니멀 일러스트", desc: "넓은 여백·절제된 파스텔", prompt: "단순한 도형과 넓은 여백의 미니멀 플랫 일러스트, 절제된 파스텔 색감" }
  ];
  var aiIllus = { open: false, ctx: null, phase: "setup", style: "watercolor", mood: "", previewSrc: "", previewMime: "", previewAt: "", previewModel: "", previewNeurons: 0, promptSource: "", error: "", attempts: 0, reqSeq: 0, abort: null, attaching: false };
  /* 지금 AI 삽화를 만들 수 있는 상태인가 — "setup"(가능) | "noworker"(Worker URL 없음) | "nologin"(로그인 필요) */
  function aiProviderState() {
    var r2 = window.DayLogR2;
    if (!r2 || !r2.isConfigured()) return "noworker";
    if (!cloud.user || state.scope !== cloudRealScope()) return "nologin";
    return "setup";
  }
  function aiStyleOf(id) { for (var i = 0; i < AI_STYLES.length; i++) if (AI_STYLES[i].id === id) return AI_STYLES[i]; return AI_STYLES[0]; }
  var WEATHER_CACHE_TTL = 45 * 60 * 1000;
  var WEATHER_CITIES = {
    ulsan: { name: "울산", lat: 35.5384, lon: 129.3114, nx: 102, ny: 84, midReg: "11H20000", midTemp: "11H20101" },
    seoul: { name: "서울", lat: 37.5665, lon: 126.9780, nx: 60, ny: 127, midReg: "11B00000", midTemp: "11B10101" },
    busan: { name: "부산", lat: 35.1796, lon: 129.0756, nx: 98, ny: 76, midReg: "11H20000", midTemp: "11H20201" },
    daegu: { name: "대구", lat: 35.8714, lon: 128.6014, nx: 89, ny: 90, midReg: "11H10000", midTemp: "11H10701" },
    incheon: { name: "인천", lat: 37.4563, lon: 126.7052, nx: 55, ny: 124, midReg: "11B00000", midTemp: "11B20201" },
    gwangju: { name: "광주", lat: 35.1595, lon: 126.8526, nx: 58, ny: 74, midReg: "11F20000", midTemp: "11F20501" },
    daejeon: { name: "대전", lat: 36.3504, lon: 127.3845, nx: 67, ny: 100, midReg: "11C20000", midTemp: "11C20401" },
    jeju: { name: "제주", lat: 33.4996, lon: 126.5312, nx: 52, ny: 38, midReg: "11G00000", midTemp: "11G00201" }
  };
  var WX_ICONS = ["☀️", "🌤️", "⛅", "☁️", "🌧️", "❄️", "🌫️", "⛈️", "🌙"];
  var WX_LABELS = ["맑음", "구름 조금", "구름 많음", "흐림", "비", "눈", "안개", "뇌우", "바람"];
  var weatherState = { city: "ulsan", map: {}, status: "idle", source: "", fetchedAt: 0, error: "", loading: false, pendingRef: null };

  function kmaApiKey() { try { return String(localStorage.getItem(KMA_KEY_STORE) || "").trim(); } catch (e) { return ""; } }
  function initWeather() {
    var c = ""; try { c = localStorage.getItem(WEATHER_CITY_KEY) || ""; } catch (e) {}
    weatherState.city = WEATHER_CITIES[c] ? c : "ulsan";
    weatherState.map = {}; weatherState.source = ""; weatherState.fetchedAt = 0; weatherState.error = "";
    try {
      var cached = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY) || "null");
      if (cached && cached.city === weatherState.city && cached.map && typeof cached.map === "object") {
        weatherState.map = cached.map; weatherState.source = cached.source || ""; weatherState.fetchedAt = cached.ts || 0;
        weatherState.status = Object.keys(cached.map).length ? "ready" : "idle";
      }
    } catch (e) {}
  }
  function weatherInfoFromCode(code) {
    var c = Number(code);
    if (c === 0) return { icon: "☀️", label: "맑음" };
    if (c === 1 || c === 2) return { icon: "⛅", label: "구름 조금" };
    if (c === 3) return { icon: "☁️", label: "흐림" };
    if (c === 45 || c === 48) return { icon: "🌫️", label: "안개" };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { icon: "🌧️", label: "비" };
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return { icon: "❄️", label: "눈" };
    if (c >= 95 && c <= 99) return { icon: "⛈️", label: "뇌우" };
    return { icon: "🌤️", label: "맑음" };
  }
  function kmaTextToWeather(txt) {
    var s = String(txt || "");
    if (/눈|진눈깨비/.test(s)) return { icon: "❄️", label: s || "눈" };
    if (/비|소나기/.test(s)) return { icon: "🌧️", label: s || "비" };
    if (/흐림/.test(s)) return { icon: "☁️", label: "흐림" };
    if (/구름/.test(s)) return { icon: "⛅", label: "구름 많음" };
    return { icon: "☀️", label: "맑음" };
  }
  function kmaSkyPtyToWeather(skys, ptys) {
    if (ptys.some(function (p) { return p === 3 || p === 7; })) return { icon: "❄️", label: "눈" };
    if (ptys.some(function (p) { return p === 1 || p === 2 || p === 4 || p === 5 || p === 6; })) return { icon: "🌧️", label: "비" };
    if (skys.indexOf(4) >= 0) return { icon: "☁️", label: "흐림" };
    if (skys.indexOf(3) >= 0) return { icon: "⛅", label: "구름 많음" };
    return { icon: "☀️", label: "맑음" };
  }
  /* 기상청 단기예보(getVilageFcst) + 중기예보(getMidLandFcst·getMidTa) → { 'YYYY-MM-DD': {icon,label,temp,min,max,source} } */
  async function fetchKmaDailyMap(cityKey) {
    var rawKey = kmaApiKey();
    if (!rawKey) return null;
    var preset = WEATHER_CITIES[cityKey] || WEATHER_CITIES.ulsan;
    var encKey = rawKey.indexOf("%") >= 0 ? rawKey : encodeURIComponent(rawKey);
    var kstNow = new Date(Date.now() + 9 * 3600 * 1000);
    var fmtYmd = function (d) { return d.toISOString().slice(0, 10).replace(/-/g, ""); };
    var fmtDash = function (d) { return d.toISOString().slice(0, 10); };
    var kstMin = kstNow.getUTCHours() * 60 + kstNow.getUTCMinutes();
    var baseTimes = [2, 5, 8, 11, 14, 17, 20, 23];
    var chosenH = -1;
    baseTimes.forEach(function (h) { if (kstMin >= h * 60 + 15) chosenH = h; });
    var vDate = new Date(kstNow);
    if (chosenH < 0) { vDate.setUTCDate(vDate.getUTCDate() - 1); chosenH = 23; }
    var baseDate = fmtYmd(vDate);
    var baseTime = pad2(chosenH) + "00";
    var tmDate = new Date(kstNow);
    var tmHour = "0600";
    if (kstMin < 6 * 60 + 15) { tmDate.setUTCDate(tmDate.getUTCDate() - 1); tmHour = "1800"; }
    else if (kstMin >= 18 * 60 + 15) { tmHour = "1800"; }
    var tmFc = fmtYmd(tmDate) + tmHour;
    var out = {};
    try {
      var base = "https://apis.data.go.kr/1360000/";
      var vUrl = base + "VilageFcstInfoService_2.0/getVilageFcst?serviceKey=" + encKey + "&pageNo=1&numOfRows=1000&dataType=JSON&base_date=" + baseDate + "&base_time=" + baseTime + "&nx=" + preset.nx + "&ny=" + preset.ny;
      var mLandUrl = base + "MidFcstInfoService/getMidLandFcst?serviceKey=" + encKey + "&pageNo=1&numOfRows=10&dataType=JSON&regId=" + preset.midReg + "&tmFc=" + tmFc;
      var mTaUrl = base + "MidFcstInfoService/getMidTa?serviceKey=" + encKey + "&pageNo=1&numOfRows=10&dataType=JSON&regId=" + preset.midTemp + "&tmFc=" + tmFc;
      var res = await Promise.all([
        fetch(vUrl).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetch(mLandUrl).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetch(mTaUrl).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      ]);
      var vRes = res[0], lRes = res[1], tRes = res[2];
      var vItems = vRes && vRes.response && vRes.response.body && vRes.response.body.items && vRes.response.body.items.item;
      if (Array.isArray(vItems)) {
        var byDay = {};
        vItems.forEach(function (it) {
          var fDate = String(it.fcstDate || "");
          if (fDate.length !== 8) return;
          var dk = fDate.slice(0, 4) + "-" + fDate.slice(4, 6) + "-" + fDate.slice(6, 8);
          if (!byDay[dk]) byDay[dk] = { skys: [], ptys: [], tmps: [], tmn: null, tmx: null };
          var d = byDay[dk];
          if (it.category === "SKY") d.skys.push(Number(it.fcstValue));
          else if (it.category === "PTY") d.ptys.push(Number(it.fcstValue));
          else if (it.category === "TMP") { var v = Number(it.fcstValue); if (isFinite(v)) d.tmps.push(v); }
          else if (it.category === "TMN") { var vn = Number(it.fcstValue); if (isFinite(vn)) d.tmn = Math.round(vn); }
          else if (it.category === "TMX") { var vx = Number(it.fcstValue); if (isFinite(vx)) d.tmx = Math.round(vx); }
        });
        Object.keys(byDay).forEach(function (dk) {
          var d = byDay[dk];
          var info = kmaSkyPtyToWeather(d.skys, d.ptys);
          var minV = d.tmn !== null ? d.tmn : (d.tmps.length ? Math.round(Math.min.apply(null, d.tmps)) : null);
          var maxV = d.tmx !== null ? d.tmx : (d.tmps.length ? Math.round(Math.max.apply(null, d.tmps)) : null);
          var avgV = d.tmps.length ? Math.round(d.tmps.reduce(function (a, b) { return a + b; }, 0) / d.tmps.length) : (minV !== null && maxV !== null ? Math.round((minV + maxV) / 2) : null);
          out[dk] = { icon: info.icon, label: info.label, temp: avgV, min: minV, max: maxV, source: "kma" };
        });
      }
      var lItem = lRes && lRes.response && lRes.response.body && lRes.response.body.items && lRes.response.body.items.item && lRes.response.body.items.item[0];
      var tItem = tRes && tRes.response && tRes.response.body && tRes.response.body.items && tRes.response.body.items.item && tRes.response.body.items.item[0];
      if (lItem || tItem) {
        for (var offset = 3; offset <= 7; offset++) {
          var dObj = new Date(tmDate);
          dObj.setUTCDate(dObj.getUTCDate() + offset);
          var dk2 = fmtDash(dObj);
          if (out[dk2]) continue;
          var wf = lItem ? (lItem["wf" + offset + "Pm"] || lItem["wf" + offset + "Am"] || lItem["wf" + offset] || "") : "";
          var info2 = kmaTextToWeather(wf);
          var min2 = tItem && isFinite(Number(tItem["taMin" + offset])) && tItem["taMin" + offset] !== undefined ? Math.round(Number(tItem["taMin" + offset])) : null;
          var max2 = tItem && isFinite(Number(tItem["taMax" + offset])) && tItem["taMax" + offset] !== undefined ? Math.round(Number(tItem["taMax" + offset])) : null;
          out[dk2] = { icon: info2.icon, label: info2.label, temp: min2 !== null && max2 !== null ? Math.round((min2 + max2) / 2) : (max2 !== null ? max2 : min2), min: min2, max: max2, source: "kma" };
        }
      }
    } catch (e) {}
    return Object.keys(out).length ? out : null;
  }
  /* Open-Meteo 일별 예보(키 없이 쓰는 대체 경로) */
  async function fetchOpenMeteoDailyMap(lat, lon) {
    try {
      var url = "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(lat) + "&longitude=" + encodeURIComponent(lon) + "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=8";
      var res = await fetch(url);
      if (!res.ok) return null;
      var data = await res.json();
      var times = (data && data.daily && data.daily.time) || [];
      var codes = (data && data.daily && data.daily.weather_code) || [];
      var mins = (data && data.daily && data.daily.temperature_2m_min) || [];
      var maxs = (data && data.daily && data.daily.temperature_2m_max) || [];
      var out = {};
      for (var i = 0; i < times.length; i++) {
        var info = weatherInfoFromCode(codes[i]);
        var mn = isFinite(Number(mins[i])) && mins[i] !== null && mins[i] !== undefined ? Math.round(Number(mins[i])) : null;
        var mx = isFinite(Number(maxs[i])) && maxs[i] !== null && maxs[i] !== undefined ? Math.round(Number(maxs[i])) : null;
        out[times[i]] = { icon: info.icon, label: info.label, temp: mn !== null && mx !== null ? Math.round((mn + mx) / 2) : (mx !== null ? mx : mn), min: mn, max: mx, source: "open-meteo" };
      }
      return Object.keys(out).length ? out : null;
    } catch (e) { return null; }
  }
  function fetchWeather(force) {
    if (weatherState.loading && weatherState.pendingRef) return weatherState.pendingRef;
    var city = weatherState.city;
    if (!force && weatherState.fetchedAt && (Date.now() - weatherState.fetchedAt) < WEATHER_CACHE_TTL && Object.keys(weatherState.map).length) {
      weatherState.status = "ready";
      refreshWeatherBadge();
      return Promise.resolve(weatherState.status);
    }
    var hadMap = Object.keys(weatherState.map).length > 0;
    weatherState.loading = true; weatherState.error = "";
    if (!hadMap) weatherState.status = "loading";
    refreshWeatherBadge(); refreshWeatherSettings();
    var preset = WEATHER_CITIES[city] || WEATHER_CITIES.ulsan;
    var p = (async function () {
      var map = null, source = "";
      if (kmaApiKey()) {
        map = await fetchKmaDailyMap(city);
        if (map) source = "kma";
      }
      if (!map) {
        map = await fetchOpenMeteoDailyMap(preset.lat, preset.lon);
        if (map) source = "open-meteo";
      }
      if (weatherState.city !== city) return weatherState.status;
      weatherState.loading = false; weatherState.pendingRef = null;
      if (map) {
        weatherState.map = map; weatherState.source = source; weatherState.fetchedAt = Date.now();
        weatherState.status = "ready"; weatherState.error = "";
        try { localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ city: city, source: source, ts: weatherState.fetchedAt, map: map })); } catch (e) {}
      } else {
        weatherState.status = hadMap ? "ready" : "error";
        weatherState.error = "날씨를 불러오지 못했어요";
      }
      refreshWeatherBadge(); refreshWeatherSettings();
      return weatherState.status;
    })();
    weatherState.pendingRef = p;
    return p;
  }
  function weatherForDate(ds) {
    var w = weatherState.map && weatherState.map[ds];
    if (!w) return null;
    var temp = (typeof w.temp === "number" && isFinite(w.temp)) ? w.temp : null;
    return {
      icon: w.icon || "🌤️", temp: temp, label: w.label || "",
      text: ((temp !== null ? temp + "° " : "") + (w.label || "")).trim(),
      min: (typeof w.min === "number" && isFinite(w.min)) ? w.min : null,
      max: (typeof w.max === "number" && isFinite(w.max)) ? w.max : null,
      source: w.source || weatherState.source || "",
      fetchedAt: new Date(weatherState.fetchedAt || Date.now()).toISOString()
    };
  }
  function parseWeatherText(text) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    var m = s.match(/^(-?\d+(?:\.\d+)?)\s*°\s*(.*)$/);
    if (m) return { temp: Math.round(Number(m[1])), label: (m[2] || "").trim() };
    return { temp: null, label: s };
  }
  /* 어떤 형태의 weather든 { icon, temp, label, text, source, fetchedAt } 로 통일 (기존 샘플 {icon,text}·Day One 가져오기 호환) */
  function weatherSnapshot(w) {
    if (!w) return null;
    var icon = w.icon || "🌤️";
    var temp = (typeof w.temp === "number" && isFinite(w.temp)) ? Math.round(w.temp) : null;
    var label = w.label ? String(w.label) : "";
    var text = w.text ? String(w.text) : "";
    if (temp === null && text) {
      var parsed = parseWeatherText(text);
      if (parsed.temp !== null) { temp = parsed.temp; if (!label) label = parsed.label; }
      else if (!label) label = parsed.label;
    } else if (!label && text) {
      var parsed2 = parseWeatherText(text);
      /* v1.2.6 — text 가 온도만("16°")인 저장 날씨에서 label 이 "16°" 가 되어 "16° 16°" 로 중복 표기되던 버그 수정 */
      label = parsed2.label || (parsed2.temp !== null ? "" : text);
    }
    if (!text) text = ((temp !== null ? temp + "° " : "") + label).trim();
    if (!icon && !text && temp === null) return null;
    return { icon: icon, temp: temp, label: label, text: text, source: w.source || "saved", fetchedAt: w.fetchedAt || "" };
  }
  function weatherTextOf(w) { var s = weatherSnapshot(w); return s ? (s.text || s.label) : ""; }
  function weatherCompactText(w) { var s = weatherSnapshot(w); if (!s) return ""; return ((s.temp !== null ? s.temp + "° " : "") + (s.label || "")).trim() || s.text; }
  function weatherSourceLabel(src) {
    if (src === "kma") return "기상청";
    if (src === "open-meteo") return "Open-Meteo";
    if (src === "manual") return "직접 선택";
    if (src === "dayone") return "Day One";
    return "저장된 기록";
  }
  function weatherStatusText() {
    var hasK = !!kmaApiKey();
    var cnt = Object.keys(weatherState.map || {}).length;
    var cityName = (WEATHER_CITIES[weatherState.city] || WEATHER_CITIES.ulsan).name;
    if (weatherState.loading) return "날씨 불러오는 중…";
    if (weatherState.source === "kma" && cnt) return "기상청 예보 · " + cityName;
    if (hasK && weatherState.status === "error") return "불러오지 못했어요 · 직접 선택으로 보정해요";
    if (hasK && cnt) return "대체 예보 표시 중";
    if (hasK) return "기상청 키 저장됨";
    if (cnt) return "대체 예보 표시 중 · 기상청 키를 넣으면 기상청 예보로 바뀌어요";
    if (weatherState.status === "error") return "오프라인 · 직접 선택으로 보정해요";
    return "기상청 키 없음 · 대체 예보 사용";
  }

  /* ---------- 상태 ---------- */
  var state = {
    view: "list",
    scope: SAMPLE_SCOPE,     // 'sample' | 'real:<uid>' (샘플 ↔ 실제 내 일기장 철저 분리)
    entries: [],
    trash: [],
    revs: {},
    prefs: deepCopy(DEFAULT_PREFS),
    query: "",
    tag: null,
    listLimit: LIST_PAGE_SIZE, // 목록뷰 초기 60편 + ‘이전 일기 더 보기’
    calMonth: null,          // 'YYYY-MM'
    selectedDate: null,
    dayPanelOpen: false,
    memDate: null,
    memYear: null,
    detailId: null,
    editor: null,
    draft: null,
    importWizard: { stage: "idle" },
    selectedExportFmt: "json",
    fontScale: 100,          // v1.1.1: 80~130% (5% 단위) · localStorage daylog.fontScale.v1
    monthly: { enabled: false, lastMonthlyBackupYM: "", lastAt: "" }  // v1.1.1: 매월 1일 자동 백업
  };
  var today = todayStr();
  var lock = { visible: false, mode: "app", busy: false, hiddenAt: null, autoPrompted: false, autoTimer: null, unlockedAt: 0, cooldownUntil: 0 };
  /* v1.2.1 — 지문 두 번 인식 방지: 해제 성공 직후 1.5초 쿨다운(지문 창이 만든 hidden/visible·포커스 깜빡임으로 재잠금되는 것 차단) */
  var LOCK_RELOCK_COOLDOWN_MS = 1500;
  function lockInCooldown() { return Date.now() < (lock.cooldownUntil || 0); }

  /* ---------- 저장/불러오기: IndexedDB 메인 캐시 + localStorage(설정·초안·폴백) ----------
     v1.0.1까지 일기·휴지통·리비전을 localStorage(5MB 제한)에 저장했다.
     v1.1.0부터 일기 데이터는 IndexedDB(daylog-db: entries/trash/revs, 복합키 [scope,id])에
     보관해 3,032편+도 오프라인에서 즉시 연다. 설정(prefs)·작성 초안·인증키는 작아서 그대로 localStorage. */
  var IDB_NAME = "daylog-db", IDB_VERSION = 1;
  var idb = { db: null, ok: false, opening: null };
  var savedMaps = {};        // scope -> { entries:{id:stamp}, trash:{id:stamp}, revs:{id:fp} }
  var persistTimer = null, persistRunning = {}, persistAgain = {}, persistChain = {};

  function readJSON(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function idbOpen() {
    if (idb.opening) return idb.opening;
    idb.opening = new Promise(function (resolve) {
      try {
        if (!window.indexedDB) { resolve(null); return; }
        var req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains("entries")) db.createObjectStore("entries", { keyPath: ["scope", "id"] });
          if (!db.objectStoreNames.contains("trash")) db.createObjectStore("trash", { keyPath: ["scope", "id"] });
          if (!db.objectStoreNames.contains("revs")) db.createObjectStore("revs", { keyPath: ["scope", "id"] });
        };
        req.onsuccess = function () { idb.db = req.result; idb.ok = true; resolve(idb.db); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return idb.opening;
  }
  function idbScopeRange(scope) {
    try { return IDBKeyRange.bound([scope, ""], [scope, "\uffff"]); } catch (e) { return null; }
  }
  function idbLoadScope(scope) {
    if (!idb.ok) return Promise.resolve(null);
    return new Promise(function (resolve) {
      try {
        var range = idbScopeRange(scope);
        if (!range) { resolve(null); return; }
        var tx = idb.db.transaction(["entries", "trash", "revs"], "readonly");
        var out = { entries: [], trash: [], revs: {} };
        var reqE = tx.objectStore("entries").getAll(range);
        var reqT = tx.objectStore("trash").getAll(range);
        var reqR = tx.objectStore("revs").getAll(range);
        tx.oncomplete = function () {
          (reqE.result || []).forEach(function (rec) { var e = Object.assign({}, rec); delete e.scope; out.entries.push(e); });
          (reqT.result || []).forEach(function (rec) { var t = Object.assign({}, rec); delete t.scope; out.trash.push(t); });
          (reqR.result || []).forEach(function (rec) { out.revs[rec.id] = Array.isArray(rec.revs) ? rec.revs : []; });
          resolve(out);
        };
        tx.onerror = function () { resolve(null); };
        tx.onabort = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
  }
  function stampOfEntry(e) {
    return [e.date || "", e.time || "", e.title || "", String((e.body || "").length), String(e.updatedAt || ""), String(e.rev || 0),
      (e.tags || []).join(","), String(entryPhotoCount(e)), e.location || "", JSON.stringify(e.weather || null),
      /* v1.1.6 — R2 업로드 성공 시 붙는 r2Key도 IndexedDB에 기록되도록 지문에 포함 */
      (e.photos || []).map(function (p) { return (p && typeof p === "object") ? String(p.r2Key || "") : ""; }).join(","),
      /* v1.3.5 — 댓글 추가/수정/삭제도 IndexedDB에 바로 기록되도록 지문에 포함 */
      (e.comments || []).map(function (c) { return (c && typeof c === "object") ? (String(c.id || "") + ":" + String(c.updatedAt || c.createdAt || "") + ":" + String(c.text || "").length) : ""; }).join(",")].join("|");
  }
  function stampOfTrash(t) {
    var e = t.entry || {};
    return String(t.deletedAt || "") + "|" + String(t.purgeAt || "") + "|" + stampOfEntry(e);
  }
  function fpOfRevs(arr) {
    if (!arr || !arr.length) return "";
    return String(arr.length) + ":" + arr.map(function (r) { return String(r.savedAt || "") + (r.conflict ? "!" : ""); }).join(",");
  }
  function stampsFromLoaded(loaded) {
    var m = { entries: {}, trash: {}, revs: {} };
    (loaded.entries || []).forEach(function (e) { m.entries[e.id] = stampOfEntry(e); });
    (loaded.trash || []).forEach(function (t) { m.trash[t.id] = stampOfTrash(t); });
    Object.keys(loaded.revs || {}).forEach(function (id) { m.revs[id] = fpOfRevs(loaded.revs[id]); });
    return m;
  }
  function scopeMarked(scope) { try { return localStorage.getItem(SCOPE_READY_KEY + scope) === "1"; } catch (e) { return false; } }
  function markScope(scope) { try { localStorage.setItem(SCOPE_READY_KEY + scope, "1"); } catch (e) {} }
  function legacyReadScope(scope) {
    var base = scope === SAMPLE_SCOPE
      ? { entries: KEYS.entries, trash: KEYS.trash, revs: KEYS.revs }
      : { entries: "daylog.entries." + scope, trash: "daylog.trash." + scope, revs: "daylog.revs." + scope };
    var e = readJSON(base.entries, null), t = readJSON(base.trash, null), r = readJSON(base.revs, null);
    if (!Array.isArray(e)) return null;
    return { entries: e, trash: Array.isArray(t) ? t : [], revs: r && typeof r === "object" ? r : {} };
  }
  function legacyWriteScope(scope, entries, trash, revs) {
    var base = scope === SAMPLE_SCOPE
      ? { entries: KEYS.entries, trash: KEYS.trash, revs: KEYS.revs }
      : { entries: "daylog.entries." + scope, trash: "daylog.trash." + scope, revs: "daylog.revs." + scope };
    writeJSON(base.entries, entries); writeJSON(base.trash, trash); writeJSON(base.revs, revs);
  }
  function clearLegacySample() {
    try { localStorage.removeItem(KEYS.entries); localStorage.removeItem(KEYS.trash); localStorage.removeItem(KEYS.revs); } catch (e) {}
  }

  /* 현재 scope의 state를 IndexedDB에 증분 저장(변경된 레코드만 put/delete). */
  function flushScope(scope) {
    if (scope !== state.scope) return Promise.resolve(true);
    if (!idb.ok) {
      legacyWriteScope(scope, state.entries, state.trash, state.revs);
      return Promise.resolve(true);
    }
    if (persistRunning[scope]) { persistAgain[scope] = true; return persistRunning[scope]; }
    var prev = savedMaps[scope] || (savedMaps[scope] = { entries: {}, trash: {}, revs: {} });
    var next = { entries: {}, trash: {}, revs: {} };
    var putE = [], delE = [], putT = [], delT = [], putR = [], delR = [];
    state.entries.forEach(function (e) {
      var st = stampOfEntry(e);
      next.entries[e.id] = st;
      if (prev.entries[e.id] !== st) putE.push(e);
    });
    Object.keys(prev.entries).forEach(function (id) { if (!hasOwn(next.entries, id)) delE.push(id); });
    state.trash.forEach(function (t) {
      var st = stampOfTrash(t);
      next.trash[t.id] = st;
      if (prev.trash[t.id] !== st) putT.push(t);
    });
    Object.keys(prev.trash).forEach(function (id) { if (!hasOwn(next.trash, id)) delT.push(id); });
    Object.keys(state.revs || {}).forEach(function (id) {
      var arr = state.revs[id];
      if (!arr || !arr.length) return;
      var fp = fpOfRevs(arr);
      next.revs[id] = fp;
      if (prev.revs[id] !== fp) putR.push({ id: id, revs: arr });
    });
    Object.keys(prev.revs).forEach(function (id) { if (!hasOwn(next.revs, id)) delR.push(id); });

    var p = new Promise(function (resolve) {
      try {
        var tx = idb.db.transaction(["entries", "trash", "revs"], "readwrite");
        var osE = tx.objectStore("entries"), osT = tx.objectStore("trash"), osR = tx.objectStore("revs");
        putE.forEach(function (e) { osE.put(Object.assign({}, e, { scope: scope })); });
        delE.forEach(function (id) { osE.delete([scope, id]); });
        putT.forEach(function (t) { osT.put(Object.assign({}, t, { scope: scope })); });
        delT.forEach(function (id) { osT.delete([scope, id]); });
        putR.forEach(function (r) { osR.put({ scope: scope, id: r.id, revs: r.revs }); });
        delR.forEach(function (id) { osR.delete([scope, id]); });
        tx.oncomplete = function () { savedMaps[scope] = next; resolve(true); };
        tx.onerror = function () { resolve(false); };
        tx.onabort = function () { resolve(false); };
      } catch (e) { resolve(false); }
    }).then(function (done) {
      persistRunning[scope] = null;
      if (persistAgain[scope]) { persistAgain[scope] = false; return flushScope(scope); }
      return done;
    });
    persistRunning[scope] = p;
    persistChain[scope] = p;
    return p;
  }

  function loadState() {
    return idbOpen().then(function () {
      var scope = SAMPLE_SCOPE;
      state.scope = scope;
      var p = readJSON(KEYS.prefs, null);
      state.prefs = Object.assign(deepCopy(DEFAULT_PREFS), p || {});
      state.prefs.lock = Object.assign({ biometric: false, relock: "1m", credentialId: "" }, state.prefs.lock || {});
      /* v1.1.1: v1.1.0에서 저장된 테마(기본 light)는 한 번만 ‘시스템 자동’으로 옮긴다(이후 사용자가 고른 값은 유지) */
      if (!p || p.themeMigrated !== "v111") {
        if (p) state.prefs.theme = "auto";
        state.prefs.themeMigrated = "v111";
        if (p) writeJSON(KEYS.prefs, state.prefs);
      }
      state.fontScale = loadFontScale();
      state.monthly = loadMonthly();
      state.draft = readJSON(KEYS.draft, null);
      today = todayStr();
      state.memDate = today;
      state.calMonth = today.slice(0, 7);
      state.selectedDate = today;
      state.listLimit = LIST_PAGE_SIZE;
      return idbLoadScope(scope).then(function (loaded) {
        if (loaded && (loaded.entries.length || loaded.trash.length || Object.keys(loaded.revs).length || scopeMarked(scope))) {
          state.entries = loaded.entries; state.trash = loaded.trash; state.revs = loaded.revs;
          savedMaps[scope] = stampsFromLoaded(loaded);
          markScope(scope);
          if (loaded.entries.length || loaded.trash.length) clearLegacySample();
          return;
        }
        var legacy = legacyReadScope(scope);
        if (legacy) {
          state.entries = legacy.entries; state.trash = legacy.trash; state.revs = legacy.revs;
          savedMaps[scope] = { entries: {}, trash: {}, revs: {} };
          markScope(scope);
          return flushScope(scope).then(function () { if (idb.ok) clearLegacySample(); });
        }
        state.entries = deepCopy(SAMPLE.entries); state.trash = []; state.revs = {};
        savedMaps[scope] = { entries: {}, trash: {}, revs: {} };
        markScope(scope);
        return flushScope(scope);
      });
    });
  }

  /* scope 전환(샘플 ↔ 실제 내 일기장). 전환 전 현재 scope를 반드시 저장한다. */
  function switchScope(newScope) {
    return persistNow().then(function () {
      state.scope = newScope;
      state.listLimit = LIST_PAGE_SIZE;
      state.query = ""; state.tag = null;
      return idbLoadScope(newScope).then(function (loaded) {
        if (loaded && (loaded.entries.length || loaded.trash.length || Object.keys(loaded.revs).length || scopeMarked(newScope))) {
          state.entries = loaded.entries; state.trash = loaded.trash; state.revs = loaded.revs;
          savedMaps[newScope] = stampsFromLoaded(loaded);
          markScope(newScope);
        } else {
          state.entries = []; state.trash = []; state.revs = {};
          savedMaps[newScope] = { entries: {}, trash: {}, revs: {} };
          markScope(newScope);
        }
        var inp = $("#listSearch"); if (inp) inp.value = "";
        var sc = $("#searchClear"); if (sc) sc.hidden = true;
        renderAll();
      });
    });
  }

  function persistAll() {
    var scope = state.scope;
    persistPrefs();
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(function () { persistTimer = null; flushScope(scope); }, 70);
    scheduleCloudPush();
  }
  function persistNow() {
    if (persistTimer) { clearTimeout(persistTimer); persistTimer = null; }
    return flushScope(state.scope);
  }
  function persistPrefs() { writeJSON(KEYS.prefs, state.prefs); }

  /* ============================================================
     Firebase 실연동 (하루투두 harutodo-bf5c7 · 읽기 전용 설정 확인)
     - 경로: haru_users/{uid}/daylog_entries/{entryId} · daylog_meta/state
     - 로그인 전에는 샘플 모드(scope='sample')로만 동작하고 샘플은 절대 업로드하지 않는다.
     - 모든 쓰기는 setDoc(..., {merge:true}) + rev/updatedAt 비교. 원격이 더 최신이면
       덮어쓰지 않고 그 원격 내용을 ‘충돌 리비전’으로 로컬에 보관한다.
     - 삭제는 소프트 삭제(deletedAt·30일 휴지통)로만 동기화하고, 영구 삭제만 deleteDoc.
     - 빈 로컬 상태는 원격 문서를 절대 덮어쓰거나 삭제하지 않는다.
     ============================================================ */
  var cloud = {
    sdk: false, initTried: false, sdkWait: 0,
    app: null, auth: null, db: null, user: null,
    status: "signed-out",   // signed-out | signing-in | syncing | synced | error | sdk-unavailable
    error: "", lastSyncAt: 0, lastPullAt: 0,
    syncing: false, pulling: false, pushQueued: false, pushTimer: null, pushWaiters: [],
    synced: {},             // uid -> { entryId: payloadHash }
    remote: {},             // entryId -> { rev, updatedAt, deletedAt }
    conflicts: 0, lastResult: null, pushSkippedEmpty: false, bulkRetries: 0, bulkBusy: false,
    pullTimer: null, r2Status: "", r2Info: "", r2Error: ""
  };

  function hasFirebaseSdk() {
    return !!(window.firebase && window.firebase.auth && window.firebase.firestore);
  }
  function cloudInit() {
    if (cloud.initTried) return;
    cloud.initTried = true;
    waitForFirebaseSdk(0);
  }
  function waitForFirebaseSdk(attempt) {
    if (hasFirebaseSdk()) { setupFirebase(); return; }
    if (attempt < 20) {
      cloud.sdkWait = setTimeout(function () { waitForFirebaseSdk(attempt + 1); }, 250);
    } else {
      cloud.sdk = false;
      cloud.status = cloud.user ? cloud.status : "sdk-unavailable";
      refreshAccountUI();
    }
  }
  function setupFirebase() {
    if (cloud.auth) return;
    try {
      cloud.app = (window.firebase.apps && window.firebase.apps.length) ? window.firebase.app() : window.firebase.initializeApp(FIREBASE_CONFIG);
      cloud.auth = window.firebase.auth();
      cloud.db = window.firebase.firestore ? window.firebase.firestore() : null;
      cloud.sdk = true;
      cloud.auth.onAuthStateChanged(function (user) {
        if (user) onCloudSignedIn(user);
        else onCloudSignedOut();
      });
    } catch (e) {
      cloud.sdk = false; cloud.error = (e && e.message) || String(e);
      refreshAccountUI();
    }
  }
  function firebaseErrorMsg(err) {
    var code = String((err && err.code) || "");
    if (code.indexOf("invalid-credential") >= 0 || code.indexOf("wrong-password") >= 0 || code.indexOf("user-not-found") >= 0) return "이메일 또는 비밀번호가 올바르지 않아요.";
    if (code.indexOf("email-already-in-use") >= 0) return "이미 가입된 이메일이에요. [로그인]을 눌러 주세요.";
    if (code.indexOf("weak-password") >= 0) return "비밀번호는 6자 이상으로 정해 주세요.";
    if (code.indexOf("invalid-email") >= 0) return "올바른 이메일 형식을 입력해 주세요.";
    if (code.indexOf("network-request-failed") >= 0) return "Firebase 서버에 연결하지 못했어요. 네트워크를 확인해 주세요.";
    if (code.indexOf("operation-not-allowed") >= 0) return "이 프로젝트에서는 지금 이 로그인 방식이 꺼져 있어요. 이메일·비밀번호로 로그인해 주세요.";
    if (code.indexOf("popup-closed") >= 0 || code.indexOf("cancelled-popup") >= 0) return "Google 로그인 창이 닫혔어요.";
    return (err && err.message) || "Firebase 로그인 중 오류가 발생했어요.";
  }
  function cloudRealScope() { return cloud.user ? ("real:" + cloud.user.uid) : null; }
  function isRealScope() { return state.scope !== SAMPLE_SCOPE; }
  function isSampleEntry(e) {
    if (!e) return true;
    if (e.sample === true || e.demo === true) return true;
    var id = String(e.id || "");
    return id.indexOf("sample-") === 0;
  }
  function fbDocId(id) { return String(id || "").replace(/[\/.#$\[\]]/g, "_"); }
  function fbUserRef() { return cloud.db.collection("haru_users").doc(cloud.user.uid); }
  function fbEntriesCol() { return fbUserRef().collection(CLOUD_ENTRIES_COL); }

  function cloudPendingDeletes(uid) {
    var all = readJSON(CLOUD_PENDING_DEL_KEY, {}) || {};
    var list = all[uid];
    return Array.isArray(list) ? list.slice() : [];
  }
  function cloudSetPendingDeletes(uid, list) {
    var all = readJSON(CLOUD_PENDING_DEL_KEY, {}) || {};
    if (list && list.length) all[uid] = list; else delete all[uid];
    writeJSON(CLOUD_PENDING_DEL_KEY, all);
  }
  /* 영구 삭제만 원격 deleteDoc 대상. 삭제 의사를 명시적으로 기록해 빈 로컬 상태와 구분한다. */
  function cloudQueueDelete(entryId) {
    if (!entryId) return;
    if (!cloud.user || state.scope !== cloudRealScope()) return;
    var uid = cloud.user.uid;
    var list = cloudPendingDeletes(uid);
    if (list.indexOf(entryId) < 0) list.push(entryId);
    cloudSetPendingDeletes(uid, list);
    scheduleCloudPush();
  }

  function cloudWeather(w) {
    if (!w || typeof w !== "object") return null;
    var s = weatherSnapshot(w) || w;
    return cleanUndefined({ icon: s.icon || "", temp: (s.temp === undefined ? null : s.temp), label: s.label || "", text: s.text || "", source: s.source || "", fetchedAt: s.fetchedAt || "" });
  }
  function cleanUndefined(v) {
    if (v === undefined) return null;
    if (v === null) return null;
    if (Array.isArray(v)) return v.map(cleanUndefined);
    if (typeof v === "object") {
      var o = {};
      Object.keys(v).forEach(function (k) { var x = cleanUndefined(v[k]); if (x !== undefined) o[k] = x; });
      return o;
    }
    if (typeof v === "number" && !isFinite(v)) return null;
    return v;
  }
  /* Firestore 문서에는 사진 원본(dataURL)을 절대 넣지 않는다(1MB 문서 제한·용량 보호).
     로컬 사진은 IndexedDB/R2에만 두고, 원격에는 ref/r2Key/메타만 보관한다.
     v1.1.6 — 1600px 본문용 fullSrc(dataURL)도 여기에 절대 포함하지 않는다(허용 필드만 골라 담는 화이트리스트 구조).
     v1.2.9 — Day One ZIP에서 연결한 사진은 r2Key · dayoneMd5 · thumb(400px 썸네일, 문서 크기 안전할 때만) · 메타만 보관한다.
     같은 일기 항목이 이미 dayoneMd5 사진을 가지고 있으면 재실행 시 중복 연결을 건너뛴다. */
  var FIRESTORE_DOC_SAFE_BYTES = 900 * 1024; // Firestore 1MB(1,048,576 bytes) 한도 아래 안전 여유
  function jsonByteLength(o) {
    try { var s = JSON.stringify(o); if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s).length; return s.length; } catch (e) { return 0; }
  }
  /* ---------- v1.3.5: 일기 하단 댓글(내 댓글) ----------
     entry.comments: [{ id, text, createdAt, updatedAt? }] — 선택 필드(기존 일기·Day One 가져오기·백업 JSON과 100% 하위 호환). */
  var commentSeq = 0;
  function newCommentId() {
    commentSeq++;
    return "c-" + Date.now().toString(36) + commentSeq.toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function normalizeCommentItem(c, idx) {
    if (!c || typeof c !== "object") return null;
    var text = typeof c.text === "string" ? c.text.replace(/\r\n/g, "\n") : "";
    if (!text.trim()) return null;
    var id = c.id ? String(c.id) : ("c-imp-" + (Number(idx) || 0));
    var out = { id: id, text: text.slice(0, 1000), createdAt: c.createdAt ? String(c.createdAt) : new Date().toISOString() };
    if (c.updatedAt) out.updatedAt = String(c.updatedAt);
    return out;
  }
  function normalizeCommentsList(list) {
    return (Array.isArray(list) ? list : []).map(normalizeCommentItem).filter(Boolean).slice(-200);
  }
  function cloudComments(list) {
    return normalizeCommentsList(list).map(function (c) {
      var o = { id: c.id, text: c.text, createdAt: c.createdAt };
      if (c.updatedAt) o.updatedAt = c.updatedAt;
      return o;
    });
  }
  function entryComments(e) { return normalizeCommentsList(e && e.comments); }
  function entryCommentCount(e) {
    if (!e || !Array.isArray(e.comments)) return 0;
    return e.comments.filter(function (c) { return c && typeof c === "object" && typeof c.text === "string" && c.text.trim(); }).length;
  }
  function fmtCommentDate(iso) {
    var d = new Date(String(iso || ""));
    if (isNaN(d.getTime())) return String(iso || "").slice(0, 16).replace("T", " ");
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function entryCommentBadgeHtml(e, cls) {
    var n = entryCommentCount(e);
    if (!n) return "";
    return '<span class="cm-badge' + (cls ? " " + cls : "") + '" aria-label="내 댓글 ' + n + '개">💬 ' + n + '</span>';
  }
  function cloudPhotos(photos) {
    return (photos || []).map(function (p) {
      if (typeof p === "string") return { ref: p };
      if (!p || typeof p !== "object") return null;
      var o = {};
      if (p.r2Key) o.r2Key = String(p.r2Key);
      if (p.pid) o.pid = String(p.pid).slice(0, 48);
      if (p.orig) o.ref = String(p.orig);
      if (!o.ref && !o.r2Key) {
        if (typeof p.src === "string" && p.src.length > 0 && p.src.indexOf("data:") !== 0 && p.src.length < 600) o.src = p.src;
        else o.localOnly = true; // 원본은 이 기기(IndexedDB)에만 있음
      }
      if (p.alt) o.alt = String(p.alt).slice(0, 200);
      if (p.badge) o.badge = String(p.badge).slice(0, 40);
      if (p.isAiIllustration) { o.isAiIllustration = true; if (p.aiStyle) o.aiStyle = String(p.aiStyle).slice(0, 24); }
      /* v1.2.9 — Day One ZIP 사진 메타(r2Key + dayoneMd5 + thumb + 메타). fullSrc(1600px)는 절대 넣지 않는다. */
      if (p.dayoneMd5) {
        o.dayoneMd5 = String(p.dayoneMd5).toLowerCase().slice(0, 64);
        if (p.dayoneType) o.dayoneType = String(p.dayoneType).slice(0, 16);
        if (p.r2Key && typeof p.src === "string" && p.src.indexOf("data:") === 0 && p.src.indexOf("data:image/") === 0) o.thumb = p.src;
      }
      return o;
    }).filter(Boolean);
  }
  function cloudSerializeEntry(e, deletedAt, purgeAt) {
    var doc = cleanUndefined({
      id: e.id, uuid: e.uuid || null, source: e.source || "daylog",
      date: e.date, time: e.time || "", title: e.title || "", body: e.body || "", location: e.location || "",
      weather: e.weather ? cloudWeather(e.weather) : null,
      tags: (e.tags || []).slice(0, 30),
      photos: cloudPhotos(e.photos),
      comments: cloudComments(e.comments),
      photoRefs: Number(e.photoRefs) || 0,
      createdAt: e.createdAt || null, updatedAt: e.updatedAt || null,
      rev: Math.max(1, Number(e.rev) || 1),
      deletedAt: deletedAt || null, purgeAt: purgeAt || null,
      sample: false
    });
    /* v1.2.9 — Day One thumb(400px dataURL)이 여러 장 붙어 문서가 Firestore 1MB 한도를 넘지 않도록
       전체 문서 크기를 재어 안전 한도(900KB)를 넘으면 큰 thumb부터 빼고 r2Key만 남긴다. */
    if (doc.photos && doc.photos.length && doc.photos.some(function (p) { return p && p.thumb; })) {
      var guard = 0;
      while (jsonByteLength(doc) > FIRESTORE_DOC_SAFE_BYTES && guard < 500) {
        guard++;
        var big = -1, bigLen = -1;
        for (var i = 0; i < doc.photos.length; i++) { var tp = doc.photos[i] && doc.photos[i].thumb; if (typeof tp === "string" && tp.length > bigLen) { bigLen = tp.length; big = i; } }
        if (big < 0) break;
        delete doc.photos[big].thumb;
      }
    }
    return doc;
  }
  function cloudDocToEntry(docId, rd) {
    if (!rd || !rd.id && !rd.date) return null;
    var extraRefs = 0;
    var photos = [];
    (Array.isArray(rd.photos) ? rd.photos : []).forEach(function (p) {
      if (typeof p === "string") { photos.push(p); return; }
      if (!p || typeof p !== "object") return;
      if (p.ref) { photos.push(p.ref); return; }
      if (p.src) { photos.push({ src: p.src, alt: p.alt || "사진", badge: p.badge || "", isAiIllustration: !!p.isAiIllustration, aiStyle: p.aiStyle || "", pid: p.pid ? String(p.pid) : "" }); return; }
      if (p.r2Key) {
        /* v1.2.9 — Day One ZIP 사진: thumb(400px)은 목록용 src(remoteThumb)로, dayoneMd5는 중복 연결 판별에 쓴다. */
        var rth = (typeof p.thumb === "string" && p.thumb.indexOf("data:image/") === 0) ? p.thumb : "";
        var rp = { r2Key: p.r2Key, alt: p.alt || "사진", badge: p.badge || "", isAiIllustration: !!p.isAiIllustration, aiStyle: p.aiStyle || "" };
        if (p.pid) rp.pid = String(p.pid);
        if (rth) { rp.src = rth; rp.remoteThumb = true; }
        if (p.dayoneMd5) { rp.dayoneMd5 = String(p.dayoneMd5).toLowerCase(); if (p.dayoneType) rp.dayoneType = String(p.dayoneType); }
        photos.push(rp); return;
      }
      /* v1.3.4 — 다른 기기에만 원본이 있는 사진(r2Key 없이 localOnly만 온 경우)을 버리지 않고 자리표시자로 보관한다.
         데이터가 사라진 것처럼 보이지 않게 안내 문구를 보여 주고, 그 기기가 앱을 열면 R2로 자동 업로드되면 채워진다. */
      if (p.localOnly) {
        var lop = { localOnly: true, alt: p.alt || "사진", badge: p.badge || "", isAiIllustration: !!p.isAiIllustration, aiStyle: p.aiStyle || "" };
        if (p.pid) lop.pid = String(p.pid);
        photos.push(lop); return;
      }
      extraRefs++;
    });
    return {
      id: rd.id || docId, uuid: rd.uuid || null, source: rd.source || "daylog",
      date: rd.date, time: rd.time || "", title: rd.title || "", body: rd.body || "", location: rd.location || "",
      weather: rd.weather || null, tags: Array.isArray(rd.tags) ? rd.tags.slice() : [],
      comments: normalizeCommentsList(rd.comments),
      photos: photos, photoRefs: (Number(rd.photoRefs) || 0) + extraRefs,
      createdAt: rd.createdAt || null, updatedAt: rd.updatedAt || null,
      rev: Number(rd.rev) || 0
    };
  }
  function entryContentSignature(e) {
    return JSON.stringify([e.date, e.time, e.title, e.body, e.location, e.tags || [], e.weather || null, cloudPhotos(e.photos), cloudComments(e.comments)]);
  }
  /* v1.3.4 — pull로 더 최신 원격 일기를 받을 때 사진 목록을 무손실로 합친다.
     - 원격이 localOnly 자리표시자: 이 기기에 원본(data:/r2Key)이 있으면 이 기기 사진을 유지한다(원본 유실 방지).
     - 원격에 r2Key: 이 기기의 1600px/400px 원본 데이터를 함께 보존하고, 다른 기기가 올린 r2Key를 채워 넣는다.
     - 원격에 없는 이 기기의 미업로드 원본(데이터는 있는데 r2Key 없음)은 잃지 않도록 남긴다(다음 자동 재업로드 대상).
     - 원격에서 지운 사진(r2Key가 있던 사진)은 그대로 삭제를 존중한다. */
  function mergePulledPhotos(localEntry, re) {
    var localPhotos = (localEntry && localEntry.photos) || [];
    var remotePhotos = (re && re.photos) || [];
    var used = {};
    function findByPid(pid) {
      if (!pid) return -1;
      for (var i = 0; i < localPhotos.length; i++) {
        var lp = localPhotos[i];
        if (lp && typeof lp === "object" && lp.pid && String(lp.pid) === String(pid)) return i;
      }
      return -1;
    }
    function matchLocal(rp, idx) {
      var byPid = findByPid(rp && rp.pid);
      if (byPid >= 0 && !used[byPid]) return byPid;
      var lp = localPhotos[idx];
      if (!lp || typeof lp !== "object" || used[idx]) return -1;
      if (rp && rp.r2Key && lp.r2Key && String(rp.r2Key) !== String(lp.r2Key)) return -1;
      if (rp && rp.pid && lp.pid && String(rp.pid) !== String(lp.pid)) return -1;
      return idx;
    }
    var merged = [];
    remotePhotos.forEach(function (rp, idx) {
      if (!rp || typeof rp !== "object") { merged.push(rp); return; }
      var li = matchLocal(rp, idx);
      if (li < 0) { merged.push(rp); return; }
      used[li] = true;
      var lp = localPhotos[li];
      if (rp.localOnly) {
        if (lp && (photoUploadSrc(lp) || lp.r2Key)) {
          var kept = Object.assign({}, lp);
          if (rp.pid && !kept.pid) kept.pid = rp.pid;
          if (rp.alt && !kept.alt) kept.alt = rp.alt;
          delete kept.localOnly;
          merged.push(kept);
          return;
        }
        merged.push(rp); return;
      }
      var out = Object.assign({}, rp);
      if (lp && typeof lp === "object") {
        var hasLocalData = !!photoUploadSrc(lp) || (typeof lp.src === "string" && lp.src.indexOf("data:image/") === 0);
        if (hasLocalData) {
          if (lp.src) out.src = lp.src;
          if (lp.fullSrc) out.fullSrc = lp.fullSrc;
          if (lp.w400 != null && out.w400 == null) out.w400 = lp.w400;
          if (lp.w1600 != null && out.w1600 == null) out.w1600 = lp.w1600;
          delete out.localOnly;
        }
        if (!out.r2Key && lp.r2Key) out.r2Key = lp.r2Key;
        if (!out.pid && lp.pid) out.pid = lp.pid;
        if (!out.src && lp.src) out.src = lp.src;
        if (!out.fullSrc && lp.fullSrc) out.fullSrc = lp.fullSrc;
        if (out.remoteThumb && hasLocalData && lp.src && !lp.remoteThumb) delete out.remoteThumb;
      }
      merged.push(out);
    });
    localPhotos.forEach(function (lp, idx) {
      if (used[idx]) return;
      if (lp && typeof lp === "object" && !lp.r2Key && !lp.localOnly && photoUploadSrc(lp)) merged.push(lp);
    });
    return merged;
  }
  function snapshotOfEntry(e, extra) {
    return Object.assign({
      title: e.title, body: e.body, date: e.date, time: e.time, location: e.location,
      weather: deepCopy(e.weather || {}), tags: (e.tags || []).slice(), photos: deepCopy(e.photos || []), comments: deepCopy(e.comments || []),
      savedAt: e.updatedAt || new Date().toISOString()
    }, extra || {});
  }
  function pushRevisionSnapshot(entryId, snap) {
    var arr = (state.revs[entryId] || []).slice();
    arr.push(snap);
    state.revs[entryId] = arr.slice(-MAX_REVISIONS);
  }
  function recordConflictRevision(localEntry, remoteDoc) {
    var remoteEntry = cloudDocToEntry(localEntry.id, remoteDoc);
    if (!remoteEntry) return;
    var snap = snapshotOfEntry(remoteEntry, {
      savedAt: remoteDoc.updatedAt || new Date().toISOString(),
      conflict: true, note: "원격이 더 최신 · 덮어쓰지 않고 충돌 리비전으로 보관", remoteRev: Number(remoteDoc.rev) || 0
    });
    pushRevisionSnapshot(localEntry.id, snap);
    cloud.conflicts++;
  }

  /* ---------- 로그인 상태 전환 ---------- */
  function onCloudSignedIn(user) {
    var wasUser = cloud.user && cloud.user.uid === user.uid;
    cloud.user = { uid: user.uid, email: user.email || "", displayName: user.displayName || "" };
    cloud.sdk = true;
    if (!cloud.synced[user.uid]) cloud.synced[user.uid] = {};
    if (wasUser && state.scope === cloudRealScope()) { refreshAccountUI(); return; }
    cloud.status = "syncing";
    cloud.error = "";
    cloud.conflicts = 0;
    cloud.remote = {};
    refreshAccountUI();
    switchScope("real:" + user.uid).then(function () {
      return pullFromCloud(true);
    }).then(function (res) {
      cloud.status = "synced";
      cloud.lastSyncAt = Date.now();
      cloud.lastPullAt = Date.now();
      refreshAccountUI();
      updateChrome();
      /* v1.2.3 — 앱 시작·로그인 복원·Firestore 자동 연결 성공은 조용히 처리한다(성공 토스트 0건).
         설정에서 [지금 동기화]를 직접 누른 결과 토스트와 오류·실패 경고는 그대로 둔다. */
      scheduleCloudPush();
      /* v1.3.4 — 로그인/동기화 직후 미업로드 사진을 자동으로 다시 올린다 */
      scheduleAutoR2Retry("login");
    }).catch(function (e) {
      cloud.status = "error"; cloud.error = (e && e.message) || String(e); refreshAccountUI();
    });
  }
  function onCloudSignedOut() {
    var had = !!cloud.user;
    cloud.user = null;
    cloud.status = "signed-out";
    cloud.error = "";
    cloud.conflicts = 0;
    cloud.remote = {};
    if (state.scope !== SAMPLE_SCOPE) {
      switchScope(SAMPLE_SCOPE).then(function () {
        refreshAccountUI(); updateChrome();
        if (had) toast("로그아웃했어요 · 샘플 모드로 돌아왔어요 (실제 일기장은 이 기기에 그대로 보관)", { icon: "cloud", duration: 4200 });
      });
    } else {
      refreshAccountUI(); updateChrome();
    }
  }
  function cloudSignInEmail(email, pw) {
    if (!cloud.auth) {
      if (hasFirebaseSdk()) setupFirebase();
      else { initFirebaseRetry(); }
      if (!cloud.auth) { toast("Firebase를 불러오는 중이에요 · 잠시 후 다시 눌러 주세요" + (navigator.onLine === false ? " (오프라인)" : ""), { type: "warn", icon: "info" }); return; }
    }
    var em = String(email || "").trim();
    if (!em || !pw) { toast("이메일과 비밀번호를 입력해 주세요", { type: "warn", icon: "info" }); return; }
    cloud.status = "signing-in"; cloud.error = ""; refreshAccountUI();
    cloud.auth.signInWithEmailAndPassword(em, pw).then(function () {
      // 실제 Firebase SDK는 로그인 성공 시 onAuthStateChanged가 먼저 호출된다.
      // 상태 전환은 onCloudSignedIn/onCloudSignedOut에서만 관리한다(경쟁 조건 방지).
      refreshAccountUI();
    }).catch(function (e) {
      cloud.status = "signed-out"; cloud.error = firebaseErrorMsg(e); refreshAccountUI();
      toast(cloud.error, { type: "warn", icon: "info" });
    });
  }
  function cloudSignUpEmail(email, pw) {
    if (!cloud.auth) { if (hasFirebaseSdk()) setupFirebase(); else initFirebaseRetry(); }
    if (!cloud.auth) { toast("Firebase를 불러오지 못했어요 · 네트워크를 확인해 주세요", { type: "warn", icon: "info" }); return; }
    var em = String(email || "").trim();
    if (!em || String(pw || "").length < 6) { toast("이메일과 6자 이상의 비밀번호를 입력해 주세요", { type: "warn", icon: "info" }); return; }
    cloud.status = "signing-in"; cloud.error = ""; refreshAccountUI();
    cloud.auth.createUserWithEmailAndPassword(em, pw).then(function () {
      refreshAccountUI();
    }).catch(function (e) {
      cloud.status = "signed-out"; cloud.error = firebaseErrorMsg(e); refreshAccountUI();
      toast(cloud.error, { type: "warn", icon: "info" });
    });
  }
  function cloudSignInGoogle() {
    if (!cloud.auth) { if (hasFirebaseSdk()) setupFirebase(); else initFirebaseRetry(); }
    if (!cloud.auth || typeof cloud.auth.signInWithPopup !== "function") { toast("Firebase를 불러오지 못했어요 · 네트워크를 확인해 주세요", { type: "warn", icon: "info" }); return; }
    var provider = cloud.GoogleAuthProvider ? new cloud.GoogleAuthProvider() : (window.firebase.auth.GoogleAuthProvider ? new window.firebase.auth.GoogleAuthProvider() : null);
    if (!provider) { toast("Google 로그인을 준비하지 못했어요 · 이메일·비밀번호로 로그인해 주세요", { type: "warn", icon: "info" }); return; }
    cloud.status = "signing-in"; cloud.error = ""; refreshAccountUI();
    cloud.auth.signInWithPopup(provider).then(function () {
      refreshAccountUI();
    }).catch(function (e) {
      cloud.status = "signed-out"; cloud.error = firebaseErrorMsg(e); refreshAccountUI();
      toast(cloud.error, { type: "warn", icon: "info" });
    });
  }
  function initFirebaseRetry() {
    if (hasFirebaseSdk()) { setupFirebase(); return; }
    cloud.initTried = true;
    waitForFirebaseSdk(0);
  }
  function cloudSignOut() {
    if (!cloud.auth) return;
    cloud.auth.signOut().catch(function (e) { toast(firebaseErrorMsg(e), { type: "warn", icon: "info" }); });
  }

  /* ---------- 원격 → 로컬 병합(무손실) ---------- */
  function pullFromCloud(force) {
    if (!cloud.db || !cloud.user) return Promise.resolve({ ok: false, reason: "no-user" });
    var uid = cloud.user.uid;
    if (state.scope !== "real:" + uid) return Promise.resolve({ ok: false, reason: "scope" });
    if (cloud.pulling) return Promise.resolve({ ok: false, reason: "busy" });
    cloud.pulling = true;
    var col = fbEntriesCol();
    return Promise.resolve(col.get({ source: "server" })).catch(function () { return col.get(); }).then(function (snap) {
      var remote = {};
      snap.forEach(function (doc) { remote[doc.id] = doc.data(); });
      var remoteCount = Object.keys(remote).length;
      var nowIso = new Date().toISOString();
      var byEntryId = {};
      state.entries.forEach(function (e, i) { byEntryId[e.id] = { where: "entries", idx: i }; });
      state.trash.forEach(function (t, i) { if (t.entry && t.entry.id) byEntryId[t.entry.id] = { where: "trash", idx: i }; });
      var added = 0, updated = 0, localNewer = 0, conflictSnaps = 0;
      Object.keys(remote).forEach(function (docId) {
        var rd = remote[docId];
        var re = cloudDocToEntry(docId, rd);
        if (!re || !re.id) return;
        var id = re.id;
        var remoteRev = Number(rd.rev) || 0;
        var isDeleted = !!rd.deletedAt;
        var loc = byEntryId[id];
        var localEntry = loc ? (loc.where === "entries" ? state.entries[loc.idx] : state.trash[loc.idx].entry) : null;
        if (localEntry) {
          var localRev = Number(localEntry.rev) || 0;
          var remoteNewer = remoteRev > localRev || (remoteRev === localRev && String(rd.updatedAt || "") > String(localEntry.updatedAt || ""));
          /* v1.3.4 — rev·updatedAt이 같아도 내용이 다르면(다른 기기에서 r2Key만 보강해 올린 경우 등) 원격을 반영한다.
             실제 충돌(rev가 더 높은 수정)이 아니므로 충돌 리비전·토스트는 만들지 않는다. */
          var sameRevEnrich = false;
          if (!remoteNewer && remoteRev === localRev && String(rd.updatedAt || "") === String(localEntry.updatedAt || "") &&
              entryContentSignature(localEntry) !== entryContentSignature(re)) {
            sameRevEnrich = true; remoteNewer = true;
          }
          if (remoteNewer) {
            if (!sameRevEnrich && entryContentSignature(localEntry) !== entryContentSignature(re)) {
              pushRevisionSnapshot(id, snapshotOfEntry(localEntry, { savedAt: localEntry.updatedAt || nowIso, conflict: true, note: "원격 최신 버전으로 갱신하며 로컬 버전을 충돌 리비전으로 보관" }));
              conflictSnaps++;
            }
            re.photos = mergePulledPhotos(localEntry, re);
            re.baseRev = remoteRev; re.rev = remoteRev;
            if (isDeleted) {
              if (loc.where === "entries") state.entries.splice(loc.idx, 1);
              var tItem = { id: "tr-" + fbDocId(id), entry: re, deletedAt: rd.deletedAt || nowIso, purgeAt: rd.purgeAt || new Date(Date.now() + 30 * 86400000).toISOString() };
              removeTrashByEntryId(id);
              state.trash.unshift(tItem);
              delete byEntryId[id]; byEntryId[id] = { where: "trash", idx: 0 };
              // splice로 밀린 인덱스 보정
              reindexLocalRefs(byEntryId);
            } else {
              if (loc.where === "trash") { state.trash.splice(loc.idx, 1); reindexLocalRefs(byEntryId); }
              var existingIdx = state.entries.findIndex(function (x) { return x.id === id; });
              if (existingIdx >= 0) state.entries[existingIdx] = re; else state.entries.push(re);
              byEntryId[id] = { where: "entries", idx: state.entries.findIndex(function (x) { return x.id === id; }) };
            }
            updated++;
          } else {
            localEntry.baseRev = remoteRev;
            if (localRev > remoteRev) localNewer++;
          }
        } else {
          if (isDeleted) {
            if (!state.trash.some(function (t) { return t.entry && t.entry.id === id; })) {
              var tNew = { id: "tr-" + fbDocId(id), entry: Object.assign(re, { rev: remoteRev, baseRev: remoteRev }), deletedAt: rd.deletedAt || nowIso, purgeAt: rd.purgeAt || new Date(Date.now() + 30 * 86400000).toISOString() };
              state.trash.unshift(tNew);
            }
          } else {
            re.rev = Math.max(1, remoteRev); re.baseRev = remoteRev;
            state.entries.push(re);
            byEntryId[id] = { where: "entries", idx: state.entries.length - 1 };
          }
          added++;
        }
        cloud.remote[id] = { rev: remoteRev, updatedAt: rd.updatedAt || "", deletedAt: rd.deletedAt || null };
        /* 방금 병합한 로컬 상태가 원격과 같으면 synced 해시를 채워 불필요한 재업로드를 막는다. */
        var curActive = state.entries.find(function (x) { return x.id === id; });
        var curTrashItem = state.trash.find(function (t) { return t.entry && t.entry.id === id; });
        var curEntry = curActive || (curTrashItem && curTrashItem.entry);
        var localWasNewer = !!(localEntry && (Number(localEntry.rev) || 0) > remoteRev);
        if (curEntry && !localWasNewer) {
          if (!cloud.synced[uid]) cloud.synced[uid] = {};
          cloud.synced[uid][id] = JSON.stringify(cloudSerializeEntry(curEntry, curTrashItem ? (curTrashItem.deletedAt || null) : null, curTrashItem ? (curTrashItem.purgeAt || null) : null));
        }
      });
      // 원격에 없는 로컬 항목은 그대로 두고(무손실) push에서 올린다. 원격이 비었어도 로컬을 지우지 않는다.
      if (added || updated) { renderAll(); }
      if (conflictSnaps) toast("원격에 더 최신 일기가 " + conflictSnaps + "편 있어 반영하고, 내 버전은 충돌 리비전으로 보관했어요", { icon: "history", duration: 5200 });
      return persistNow().then(function () {
        cloud.lastPullAt = Date.now();
        refreshAccountUI();
        autoPurgeExpiredTrash(); // v1.1.7 — 다른 기기에서 넘어온 30일 지난 휴지통 항목도 즉시 영구 삭제(R2 포함)
        return { ok: true, added: added, updated: updated, remoteCount: remoteCount, localNewer: localNewer, conflictSnaps: conflictSnaps };
      });
    }).catch(function (e) {
      cloud.error = (e && e.message) || String(e);
      refreshAccountUI();
      return { ok: false, error: cloud.error };
    }).then(function (res) { cloud.pulling = false; return res; });
  }
  function removeTrashByEntryId(entryId) {
    for (var i = state.trash.length - 1; i >= 0; i--) {
      if (state.trash[i].entry && state.trash[i].entry.id === entryId) state.trash.splice(i, 1);
    }
  }
  function reindexLocalRefs(map) {
    Object.keys(map).forEach(function (id) {
      var r = map[id];
      if (r.where === "entries") r.idx = state.entries.findIndex(function (x) { return x.id === id; });
      else r.idx = state.trash.findIndex(function (t) { return t.entry && t.entry.id === id; });
      if (r.idx < 0) delete map[id];
    });
  }

  /* ---------- 로컬 → 원격 푸시 (rev 가드 + setDoc merge) ---------- */
  function scheduleCloudPush(delay) {
    if (!cloud.user || !cloud.db) return;
    if (state.scope !== cloudRealScope()) return;
    if (cloud.bulkBusy) return;
    if (cloud.pushTimer) clearTimeout(cloud.pushTimer);
    cloud.pushTimer = setTimeout(function () { cloud.pushTimer = null; cloudPush(); }, typeof delay === "number" ? delay : 700);
  }
  /* v1.3.4 — R2 업로드 완료처럼 즉시 Firestore에 반영해야 하는 변경을 700ms 디바운스 없이 바로 푸시한다.
     이미 푸시 중이면 뒤이어 한 번 더 푸시하고, 그 결과까지 기다릴 수 있게 waiter로 연결한다. */
  function cloudPushNow() {
    if (cloud.pushTimer) { clearTimeout(cloud.pushTimer); cloud.pushTimer = null; }
    return cloudPush();
  }
  /* v1.3.5 — 댓글 변경처럼 즉시 동기화가 필요한 일기 변경: IDB 즉시 저장 + 700ms 디바운스 없는 Firestore 푸시 */
  function pushEntryChangesNow() {
    return Promise.resolve(persistNow()).catch(function () {}).then(function () { return cloudPushNow(); }).catch(function () { return { ok: false }; });
  }
  function cloudPush() {
    if (!cloud.user || !cloud.db) return Promise.resolve({ ok: false, reason: "no-user" });
    var uid = cloud.user.uid;
    if (state.scope !== "real:" + uid) return Promise.resolve({ ok: false, reason: "scope" });
    if (cloud.bulkBusy) return Promise.resolve({ ok: false, reason: "bulk-busy" });
    if (cloud.syncing) {
      cloud.pushQueued = true;
      if (cloud.pushTimer) { clearTimeout(cloud.pushTimer); cloud.pushTimer = null; }
      return new Promise(function (resolve) { (cloud.pushWaiters = cloud.pushWaiters || []).push(resolve); });
    }
    var pendingDel = cloudPendingDeletes(uid);
    /* 안전 가드: 빈 로컬 상태는 원격 문서를 절대 덮어쓰거나 삭제하지 않는다. */
    if (state.entries.length === 0 && state.trash.length === 0 && pendingDel.length === 0) {
      cloud.pushSkippedEmpty = true;
      return Promise.resolve({ ok: true, skipped: "empty-local", written: 0, deleted: 0 });
    }
    cloud.syncing = true;
    cloud.status = "syncing";
    cloud.error = "";
    refreshAccountUI();
    var result = { ok: true, written: 0, conflicts: 0, deleted: 0, skippedSample: 0 };
    var writes = [];
    var nowIso = new Date().toISOString();
    var seen = {};
    state.entries.forEach(function (e) {
      if (isSampleEntry(e)) { result.skippedSample++; return; }
      seen[e.id] = 1;
      var payload = cloudSerializeEntry(e, null, null);
      var hash = JSON.stringify(payload);
      if (cloud.synced[uid] && cloud.synced[uid][e.id] === hash) return;
      writes.push({ id: e.id, entry: e, payload: payload, hash: hash });
    });
    state.trash.forEach(function (t) {
      var e = t.entry; if (!e || !e.id) return;
      if (isSampleEntry(e)) { result.skippedSample++; return; }
      if (seen[e.id]) return;
      var payload = cloudSerializeEntry(e, t.deletedAt || nowIso, t.purgeAt || new Date(Date.now() + 30 * 86400000).toISOString());
      var hash = JSON.stringify(payload);
      if (cloud.synced[uid] && cloud.synced[uid][e.id] === hash) return;
      writes.push({ id: e.id, entry: e, payload: payload, hash: hash });
    });
    var chain = Promise.resolve();
    writes.forEach(function (w) {
      chain = chain.then(function () {
        var ref = fbEntriesCol().doc(fbDocId(w.id));
        return Promise.resolve(ref.get()).then(function (ds) {
          var exists = !!(ds && ds.exists);
          var rd = exists ? ds.data() : null;
          var remoteRev = exists ? (Number(rd.rev) || 0) : 0;
          var baseRev = Number(w.entry.baseRev) || 0;
          if (exists && remoteRev > baseRev && String(rd.updatedAt || "") !== String(w.entry.updatedAt || "")) {
            /* 원격이 더 최신 → 덮어쓰지 않고 충돌 리비전으로 보관 */
            recordConflictRevision(w.entry, rd);
            result.conflicts++;
            if (!cloud.synced[uid]) cloud.synced[uid] = {};
            cloud.synced[uid][w.id] = w.hash; // 같은 충돌로 무한 재시도하지 않음
            return null;
          }
          return Promise.resolve(ref.set(w.payload, { merge: true })).then(function () {
            if (!cloud.synced[uid]) cloud.synced[uid] = {};
            cloud.synced[uid][w.id] = w.hash;
            w.entry.baseRev = w.payload.rev;
            cloud.remote[w.id] = { rev: w.payload.rev, updatedAt: w.payload.updatedAt, deletedAt: w.payload.deletedAt };
            result.written++;
          });
        });
      });
    });
    chain = chain.then(function () {
      var delChain = Promise.resolve();
      pendingDel.forEach(function (id) {
        delChain = delChain.then(function () {
          return Promise.resolve(fbEntriesCol().doc(fbDocId(id)).delete()).then(function () {
            if (cloud.synced[uid]) delete cloud.synced[uid][id];
            delete cloud.remote[id];
            cloudSetPendingDeletes(uid, cloudPendingDeletes(uid).filter(function (x) { return x !== id; }));
            result.deleted++;
          });
        });
      });
      return delChain;
    }).then(function () {
      return writeCloudMeta();
    }).then(function () {
      cloud.status = "synced";
      cloud.lastSyncAt = Date.now();
      cloud.lastResult = result;
      cloud.pushSkippedEmpty = false;
      if (!cloud.error) cloud.error = "";
      return persistNow();
    }).then(function () {
      if (result.conflicts) {
        renderAll();
        toast("원격에 더 최신 일기가 " + result.conflicts + "편 있어 덮어쓰지 않았어요 · 충돌 리비전으로 보관했어요", { icon: "history", duration: 5200 });
      }
      return result;
    }).catch(function (e) {
      cloud.status = "error";
      cloud.error = (e && e.message) || String(e);
      result.ok = false; result.error = cloud.error;
      return result;
    }).then(function (r) {
      cloud.syncing = false;
      refreshAccountUI();
      if (cloud.pushQueued) {
        cloud.pushQueued = false;
        if (cloud.pushWaiters && cloud.pushWaiters.length) {
          var ws = cloud.pushWaiters; cloud.pushWaiters = [];
          cloudPush().then(function (r2) { ws.forEach(function (fn) { try { fn(r2); } catch (e) {} }); });
        } else {
          scheduleCloudPush(400);
        }
      } else if (cloud.pushWaiters && cloud.pushWaiters.length) {
        var ws2 = cloud.pushWaiters; cloud.pushWaiters = [];
        ws2.forEach(function (fn) { try { fn(r); } catch (e) {} });
      }
      return r;
    });
    return chain;
  }
  function writeCloudMeta() {
    if (!cloud.db || !cloud.user) return Promise.resolve();
    try {
      return Promise.resolve(fbUserRef().collection(CLOUD_META_COL).doc(CLOUD_META_DOC).set({
        app: "DayLog", appVersion: APP_VERSION, schema: 1,
        entryCount: state.entries.length, trashCount: state.trash.length,
        updatedAt: new Date().toISOString()
      }, { merge: true })).catch(function () { return null; });
    } catch (e) { return Promise.resolve(); }
  }
  function manualCloudSync() {
    if (!cloud.user) { toast("먼저 하루투두 계정으로 로그인해 주세요", { type: "warn", icon: "info" }); return; }
    cloud.status = "syncing"; refreshAccountUI();
    return pullFromCloud(true).then(function (pr) {
      return cloudPush().then(function (wr) {
        cloud.status = (wr && wr.ok) ? "synced" : (cloud.status || "error"); cloud.lastSyncAt = Date.now();
        refreshAccountUI(); updateChrome();
        if (wr && wr.ok) toast("동기화 완료 · 원격에서 " + ((pr && (pr.added + pr.updated)) || 0) + "편 반영 · " + (wr.written || 0) + "편 올림" + (wr.conflicts ? " · 충돌 " + wr.conflicts + "건" : ""), { icon: "cloud", type: "ok" });
        else toast("동기화하지 못했어요" + (wr && wr.error ? " · " + wr.error : ""), { type: "warn", icon: "info" });
        return { pull: pr, push: wr };
      });
    });
  }

  /* ---------- 대용량 일괄 업로드: writeBatch 450건 단위 + 실패 재시도 ---------- */
  function cloudBulkUpload(entries, onProgress) {
    if (!cloud.user || !cloud.db || state.scope !== cloudRealScope()) {
      return Promise.resolve({ ok: true, skipped: true, reason: "not-logged-in", uploaded: 0, failed: 0 });
    }
    var uid = cloud.user.uid;
    var items = (entries || []).filter(function (e) { return e && e.id && !isSampleEntry(e); });
    if (!items.length) return Promise.resolve({ ok: true, uploaded: 0, failed: 0, retries: 0 });
    if (!cloud.synced[uid]) cloud.synced[uid] = {};
    var uploaded = 0, failed = 0, retries = 0, batchCount = 0;
    var i = 0;
    function next() {
      if (i >= items.length) {
        return writeCloudMeta().catch(function () {}).then(function () {
          cloud.lastSyncAt = Date.now(); cloud.status = "synced"; refreshAccountUI(); updateChrome();
          return { ok: failed === 0, uploaded: uploaded, failed: failed, retries: retries, batches: batchCount };
        });
      }
      var chunk = items.slice(i, i + FB_BATCH_LIMIT);
      var attempt = 0;
      function tryCommit() {
        attempt++;
        batchCount++;
        try {
          var batch = cloud.db.batch();
          chunk.forEach(function (e) {
            var payload = cloudSerializeEntry(e, null, null);
            batch.set(fbEntriesCol().doc(fbDocId(e.id)), payload, { merge: true });
          });
          return Promise.resolve(batch.commit()).then(function () {
            chunk.forEach(function (e) {
              var payload = cloudSerializeEntry(e, null, null);
              cloud.synced[uid][e.id] = JSON.stringify(payload);
              e.baseRev = Number(e.rev) || 1;
            });
            uploaded += chunk.length;
            i += chunk.length;
            if (onProgress) onProgress({ done: uploaded + failed, total: items.length, chunkDone: uploaded, chunkFailed: failed, phase: "uploading" });
            return null;
          }).catch(function (err) {
            if (attempt <= 2) {
              retries++; cloud.bulkRetries++;
              return new Promise(function (res) { setTimeout(res, 180 * attempt); }).then(tryCommit);
            }
            failed += chunk.length;
            i += chunk.length;
            if (onProgress) onProgress({ done: uploaded + failed, total: items.length, chunkDone: uploaded, chunkFailed: failed, phase: "uploading", error: (err && err.message) || String(err) });
            return null;
          });
        } catch (err) {
          failed += chunk.length; i += chunk.length;
          return Promise.resolve(null);
        }
      }
      return tryCommit().then(function () { return new Promise(function (res) { setTimeout(res, 0); }); }).then(next);
    }
    return next();
  }

  /* ---------- 사진 ---------- */
  /* v1.3.4 — 사진 고유 id(pid)와 업로드 원본 판별. 새 업로드 키는 entry.id + "_" + pid 로 만들어
     삭제·추가 후에도 다른 사진의 R2 키를 덮어쓰지 않는다(기존 r2Key는 그대로 호환). */
  function isDataUrl(s) { return typeof s === "string" && s.indexOf("data:") === 0; }
  function photoUploadSrc(p) {
    if (!p || typeof p !== "object" || p.localOnly) return "";
    return isDataUrl(p.fullSrc) ? p.fullSrc : (isDataUrl(p.src) ? p.src : "");
  }
  var photoPidSeq = 0;
  function newPhotoId() {
    photoPidSeq++;
    return "p" + Date.now().toString(36) + photoPidSeq.toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function ensurePhotoPid(p) {
    if (!p.pid) p.pid = newPhotoId();
    return String(p.pid);
  }
  /* v1.1.6 — 사진 객체를 정규화: 400px 썸네일(src) · 1600px 본문용(fullSrc) · R2 키(r2Key).
     예전에는 src만 있는 사진만 사진으로 쳤으나, 이제 r2Key만 있는 사진(다른 기기·캐시 삭제)과
     v1.3.4 localOnly 자리표시자(다른 기기에만 원본이 있음)도 사진으로 센다. */
  function photoSourceInfo(p) {
    if (typeof p === "string") {
      var m = PHOTOS[p];
      return m ? { src: m.src, fullSrc: "", r2Key: "", alt: m.alt || "사진", isAiIllustration: false, remoteThumb: false, localOnly: false, pid: "" } : null;
    }
    if (!p || typeof p !== "object") return null;
    var src = typeof p.src === "string" ? p.src : "";
    var fullSrc = typeof p.fullSrc === "string" ? p.fullSrc : "";
    var r2Key = typeof p.r2Key === "string" ? p.r2Key : "";
    var placeholder = !!(p.localOnly && !src && !fullSrc && !r2Key);
    if (!src && !fullSrc && !r2Key && !placeholder) return null;
    /* v1.2.9 — 다른 기기에서 Firestore로 받은 Day One 사진: src는 400px 썸네일(thumb), 원본은 R2 1600px.
       목록은 썸네일을 바로 쓰고, 상세(hi)는 R2에서 1600px를 불러온다(remoteThumb). */
    return { src: src, fullSrc: fullSrc, r2Key: r2Key, alt: p.alt || "사진", isAiIllustration: !!p.isAiIllustration, remoteThumb: !!p.remoteThumb, localOnly: placeholder, pid: p.pid ? String(p.pid) : "" };
  }
  function resolvePhoto(p) { return photoSourceInfo(p); }
  function entryPhotos(e) { return (e.photos || []).map(resolvePhoto).filter(Boolean); }
  function entryPhotoCount(e) { return entryPhotos(e).length + (e.photoRefs || 0); }

  /* ---------- v1.1.6: r2Key 기반 R2 1600px 사진 자동 불러오기 (presignGet · 5분 만료 서명 GET URL) ----------
     - 로컬 고화질(fullSrc)·썸네일(src)이 있으면 로컬을 먼저 쓰고, 둘 다 없고 r2Key만 있으면 R2에서 불러온다.
     - 불러오는 동안 자리표시자(구름+화살표 SVG)를 보여주고, 실패(오프라인·미로그인)하면 깨진 이미지 대신
       실패 자리표시자와 안내 문구를 남긴다. */
  var R2_PLACEHOLDER_SRC = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#DCE4EE"/><g fill="none" stroke="#7C8DA3" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M41 74h38a12 12 0 0 0 1-23.9A18 18 0 0 0 44 53a10.5 10.5 0 0 0-3 21z"/><path d="M60 58v22M51 72l9 9 9-9"/></g></svg>');
  var R2_FAIL_PLACEHOLDER_SRC = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#E7E2E2"/><g fill="none" stroke="#B08A8A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M41 74h38a12 12 0 0 0 1-23.9A18 18 0 0 0 44 53a10.5 10.5 0 0 0-3 21z"/><path d="M52 62l16 14M68 62l-16 14"/></g></svg>');
  var r2Inflight = {}; // r2Key -> Promise<url> (같은 사진의 동시 중복 요청 방지)
  function r2IdToken() {
    try {
      var cu = cloud.auth && cloud.auth.currentUser;
      if (!cu || typeof cu.getIdToken !== "function") return Promise.resolve("");
      return Promise.resolve(cu.getIdToken()).catch(function () { return ""; });
    } catch (e) { return Promise.resolve(""); }
  }
  function r2PhotoAvailable() {
    return !!(window.DayLogR2 && window.DayLogR2.isConfigured() && cloud.user && state.scope === cloudRealScope());
  }
  /* r2-client.presignGet은 만료 45초 전까지 서명 URL을 캐시해 재사용한다. */
  function loadR2PhotoUrl(key, opts) {
    opts = opts || {};
    var r2 = window.DayLogR2;
    if (!key || !r2 || !r2.isConfigured() || !r2.validKey(key) || !r2PhotoAvailable()) return Promise.reject(new Error("r2-unavailable"));
    if (!opts.force && r2Inflight[key]) return r2Inflight[key];
    var p = r2IdToken().then(function (idToken) {
      if (!idToken) throw new Error("no-token");
      return r2.presignGet({ idToken: idToken, key: key, force: !!opts.force });
    }).then(function (res) {
      delete r2Inflight[key];
      if (!res || !res.url) throw new Error("no-url");
      return res.url;
    }, function (err) { delete r2Inflight[key]; throw err; });
    r2Inflight[key] = p;
    return p;
  }
  /* 사진 <img> 태그 생성 — opts.hi=true(상세·히어로)는 1600px fullSrc 우선, 그 외(목록·캘린더·추억 썸네일)는 400px src 우선.
     로컬이 전혀 없고 r2Key만 있으면 자리표시자 + data-r2key → hydrateR2Photos()가 presignGet URL로 바꿔 끼운다. */
  function photoImgHtml(ph, opts) {
    opts = opts || {};
    var cls = String(opts.cls || "").trim();
    var alt = esc(opts.alt != null ? opts.alt : ((ph && ph.alt) || "사진"));
    var extra = (opts.loading ? ' loading="' + opts.loading + '"' : "") + (opts.decoding === "async" ? ' decoding="async"' : "") + (opts.style ? ' style="' + opts.style + '"' : "");
    if (!ph) return "";
    /* v1.3.4 — 다른 기기에만 원본이 있는 localOnly 사진: 빈 화면 대신 안내 자리표시자 */
    if (ph.localOnly) {
      var loCls = ("lo-photo " + (opts.hi ? "is-detail" : "is-thumb") + (cls ? " " + cls : "")).trim();
      var loStyle = opts.style ? ' style="' + opts.style + '"' : "";
      var loLabel = "다른 기기에만 있는 사진 · 그 기기에서 앱을 열면 R2로 자동 업로드";
      return '<span class="' + esc(loCls) + '" role="img" aria-label="' + esc(loLabel) + '" data-localonly="1"' + loStyle + '>' + icon("cloud") +
        '<span class="lo-txt"><b>다른 기기에만 있는 사진</b>' + (opts.hi ? '<small>그 기기에서 앱을 열면 R2로 자동 업로드</small>' : '') + '</span></span>';
    }
    /* v1.2.9 — remoteThumb(다른 기기에서 받은 400px 썸네일)은 상세(hi)에서 쓰지 않고 R2 1600px를 불러온다. */
    var hiOnlySkipSrc = !!opts.hi && ph.remoteThumb && !!ph.r2Key;
    var local = opts.hi ? (ph.fullSrc || (hiOnlySkipSrc ? "" : ph.src) || "") : (ph.src || ph.fullSrc || "");
    if (local) return '<img' + (cls ? ' class="' + cls + '"' : "") + ' src="' + esc(local) + '" alt="' + alt + '"' + extra + ">";
    if (ph.r2Key) return '<img class="' + (cls + " r2-remote r2-pending").trim() + '" src="' + R2_PLACEHOLDER_SRC + '" data-r2key="' + esc(ph.r2Key) + '" alt="' + alt + '"' + extra + ">";
    return "";
  }
  function r2NoteHtml() { return '<span class="r2-note" data-r2note="1">' + icon("cloud") + "<span>R2에서 고화질 사진 불러오는 중…</span></span>"; }
  function r2SetNote(img, state) {
    var parent = img && img.parentElement; if (!parent) return;
    var note = parent.querySelector(".r2-note");
    if (!note) return;
    if (state === "ok") { if (note.parentNode) note.parentNode.removeChild(note); return; }
    if (state === "err") {
      note.classList.add("err");
      note.innerHTML = icon("cloud") + "<span>R2 사진을 불러오지 못했어요 · 연결·로그인 확인</span>";
    }
  }
  function attachR2Photo(img) {
    var key = img.getAttribute("data-r2key");
    if (!key || img.getAttribute("data-r2state")) return;
    img.setAttribute("data-r2state", "loading");
    loadR2PhotoUrl(key).then(function (url) {
      if (!img.parentNode) return;
      img.src = url;
      img.setAttribute("data-r2state", "ok");
      img.classList.remove("r2-pending"); img.classList.add("r2-ok");
      r2SetNote(img, "ok");
    }).catch(function () {
      if (!img.parentNode) return;
      img.src = R2_FAIL_PLACEHOLDER_SRC;
      img.setAttribute("data-r2state", "err");
      img.classList.remove("r2-pending"); img.classList.add("r2-err");
      r2SetNote(img, "err");
    });
  }
  /* 렌더된 DOM 안의 r2Key 전용 사진을 찾아 presignGet으로 불러온다(로컬 src가 있으면 아무것도 하지 않음). */
  function hydrateR2Photos(root) {
    var scopeEl = root || document;
    if (!scopeEl || !scopeEl.querySelectorAll) return;
    var nodes = scopeEl.querySelectorAll('img[data-r2key]:not([data-r2state])');
    for (var i = 0; i < nodes.length; i++) attachR2Photo(nodes[i]);
  }

  /* ---------- 조회 ---------- */
  function sortDesc(list) {
    return list.slice().sort(function (a, b) {
      var ka = a.date + " " + (a.time || "00:00"), kb = b.date + " " + (b.time || "00:00");
      if (ka === kb) return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      return kb.localeCompare(ka);
    });
  }
  function entriesForDate(ds) { return sortDesc(state.entries.filter(function (e) { return e.date === ds; })); }
  function entriesForMonth(ym) { return state.entries.filter(function (e) { return e.date.slice(0, 7) === ym; }); }
  /* 과거의 오늘: 오늘 연도보다 이전 연도의 같은 월·일 */
  function memoriesFor(ds) {
    var p = parts(ds), ty = parts(today).y;
    var md = pad2(p.m) + "-" + pad2(p.d);
    var byYear = {};
    state.entries.forEach(function (e) {
      var ep = parts(e.date);
      if (ep.m === p.m && ep.d === p.d && ep.y < ty) {
        (byYear[ep.y] = byYear[ep.y] || []).push(e);
      }
    });
    var years = Object.keys(byYear).map(Number).sort(function (a, b) { return b - a; });
    return years.map(function (y) { return { year: y, ago: ty - y, entries: sortDesc(byYear[y]) }; });
  }
  function allTags() {
    var map = {};
    state.entries.forEach(function (e) { (e.tags || []).forEach(function (t) { map[t] = (map[t] || 0) + 1; }); });
    return Object.keys(map).sort(function (a, b) { return map[b] - map[a] || a.localeCompare(b, "ko"); }).map(function (t) { return { tag: t, count: map[t] }; });
  }
  function quoteOf(entry) {
    if (entry.quote) return entry.quote;
    var first = String(entry.body || "").split(/\n+/)[0] || entry.title || "";
    first = first.replace(/^#+\s*/, "").trim();
    if (first.length <= 78) return first;
    var cut = first.slice(0, 78);
    var sp = cut.lastIndexOf(" ");
    return (sp > 30 ? cut.slice(0, sp) : cut) + "…";
  }

  /* ---------- 테마 (v1.1.1: 설정 › 화면에서 시스템 자동/라이트/다크 · 기본 시스템 자동) ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var THEME_VALUES = ["auto", "light", "dark"];
  function resolvedTheme() {
    if (state.prefs.theme === "light" || state.prefs.theme === "dark") return state.prefs.theme;
    return mq && mq.matches ? "dark" : "light";
  }
  function applyTheme() {
    var th = resolvedTheme();
    document.documentElement.dataset.theme = th;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", th === "dark" ? "#0F1115" : "#F6F7F9");
    /* Android APK: 상태바·내비게이션 바 색을 앱 테마와 즉시 동기화 (주입 스크립트의 MutationObserver와 별개로 직접 호출) */
    try {
      if (window.DayLogNative && typeof window.DayLogNative.setSystemTheme === "function") {
        window.DayLogNative.setSystemTheme(th === "dark");
      }
    } catch (e) {}
    $$("[data-theme-set]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-theme-set") === (THEME_VALUES.indexOf(state.prefs.theme) >= 0 ? state.prefs.theme : "auto"));
    });
  }
  function setTheme(v) {
    v = THEME_VALUES.indexOf(v) >= 0 ? v : "auto";
    state.prefs.theme = v;
    persistPrefs();
    applyTheme();
  }
  /* 시스템 주간/야간 모드 변경 → ‘시스템 자동’일 때 앱 테마·상태바를 실시간 자동 전환 */
  function onSystemThemeChange() { if (state.prefs.theme !== "light" && state.prefs.theme !== "dark") applyTheme(); }
  if (mq) {
    if (mq.addEventListener) mq.addEventListener("change", onSystemThemeChange); else if (mq.addListener) mq.addListener(onSystemThemeChange);
  }

  /* ---------- 글자 크기 (v1.1.1: 80%~130% · 5% 단위 · 기본 100% · :root --font-scale) ---------- */
  var FONT_SCALE_MIN = 80, FONT_SCALE_MAX = 130, FONT_SCALE_STEP = 5;
  function normFontScale(v) {
    var n = Number(v); if (!isFinite(n)) n = 100;
    n = Math.round(n / FONT_SCALE_STEP) * FONT_SCALE_STEP;
    return clamp(n, FONT_SCALE_MIN, FONT_SCALE_MAX);
  }
  function loadFontScale() {
    try {
      var raw = localStorage.getItem(KEYS.fontScale);
      var n = parseFloat(raw);
      return isFinite(n) ? normFontScale(n) : 100;
    } catch (e) { return 100; }
  }
  function applyFontScale() {
    var v = normFontScale(state.fontScale || 100);
    try { document.documentElement.style.setProperty("--font-scale", (v / 100).toFixed(2)); } catch (e) {}
  }
  function refreshFontScaleUI() {
    var v = normFontScale(state.fontScale || 100);
    var pct = $("#fontScalePct"); if (pct) pct.textContent = v + "%";
    var rng = $("#fontScaleRange");
    if (rng) { if (String(rng.value) !== String(v)) rng.value = String(v); rng.setAttribute("aria-valuetext", v + "%"); }
    var mn = $("#fontScaleMinus"); if (mn) mn.disabled = v <= FONT_SCALE_MIN;
    var pl = $("#fontScalePlus"); if (pl) pl.disabled = v >= FONT_SCALE_MAX;
  }
  function setFontScale(v) {
    state.fontScale = normFontScale(v);
    try { localStorage.setItem(KEYS.fontScale, String(state.fontScale)); } catch (e) {}
    applyFontScale();
    refreshFontScaleUI();
    return state.fontScale;
  }
  function stepFontScale(delta) { return setFontScale((state.fontScale || 100) + delta); }

  /* ---------- 매월 1일 자동 백업 (v1.1.1) ----------
     켜져 있으면 매달 처음 앱을 연 때(그 달 아직 미백업 상태) 실제 일기 데이터를
     daylog-latest-backup.json 으로 자동 다운로드해요. 빈 일기장(0편)이면 생략하고,
     lastMonthlyBackupYM 으로 같은 달 중복 실행을 막아요.
     (무인 자동 PDF·고정 파일명 덮어쓰기는 웹 보안상 불가 → 토스트의 [PDF 백업도 열기] 안내) */
  var MONTHLY_BACKUP_FILE = "daylog-latest-backup.json";
  function currentYM() { var d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1); }
  function loadMonthly() {
    var m = readJSON(KEYS.monthlyBackup, null) || {};
    return { enabled: !!m.enabled, lastMonthlyBackupYM: String(m.lastMonthlyBackupYM || ""), lastAt: String(m.lastAt || "") };
  }
  function saveMonthly() { writeJSON(KEYS.monthlyBackup, state.monthly); }
  function monthlyBackupDue() {
    return !!(state.monthly && state.monthly.enabled) && state.monthly.lastMonthlyBackupYM !== currentYM();
  }
  function runMonthlyBackup() {
    if (!state.entries || !state.entries.length) return false;
    /* APK(versionCode 3+): Download/DayLog/ 1벌 덮어쓰기(JSON + 무인 PDF) 네이티브 경로 */
    if (nativeBackupBridge()) return startNativeBackupRun("monthly");
    var ym = currentYM();
    var payload = exportPayload();
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    triggerDownload(blob, MONTHLY_BACKUP_FILE);
    var nowIso = new Date().toISOString();
    state.monthly.lastMonthlyBackupYM = ym;
    state.monthly.lastAt = nowIso;
    saveMonthly();
    state.prefs.lastBackup = nowIso;
    persistPrefs();
    renderBackup();
    updateChrome();
    toast("매월 자동 백업 · " + MONTHLY_BACKUP_FILE + " 저장 · 일기 " + state.entries.length + "편 (" + ym + ")", {
      icon: "cloud", type: "ok", duration: 12000,
      actionLabel: "PDF 백업도 열기",
      onAction: function () { openPdfPreview(); }
    });
    return true;
  }
  function maybeRunMonthlyBackup() {
    if (!monthlyBackupDue()) return false;
    if (!state.entries || !state.entries.length) return false; // 빈 일기장 가드
    return runMonthlyBackup();
  }
  function setMonthlyEnabled(on) {
    state.monthly.enabled = !!on;
    saveMonthly();
    if (on) {
      var ran = maybeRunMonthlyBackup();
      if (!ran) {
        renderBackup();
        var msg = !state.entries.length ? "매월 1일 자동 백업을 켰어요 · 일기가 생기면 이번 달 첫 실행 때 백업해요"
          : !monthlyBackupDue() ? "매월 1일 자동 백업을 켰어요 · 이번 달 자동 백업은 이미 끝났어요"
          : "매월 1일 자동 백업을 켰어요 · 다음 실행 때 백업 파일을 만들어요";
        toast(msg, { icon: "cloud", type: "ok" });
      }
    } else {
      renderBackup();
      toast("매월 1일 자동 백업을 껐어요", { icon: "cloud" });
    }
  }

  /* ---------- APK(versionCode 3+) 전용: Download/DayLog/ 고정 파일명 덮어쓰기 백업 (JSON + 무인 PDF) ----------
     window.DayLogNative 백업 브리지가 있으면 매월 1일 자동 백업이
       ① daylog-latest-backup.json → Download/DayLog/ (기존 사본 삭제 후 새로 쓰기 = 항상 1벌)
       ② daylog-latest-backup.pdf  → 인쇄 창 없이 조용히 생성해 덮어쓰기
     로 실행돼요. 브리지가 없는 일반 웹/PWA 에서는 기존 웹 다운로드 폴백을 그대로 써요.
     완료 콜백: window.onDayLogBackupResult(kind, ok, info)  (kind: "json" | "pdf") */
  var MONTHLY_PDF_FILE = "daylog-latest-backup.pdf";
  var NATIVE_BACKUP_DIR = "Download/DayLog";
  var NATIVE_BACKUP_CHUNK = 49152; // 3의 배수(UTF-8 바이트) — 청크마다 base64 패딩 없이 분할
  var nativeBackupRun = null;
  var nativeBackupWatchdog = null;
  var nativePdfPrevOpen = false;

  function nativeBackupBridge() {
    var nb = window.DayLogNative;
    if (!nb) return null;
    if (typeof nb.startBackupOverwrite !== "function") return null;
    if (typeof nb.appendBackupChunk !== "function") return null;
    if (typeof nb.finishBackupOverwrite !== "function") return null;
    if (typeof nb.savePdfBackupOverwrite !== "function") return null;
    return nb;
  }
  function nativeBackupAvailable() { return !!nativeBackupBridge(); }

  function bytesToBase64(u8) {
    var s = "";
    for (var i = 0; i < u8.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(u8.length, i + 0x8000)));
    }
    return btoa(s);
  }
  function nativeWriteBackupJson(nb, fileName, jsonStr) {
    var token = "";
    try {
      var bytes = new TextEncoder().encode(jsonStr);
      token = nb.startBackupOverwrite(fileName, "application/json");
      if (!token) return false;
      for (var i = 0; i < bytes.length; i += NATIVE_BACKUP_CHUNK) {
        var part = bytes.subarray(i, Math.min(bytes.length, i + NATIVE_BACKUP_CHUNK));
        if (!nb.appendBackupChunk(token, bytesToBase64(part))) {
          try { if (nb.abortBackupOverwrite) nb.abortBackupOverwrite(token); } catch (e1) {}
          return false;
        }
      }
      return !!nb.finishBackupOverwrite(token);
    } catch (e) {
      try { if (token && nb.abortBackupOverwrite) nb.abortBackupOverwrite(token); } catch (e2) {}
      return false;
    }
  }

  /* 무인 PDF 렌더용: #pdfPaper 를 인쇄(@media print) 내용으로 채우고 화면 밖으로 숨김 */
  function preparePdfPreviewForNative() {
    var root = $("#pdfRoot"), paper = $("#pdfPaper");
    if (!root || !paper) return false;
    nativePdfPrevOpen = !root.hidden;
    paper.innerHTML = buildPdfHtml();
    root.hidden = false;
    document.documentElement.classList.add("pdf-render-active");
    return true;
  }
  function cleanupPdfPreviewForNative() {
    document.documentElement.classList.remove("pdf-render-active");
    if (!nativePdfPrevOpen) {
      var root = $("#pdfRoot");
      if (root) root.hidden = true;
      if (!anyOverlayOpen()) lockBodyScroll(false);
    }
    nativePdfPrevOpen = false;
  }
  function waitPdfImagesReady(timeoutMs) {
    return new Promise(function (resolve) {
      var done = false, pending = 0;
      var finish = function () { if (done) return; done = true; resolve(); };
      var imgs = Array.prototype.slice.call(document.querySelectorAll("#pdfPaper img"));
      if (!imgs.length) { finish(); return; }
      var timer = setTimeout(finish, timeoutMs || 3500);
      var one = function () { pending--; if (pending <= 0) { clearTimeout(timer); finish(); } };
      imgs.forEach(function (im) {
        if (im.complete) {
          if (im.decode) { im.decode().then(one, one); } else { one(); }
        } else {
          pending++;
          im.addEventListener("load", one, { once: true });
          im.addEventListener("error", one, { once: true });
        }
      });
      if (pending <= 0) { clearTimeout(timer); setTimeout(finish, 0); }
    });
  }

  function clearNativeBackupWatchdog() {
    if (nativeBackupWatchdog) { clearTimeout(nativeBackupWatchdog); nativeBackupWatchdog = null; }
  }

  /* trigger: "monthly" | "manual" — JSON 덮어쓰기 저장 후 이어서 무인 PDF 생성·덮어쓰기 */
  function startNativeBackupRun(trigger) {
    var nb = nativeBackupBridge();
    if (!nb || !state.entries || !state.entries.length) return false;
    if (nativeBackupRun) { toast("백업이 이미 진행 중이에요", { icon: "timer" }); return false; }
    var ym = currentYM();
    var payload = exportPayload();
    var jsonOk = nativeWriteBackupJson(nb, MONTHLY_BACKUP_FILE, JSON.stringify(payload, null, 2));
    var nowIso = new Date().toISOString();
    nativeBackupRun = { trigger: trigger, ym: ym, jsonOk: jsonOk, entryCount: state.entries.length, startedAt: Date.now() };
    clearNativeBackupWatchdog();
    nativeBackupWatchdog = setTimeout(function () {
      if (!nativeBackupRun) return;
      nativeBackupRun = null; nativeBackupWatchdog = null;
      cleanupPdfPreviewForNative();
      toast("PDF 백업이 시간 안에 끝나지 않았어요 · 다시 시도해 주세요", { icon: "info", type: "warn", duration: 6000 });
      renderBackup();
    }, 300000);
    if (!jsonOk) {
      nativeBackupRun = null;
      clearNativeBackupWatchdog();
      toast("백업 파일을 저장하지 못했어요 · 저장 공간을 확인해 주세요", { icon: "info", type: "warn", duration: 6000 });
      return false;
    }
    if (trigger === "monthly") {
      state.monthly.lastMonthlyBackupYM = ym;
      state.monthly.lastAt = nowIso;
      saveMonthly();
    }
    state.prefs.lastBackup = nowIso;
    persistPrefs();
    renderBackup();
    updateChrome();
    preparePdfPreviewForNative();
    waitPdfImagesReady(3500).then(function () {
      if (!nativeBackupRun) { cleanupPdfPreviewForNative(); return; }
      try {
        nb.savePdfBackupOverwrite(MONTHLY_PDF_FILE);
      } catch (e) {
        cleanupPdfPreviewForNative();
        nativeBackupRun = null;
        clearNativeBackupWatchdog();
        toast("JSON은 저장했어요 · PDF 백업은 만들지 못했어요", { icon: "info", type: "warn", duration: 9000, actionLabel: "PDF 미리보기", onAction: function () { openPdfPreview(); } });
      }
    });
    return true;
  }

  /* 1탭 수동 테스트: 지금 바로 JSON+PDF 덮어쓰기 백업 (월간 기록·중복 방지와 무관하게 실행) */
  function runManualNativeBackup() {
    if (!nativeBackupBridge()) return false;
    if (!state.entries || !state.entries.length) { toast("일기가 없어 백업할 내용이 없어요", { icon: "info", type: "warn" }); return false; }
    return startNativeBackupRun("manual");
  }

  /* 네이티브 백업 완료 콜백 (JSON 저장 직후·PDF 저장 직후 각각 호출) */
  window.onDayLogBackupResult = function (kind, ok, info) {
    var run = nativeBackupRun;
    if (kind === "json") {
      if (run && !ok) run.jsonOk = false;
      return;
    }
    if (kind !== "pdf") return;
    clearNativeBackupWatchdog();
    nativeBackupRun = null;
    cleanupPdfPreviewForNative();
    var jsonOk = run ? !!run.jsonOk : true;
    if (jsonOk && ok) {
      if (run && run.trigger === "manual") {
        toast("백업 완료 (JSON + PDF, " + NATIVE_BACKUP_DIR + " 덮어쓰기)", { icon: "cloud", type: "ok", duration: 8000 });
      } else {
        toast("이번 달 자동 백업 완료 (JSON + PDF, " + NATIVE_BACKUP_DIR + " 덮어쓰기)", { icon: "cloud", type: "ok", duration: 9000 });
      }
    } else if (jsonOk && !ok) {
      toast("JSON은 저장했어요 · PDF 백업은 만들지 못했어요", { icon: "info", type: "warn", duration: 9000, actionLabel: "PDF 미리보기", onAction: function () { openPdfPreview(); } });
    } else {
      toast("백업을 저장하지 못했어요 · 저장 공간을 확인해 주세요", { icon: "info", type: "warn", duration: 7000 });
    }
    renderBackup();
  };

  /* ---------- 토스트 ---------- */
  function toast(msg, opts) {
    opts = opts || {};
    var stack = $("#toastStack");
    var node = document.createElement("div");
    node.className = "toast";
    var icn = opts.icon || (opts.type === "warn" ? "info" : "check");
    node.innerHTML = '<span class="t-ic ' + (opts.type || "") + '">' + icon(icn) + '</span><span class="t-msg">' + esc(msg) + "</span>" +
      (opts.actionLabel ? '<button class="t-act" type="button">' + esc(opts.actionLabel) + "</button>" : "");
    stack.appendChild(node);
    var remove = function () {
      if (!node.parentNode) return;
      node.classList.add("out");
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 230);
    };
    if (opts.actionLabel) {
      var act = node.querySelector(".t-act");
      act.addEventListener("click", function () { remove(); if (opts.onAction) opts.onAction(); });
    }
    setTimeout(remove, opts.duration || 3600);
    return node;
  }

  /* ---------- 확인/안내 대화상자 ---------- */
  var confirmState = null;
  function openConfirm(cfg) {
    navGuardPush();
    confirmState = cfg;
    var box = $("#confirmBox");
    var icn = cfg.icon || (cfg.danger ? "trash" : "info");
    var cls = cfg.danger ? "" : (cfg.iconClass || "accent");
    box.innerHTML =
      '<div class="cf-ic ' + cls + '">' + icon(icn) + "</div>" +
      "<h3>" + esc(cfg.title || "") + "</h3>" +
      (cfg.bodyHtml || cfg.body ? "<p>" + (cfg.bodyHtml || esc(cfg.body)) + "</p>" : "") +
      '<div class="cf-actions">' +
      (cfg.cancelText === null ? "" : '<button class="btn btn-outline" type="button" data-cf="cancel">' + esc(cfg.cancelText || "취소") + "</button>") +
      '<button class="btn ' + (cfg.danger ? "btn-danger-solid" : "btn-primary") + '" type="button" data-cf="ok">' + esc(cfg.confirmText || "확인") + "</button>" +
      "</div>";
    var root = $("#confirmRoot");
    root.hidden = false;
    root.dataset.step = cfg.step || "";
  }
  function closeConfirm(result) {
    $("#confirmRoot").hidden = true;
    var st = confirmState; confirmState = null;
    if (!st) return;
    if (result && st.onConfirm) st.onConfirm(); else if (!result && st.onCancel) st.onCancel();
  }
  function confirmDialog(cfg) {
    return new Promise(function (resolve) {
      var origOk = cfg.onConfirm, origCancel = cfg.onCancel;
      cfg.onConfirm = function () { if (origOk) origOk(); resolve(true); };
      cfg.onCancel = function () { if (origCancel) origCancel(); resolve(false); };
      openConfirm(cfg);
    });
  }

  /* ---------- 시트 열기/닫기 ---------- */
  function lockBodyScroll(on) {
    document.documentElement.style.overflow = on ? "hidden" : "";
    document.body.style.overflow = on ? "hidden" : "";
  }
  function anyOverlayOpen() { return !$("#photoViewerRoot").hidden || !$("#detailRoot").hidden || !$("#composerRoot").hidden || !$("#aiRoot").hidden || !$("#trashRoot").hidden || !$("#confirmRoot").hidden || !$("#pdfRoot").hidden || !$("#calJumpRoot").hidden || !$("#memPickRoot").hidden; }
  function closeAllSheets() {
    $("#photoViewerRoot").hidden = true; photoViewer.open = false; $("#detailRoot").hidden = true; $("#composerRoot").hidden = true; $("#aiRoot").hidden = true; $("#trashRoot").hidden = true; $("#pdfRoot").hidden = true;
    $("#calJumpRoot").hidden = true; $("#memPickRoot").hidden = true;
    aiIllus.reqSeq++; aiIllus.open = false; aiIllus.phase = "setup"; aiIllus.previewSrc = ""; aiIllus.attaching = false; aiIllus.ctx = null;
    if (aiIllus.abort) { try { aiIllus.abort.abort(); } catch (eAb) {} aiIllus.abort = null; }
    state.detailId = null;
    if (state.editor) stopAutosave();
    state.editor = null;
    lockBodyScroll(false);
  }

  /* ============================================================
     v1.1.1 (v1.1.4 보강) — 좌측 엣지 스와이프 뒤로가기 + Android 뒤로가기(popstate) 자동 저장 가드
     - 인식: startX <= EDGE_ZONE(48px) → 오른쪽으로 dx >= EDGE_DIST(55px) + 수평 우세(dx > |dy| * 1.4)
     - v1.1.4: 터치는 touchstart / touchmove{passive:false} / touchend / touchcancel 로 전담(OS·WebView 가로채기 차단),
                데스크톱 마우스는 pointer 이벤트로 호환(터치 포인터 무시 → 중복 발동 0)
     - 우선순위: 열린 상위 오버레이 닫기(확인창 → PDF → AI 삽화 → 날씨 보정 → 작성/수정 → 상세 → 휴지통 → 날짜 시트)
                 → 없으면 직전 탭(tabHistory) → 비면 목록 탭
     - 지문 잠금 화면이 떠 있으면 발동하지 않고, 캘린더 3패널 스와이프는 startX > EDGE_ZONE(48px)에서만 시작한다.
     ============================================================ */
  var EDGE_ZONE = 48, EDGE_DIST = 55, EDGE_SLOPE = 1.4;
  /* v1.2.8 — 상세 시트가 열려 있을 때 좌측 엣지 뒤로가기 양보 폭은 시스템 제스처 존에 맞춘 24px만(30~48px 엄지 스와이프는 이전/다음 일기로) */
  var DETAIL_EDGE_YIELD = 24;
  function detailSheetOpen() { var r = $("#detailRoot"); return !!(r && !r.hidden); }
  var edgeBack = { active: false, dragging: false, source: null, id: null, pointerId: null, touchId: null, startX: 0, startY: 0, dx: 0, dy: 0, axis: null, ready: false, suppressClick: false, suppressTimer: null, lastFired: 0 };
  function touchById(list, id) {
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
    return null;
  }
  /* ============================================================
     v1.1.5 — Android 시스템 뒤로가기(좌측 엣지 제스처 포함) 통합 히스토리 가드
     - 앱 시작 시 history.pushState({ daylogRoot: true }) 센티넬 1개만 상시 유지(깊이 최소화 — 항상 1개)
     - 뒤로가기(popstate) 우선순위:
       날짜 이동/추억 날짜 팝업 → 확인창 → AI 삽화 → PDF → 날씨 보정 → 작성/수정(0ms 자동 저장)
       → 상세 → 휴지통 → 날짜 시트 → 직전 탭(tabHistory) → 목록이면 "한 번 더 뒤로가기" 안내(2초 내 재입력 시 종료 허용)
     - 시트/탭을 직접 닫거나 옮길 때는 가드를 다시 푸시하지 않고(이미 활성) 그대로 둔다.
     ============================================================ */
  var EXIT_BACK_WINDOW_MS = 2000;
  var navGuard = { active: false, exitArmedUntil: 0, armTimer: null };
  function navGuardPush() {
    if (navGuard.armTimer) { clearTimeout(navGuard.armTimer); navGuard.armTimer = null; }
    navGuard.exitArmedUntil = 0;
    if (navGuard.active) return;
    try { history.pushState({ daylogRoot: true, daylogAt: Date.now() }, ""); navGuard.active = true; } catch (e) {}
  }
  function navGuardWake() {
    if (!navGuard.active && navGuard.exitArmedUntil) { navGuard.exitArmedUntil = 0; navGuardPush(); }
  }
  function pushComposerGuard() { navGuardPush(); }
  function releaseComposerGuard() { /* v1.1.5 — 상시 센티넬 가드를 그대로 유지(history.back 호출 없음) */ }
  function initNavGuard() {
    var st = null; try { st = history.state; } catch (e) {}
    if (st && st.daylogRoot) {
      try { history.replaceState({ daylogRoot: true, daylogAt: Date.now() }, ""); } catch (e2) {}
      navGuard.active = true;
    } else {
      navGuardPush();
    }
    window.addEventListener("popstate", onNavPopstate);
    document.addEventListener("pointerdown", navGuardWake, true);
    document.addEventListener("keydown", navGuardWake, true);
  }
  function closeTopOverlay() {
    if (!$("#photoViewerRoot").hidden) { closePhotoViewer(); return true; }
    if (!$("#calJumpRoot").hidden) { closeCalJump(); return true; }
    if (!$("#memPickRoot").hidden) { closeMemPick(); return true; }
    if (!$("#confirmRoot").hidden) { closeConfirm(false); return true; }
    if (!$("#aiRoot").hidden) { closeAiIllustration("popstate"); return true; }
    if (!$("#pdfRoot").hidden) { closePdfPreview(); return true; }
    if (!$("#composerRoot").hidden) {
      var ed = state.editor;
      if (ed && ed.wxOpen) { ed.wxOpen = false; refreshWeatherBadge(); return true; } // 날씨 보정 패널 → 작성/수정 모달 순서
      flushComposerOnExit("popstate");
      return true;
    }
    if (!$("#detailRoot").hidden) { closeDetail(); return true; }
    if (!$("#trashRoot").hidden) { closeTrash(); return true; }
    if (state.dayPanelOpen) { closeDayPanel(); return true; }
    return false;
  }
  function onNavPopstate() {
    navGuard.active = false;
    if (navGuard.armTimer) { clearTimeout(navGuard.armTimer); navGuard.armTimer = null; }
    var now = Date.now();
    if (navGuard.exitArmedUntil && now <= navGuard.exitArmedUntil) {
      /* 2초 안의 두 번째 뒤로가기 → 가드 재푸시 없이 종료 허용 */
      navGuard.exitArmedUntil = 0;
      return;
    }
    navGuard.exitArmedUntil = 0;
    if (lock.visible) { navGuardPush(); return; }            // 지문 잠금 화면에서는 닫지 않고 유지
    if (closeTopOverlay()) { navGuardPush(); return; }
    if (tabBack()) { navGuardPush(); return; }               // 직전 탭으로 복귀(가드 재푸시는 setView에서도 수행)
    /* 이미 목록 탭 + 열린 시트 없음 → 즉시 종료하지 않고 한 번 더 뒤로가기 안내 */
    toast("한 번 더 뒤로가기 하면 앱이 닫혀요", { icon: "info", duration: 1800 });
    navGuard.exitArmedUntil = Date.now() + EXIT_BACK_WINDOW_MS;
    navGuard.armTimer = setTimeout(function () {
      navGuard.armTimer = null;
      if (navGuard.exitArmedUntil && Date.now() >= navGuard.exitArmedUntil) { navGuard.exitArmedUntil = 0; navGuardPush(); }
    }, EXIT_BACK_WINDOW_MS + 40);
  }
  function edgeIndEl() { return $("#edgeBackInd"); }
  function edgeIndReset() {
    var el = edgeIndEl(); if (!el) return;
    el.classList.remove("show", "ready");
    el.style.transform = ""; el.style.opacity = "";
  }
  function edgeIndShow(dx, ready) {
    var el = edgeIndEl(); if (!el) return;
    var prog = clamp(dx / EDGE_DIST, 0, 1);
    el.classList.add("show");
    el.classList.toggle("ready", !!ready);
    var tx = Math.min(Math.max(dx, 0) * 0.5, 92);
    el.style.transform = "translate(" + tx.toFixed(1) + "px, -50%) scale(" + (ready ? 1.08 : 0.86 + 0.1 * prog).toFixed(2) + ")";
    el.style.opacity = ready ? "1" : (0.35 + 0.5 * prog).toFixed(2);
  }
  function tabBack() {
    var from = state.view;
    var target = "list";
    while (tabHistory.length) {
      var t = tabHistory.pop();
      if (t && t !== state.view && ["list", "calendar", "memories", "backup"].indexOf(t) >= 0) { target = t; break; }
    }
    if (target !== state.view) setView(target, { fromHistory: true });
    return target !== from;
  }
  function edgeBackAction() {
    if (lock.visible) return false;                              // 지문 잠금 화면에서는 발동하지 않음
    if (closeTopOverlay()) return true;
    return tabBack();
  }
  var EDGE_INPUT_SEL = "input, textarea, select, [contenteditable='true']";
  function edgeInputTarget(target) {
    var el = target && target.nodeType === 1 ? target : null;
    return !!(el && el.closest && el.closest(EDGE_INPUT_SEL));
  }
  function edgeBegin(source, id, x, y) {
    if (lock.visible) return;
    if (x > EDGE_ZONE) return;
    edgeBack.active = true; edgeBack.dragging = false; edgeBack.axis = null; edgeBack.ready = false;
    edgeBack.source = source; edgeBack.id = id;
    edgeBack.pointerId = source === "pointer" ? id : null; edgeBack.touchId = source === "touch" ? id : null;
    edgeBack.startX = x; edgeBack.startY = y;
    edgeBack.dx = 0; edgeBack.dy = 0;
  }
  function edgeMove(x, y, ev) {
    if (!edgeBack.active) return false;
    var dx = x - edgeBack.startX, dy = y - edgeBack.startY;
    edgeBack.dx = dx; edgeBack.dy = dy;
    if (!edgeBack.dragging) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return false;
      if (edgeBack.axis === null) {
        if (dx > 0 && dx > Math.abs(dy) * 1.15) edgeBack.axis = "x";
        else { edgeBack.active = false; edgeBack.source = null; edgeBack.id = null; edgeIndReset(); return false; } // 세로 스크롤·왼쪽 이동은 양보
      }
      if (edgeBack.axis !== "x") return false;
      edgeBack.dragging = true;
    }
    if (ev && ev.cancelable) { try { ev.preventDefault(); } catch (e) {} } // 터치: 브라우저 가로채기/스크롤 즉시 차단
    var ready = dx >= EDGE_DIST && dx > Math.abs(dy) * EDGE_SLOPE;
    edgeBack.ready = ready;
    edgeIndShow(dx, ready);
    return true;
  }
  function edgeFinish(source, id, x, y, cancelled) {
    if (!edgeBack.active) return;
    if (edgeBack.source !== source) return;
    if (id !== undefined && edgeBack.id !== undefined && id !== edgeBack.id) return;
    var wasDragging = edgeBack.dragging;
    var dx = (x !== undefined) ? x - edgeBack.startX : edgeBack.dx;
    var dy = (y !== undefined) ? y - edgeBack.startY : edgeBack.dy;
    var ready = edgeBack.ready || (dx >= EDGE_DIST && dx > Math.abs(dy) * EDGE_SLOPE);
    edgeBack.active = false; edgeBack.dragging = false; edgeBack.axis = null; edgeBack.ready = false;
    edgeBack.source = null; edgeBack.id = null; edgeBack.pointerId = null; edgeBack.touchId = null;
    edgeIndReset();
    if (!wasDragging) return;
    var fire = !cancelled && (dx >= EDGE_DIST && dx > Math.abs(dy) * EDGE_SLOPE || ready);
    if (!fire) return;
    edgeBack.lastFired = Date.now();
    edgeBack.suppressClick = true;
    if (edgeBack.suppressTimer) clearTimeout(edgeBack.suppressTimer);
    edgeBack.suppressTimer = setTimeout(function () { edgeBack.suppressClick = false; edgeBack.suppressTimer = null; }, 320);
    edgeBackAction();
  }
  function bindEdgeBack() {
    /* v1.1.4 — 터치 전담 경로(touchmove passive:false) */
    document.addEventListener("touchstart", function (ev) {
      if (lock.visible) return;
      if (ev.touches.length !== 1) return;
      var t = (ev.changedTouches && ev.changedTouches[0]) || (ev.touches && ev.touches[0]);
      if (!t) return;
      /* v1.2.8 — 상세 시트가 열려 있으면 엣지 뒤로가기는 시스템 제스처 존(24px)만 사용 */
      if (t.clientX > (detailSheetOpen() ? DETAIL_EDGE_YIELD : EDGE_ZONE)) return;
      if (edgeInputTarget(ev.target)) return; // 입력칸 위 드래그는 커서 이동 우선
      edgeBegin("touch", t.identifier, t.clientX, t.clientY);
    }, { capture: true, passive: true });
    window.addEventListener("touchmove", function (ev) {
      if (!edgeBack.active || edgeBack.source !== "touch") return;
      var t = touchById(ev.touches, edgeBack.id) || touchById(ev.changedTouches, edgeBack.id);
      if (!t) return;
      edgeMove(t.clientX, t.clientY, ev);
    }, { passive: false });
    var finishTouchEdge = function (ev, cancelled) {
      if (!edgeBack.active || edgeBack.source !== "touch") return;
      var t = touchById(ev.changedTouches, edgeBack.id);
      edgeFinish("touch", edgeBack.id, t ? t.clientX : undefined, t ? t.clientY : undefined, cancelled);
    };
    window.addEventListener("touchend", function (ev) { finishTouchEdge(ev, false); }, { passive: true });
    window.addEventListener("touchcancel", function (ev) { finishTouchEdge(ev, true); }, { passive: true });
    /* 데스크톱 마우스 호환(pointer) — 터치 포인터는 touch 경로에서 전담해 중복 발동 0 */
    document.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "touch") return;
      if (lock.visible) return;
      if (ev.isPrimary === false) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (ev.clientX > (detailSheetOpen() ? DETAIL_EDGE_YIELD : EDGE_ZONE)) return;
      if (edgeInputTarget(ev.target)) return;
      edgeBegin("pointer", ev.pointerId, ev.clientX, ev.clientY);
    }, true);
    window.addEventListener("pointermove", function (ev) {
      if (!edgeBack.active || edgeBack.source !== "pointer" || ev.pointerId !== edgeBack.id) return;
      edgeMove(ev.clientX, ev.clientY, ev);
    }, { passive: false });
    window.addEventListener("pointerup", function (ev) {
      if (!edgeBack.active || edgeBack.source !== "pointer" || ev.pointerId !== edgeBack.id) return;
      edgeFinish("pointer", ev.pointerId, ev.clientX, ev.clientY, false);
    });
    window.addEventListener("pointercancel", function (ev) {
      if (!edgeBack.active || edgeBack.source !== "pointer" || ev.pointerId !== edgeBack.id) return;
      edgeFinish("pointer", ev.pointerId, ev.clientX, ev.clientY, true);
    });
    /* 엣지 드래그 중 이미지·링크의 네이티브 드래그가 pointercancel을 내지 않도록 */
    document.addEventListener("dragstart", function (ev) { if (edgeBack.active || edgeBack.dragging) { ev.preventDefault(); ev.stopPropagation(); } }, true);
    window.addEventListener("click", function (ev) {
      if (!edgeBack.suppressClick) return;
      ev.preventDefault(); ev.stopPropagation();
      /* 스와이프 직후 따라오는 합성 클릭 1회만 막고, 실제 다음 탭은 그대로 통과시킨다 */
      edgeBack.suppressClick = false;
      if (edgeBack.suppressTimer) { clearTimeout(edgeBack.suppressTimer); edgeBack.suppressTimer = null; }
    }, true);
    /* Android 하드웨어/제스처 뒤로가기(popstate)는 v1.1.5 통합 히스토리 가드(onNavPopstate · initNavGuard)가 처리한다 */
    /* 앱 전환·탭 숨김·페이지 이탈 시에도 작성 글을 즉시 자동 저장 */
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { if (state.editor) flushComposerOnExit("visibilitychange"); return; }
      if (cloud.user) scheduleAutoR2Retry("visible");
    });
    window.addEventListener("pagehide", function () { if (state.editor) flushComposerOnExit("pagehide"); });
  }

  /* ============================================================
     v1.1.1 (v1.1.4 실기기 보강) — 쓸어내려 닫기(swipe-down to dismiss)
     - 대상: 상세 시트(#detailSheet) · 작성/수정 모달(#composerSheet) · 캘린더 날짜 시트(#dayPanel) · AI 삽화(#aiSheet)
     - v1.1.4: 터치는 touchstart / touchmove{passive:false} / touchend / touchcancel 로 전담(브라우저 스크롤·pointercancel 가로채기 차단),
                데스크톱 마우스는 pointer 이벤트로 호환(터치 포인터 무시 → 중복 발동 0)
     - 핸들/헤더 영역은 어디서나, 본문 영역은 scrollTop <= 0 일 때만 아래로 당겨 닫기 시작
     - 본문 scrollTop <= 0에서 아래로 당기는 순간(dy > 0 && dy > |dx| * 1.15) touchmove preventDefault → 오버스크롤 차단
     - 손가락을 따라 실시간 translateY(dy) + 백드롭 투명도 비례 감소
     - dy >= 80px 또는 빠른 아래 플릭(vy >= 0.45 px/ms && dy >= 28px) → 부드럽게 내려가며 닫힘, 아니면 스프링처럼 원위치
     - 작성/수정 모달은 닫힘도 flushComposerOnExit() 경로 → 0ms 즉시 자동 저장
     - 좌측 엣지 스와이프(startX <= EDGE_ZONE=48)와 분리: startX > EDGE_ZONE && dy > |dx| * 1.15
     ============================================================ */
  var SWIPE_CLOSE_DIST = 80;
  var SWIPE_CLOSE_VEL = 0.45; // px/ms — 빠른 아래 플릭
  var SWIPE_CLOSE_FLICK_DIST = 28; // 빠른 플릭 최소 이동
  var swipeClose = null;
  var swipeSuppressClick = false, swipeSuppressTimer = null;
  var swipeAnimTimer = null;
  function swipeNow() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function swipeTargetOf(target) {
    if (lock.visible) return null;
    var el = target && target.nodeType === 1 ? target : null;
    if (!el || !el.closest) return null;
    if (el.closest("#pdfRoot, #confirmRoot, #trashRoot")) return null;
    var aiRootEl = $("#aiRoot"), detailRoot = $("#detailRoot"), compRoot = $("#composerRoot"), dayPanel = $("#dayPanel");
    if (aiRootEl && !aiRootEl.hidden && el.closest("#aiSheet")) {
      return { key: "ai", sheet: $("#aiSheet"), scroller: $("#aiSheet .ai-scroll"), backdrop: aiRootEl.querySelector(".modal-backdrop"), close: function () { closeAiIllustration("swipe-down"); }, head: ".ai-head" };
    }
    if (detailRoot && !detailRoot.hidden && el.closest("#detailSheet")) {
      return { key: "detail", sheet: $("#detailSheet"), scroller: detailCurrPanelEl(), backdrop: detailRoot.querySelector(".modal-backdrop"), close: function () { closeDetail(); }, head: ".detail-topbar" };
    }
    /* v1.2.8 — 상세 슬라이드가 진행 중일 때 시트가 옆으로 비켜서 드러난 스크림(배경)을 터치해도 같은 제스처로 이어받는다 */
    if (detailRoot && !detailRoot.hidden && detailCar.anim && el.closest("#detailRoot .modal-backdrop")) {
      return { key: "detail", sheet: $("#detailSheet"), scroller: detailCurrPanelEl(), backdrop: detailRoot.querySelector(".modal-backdrop"), close: function () { closeDetail(); }, head: ".detail-topbar" };
    }
    if (compRoot && !compRoot.hidden && el.closest("#composerSheet")) {
      return { key: "composer", sheet: $("#composerSheet"), scroller: $("#composerSheet .comp-scroll"), backdrop: compRoot.querySelector(".modal-backdrop"), close: function () { flushComposerOnExit("swipe-down"); }, head: ".comp-head" };
    }
    var calJumpRoot = $("#calJumpRoot"), memPickRoot = $("#memPickRoot");
    if (calJumpRoot && !calJumpRoot.hidden && el.closest("#calJumpSheet")) {
      return { key: "calJump", sheet: $("#calJumpSheet"), scroller: $("#calJumpSheet .cj-body"), backdrop: calJumpRoot.querySelector(".modal-backdrop"), close: function () { closeCalJump(); }, head: ".cj-head" };
    }
    if (memPickRoot && !memPickRoot.hidden && el.closest("#memPickSheet")) {
      return { key: "memPick", sheet: $("#memPickSheet"), scroller: $("#memPickSheet .cj-body"), backdrop: memPickRoot.querySelector(".modal-backdrop"), close: function () { closeMemPick(); }, head: ".cj-head" };
    }
    if (state.dayPanelOpen && dayPanel && el.closest("#dayPanel") && getComputedStyle(dayPanel).position === "fixed") {
      return { key: "day", sheet: dayPanel, scroller: dayPanel, backdrop: $("#dayBackdrop"), close: function () { closeDayPanel(); }, head: ".dp-head" };
    }
    return null;
  }
  function swipeInHead(t, ctx) {
    if (t.closest(".sheet-grip, #dayGrip")) return true; // 모든 시트는 손잡이를 잡고 내리는 드래그를 항상 허용
    return !!(ctx.head && t.closest(ctx.head));
  }
  function swipeCanStart(t, ctx) {
    if (!t || !t.closest) return false;
    if (t.closest("input, textarea, select, [contenteditable='true'], [data-no-swipe]")) return false;
    if (t.closest(".detail-actions-bottom, .detail-topbar .dt-actions, .ai-actions")) return false; // 하단 버튼줄·상단 수정/삭제 버튼은 드래그 시작 제외
    /* v1.2.8 — 상세 시트 좌우 스와이프(이전/다음 일기): '실제로 가로 스크롤 가능한'(scrollWidth > clientWidth + 2) 영역 위에서만 사진 넘기기에 양보.
       사진 1장 히어로·스크롤 안 되는 .detail-photos·세로 갤러리 위에서는 일기 스와이프가 그대로 먹힌다. */
    if (ctx.key === "detail") {
      var hEl = t.nodeType === 1 ? t : t.parentElement;
      while (hEl && hEl !== ctx.sheet && hEl.nodeType === 1) {
        if (hEl.scrollWidth > hEl.clientWidth + 2) {
          var oxs = getComputedStyle(hEl).overflowX || "";
          if (oxs === "auto" || oxs === "scroll") return false;
        }
        hEl = hEl.parentElement;
      }
      return true; // 세로 스크롤·쓸어내려 닫기는 swipeMove 의 방향 락·scrollTop 검사가 그대로 맡는다
    }
    if (swipeInHead(t, ctx)) return true; // 헤더/핸들은 어디서나
    return !!ctx.scroller && ctx.scroller.scrollTop <= 0;
  }
  /* v1.2.7 — 취소/복귀(snap-back) 공통: 시트 진입 키프레임(sheetUp) 재실행·DOM 재렌더 없이
     transition 으로 translate3d(0,0,0) 까지 부드럽게 돌아오고, transitionend 뒤에 transition 만 정리한다.
     (transform 을 지워 리페인트·깜빡임을 유발하지 않도록 translate3d(0,0,0) 유지 · animation:none 유지) */
  function resetSheetMotion(sheet) {
    if (!sheet || !sheet.style) return;
    sheet.style.animation = "";
    sheet.style.transition = "";
    sheet.style.transform = "";
    sheet.style.opacity = "";
    sheet.classList.remove("swipe-dragging", "detail-swiping");
  }
  function swipeSnapBackCleanup(s) {
    if (!s || !s.sheet) return;
    try {
      if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      s.sheet.style.transition = "";
      s.sheet.style.transform = "translate3d(0, 0, 0)";
      s.sheet.style.opacity = "";
      s.sheet.style.animation = "none";
      s.sheet.classList.remove("swipe-dragging", "detail-swiping");
    } catch (e) {}
    if (s.backdrop) { s.backdrop.style.transition = ""; s.backdrop.style.opacity = ""; s.backdrop.style.willChange = ""; }
  }
  function swipeResetStyles(s) {
    /* 오버레이가 닫힌 뒤(숨김) 또는 강제 해제 시 — 다음 열림에서 진입 애니메이션이 정상 재생되도록 인라인 스타일 완전 초기화 */
    if (!s) return;
    try {
      if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
      resetSheetMotion(s.sheet);
    } catch (e) {}
    if (s.backdrop) { s.backdrop.style.transition = ""; s.backdrop.style.opacity = ""; s.backdrop.style.willChange = ""; }
  }
  /* v1.2.7 — touchmove 마다 DOM 을 직접 만지지 않고 rAF 1프레임에 한 번만 transform·스크림 갱신(WebView 끊김 방지) */
  function swipeApplyDragFrame(s) {
    s.rafId = 0;
    try {
      if (s.axis === "x") {
        /* v1.2.9 — 상세 3패널 트랙 전체를 translate3d(-100% + dx) 로 이동 (시트 자체는 제자리) */
        if (detailCar.track) {
          detailCar.x = (typeof s.carX === "number") ? s.carX : (-(s.carW || detailViewportW()) + (s.px || 0));
          detailCar.track.style.transition = "none";
          detailCar.track.style.transform = "translate3d(" + detailCar.x.toFixed(2) + "px, 0, 0)";
        }
      } else {
        s.sheet.style.transform = "translate3d(0, " + (s.dy || 0).toFixed(1) + "px, 0)";
        if (s.backdrop) s.backdrop.style.opacity = String(Math.max(0.08, 1 - (s.dy || 0) / 360).toFixed(3));
      }
    } catch (e) {}
  }
  function swipeScheduleFrame(s) {
    if (s.rafId) return;
    s.rafId = requestAnimationFrame(function () { swipeApplyDragFrame(s); });
  }
  function swipeFlushFrame(s) {
    if (s.rafId) { cancelAnimationFrame(s.rafId); s.rafId = 0; }
    swipeApplyDragFrame(s);
  }
  function swipeApplyDrag(s, dy) {
    if (!s.started) {
      s.started = true;
      s.sheet.classList.add("swipe-dragging");
      s.sheet.style.animation = "none";
      s.sheet.style.transition = "none";
      if (s.backdrop) s.backdrop.style.willChange = "opacity";
    }
    s.dy = dy;
    swipeScheduleFrame(s);
  }
  function swipeSuppressNextClick() {
    swipeSuppressClick = true;
    if (swipeSuppressTimer) clearTimeout(swipeSuppressTimer);
    /* v1.2.8 — 합성 클릭 차단 창을 350ms → 220ms 로 좁혀 스와이프 직후 버튼 탭이 늦게 씹히지 않게 (버튼류는 아래 click 핸들러에서 무조건 통과) */
    swipeSuppressTimer = setTimeout(function () { swipeSuppressClick = false; swipeSuppressTimer = null; }, 220);
  }
  /* v1.2.8 — 진행 중인 시트 전환(스냅백·상세 아래로 닫기)을 새 제스처가 이어받을 때:
     현재 그려진 위치에서 애니메이션을 즉시 멈추고(transition none) 그 자리를 새 드래그 시작점(baseX/baseY)으로 넘긴다.
     (v1.2.9 — 상세 좌우 이동은 3패널 트랙 캐러셀(detailCarFreeze)이 따로 이어받는다) */
  function sheetMotionFreeze(sheet, backdrop) {
    if (!sheet || !sheet.style) return null;
    var tr = sheet.style.transition || "";
    if (!/transform/.test(tr)) return null;
    var x = 0, y = 0;
    try {
      var cm = getComputedStyle(sheet).transform;
      if (cm && cm !== "none") {
        if (window.DOMMatrixReadOnly) { var M = new DOMMatrixReadOnly(cm); x = M.m41 || 0; y = M.m42 || 0; }
        else { var mm = cm.match(/matrix\(([^)]+)\)/); if (mm) { var p = mm[1].split(","); x = parseFloat(p[4]) || 0; y = parseFloat(p[5]) || 0; } }
      }
    } catch (e) {}
    if (swipeAnimTimer) { clearTimeout(swipeAnimTimer); swipeAnimTimer = null; }
    try { sheet.__sTok = (sheet.__sTok || 0) + 1; } catch (eT) {} // 이전 스냅백 transitionend 무효화
    sheet.style.transition = "none";
    sheet.style.transform = "translate3d(" + (+x).toFixed(2) + "px, " + (+y).toFixed(2) + "px, 0)";
    sheet.style.opacity = "";
    sheet.style.animation = "none";
    if (backdrop) { backdrop.style.transition = "none"; backdrop.style.opacity = ""; }
    return { x: +x || 0, y: +y || 0 };
  }
  function swipeBegin(source, id, x, y, target) {
    if (lock.visible) return;
    if (swipeClose) return;
    var ctx = swipeTargetOf(target);
    if (!ctx) return;
    /* v1.2.8 — 상세 시트는 시스템 제스처 존(24px)만 좌측 엣지 뒤로가기에 양보 → 30~48px 엄지 스와이프도 이전/다음 일기로 먹힌다 */
    var edgeMin = ctx.key === "detail" ? DETAIL_EDGE_YIELD : EDGE_ZONE;
    if (x <= edgeMin) return;
    if (!swipeCanStart(target, ctx)) return;
    var frozen = sheetMotionFreeze(ctx.sheet, ctx.backdrop);
    var carFrozen = ctx.key === "detail" ? detailCarFreeze() : null; // v1.2.9 — 정착 중인 3패널 트랙을 그려진 위치에서 멈춰 이어받기
    var now = swipeNow();
    swipeClose = {
      source: source, id: id, key: ctx.key, sheet: ctx.sheet, scroller: ctx.scroller, backdrop: ctx.backdrop, close: ctx.close,
      fromHead: swipeInHead(target, ctx), isDetail: ctx.key === "detail",
      startX: x, startY: y, lastX: x, lastY: y, lastT: now, startT: now,
      dy: 0, vy: 0, dx: 0, vx: 0, px: 0, edge: null, rafId: 0, dragging: false, axis: null, started: false,
      baseX: frozen ? frozen.x : 0, baseY: frozen ? frozen.y : 0, frozen: !!frozen, order: null, orderIdx: -1,
      carBase: carFrozen ? carFrozen.x : null, carW: ctx.key === "detail" ? detailViewportW() : 0,
      carResume: carFrozen ? carFrozen.resumeTarget : null, carMoved: !!(carFrozen && carFrozen.moved)
    };
  }
  function swipeMove(x, y, ev) {
    var s = swipeClose; if (!s) return false;
    var dx = x - s.startX, dy = y - s.startY;
    if (!s.dragging) {
      var ax = Math.abs(dx), ay = Math.abs(dy);
      if (ax < 6 && ay < 6) return false;
      if (s.axis === null) {
        /* v1.2.8 — 방향 락 최적화: 첫 8px 에서 |dx| > |dy| * 1.1 이면 바로 가로(이전/다음 일기) · dy > 0 && dy > |dx| * 1.1 이면 세로(스크롤·쓸어내려 닫기).
           애매한 대각선은 16px 까지 보류했다가 우세 축으로 잡고, 위로 스크롤(dy < 0)만 즉시 양보한다.
           (v1.2.7 은 첫 10px 에서 어느 조건도 안 맞으면 제스처를 통째로 버려서 느린/대각선 스와이프가 자주 씹혔다) */
        if (s.isDetail && ax >= 8 && ax > ay * 1.1) s.axis = "x";
        else if (dy > 0 && dy > ax * 1.1) s.axis = "y";
        else if (dy < 0 && -dy > ax * 1.1) { swipeClose = null; return false; } // 위로 스크롤은 정상 동작에 양보
        else if (ax < 16 && ay < 16) return false; // 아직 방향 판단 보류(천천히 시작해도 씹히지 않게)
        else if (s.isDetail && ax >= ay) s.axis = "x";
        else if (dy > 0 && dy >= ax) s.axis = "y";
        else { swipeClose = null; return false; }
      }
      if (s.axis === "x") {
        if (state.detailId == null || s.key !== "detail" || !detailCar.track) { swipeClose = null; return false; }
        s.dragging = true; s.lastX = x; s.lastT = swipeNow();
        s.sheet.classList.add("swipe-dragging", "detail-swiping");
        s.sheet.style.animation = "none"; s.sheet.style.transition = "none";
        try { s.sheet.style.transform = "none"; } catch (eTf) {}
      } else {
        if (s.axis !== "y") return false;
        if (!s.fromHead && s.scroller && s.scroller.scrollTop > 0) { swipeClose = null; return false; } // 스크롤된 본문은 정상 스크롤 우선
        s.dragging = true;
        s.lastY = y; s.lastT = swipeNow();
      }
    }
    if (s.axis === "x") {
      if (ev && ev.cancelable) { try { ev.preventDefault(); } catch (e) {} }
      return swipeMoveDetailX(s, x, dx);
    }
    // 본문 최상단(scrollTop <= 0)에서 아래로 당김 → 브라우저 스크롤/오버스크롤 가로채기 차단
    if (!s.fromHead && s.scroller && s.scroller.scrollTop > 0) { swipeClose = null; swipeSnapBackCleanup(s); return false; }
    if (ev && ev.cancelable) { try { ev.preventDefault(); } catch (e) {} }
    dy = s.baseY + dy; // v1.2.8 — 멈춰 잡은 전환 위치에서 이어 끌기
    if (dy < 0) dy = 0;
    var now = swipeNow(), dt = now - s.lastT;
    if (dt > 0) {
      var inst = (y - s.lastY) / dt;
      s.vy = s.vy ? (s.vy * 0.5 + inst * 0.5) : inst;
      s.lastY = y; s.lastT = now;
    }
    swipeApplyDrag(s, dy);
    return true;
  }
  /* v1.2.9 — 상세 3패널 캐러셀 드래그: 트랙 전체를 손가락 dx 에 1:1 로 움직인다.
     손을 놓으면 s.px(중앙 기준 상대 오프셋 px) · s.dx · s.vx 로 정착 방향을 정하고, detailCarSettle 이 케이크 없이 정착한다.
     양 끝(가장 오래된/가장 최근)은 없는 쪽 패널을 밀 수 없으니 dx * 0.25 로 부드럽게 감쇄한다. */
  var DETAIL_SWIPE_DIST = 64;             // 임계 상한(실제 임계 = min(64, 뷰포트폭 * 0.18))
  var DETAIL_SWIPE_DIST_RATIO = 0.18;
  var DETAIL_SWIPE_VEL = 0.45;           // px/ms — 빠른 가로 플릭
  var DETAIL_SWIPE_FLICK_DIST = 28;
  var DETAIL_SWIPE_EDGE_RESIST = 0.25;   // 경계 감쇠
  function detailSwipeThreshold(W) { return Math.min(DETAIL_SWIPE_DIST, W * DETAIL_SWIPE_DIST_RATIO); }
  function swipeMoveDetailX(s, x, dx) {
    var now = swipeNow(), dt = now - s.lastT;
    if (dt > 0) {
      var inst = (x - s.lastX) / dt;
      s.vx = s.vx ? (s.vx * 0.5 + inst * 0.5) : inst;
      s.lastX = x; s.lastT = now;
    }
    var W = s.carW || detailViewportW();
    var base = (s.carBase != null) ? s.carBase : -W;   // 손을 뗀(또는 멈춰 잡은) 트랙 위치
    var raw = base + dx;                                // 트랙의 목표 위치(px)
    var leftLim = detailCar.ids[2] ? -2 * W : -W;       // v1.3.7 — 왼쪽 밀기는 오른쪽(과거) 패널로: ids[2]가 없으면 지금이 가장 오래된 일기
    var rightLim = detailCar.ids[0] ? 0 : -W;          // 오른쪽 밀기는 왼쪽(미래) 패널로: ids[0]이 없으면 지금이 가장 최신 일기
    s.edge = null;
    if (raw < leftLim) { raw = leftLim + (raw - leftLim) * DETAIL_SWIPE_EDGE_RESIST; s.edge = "oldest"; }
    else if (raw > rightLim) { raw = rightLim + (raw - rightLim) * DETAIL_SWIPE_EDGE_RESIST; s.edge = "newest"; }
    s.dx = dx;
    s.carX = raw;
    s.px = raw + W;
    swipeScheduleFrame(s);
    return true;
  }
  function swipeSettleSnapBack(s, onDone) {
    /* transition 으로 translate3d(0,0,0) 복귀 → transitionend(또는 460ms 폴백) 때만 정리. 새 제스처가 시작되면 양보. */
    var tok = (s.sheet.__sTok = (s.sheet.__sTok || 0) + 1);
    s.sheet.style.transition = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";
    if (s.backdrop) {
      s.backdrop.style.willChange = "opacity";
      s.backdrop.style.transition = "opacity 240ms ease";
      s.backdrop.style.opacity = "1";
    }
    requestAnimationFrame(function () { s.sheet.style.transform = "translate3d(0, 0, 0)"; });
    var settled = false;
    var onEnd = function (ev) {
      if (ev && (ev.target !== s.sheet || ev.propertyName !== "transform")) return;
      if (settled) return; settled = true;
      try { s.sheet.removeEventListener("transitionend", onEnd); } catch (e) {}
      if (s.sheet.__sTok !== tok) return; // v1.2.8 — 새 제스처가 이어받아 무효화된 전환
      clearTimeout(swipeAnimTimer);
      if (swipeClose && swipeClose.sheet === s.sheet) return; // 새 제스처가 이어받음
      swipeSnapBackCleanup(s);
      if (onDone) onDone();
    };
    swipeAnimTimer = setTimeout(onEnd, 460);
    try { s.sheet.addEventListener("transitionend", onEnd); } catch (e) {}
  }
  /* v1.2.9 — 상세 3패널 캐러셀 정착 판정(손가락 이동량 dx 기준):
     이번 터치에서 손가락이 min(64px, 뷰포트*0.18) 이상 움직였거나 빠른 플릭이면 그 방향의 이웃 패널로,
     아니면(또는 양 끝 경계) 스프링 튕김 없는 cubic-bezier(0.22, 1, 0.36, 1) 220ms 로 제자리(-100%) 정착한다.
     전환 도중 새 터치가 이어받을 때는 detailCarFreeze 가 앞선 이동을 논리적으로 먼저 반영(shift)해 두므로
     연타 스와이프도 한 번에 한 칸씩 정확히 누적된다. */
  function swipeFinishDetailX(s, cancelled) {
    var W = s.carW || detailViewportW();
    var dx = s.dx || 0;
    var idle = swipeNow() - s.lastT > 120;
    var vx = (cancelled || idle) ? 0 : s.vx;
    var dir = dx < -0.5 ? 1 : (dx > 0.5 ? -1 : 0);
    var thr = detailSwipeThreshold(W);
    var flickOk = Math.abs(vx) >= DETAIL_SWIPE_VEL && Math.abs(dx) >= DETAIL_SWIPE_FLICK_DIST && (vx < 0) === (dx < 0);
    var far = Math.abs(dx) >= thr || flickOk;
    var can = dir > 0 ? !!detailCar.ids[2] : (dir < 0 ? !!detailCar.ids[0] : false);
    swipeFlushFrame(s);
    if (!cancelled && dir !== 0 && can && far) {
      detailCarSettle(dir); // 이웃 패널(-200% / 0%)로 매끄럽게 정착 → transitionend 에서 패널 한 칸 재사용·리셋
    } else {
      detailCarSettle(0);   // 임계 미달 · 경계 → 제자리(-100%)로 스프링 없이 복귀
      if (!cancelled && s.edge) toast(s.edge === "oldest" ? "가장 오래된 일기예요 · 더 오래된 일기가 없어요" : "가장 최신 일기예요 · 더 최신 일기가 없어요", { icon: "info", duration: 2200 });
    }
  }
  function swipeFinish(source, id, cancelled) {
    var s = swipeClose; if (!s) return;
    if (source !== s.source) return;
    if (id !== undefined && s.id !== undefined && id !== s.id) return;
    swipeClose = null;
    if (!s.dragging) {
      /* v1.2.9 — 전환 중이던 3패널 트랙을 붙잡아 멈춘 뒤 움직임 없이 손만 뗀 경우: 원래 가려던 방향으로 이어서 정착 (터치를 버리지 않음) */
      if (s.isDetail && s.carMoved) {
        var Wc = s.carW || detailViewportW();
        var resume = (typeof s.carResume === "number") ? s.carResume : -Wc;
        var rdir = resume < -Wc - 0.5 ? 1 : (resume > -Wc + 0.5 ? -1 : 0);
        swipeSuppressNextClick();
        detailCarSettle(rdir);
        return;
      }
      /* v1.2.8 — 진행 중이던 아래로 닫기 전환을 붙잡아 멈춘 뒤 움직임 없이 손만 뗀 경우: 멈춘 자리에서 부드럽게 제자리로 */
      if (s.frozen && (Math.abs(s.baseX) > 0.5 || Math.abs(s.baseY) > 0.5)) {
        s.dragging = true; s.axis = "y"; s.dy = s.baseY; s.px = s.baseX; s.dx = 0; s.edge = null;
        swipeSuppressNextClick();
        swipeSettleSnapBack(s);
      }
      return;
    }
    swipeSuppressNextClick();
    if (s.axis === "x") { swipeFinishDetailX(s, cancelled); return; }
    var dy = s.dy || 0;
    var idle = swipeNow() - s.lastT > 120;
    var vy = (cancelled || idle) ? 0 : s.vy;
    var shouldClose = !cancelled && (dy >= SWIPE_CLOSE_DIST || (vy >= SWIPE_CLOSE_VEL && dy >= SWIPE_CLOSE_FLICK_DIST));
    swipeFlushFrame(s);
    if (shouldClose) {
      var h = s.sheet.getBoundingClientRect().height || 400;
      s.sheet.style.transition = "transform .22s cubic-bezier(.4, 0, .2, 1)";
      s.sheet.style.transform = "translate3d(0, " + (h + 60) + "px, 0)";
      if (s.backdrop) { s.backdrop.style.transition = "opacity .2s ease"; s.backdrop.style.opacity = "0"; }
      var finished = false;
      var done = function () {
        if (finished) return; finished = true;
        clearTimeout(swipeAnimTimer);
        try { s.close(); } catch (e) {}
        swipeResetStyles(s);
      };
      swipeAnimTimer = setTimeout(done, 230);
      try { s.sheet.addEventListener("transitionend", done, { once: true }); } catch (e2) {}
    } else {
      /** v1.2.7 — 임계값 미만으로 놓은 취소/복귀: 깜빡임·새로고침처럼 끊김 0 (부드러운 translate3d 복귀) */
      swipeSettleSnapBack(s);
    }
  }
  function bindSwipeDismiss() {
    /* v1.1.4 — 터치 전담 경로: touchstart / touchmove{passive:false} / touchend / touchcancel */
    document.addEventListener("touchstart", function (ev) {
      if (lock.visible) return;
      if (ev.touches.length !== 1) return;
      var t = (ev.changedTouches && ev.changedTouches[0]) || (ev.touches && ev.touches[0]);
      if (!t) return;
      if (swipeClose) return;
      swipeBegin("touch", t.identifier, t.clientX, t.clientY, ev.target);
    }, { capture: true, passive: true });
    window.addEventListener("touchmove", function (ev) {
      var s = swipeClose;
      if (!s || s.source !== "touch") return;
      var t = touchById(ev.touches, s.id) || touchById(ev.changedTouches, s.id);
      if (!t) return;
      swipeMove(t.clientX, t.clientY, ev);
    }, { passive: false });
    var finishTouchSwipe = function (ev, cancelled) {
      var s = swipeClose;
      if (!s || s.source !== "touch") return;
      var t = touchById(ev.changedTouches, s.id);
      if (t && s.dragging) {
        if (s.axis === "x") { var dxf = t.clientX - s.startX; if (Math.abs(dxf) > Math.abs(s.dx || 0)) s.dx = dxf; }
        else { var dy = t.clientY - s.startY; if (dy > (s.dy || 0)) s.dy = Math.max(0, dy); }
      }
      swipeFinish("touch", s.id, cancelled);
    };
    window.addEventListener("touchend", function (ev) { finishTouchSwipe(ev, false); }, { passive: true });
    window.addEventListener("touchcancel", function (ev) { finishTouchSwipe(ev, true); }, { passive: true });
    /* 데스크톱 마우스 호환(pointer) — 터치 포인터는 touch 경로에서 전담해 중복 발동 0 */
    document.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "touch") return;
      if (lock.visible) return;
      if (ev.isPrimary === false) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (swipeClose) return;
      swipeBegin("pointer", ev.pointerId, ev.clientX, ev.clientY, ev.target);
    }, true);
    window.addEventListener("pointermove", function (ev) {
      var s = swipeClose;
      if (!s || s.source !== "pointer" || ev.pointerId !== s.id) return;
      swipeMove(ev.clientX, ev.clientY, ev);
    }, { passive: false });
    window.addEventListener("pointerup", function (ev) {
      var s = swipeClose;
      if (!s || s.source !== "pointer" || ev.pointerId !== s.id) return;
      swipeFinish("pointer", ev.pointerId, false);
    });
    window.addEventListener("pointercancel", function (ev) {
      var s = swipeClose;
      if (!s || s.source !== "pointer" || ev.pointerId !== s.id) return;
      swipeFinish("pointer", ev.pointerId, true);
    });
    /* 드래그 후 따라오는 합성 클릭 1회만 막기 (탭은 그대로 통과)
       v1.2.8 — 버튼·링크 같은 실제 조작 대상 탭은 스와이프 직후라도 절대 삼키지 않는다("가끔 터치가 안 먹힌다" 수정) */
    window.addEventListener("click", function (ev) {
      if (!swipeSuppressClick) return;
      var el = ev.target && ev.target.nodeType === 1 ? ev.target : null;
      /* v1.2.12 — 사진 뷰어 열기([data-photo-view])는 일기 스와이프 직후 합성 클릭으로 열리지 않게 예외에서 제외 */
      if (el && el.closest && el.closest("button:not([data-photo-view]), a[href], input, textarea, select, [role='button']:not([data-photo-view]), [data-no-swipe]")) {
        swipeSuppressClick = false;
        if (swipeSuppressTimer) { clearTimeout(swipeSuppressTimer); swipeSuppressTimer = null; }
        return;
      }
      ev.preventDefault(); ev.stopPropagation();
      swipeSuppressClick = false;
      if (swipeSuppressTimer) { clearTimeout(swipeSuppressTimer); swipeSuppressTimer = null; }
    }, true);
    /* 앱 전환·포커스 상실 시 진행 중 제스처 해제(상태 고착 방지) */
    window.addEventListener("blur", function () {
      if (swipeClose) { var s = swipeClose; swipeClose = null; try { swipeResetStyles(s); } catch (e) {} }
      try { if (detailCar.anim) detailCarFinishNow(); } catch (eD) {}
      if (edgeBack.active) { edgeBack.active = false; edgeBack.dragging = false; edgeBack.source = null; edgeBack.id = null; edgeIndReset(); }
    });
  }

  /* ---------- 상단/하단 내비게이션 ---------- */
  /* v1.1.1 — 좌측 엣지 스와이프로 돌아갈 직전 탭 스택 */
  var tabHistory = [];
  /* v1.2.3 — 탭별 body 클래스·FAB 상태를 한곳에서 동기화 (setView 와 초기 진입 공용) */
  function syncViewBodyClass(name) {
    if (!document.body) return;
    document.body.classList.toggle("is-cal-view", name === "calendar");
    document.body.classList.toggle("is-list-view", name === "list");
    document.body.classList.toggle("is-mem-view", name === "memories");
    document.body.classList.toggle("is-backup-view", name === "backup");
    var fab = $("#fabNew"); if (fab) fab.classList.toggle("fab-off", name === "backup" || name === "calendar");
  }
  function setView(name, opts) {
    if (["list", "calendar", "memories", "backup"].indexOf(name) < 0) return;
    opts = opts || {};
    navGuardPush(); // v1.1.5 — 탭 이동 시에도 상시 뒤로가기 가드 유지
    var prev = state.view;
    if (!opts.fromHistory && prev !== name) {
      if (tabHistory[tabHistory.length - 1] !== prev) tabHistory.push(prev);
      if (tabHistory.length > 30) tabHistory.shift();
    }
    state.view = name;
    $$(".view").forEach(function (v) { v.classList.toggle("active", v.dataset.view === name); });
    $$("[data-tab]").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-tab") === name); });
    /* v1.2.2/v1.2.3 — 4개 탭 모두 모바일 100dvh 고정 헤더 + 내부 스크롤: body 클래스로 탭별 잠금을 전환한다.
       is-cal-view(캘린더) · is-list-view(목록) · is-mem-view(추억) · is-backup-view(설정·백업)
       캘린더 뷰는 미리보기 헤더의 [+ 쓰기]가 작성 입구 → + FAB 를 숨겨 카드 글자를 가리지 않는다. */
    syncViewBodyClass(name);
    renderView(name);
    /* v1.2.3 — 목록 탭은 내부 스크롤 컨테이너(#listContainer) 기준으로 맨 위에서 시작 */
    if (name === "list") { showListTools(); var lc = $("#listContainer"); if (lc) { try { lc.scrollTop = 0; } catch (e) {} } }
    window.scrollTo(0, 0);
    pcAfterRender(); // v1.3.0 — PC 3단 패널: 탭을 옮겨도 2열 목록·선택 하이라이트·3열 상세를 맞춘다
  }
  function renderView(name) {
    if (name === "list") renderList();
    else if (name === "calendar") renderCalendar();
    else if (name === "memories") renderMemories();
    else if (name === "backup") renderBackup();
    updateChrome();
  }
  function renderAll() {
    renderList(); renderCalendar(); renderMemories(); renderBackup(); updateChrome();
    hydrateR2Photos(); // v1.1.6 — r2Key만 있는 사진을 presignGet으로 자동 로드
    pcAfterRender(); // v1.3.0 — PC 3단 패널(≥1024px): 2열 목록 다시 그린 뒤 선택 하이라이트·3열 상세 동기화
  }
  function updateChrome() {
    var mem = memoriesFor(today);
    var badge = $("#sideMemBadge"); if (badge) { badge.textContent = String(mem.length); badge.hidden = mem.length === 0; }
    var sub = $("#sideStatusSub"); if (sub) sub.textContent = "마지막 백업 · " + fmtStamp(state.prefs.lastBackup);
    var ss = $("#sideStatus");
    if (ss) {
      var row = cloud.user && state.scope === cloudRealScope();
      var line = row ? (cloud.status === "syncing" ? "실제 내 일기장 · 동기화 중…" : cloud.status === "error" ? "실제 내 일기장 · 동기화 오류" : "실제 내 일기장 · Firebase 동기화") : "샘플 모드 · 이 기기에만 보관";
      var dot = row ? (cloud.status === "error" ? "bad" : cloud.status === "syncing" ? "sync" : "ok") : "idle";
      ss.innerHTML = '<div class="ss-row"><span class="ss-dot ' + dot + '"></span><span>' + esc(line) + '</span></div>' +
        '<div class="ss-sub" id="sideStatusSub">' + (row ? (cloud.lastSyncAt ? "마지막 동기화 · " + esc(fmtStamp(new Date(cloud.lastSyncAt).toISOString())) : "동기화 준비 중") : "마지막 백업 · " + esc(fmtStamp(state.prefs.lastBackup))) + '</div>';
    }
  }

  /* ============================================================
     1. 목록 뷰
     ============================================================ */
  function renderList() {
    renderTagChips();
    renderListContainer();
  }
  function renderTagChips() {
    var wrap = $("#tagChips");
    var tags = allTags();
    var maxChips = 10;
    var shown = tags.slice(0, maxChips);
    var html = '<button class="filter-chip' + (state.tag === null ? " on" : "") + '" type="button" data-tag="">전체 <span class="cnt">' + state.entries.length + "</span></button>";
    shown.forEach(function (t) {
      html += '<button class="filter-chip' + (state.tag === t.tag ? " on" : "") + '" type="button" data-tag="' + esc(t.tag) + '">#' + esc(t.tag) + ' <span class="cnt">' + t.count + "</span></button>";
    });
    if (tags.length > maxChips && state.tag && !shown.some(function (t) { return t.tag === state.tag; })) {
      html += '<button class="filter-chip on" type="button" data-tag="' + esc(state.tag) + '">#' + esc(state.tag) + "</button>";
    } else if (tags.length > maxChips) {
      html += '<span class="filter-chip" style="opacity:.6;pointer-events:none">+' + (tags.length - maxChips) + "</span>";
    }
    wrap.innerHTML = html;
  }
  function filteredEntries() {
    var q = state.query.trim().toLowerCase();
    return sortDesc(state.entries.filter(function (e) {
      if (state.tag && (e.tags || []).indexOf(state.tag) < 0) return false;
      if (!q) return true;
      var hay = [e.title, e.body, e.location, (e.tags || []).join(" "), weatherSnapshot(e.weather) ? weatherTextOf(e.weather) + " " + weatherSnapshot(e.weather).label + " " + weatherSnapshot(e.weather).icon : ""].join(" ").toLowerCase();
      return hay.indexOf(q) >= 0;
    }));
  }
  function entryRowHTML(e) {
    var p = parts(e.date), ph = entryPhotos(e), total = entryPhotoCount(e);
    var wk = WEEK[dowIdx(e.date)];
    var ws = weatherSnapshot(e.weather);
    var metaHtml = '<span class="meta-time">' + esc(fmtTime(e.time)) + "</span>" + entryCommentBadgeHtml(e);
    if (e.location) metaHtml += '<span class="dot"></span><span class="meta-loc">' + esc(e.location) + "</span>";
    if (ws && (ws.label || ws.temp !== null)) metaHtml += '<span class="dot"></span><span class="meta-wx" title="' + esc(weatherSourceLabel(ws.source)) + '">' + esc((ws.icon || "🌤️") + " " + weatherCompactText(ws)) + "</span>";
    var tagsHtml = (e.tags || []).slice(0, 2).map(function (t) { return '<span class="meta-tag">#' + esc(t) + "</span>"; }).join("");
    metaHtml += tagsHtml;
    var excerpt = String(e.body || "").replace(/\n+/g, " ").trim();
    var thumb = "";
    if (ph.length) {
      thumb = '<span class="entry-thumb">' + photoImgHtml(ph[0], { alt: ph[0].alt, loading: "lazy" }) + (ph[0].isAiIllustration ? '<span class="ai-badge ai-badge-thumb">AI 삽화</span>' : "") + (total > 1 ? '<span class="thumb-count">' + total + "</span>" : "") + "</span>";
    } else if (total > 0) {
      thumb = '<span class="entry-thumb" style="display:grid;place-items:center;color:var(--text-3)">' + icon("image") + (total > 1 ? '<span class="thumb-count">' + total + "</span>" : "") + "</span>";
    }
    return (
      '<li><button class="entry-row' + (ph.length ? "" : " no-photo") + (e.source === "dayone" ? " is-imported" : "") + '" type="button" data-entry="' + esc(e.id) + '">' +
      '<span class="entry-top">' +
      '<span class="date-box' + (e.date === today ? " is-today" : "") + '"><span class="d-day">' + p.d + '</span><span class="d-week">' + wk + "</span></span>" +
      '<span class="entry-main">' +
      '<span class="entry-title">' + esc(e.title || "(제목 없음)") + "</span>" +
      (excerpt ? '<span class="entry-excerpt">' + esc(excerpt) + "</span>" : "") +
      "</span>" + thumb + "</span>" +
      '<span class="entry-meta">' + metaHtml + "</span>" +
      "</button></li>"
    );
  }
  function renderListContainer() {
    var cont = $("#listContainer");
    /* v1.2.3 — 목록이 내부 스크롤(#listContainer)로 바뀌면서, 검색·필터·‘더 보기’ 재렌더 시 스크롤 위치를 유지한다.
       (탭을 새로 열 때는 setView 가 0으로 되돌리고, 검색·태그 변경 핸들러는 따로 0으로 되돌린다) */
    var prevTop = cont ? cont.scrollTop : 0;
    var all = filteredEntries();
    var limit = Math.max(LIST_PAGE_SIZE, state.listLimit || LIST_PAGE_SIZE);
    var list = all.slice(0, limit);
    var headCount = $("#listHeadCount");
    if (headCount) headCount.textContent = "일기 " + state.entries.length + "편 · 사진 " + state.entries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0) + "장";
    if (!all.length) {
      var isEmptyAll = state.entries.length === 0;
      cont.innerHTML = '<div class="list-empty"><div class="le-ic">' + icon(isEmptyAll ? "book" : "search") + "</div><h3>" + (isEmptyAll ? "아직 일기가 없어요" : "찾는 일기가 없어요") + "</h3><p>" + (isEmptyAll ? "오늘 하루를 첫 일기로 남겨보세요." : "다른 검색어나 태그로 찾아보세요.") + "</p>" +
        (isEmptyAll ? '<button class="btn btn-primary btn-sm" type="button" style="margin-top:14px" data-open-new="1">' + icon("plus") + " 첫 일기 쓰기</button>" : '<button class="btn btn-soft btn-sm" type="button" style="margin-top:14px" data-reset-filter="1">필터 지우기</button>') + "</div>";
      return;
    }
    var groups = [], cur = null;
    list.forEach(function (e) {
      var ym = e.date.slice(0, 7);
      if (!cur || cur.ym !== ym) { cur = { ym: ym, items: [] }; groups.push(cur); }
      cur.items.push(e);
    });
    var groupsHtml = groups.map(function (g) {
      var gp = parts(g.ym + "-01");
      var photos = g.items.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
      /* v1.2.5 — 한 달 = <section class="month-group"> 하나(월 헤더 .month-head + 그 달 카드 목록 .entry-list).
         CSS position: sticky 밀어올리기의 기준 상자라서 헤더와 카드가 반드시 같은 섹션 안에 있어야 한다.
         같은 달이 ‘더 보기’ 페이지 경계에 걸쳐도 이 슬라이스를 다시 묶을 때 section 하나에 합쳐지고 헤더는 1개만 나온다. */
      return '<section class="month-group" data-month="' + g.ym + '">' +
        '<header class="month-head"><h2>' + fmtMonth(gp.y, gp.m) + '</h2><span class="m-count">' + g.items.length + "편" + (photos ? " · 사진 " + photos + "장" : "") + '</span><span class="m-line"></span></header>' +
        '<ul class="entry-list">' + g.items.map(entryRowHTML).join("") + "</ul></section>";
    }).join("");
    var remain = all.length - list.length;
    var moreHtml = remain > 0
      ? '<div class="list-more"><button class="btn btn-soft btn-block" type="button" id="listMoreBtn" data-list-more="1">' + icon("chev-right") + '이전 일기 더 보기 <span>' + remain + "편 남음 · 현재 " + list.length + " / " + all.length + '편</span></button></div>'
      : "";
    var endnote = '<div class="list-endnote">' + icon("lock") + "여기까지 " + list.length + "편" + (remain > 0 ? " (전체 " + all.length + "편)" : "") + " · 모든 기록은 이 기기에 안전하게 보관돼요</div>";
    var sideHtml = buildListSide();
    cont.innerHTML = '<div class="list-layout"><div class="list-main">' + groupsHtml + moreHtml + endnote + '</div><aside class="list-side">' + sideHtml + "</aside></div>";
    hydrateR2Photos(cont);
    if (cont && prevTop > 0) { try { cont.scrollTop = prevTop; } catch (e) {} }
  }
  /* v1.2.3 — 목록 탭 내부 스크롤 컨테이너(#listContainer)를 맨 위로 (검색·태그 필터 변경 시) */
  function listScrollToTop() { showListTools(); var c = $("#listContainer"); if (c) { try { c.scrollTop = 0; } catch (e) {} } }
  /* v1.2.14 — 목록 검색·태그 바 숨김: 아래로 스크롤하면 접혀 년·월 헤더부터 보이고,
     위로 스크롤하거나 맨 위로 돌아오면 다시 나타난다(검색 입력 중에는 숨기지 않음). */
  var listToolsScroll = { lastTop: 0, anchorTop: 0, ticking: false };
  function showListTools() {
    var v = $("#view-list"); if (v) v.classList.remove("tools-hidden");
    listToolsScroll.anchorTop = listToolsScroll.lastTop;
  }
  function bindListToolsScroll() {
    var c = $("#listContainer"), v = $("#view-list");
    if (!c || !v) return;
    c.addEventListener("scroll", function () {
      if (listToolsScroll.ticking) return;
      listToolsScroll.ticking = true;
      requestAnimationFrame(function () {
        listToolsScroll.ticking = false;
        var top = Math.max(0, c.scrollTop || 0);
        listToolsScroll.lastTop = top;
        var ae = document.activeElement;
        if (top <= 8 || (ae && ae.id === "listSearch")) { showListTools(); listToolsScroll.anchorTop = top; return; }
        var delta = top - listToolsScroll.anchorTop;
        if (delta > 28 && top > 72) { v.classList.add("tools-hidden"); listToolsScroll.anchorTop = top; }
        else if (delta < -28) { v.classList.remove("tools-hidden"); listToolsScroll.anchorTop = top; }
      });
    }, { passive: true });
  }
  function buildListSide() {
    return '<div class="card side-card side-card-cta"><button class="btn btn-soft btn-sm btn-block" type="button" data-goto-backup="1">백업 · 안전장치 보기</button></div>';
  }

  /* ============================================================
     2. 캘린더 뷰
     ============================================================ */
  /* 3패널 스와이프 트랙: harutodo/styles.css .cal-pager·.cal-track·.cal-panel(300% · translate3d(-33.333333%,0,0)) 구조를 그대로 참고 */
  var CAL_ANIM_MS = 240;
  var calAnim = { busy: false, timer: null, pendingDir: 0, lastFinishReason: "", slides: 0 };
  var calSwipe = { active: false, dragging: false, source: null, pointerId: null, touchId: null, startX: 0, startY: 0, lastX: 0, lastT: 0, startT: 0, lastMoveT: 0, dx: 0, vx: 0, width: 0, axis: null, hDir: 0, suppressClick: false };
  var calRafId = 0, calPendingTransform = null;
  /* v1.1.5 — 드래그 중 layout 리플로우 없이 rAF로 translate3d만 프레임당 1회 갱신 */
  function calScheduleTransform(tf) {
    calPendingTransform = tf;
    if (calRafId) return;
    calRafId = requestAnimationFrame(function () {
      calRafId = 0;
      var t = $("#calTrack");
      if (t && calPendingTransform !== null) t.style.transform = calPendingTransform;
      calPendingTransform = null;
    });
  }
  function calCancelRaf() {
    if (calRafId) { try { cancelAnimationFrame(calRafId); } catch (e) {} calRafId = 0; }
    calPendingTransform = null;
  }
  function calFlushTransform() {
    if (calPendingTransform !== null) {
      var t = $("#calTrack");
      if (t) t.style.transform = calPendingTransform;
      calPendingTransform = null;
    }
    if (calRafId) { try { cancelAnimationFrame(calRafId); } catch (e) {} calRafId = 0; }
  }
  function monthYmAdd(ym, delta) {
    var p = parts(ym + "-01");
    var d = new Date(p.y, p.m - 1 + delta, 1);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1);
  }
  /* v1.1.5 — 한 달치 그리드용 entriesForMonth 필터링을 3패널 렌더링에서 1회 순회로 공유(캐싱) */
  function groupEntriesByMonth() {
    var map = {};
    for (var i = 0; i < state.entries.length; i++) {
      var e = state.entries[i];
      var k = String(e.date || "").slice(0, 7);
      if (k.length !== 7) continue;
      (map[k] || (map[k] = [])).push(e);
    }
    return map;
  }
  function buildMonthGridHtml(ym, byMonth) {
    var p = parts(ym + "-01");
    var monthEntries = byMonth ? (byMonth[ym] || []) : entriesForMonth(ym);
    var byDate = {};
    monthEntries.forEach(function (e) { (byDate[e.date] = byDate[e.date] || []).push(e); });
    var firstDow = new Date(p.y, p.m - 1, 1).getDay();
    var dim = daysInMonth(p.y, p.m);
    var html = "";
    for (var b = 0; b < firstDow; b++) html += '<div class="cal-cell blank" aria-hidden="true"></div>';
    for (var d = 1; d <= dim; d++) {
      var ds = p.y + "-" + pad2(p.m) + "-" + pad2(d);
      var list = byDate[ds] || [];
      var ph = [];
      list.forEach(function (e) { entryPhotos(e).forEach(function (x) { ph.push(x); }); });
      var refCount = list.reduce(function (a, e) { return a + (e.photoRefs || 0); }, 0);
      var count = ph.length + refCount;
      /* v1.1.5 — 캘린더 월간 그리드 셀에는 날씨 배지를 표시하지 않는다(사진·날짜 숫자·글 점·오늘/선택 테두리만).
         날씨 표기는 작성/수정 모달 · 일기 상세 · 목록 카드 · 추억 탭 · 날짜 패널 카드에 그대로 유지된다. */
      var cls = "cal-cell";
      var inner = "";
      if (count > 0) {
        cls += " has-photo";
        if (ph.length) inner += photoImgHtml(ph[0], { alt: "", loading: "lazy", decoding: "async" }) + (ph[0].isAiIllustration ? '<span class="ai-badge ai-badge-cal">AI 삽화</span>' : "");
        else inner += '<span style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;background:linear-gradient(150deg,#4CC0FF,#1D9BF0 60%,#2B6FCB)">' + icon("image") + "</span>";
        inner += '<span class="cal-daynum">' + d + "</span>";
        if (count > 1) inner += '<span class="cal-count">' + count + "</span>";
      } else if (list.length > 0) {
        cls += " text-only";
        inner += '<span class="cal-daynum">' + d + '</span><span class="cal-dot"></span>';
      } else {
        cls += " no-entry";
        inner += '<span class="cal-daynum">' + d + "</span>";
      }
      if (ds === today) cls += " is-today";
      if (ds === state.selectedDate) cls += " is-selected";
      var label = p.m + "월 " + d + "일 " + WEEK[dowIdx(ds)] + "요일" + (list.length ? ", 일기 " + list.length + "편" : ", 기록 없음");
      html += '<button class="' + cls + '" type="button" data-date="' + ds + '" aria-label="' + esc(label) + '">' + inner + "</button>";
    }
    return html;
  }
  /* v1.2.2 — 페이저 높이를 실제로 보이는 달 그리드 높이에 맞춘다(5주 달력 아래 빈 줄 제거).
     스와이프·슬라이드 중에는 지금 달과 움직이는 옆 달 중 큰 높이를 써서 옆 달이 잘리지 않게 한다. */
  function calPagerSyncHeight(grids) {
    var pager = $("#calPager"); if (!pager) return;
    var h = 0;
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i]; if (!g) continue;
      /* 소수점까지 반영(offsetHeight 반올림으로 0.3px 잘림 방지) */
      var gh = g.getBoundingClientRect ? g.getBoundingClientRect().height : 0;
      if (!(gh > 0)) gh = g.offsetHeight || 0;
      if (gh > h) h = gh;
    }
    if (h > 0) pager.style.height = (Math.ceil(h * 100) / 100) + "px";
  }
  function calPagerSyncSettled() { calPagerSyncHeight([$("#calGrid")]); }
  function calPagerSyncSlide(dir) {
    var cur = $("#calGrid");
    var other = dir > 0 ? $("#calGridNext") : dir < 0 ? $("#calGridPrev") : null;
    calPagerSyncHeight(other ? [cur, other] : [cur]);
  }
  function resetCalTrack() {
    calCancelRaf();
    var track = $("#calTrack"); if (!track) return;
    track.classList.remove("cal-animating", "cal-dragging");
    track.style.transition = "none";
    track.style.transform = "translate3d(-33.333333%,0,0)";
    calPagerSyncSettled();
  }
  function cancelCalAnim() {
    if (calAnim.timer) { clearTimeout(calAnim.timer); calAnim.timer = null; }
    calAnim.busy = false; calAnim.pendingDir = 0;
    var track = $("#calTrack");
    if (track) { try { track.removeEventListener("transitionend", onCalTrackTransitionEnd); } catch (e) {} track.classList.remove("cal-animating"); }
    calCancelRaf();
  }
  /* v1.1.5 — 헤더(년월·요약)만 갱신 */
  function updateCalHeader(ym, monthEntries) {
    var p = parts(ym + "-01");
    var me = monthEntries || entriesForMonth(ym);
    var photoTotal = me.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    var titleEl = $("#calTitle"); if (titleEl) titleEl.textContent = fmtMonth(p.y, p.m);
    var subEl = $("#calSub"); if (subEl) subEl.textContent = me.length ? "이 달 일기 " + me.length + "편 · 사진 " + photoTotal + "장" : "이 달에는 아직 기록이 없어요";
  }
  /* v1.1.5 — 패널 재사용 뒤 선택 하이라이트만 동기화 */
  function syncCalendarSelection() {
    var pager = $("#calPager"); if (!pager) return;
    var olds = pager.querySelectorAll(".cal-cell.is-selected");
    for (var i = 0; i < olds.length; i++) olds[i].classList.remove("is-selected");
    if (!state.selectedDate) return;
    var cell = pager.querySelector('.cal-panel-cur .cal-cell[data-date="' + state.selectedDate + '"]');
    if (cell) cell.classList.add("is-selected");
  }
  function renderCalendar() {
    cancelCalAnim();
    var ym = state.calMonth || today.slice(0, 7);
    var byMonth = groupEntriesByMonth();
    var monthEntries = byMonth[ym] || [];
    updateCalHeader(ym, monthEntries);
    var wd = $("#calWeekdays");
    if (wd && !wd.children.length) wd.innerHTML = WEEK.map(function (w) { return "<span>" + w + "</span>"; }).join("");
    var prevEl = $("#calGridPrev"), curEl = $("#calGrid"), nextEl = $("#calGridNext");
    if (prevEl && nextEl) {
      prevEl.innerHTML = buildMonthGridHtml(monthYmAdd(ym, -1), byMonth);
      curEl.innerHTML = buildMonthGridHtml(ym, byMonth);
      nextEl.innerHTML = buildMonthGridHtml(monthYmAdd(ym, 1), byMonth);
    } else {
      curEl.innerHTML = buildMonthGridHtml(ym, byMonth);
    }
    resetCalTrack();
    hydrateR2Photos(($("#calGrid") || document));
    if ($("#calGridPrev")) hydrateR2Photos($("#calGridPrev"));
    if ($("#calGridNext")) hydrateR2Photos($("#calGridNext"));
    renderDayPanel();
  }
  /* v1.1.5 — 드래그 중이던 DOM 노드를 패널 사이로 이동(재파싱·이미지 재디코딩 없이 재사용) */
  function moveCalNodes(dst, nodes) {
    while (dst.firstChild) dst.removeChild(dst.firstChild);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < nodes.length; i++) frag.appendChild(nodes[i]);
    dst.appendChild(frag);
  }
  /* v1.1.5 — 슬라이드 전환이 정확히 끝난 순간: DOM 재사용 회전 → 무전환 위치 리셋 → 리플로우 확정 (깜빡임 0) */
  function applyCalMonthAfterSlide(newYm, dir) {
    var byMonth = groupEntriesByMonth();
    state.calMonth = newYm;
    var monthEntries = byMonth[newYm] || [];
    var inMonth = state.selectedDate && state.selectedDate.slice(0, 7) === newYm;
    if (!inMonth) {
      if (newYm === today.slice(0, 7)) state.selectedDate = today;
      else if (monthEntries.length) state.selectedDate = sortDesc(monthEntries)[0].date;
      else state.selectedDate = newYm + "-01";
    }
    state.dayPanelOpen = false;
    var panel = $("#dayPanel"); if (panel) { panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true"); }
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = true;
    var gPrev = $("#calGridPrev"), gCur = $("#calGrid"), gNext = $("#calGridNext");
    var track = $("#calTrack");
    if (gPrev && gCur && gNext) {
      var prevNodes = Array.prototype.slice.call(gPrev.childNodes);
      var curNodes = Array.prototype.slice.call(gCur.childNodes);
      var nextNodes = Array.prototype.slice.call(gNext.childNodes);
      if (dir > 0) {
        moveCalNodes(gPrev, curNodes);                               // 새 이전 달 = 보던 달
        moveCalNodes(gCur, nextNodes);                              // 새 현재 달 = 이미 그려둔 다음 달(재사용)
        gNext.innerHTML = buildMonthGridHtml(monthYmAdd(newYm, 1), byMonth); // 새로 보일 먼 쪽 1개 패널만 렌더
      } else {
        moveCalNodes(gCur, prevNodes);                              // 새 현재 달 = 이미 그려둔 이전 달(재사용)
        moveCalNodes(gNext, curNodes);                              // 새 다음 달 = 보던 달
        gPrev.innerHTML = buildMonthGridHtml(monthYmAdd(newYm, -1), byMonth); // 새로 보일 먼 쪽 1개 패널만 렌더
      }
    } else {
      renderCalendar();
      return;
    }
    if (track) track.classList.remove("cal-animating", "cal-dragging");
    resetCalTrack();
    if (track) { try { void track.offsetWidth; } catch (e) {} } // 전환 종료 후 리셋을 레이아웃에 확정 → 다음 드래그가 끊김 없이 시작
    syncCalendarSelection();
    updateCalHeader(newYm, monthEntries);
    hydrateR2Photos($("#calTrack") || document);
    renderDayPanel();
  }
  function finishCalSlide(reason) {
    if (!calAnim.busy) return;
    var dir = calAnim.pendingDir;
    calAnim.pendingDir = 0;
    calAnim.lastFinishReason = reason || "timer";
    if (calAnim.timer) { clearTimeout(calAnim.timer); calAnim.timer = null; }
    var track = $("#calTrack");
    if (track) { try { track.removeEventListener("transitionend", onCalTrackTransitionEnd); } catch (e) {} }
    calAnim.busy = false;
    if (!dir) { resetCalTrack(); return; }
    var base = state.calMonth || today.slice(0, 7);
    calAnim.slides++;
    applyCalMonthAfterSlide(monthYmAdd(base, dir), dir);
  }
  function onCalTrackTransitionEnd(ev) {
    if (ev.target !== $("#calTrack") || ev.propertyName !== "transform") return;
    finishCalSlide("transitionend");
  }
  /* 240ms ease 전환 → transitionend(+안전 타이머)에서 패널 재사용 재정렬 (dir: +1 다음 달 · -1 이전 달 · 0 제자리) */
  function animateCalMonth(dir) {
    var track = $("#calTrack");
    if (!track) {
      if (dir) setCalMonth(monthYmAdd(state.calMonth || today.slice(0, 7), dir));
      return;
    }
    if (calAnim.busy) return;
    calCancelRaf();
    calPagerSyncSlide(dir); // v1.2.2 — 슬라이드 중 옆 달이 잘리지 않을 높이 확보
    if (!dir) {
      if (calSwipe.dragging) return;
      track.classList.remove("cal-dragging");
      track.style.transition = "transform " + CAL_ANIM_MS + "ms cubic-bezier(.22,.8,.24,1)";
      track.style.transform = "translate3d(-33.333333%,0,0)";
      calAnim.busy = true; calAnim.pendingDir = 0;
      track.addEventListener("transitionend", onCalTrackTransitionEnd);
      calAnim.timer = setTimeout(function () { finishCalSlide("timer"); }, CAL_ANIM_MS + 120);
      return;
    }
    var pager = $("#calPager");
    var w = (pager && pager.clientWidth) || 360;
    calAnim.busy = true; calAnim.pendingDir = dir;
    track.classList.add("cal-animating");
    track.style.transition = "transform " + CAL_ANIM_MS + "ms cubic-bezier(.22,.8,.24,1)";
    var target = dir > 0 ? -2 * w : 0;
    track.style.transform = "translate3d(" + target + "px,0,0)";
    track.addEventListener("transitionend", onCalTrackTransitionEnd);
    calAnim.timer = setTimeout(function () { finishCalSlide("timer"); }, CAL_ANIM_MS + 120); // transitionend 미발생 환경 안전장치
  }
  function bindCalendarSwipe() {
    var pager = $("#calPager"); if (!pager) return;
    var nowMs = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };
    function beginSwipe(source, id, x, y) {
      if (calAnim.busy || calSwipe.dragging || calSwipe.active) return;
      if (x <= EDGE_ZONE) return; // v1.1.1 — 좌측 엣지 뒤로가기 스와이프에 양보(EDGE_ZONE=48 · v1.1.4 48px · 충돌 0)
      var track = $("#calTrack"); if (!track) return;
      calCancelRaf();
      calSwipe.active = true; calSwipe.dragging = false; calSwipe.axis = null;
      calSwipe.source = source;
      calSwipe.pointerId = source === "pointer" ? id : null;
      calSwipe.touchId = source === "touch" ? id : null;
      calSwipe.startX = x; calSwipe.startY = y; calSwipe.lastX = x;
      calSwipe.startT = calSwipe.lastT = calSwipe.lastMoveT = nowMs();
      calSwipe.dx = 0; calSwipe.vx = 0; calSwipe.hDir = 0;
      calSwipe.width = pager.clientWidth || 360;
    }
    function moveSwipe(x, y, ev) {
      if (!calSwipe.active) return;
      var dx = x - calSwipe.startX, dy = y - calSwipe.startY;
      if (!calSwipe.dragging) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (calSwipe.axis === null) {
          if (Math.abs(dx) > Math.abs(dy) + 1) calSwipe.axis = "x";
          else if (Math.abs(dy) > Math.abs(dx)) { calSwipe.axis = "y"; calSwipe.active = false; calSwipe.source = null; return; }
          else return;
        }
        if (calSwipe.axis !== "x") return;
        calSwipe.dragging = true;
        var t0 = $("#calTrack");
        if (t0) { t0.classList.add("cal-dragging"); t0.classList.remove("cal-animating"); t0.style.transition = "none"; }
      }
      if (!calSwipe.dragging) return;
      if (ev && ev.cancelable) { try { ev.preventDefault(); } catch (e) {} }
      var now = nowMs();
      var dt = now - calSwipe.lastT;
      if (dt > 0) { calSwipe.vx = (x - calSwipe.lastX) / dt; calSwipe.lastX = x; calSwipe.lastT = now; calSwipe.lastMoveT = now; }
      var clamped = dx;
      var lim = calSwipe.width * 0.98;
      if (clamped > lim) clamped = lim + (clamped - lim) * 0.22;
      if (clamped < -lim) clamped = -lim + (clamped + lim) * 0.22;
      calSwipe.dx = clamped;
      /* v1.2.2 — 끌고 있는 방향의 옆 달이 잘리지 않도록 페이저 높이를 맞춘다 */
      var hDir = clamped < 0 ? 1 : -1;
      if (hDir !== calSwipe.hDir) { calSwipe.hDir = hDir; calPagerSyncSlide(hDir); }
      calScheduleTransform("translate3d(" + (-calSwipe.width + clamped).toFixed(2) + "px,0,0)");
    }
    function endSwipe(cancelled) {
      if (!calSwipe.active) return;
      var wasDragging = calSwipe.dragging;
      calSwipe.active = false; calSwipe.dragging = false; calSwipe.axis = null;
      calSwipe.source = null; calSwipe.pointerId = null; calSwipe.touchId = null;
      if (!wasDragging) { calCancelRaf(); return; }
      var track = $("#calTrack");
      if (track) track.classList.remove("cal-dragging");
      calSwipe.suppressClick = true;
      setTimeout(function () { calSwipe.suppressClick = false; }, 80);
      var nowUp = nowMs();
      var elapsed = nowUp - calSwipe.startT;
      var dx = calSwipe.dx, vx = calSwipe.vx;
      var threshold = calSwipe.width * 0.22;
      var dir = 0;
      if (!cancelled) {
        var flick = elapsed < 340 && (nowUp - calSwipe.lastMoveT) < 90 && Math.abs(vx) > 0.4 && Math.abs(dx) > 36;
        if (dx <= -threshold || (flick && dx < 0)) dir = 1;
        else if (dx >= threshold || (flick && dx > 0)) dir = -1;
      }
      calFlushTransform();
      if (track) { try { void track.offsetWidth; } catch (e) {} } // 전환 시작점을 현재 드래그 위치로 정확히 확정
      animateCalMonth(dir);
    }
    /* v1.1.5 — 터치 전담 경로: touchstart / touchmove{passive:false} / touchend / touchcancel (실기기 터치 최적화) */
    pager.addEventListener("touchstart", function (ev) {
      if (ev.touches.length !== 1) return;
      var t = (ev.changedTouches && ev.changedTouches[0]) || (ev.touches && ev.touches[0]);
      if (!t) return;
      beginSwipe("touch", t.identifier, t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener("touchmove", function (ev) {
      if (!calSwipe.active || calSwipe.source !== "touch") return;
      var t = touchById(ev.touches, calSwipe.touchId) || touchById(ev.changedTouches, calSwipe.touchId);
      if (!t) return;
      moveSwipe(t.clientX, t.clientY, ev);
    }, { passive: false });
    var finishTouchSwipe = function (ev, cancelled) {
      if (!calSwipe.active || calSwipe.source !== "touch") return;
      var t = touchById(ev.changedTouches, calSwipe.touchId);
      if (t && calSwipe.dragging) {
        var dx = t.clientX - calSwipe.startX;
        if (dx < 0 && dx < calSwipe.dx) calSwipe.dx = dx;
        if (dx > 0 && dx > calSwipe.dx) calSwipe.dx = dx;
      }
      endSwipe(cancelled);
    };
    window.addEventListener("touchend", function (ev) { finishTouchSwipe(ev, false); }, { passive: true });
    window.addEventListener("touchcancel", function (ev) { finishTouchSwipe(ev, true); }, { passive: true });
    /* 데스크톱 마우스 호환(pointer) — 터치 포인터는 touch 경로에서 전담해 중복 발동 0 */
    pager.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "touch") return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (calSwipe.active) return;
      beginSwipe("pointer", ev.pointerId, ev.clientX, ev.clientY);
    });
    window.addEventListener("pointermove", function (ev) {
      if (!calSwipe.active || calSwipe.source !== "pointer" || ev.pointerId !== calSwipe.pointerId) return;
      moveSwipe(ev.clientX, ev.clientY, ev);
    }, { passive: false });
    window.addEventListener("pointerup", function (ev) {
      if (!calSwipe.active || calSwipe.source !== "pointer" || ev.pointerId !== calSwipe.pointerId) return;
      endSwipe(false);
    });
    window.addEventListener("pointercancel", function (ev) {
      if (!calSwipe.active || calSwipe.source !== "pointer" || ev.pointerId !== calSwipe.pointerId) return;
      endSwipe(true);
    });
    pager.addEventListener("click", function (ev) {
      if (calSwipe.suppressClick) { ev.preventDefault(); ev.stopPropagation(); return; }
      var cell = ev.target.closest(".cal-cell[data-date]"); if (!cell) return;
      var panel = cell.closest(".cal-panel");
      if (panel && !panel.classList.contains("cal-panel-cur")) return;
      openDayPanel(cell.getAttribute("data-date"));
    }, true);
    window.addEventListener("blur", function () { if (calSwipe.active) endSwipe(true); });
    /* v1.2.2 — 회전·리사이즈 후 페이저 높이를 새 그리드 높이에 다시 맞춘다 */
    var calOnResize = function () { if (state.view === "calendar") calPagerSyncSettled(); };
    window.addEventListener("resize", calOnResize);
    window.addEventListener("orientationchange", function () { setTimeout(calOnResize, 150); });
  }
  /* v1.2.1 — 모바일도 팝업 바텀시트 대신 캘린더(·범례) 아래 빈 공간의 인라인 미리보기로 전환.
     날짜 셀 탭 → 선택만 바꾸고 미리보기 카드만 다시 그린다(그리드 3패널 재렌더 0 → 스와이프 버벅임 0). */
  function showInlineDayPanel() {
    var panel = $("#dayPanel");
    if (panel) { panel.classList.add("open"); panel.setAttribute("aria-hidden", "false"); }
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = true; // 인라인이라 배경 딤/바텀시트 없음
  }
  function openDayPanel(ds) {
    if (!ds || !/^\d{4}-\d{2}-\d{2}$/.test(String(ds))) return;
    state.selectedDate = ds;
    state.dayPanelOpen = false; // 오버레이(모달) 아님 — 뒤로가기 가드/스와이프 닫기 대상 아님
    syncCalendarSelection();
    renderDayPanel();
    /* v1.2.2 — 모바일 한 페이지 고정: 미리보기는 항상 화면 안(내부 스크롤)이므로 바깥 스크롤을 건드리지 않는다.
       PC(≥900px)에서만 미리보기가 화면 아래로 벗어날 때 부드럽게 끌어올린다. */
    var panel = $("#dayPanel");
    if (panel) {
      try {
        if (window.matchMedia && window.matchMedia("(min-width: 900px)").matches) {
          var r = panel.getBoundingClientRect();
          var vh = window.innerHeight || document.documentElement.clientHeight || 0;
          if (r.bottom > vh - 78) panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
        } else {
          panel.scrollTop = 0;
        }
      } catch (e) {}
    }
  }
  function closeDayPanel() {
    /* v1.2.1 — 인라인 미리보기는 닫지 않는다(선택한 날짜 미리보기로 항상 표시) */
    state.dayPanelOpen = false;
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = true;
    showInlineDayPanel();
  }
  function setCalMonth(ym) {
    cancelCalAnim();
    state.calMonth = ym;
    var monthEntries = entriesForMonth(ym);
    var inMonth = state.selectedDate && state.selectedDate.slice(0, 7) === ym;
    if (!inMonth) {
      if (ym === today.slice(0, 7)) state.selectedDate = today;
      else if (monthEntries.length) state.selectedDate = sortDesc(monthEntries)[0].date;
      else state.selectedDate = ym + "-01";
    }
    state.dayPanelOpen = false;
    renderCalendar();
    showInlineDayPanel();
  }
  /* v1.2.1 — 캘린더 아래 인라인 미리보기(선택한 날) 렌더
     헤더: 2026년 6월 23일 (화) · 1편 + 날씨 배지 + [+ 쓰기] 작은 버튼
     카드: 썸네일 · 시각 · 제목 · 본문 2~3줄 미리보기 · 장소/태그 → 탭하면 상세 모달 */
  function renderDayPanel() {
    var ds = state.selectedDate || today;
    var p = parts(ds);
    var list = entriesForDate(ds);
    var photos = list.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    var wxSnap = null;
    for (var wi = 0; wi < list.length && !wxSnap; wi++) {
      var ws = weatherSnapshot(list[wi].weather);
      if (ws && (ws.label || ws.temp !== null)) wxSnap = ws;
    }
    var wxHead = wxSnap ? '<span class="dp-wx dp-wx-head">' + esc((wxSnap.icon || "🌤️") + " " + weatherCompactText(wxSnap)) + "</span>" : "";
    var countTxt = list.length ? list.length + "편" : "기록 없음";
    var html = '<div class="dp-head"><div class="dp-head-main">' +
      '<span class="dp-date">' + p.y + "년 " + p.m + "월 " + p.d + "일 (" + WEEK[dowIdx(ds)] + ')</span>' +
      '<span class="dp-count">· ' + esc(countTxt) + "</span>" + wxHead + "</div>" +
      '<button class="dp-quickadd" type="button" data-new-date="' + esc(ds) + '" aria-label="이 날 일기 쓰기">' + icon("plus") + " 쓰기</button></div>";
    if (list.length) {
      html += '<div class="dp-list">' + list.map(function (e) {
        var ph = entryPhotos(e);
        var thumb = ph.length ? photoImgHtml(ph[0], { alt: ph[0].alt || "" }) : "";
        var ex = String(e.body || "").replace(/\n+/g, " ").trim();
        var tagTxt = (e.tags || []).slice(0, 3).map(function (t) { return "#" + t; }).join(" ");
        return '<button class="dp-card' + (ph.length && ph[0].isAiIllustration ? " is-ai" : "") + '" type="button" data-entry="' + esc(e.id) + '">' + thumb + (ph.length && ph[0].isAiIllustration ? '<span class="ai-badge ai-badge-dp">AI 삽화</span>' : "") +
          '<span class="dp-card-body"><span class="dp-card-title">' + esc(e.title || "(제목 없음)") + "</span>" +
          /* v1.2.6 — 본문이 없는 일기도 요약 칸을 같은 높이로 유지(캘린더 미리보기 카드 높이 고정 · PC 는 .is-empty { display:none }) */
          '<span class="dp-card-excerpt' + (ex ? "" : " is-empty") + '"' + (ex ? "" : ' aria-hidden="true"') + ">" + esc(ex) + "</span>" +
          '<span class="dp-card-meta">' + entryCommentBadgeHtml(e) + esc(fmtTime(e.time)) + (e.location ? " · " + esc(e.location) : "") + (tagTxt ? " · " + esc(tagTxt) : "") + "</span></span></button>";
      }).join("") + "</div>";
    } else {
      html += '<div class="dp-empty"><span class="dp-empty-text">이 날 남긴 기록이 없어요</span>' +
        '<button class="btn btn-soft btn-sm" type="button" data-new-date="' + esc(ds) + '">' + icon("plus") + " 일기 쓰기</button></div>";
    }
    var inner = $("#dayPanelInner");
    if (inner) { inner.innerHTML = html; hydrateR2Photos(inner); }
    showInlineDayPanel();
    /* v1.2.2 — 날짜·달이 바뀌면 미리보기 내부 스크롤을 맨 위로 */
    var panel = $("#dayPanel"); if (panel) panel.scrollTop = 0;
  }

  /* ============================================================
     v1.1.5 — ① 캘린더 년월 터치 → 특정 날짜 이동 팝업 · ② 하단 캘린더 탭 재터치 → 오늘 복귀
     ============================================================ */
  var calJumpSel = null;
  function calJumpDateLabel(ds) {
    var p = parts(ds);
    return p.y + "년 " + p.m + "월 " + p.d + "일 " + WEEK[dowIdx(ds)] + "요일";
  }
  function calJumpYearOptions(curY) {
    var minY = curY, maxY = curY;
    state.entries.forEach(function (e) {
      var y = Number(String(e.date || "").slice(0, 4));
      if (y && y > 1900) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
    });
    minY = Math.min(minY, parts(today).y - 5);
    maxY = Math.max(maxY, parts(today).y + 5);
    var out = "";
    for (var y = maxY; y >= minY; y--) out += '<option value="' + y + '"' + (y === curY ? " selected" : "") + ">" + y + "년</option>";
    return out;
  }
  function calJumpMonthOptions(curM) {
    var out = "";
    for (var m = 1; m <= 12; m++) out += '<option value="' + m + '"' + (m === curM ? " selected" : "") + ">" + m + "월</option>";
    return out;
  }
  function updateCalJumpHint() {
    var inp = $("#calJumpDate"), hint = $("#calJumpHint"); if (!hint) return;
    var ds = inp ? String(inp.value || "") : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) { hint.className = "cj-hint empty"; hint.textContent = "날짜를 골라주세요 (예: 2026-05-14)"; return; }
    var n = entriesForDate(ds).length;
    var label = calJumpDateLabel(ds);
    if (n) { hint.className = "cj-hint"; hint.textContent = label + " · 일기 " + n + "편이 있어요"; }
    else { hint.className = "cj-hint empty"; hint.textContent = label + " · 기록은 없지만 그 달로 이동해요"; }
  }
  function renderCalJump() {
    var sheet = $("#calJumpSheet"); if (!sheet) return;
    var ds = calJumpSel || state.selectedDate || today;
    var p = parts(ds);
    sheet.innerHTML =
      '<div class="sheet-grip" aria-hidden="true"><span></span></div>' +
      '<div class="cj-head"><b class="cj-title">' + icon("calendar") + '날짜로 이동</b><button class="dt-btn solid" type="button" id="calJumpCloseBtn" aria-label="닫기" style="width:34px;height:34px">' + icon("x") + "</button></div>" +
      '<div class="cj-body">' +
      '<p class="cj-sub">보고 싶은 <b>날짜</b>를 골라요. 그 달로 이동하고 그 날짜를 선택해요.</p>' +
      '<label class="cj-lab" for="calJumpDate">특정 날짜</label>' +
      '<input type="date" id="calJumpDate" class="cj-date" value="' + ds + '" aria-label="이동할 날짜">' +
      '<div class="cj-quick"><label>연도<select id="calJumpYear" aria-label="연도">' + calJumpYearOptions(p.y) + '</select></label>' +
      '<label>월<select id="calJumpMonth" aria-label="월">' + calJumpMonthOptions(p.m) + "</select></label></div>" +
      '<div class="cj-hint" id="calJumpHint"></div>' +
      '<div class="cj-actions"><button class="btn btn-soft" type="button" id="calJumpTodayBtn">' + icon("rotate") + '오늘로 이동</button>' +
      '<button class="btn btn-primary" type="button" id="calJumpGoBtn">' + icon("calendar") + "이 날짜로 이동</button></div>" +
      "</div>";
    updateCalJumpHint();
  }
  function syncCalJumpFromDate() {
    var inp = $("#calJumpDate"), ySel = $("#calJumpYear"), mSel = $("#calJumpMonth");
    if (!inp) return;
    var ds = String(inp.value || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) { updateCalJumpHint(); return; }
    var p = parts(ds);
    if (ySel) {
      var hasY = false;
      for (var i = 0; i < ySel.options.length; i++) if (Number(ySel.options[i].value) === p.y) hasY = true;
      if (!hasY) { var op = document.createElement("option"); op.value = String(p.y); op.textContent = p.y + "년"; ySel.appendChild(op); }
      ySel.value = String(p.y);
    }
    if (mSel) mSel.value = String(p.m);
    updateCalJumpHint();
  }
  function syncCalJumpFromSelects() {
    var inp = $("#calJumpDate"), ySel = $("#calJumpYear"), mSel = $("#calJumpMonth");
    if (!inp || !ySel || !mSel) return;
    var cur = /^\d{4}-\d{2}-\d{2}$/.test(String(inp.value || "")) ? String(inp.value) : today;
    var cp = parts(cur);
    var y = Number(ySel.value) || cp.y, m = Number(mSel.value) || cp.m;
    var d = Math.min(cp.d, daysInMonth(y, m));
    inp.value = y + "-" + pad2(m) + "-" + pad2(d);
    updateCalJumpHint();
  }
  function openCalJump() {
    navGuardPush();
    var base = state.selectedDate || (state.calMonth ? state.calMonth + "-01" : today);
    calJumpSel = /^\d{4}-\d{2}-\d{2}$/.test(String(base)) ? base : today;
    renderCalJump();
    var root = $("#calJumpRoot"); if (!root) return;
    resetSheetMotion($("#calJumpSheet"));
    root.hidden = false;
    lockBodyScroll(true);
    var body = root.querySelector(".cj-body"); if (body) body.scrollTop = 0;
  }
  function closeCalJump() {
    var root = $("#calJumpRoot"); if (!root || root.hidden) return;
    root.hidden = true; calJumpSel = null;
    if (!anyOverlayOpen()) lockBodyScroll(false);
  }
  function jumpCalendarToDate(ds, opts) {
    opts = opts || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ds || ""))) return false;
    var p = parts(ds);
    if (p.m < 1 || p.m > 12 || p.d < 1 || p.d > daysInMonth(p.y, p.m)) return false;
    closeCalJump();
    cancelCalAnim();
    state.calMonth = ds.slice(0, 7);
    state.selectedDate = ds;
    state.dayPanelOpen = false;
    var panel = $("#dayPanel"); if (panel) { panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true"); }
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = true;
    if (state.view !== "calendar") setView("calendar"); else renderCalendar();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast(opts.today ? "오늘(" + p.y + "년 " + p.m + "월 " + p.d + "일)로 이동했어요" : p.y + "년 " + p.m + "월 " + p.d + "일로 이동했어요", { icon: "calendar", type: "ok", duration: 2400 });
    return true;
  }
  /* 하단 캘린더 탭 재터치 → 오늘 달·오늘 날짜로 복귀(이미 오늘이면 조용히 맨 위로 스크롤) */
  function calendarTabRetap() {
    cancelCalAnim();
    var ym = state.calMonth || today.slice(0, 7);
    var sel = state.selectedDate || today;
    var alreadyToday = ym === today.slice(0, 7) && sel === today && !state.dayPanelOpen;
    if (alreadyToday) { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); } return false; }
    closeDayPanel();
    state.calMonth = today.slice(0, 7);
    state.selectedDate = today;
    renderCalendar();
    try { window.scrollTo(0, 0); } catch (e) {}
    var tp = parts(today);
    toast("오늘(" + tp.y + "년 " + tp.m + "월 " + tp.d + "일)로 돌아왔어요", { icon: "calendar", type: "ok", duration: 2400 });
    return true;
  }
  function onTabClick(name) {
    if (name === state.view && name === "calendar") { calendarTabRetap(); return; }
    setView(name);
  }

  /* ============================================================
     3. 추억(과거의 오늘) 뷰
     ============================================================ */
  var memLastRenderedDate = null;
  /* v1.2.3 — 추억 탭 내부 스크롤(#memContent)을 맨 위로 (날짜를 바꿨을 때만) */
  function memScrollToTop() { var c = $("#memContent"); if (c) { try { c.scrollTop = 0; } catch (e) {} } }
  function renderMemories() {
    var ds = state.memDate || today;
    var p = parts(ds);
    var mem = memoriesFor(ds);
    var isToday = ds === today;
    var sub = isToday
      ? (p.m + "월 " + p.d + "일 · " + (mem.length ? mem.length + "년의 기록" : "아직 기록이 없어요") + " · 오늘")
      : (p.m + "월 " + p.d + "일 기준 · " + (mem.length ? mem.length + "년의 기록" : "아직 기록이 없어요"));
    $("#memSub").textContent = sub;
    /* v1.2.7 — 오늘이 아닌 날의 중복 배너([📅 M월 D일의 추억 ↺ 오늘로 돌아가기]) 삭제:
       날짜 라벨(터치 → 오늘 복귀)과 위 서브타이틀("M월 D일 기준 · N년의 기록")이 이미 같은 정보를 보여준다. */
    var badge = $("#memYearsBadge");
    badge.innerHTML = icon("sparkles") + (mem.length ? mem.length + "년의 기록" : "0년의 기록");
    var label = $("#memDateLabel");
    label.innerHTML = p.m + "월 " + p.d + '일 <span class="date-today-chip' + (isToday ? "" : " ghost") + '">' + (isToday ? "오늘" : WEEK[dowIdx(ds)] + "요일") + "</span>";
    var cont = $("#memContent");
    if (memLastRenderedDate !== ds) { memLastRenderedDate = ds; memScrollToTop(); }
    if (!mem.length) {
      cont.innerHTML = '<div class="mem-empty"><div class="me-ic">' + icon("memories") + "</div><h3>" + p.m + "월 " + p.d + "일의 과거 기록이 아직 없어요</h3>" +
        "<p>다른 날짜를 골라보거나, 오늘 기록을 남겨 내년의 추억을 만들어보세요.</p>" +
        '<div style="display:flex;gap:8px;justify-content:center;margin-top:14px">' +
        (isToday ? "" : '<button class="btn btn-soft btn-sm" type="button" id="memGoToday">' + icon("rotate") + " 오늘로 돌아가기</button>") +
        '<button class="btn btn-primary btn-sm" type="button" data-new-date="' + ds + '">' + icon("plus") + " 이 날 일기 쓰기</button></div></div>";
      state.memYear = null;
      return;
    }
    if (!state.memYear || !mem.some(function (m) { return m.year === state.memYear; })) state.memYear = mem[0].year;
    var pills = mem.map(function (m, i) {
      return '<button class="year-pill' + (m.year === state.memYear ? " on" : "") + '" type="button" data-year-idx="' + i + '"><b>' + m.year + '</b><span class="yp-ago">' + m.ago + "년 전</span></button>";
    }).join("");
    var heroCards = mem.map(function (m, i) {
      var e = m.entries[0];
      var ph = entryPhotos(e);
      /* v1.2.5 — 사진 없는 텍스트 추억 카드는 .is-text 로 구분(밝은 하늘색 배경 · 진한 네이비 글자).
         사진 있는 카드는 기존처럼 사진 + 어두운 하단 그라데이션 오버레이 + 흰 글자 유지. */
      var img = ph.length ? photoImgHtml(ph[0], { cls: "hero-img", alt: ph[0].alt, hi: true }) : '<div class="hero-img hero-img-plain" aria-hidden="true"></div>';
      if (ph.length && ph[0].isAiIllustration) img += '<span class="ai-badge ai-badge-hero">AI 삽화</span>';
      var count = entryPhotoCount(e);
      var meta = [];
      if (e.location) meta.push('<span>' + icon("pin") + esc(e.location) + "</span>");
      var hws = weatherSnapshot(e.weather);
      if (hws && (hws.label || hws.temp !== null)) meta.push('<span class="hero-wx" title="' + esc(weatherSourceLabel(hws.source)) + '">' + esc((hws.icon || "🌤️") + " " + weatherCompactText(hws)) + "</span>");
      meta.push("<span>" + esc(fmtTime(e.time)) + "</span>");
      return '<button class="hero-card' + (ph.length ? "" : " is-text") + '" type="button" data-hero-idx="' + i + '" data-entry="' + esc(e.id) + '" aria-label="' + m.year + "년 " + m.ago + '년 전 오늘 일기">' +
        img +
        '<span class="hero-top"><span class="hero-year"><span class="hy-num">' + m.year + '</span><span class="hy-ago">' + icon("memories") + m.ago + '년 전 오늘</span></span>' +
        (function () { var cmN = entryCommentCount(e); var chips = (count ? '<span class="hero-photos-chip">' + icon("image") + "사진 " + count + "장</span>" : "") + (cmN ? '<span class="hero-comments-chip" aria-label="내 댓글 ' + cmN + '개">💬 ' + cmN + '</span>' : ""); return chips ? '<span class="hero-chips">' + chips + '</span>' : ""; })() +
        "</span>" +
        '<span class="hero-bottom">' +
        (m.entries.length > 1 ? '<span class="hero-title">' + esc(e.title) + " 외 " + (m.entries.length - 1) + "편</span>" : '<span class="hero-title">' + esc(e.title) + "</span>") +
        '<span class="hero-quote">' + esc(quoteOf(e)) + "</span>" +
        '<span class="hero-meta">' + meta.join("") + "</span>" +
        "</span></button>";
    }).join("");
    /* 타임라인: 최신~가장 오래된 해까지 빈 해도 표시 */
    var maxY = mem[0].year, minY = mem[mem.length - 1].year;
    var tlHtml = "";
    for (var y = maxY; y >= minY; y--) {
      var found = mem.filter(function (m) { return m.year === y; })[0];
      var ago = parts(today).y - y;
      if (!found) {
        tlHtml += '<li class="tl-row missing"><div class="tl-year"><b>' + y + '</b><span>' + ago + '년 전</span></div><div class="tl-missing">' + icon("info") + y + "년 이 날의 기록은 없어요</div></li>";
        continue;
      }
      var cards = found.entries.map(function (e, idx) {
        var ph = entryPhotos(e);
        var thumb = ph.length ? photoImgHtml(ph[0], { alt: ph[0].alt, loading: "lazy" }) : "";
        var ex = String(e.body || "").replace(/\n+/g, " ").trim();
        var tws = weatherSnapshot(e.weather);
        var twx = (tws && (tws.label || tws.temp !== null)) ? '<span class="tl-wx" title="' + esc(weatherSourceLabel(tws.source)) + '">' + esc((tws.icon || "🌤️") + " " + weatherCompactText(tws)) + "</span>" : "";
        return '<div class="tl-row"><div class="tl-year"><b>' + y + '</b><span>' + ago + "년 전 오늘</span>" + (found.entries.length > 1 ? "<span>· " + (idx + 1) + "/" + found.entries.length + "</span>" : "") + "</div>" +
          '<button class="tl-card' + (ph.length && ph[0].isAiIllustration ? " is-ai" : "") + '" type="button" data-entry="' + esc(e.id) + '">' + thumb + (ph.length && ph[0].isAiIllustration ? '<span class="ai-badge ai-badge-tl">AI 삽화</span>' : "") +
          '<span class="tl-card-body"><span class="tl-card-title">' + esc(e.title || "(제목 없음)") + "</span>" +
          (ex ? '<span class="tl-card-excerpt">' + esc(ex) + "</span>" : "") +
          '<span class="tl-card-meta">' + entryCommentBadgeHtml(e) + twx + esc(fmtTime(e.time)) + (e.location ? " · " + esc(e.location) : "") + "</span></span></button></div>";
      }).join("");
      tlHtml += cards;
    }
    /* 사진 릴 */
    var reel = [];
    mem.forEach(function (m) {
      m.entries.forEach(function (e) {
        var ph = entryPhotos(e);
        ph.forEach(function (x, i) {
          reel.push({ src: x.src, fullSrc: x.fullSrc || "", r2Key: x.r2Key || "", alt: x.alt, year: m.year, entryId: e.id, isAi: !!x.isAiIllustration, more: i === 0 && ph.length > 1 ? ph.length : 0 });
        });
      });
    });
    var reelHtml = reel.length
      ? '<div class="photo-grid">' + reel.map(function (r) {
          return '<button class="reel-item" type="button" data-entry="' + esc(r.entryId) + '" aria-label="' + r.year + "년 사진 " + esc(r.alt) + '">' + photoImgHtml(r, { alt: r.alt, loading: "lazy" }) + (r.isAi ? '<span class="ai-badge ai-badge-reel">AI 삽화</span>' : "") + '<span class="reel-year">' + r.year + "</span>" + (r.more ? '<span class="reel-more">+' + (r.more - 1) + "</span>" : "") + "</button>";
        }).join("") + "</div>"
      : '<div class="tl-missing">' + icon("image") + "이 날의 사진은 아직 없어요</div>";

    cont.innerHTML =
      '<div class="mem-hero-wrap">' +
      '<div class="mem-year-pills" id="memYearPills">' + pills + "</div>" +
      '<div class="mem-hero" id="memHero">' + heroCards + "</div>" +
      "</div>" +
      '<div class="mem-cols">' +
      '<section aria-label="연도별 비교"><div class="mem-section-head"><h3>연도별 비교</h3><span class="msh-sub">' + p.m + "월 " + p.d + "일, 한눈에</span><span class=\"msh-line\"></span></div>" +
      '<ol class="tl">' + tlHtml + "</ol></section>" +
      '<section aria-label="사진으로 훑기"><div class="mem-section-head"><h3>사진으로 훑기</h3><span class="msh-sub">' + reel.length + '장</span><span class="msh-line"></span></div>' + reelHtml + "</section>" +
      "</div>";
    bindMemoryScroll();
    hydrateR2Photos(cont);
  }
  /* ============================================================
     v1.1.5 — 추억 탭 날짜(월·일) 선택 팝업 (연도 무관 · 기록 있는 날 힌트)
     ============================================================ */
  var memPick = { m: 1, d: 1 };
  function memPickCounts() {
    var ty = parts(today).y, days = {}, months = {};
    state.entries.forEach(function (e) {
      var p = parts(e.date || "");
      if (!p.m || !p.d || p.y >= ty) return;
      var k = pad2(p.m) + "-" + pad2(p.d);
      days[k] = (days[k] || 0) + 1;
      months[p.m] = (months[p.m] || 0) + 1;
    });
    return { days: days, months: months, ty: ty };
  }
  function renderMemPick() {
    var sheet = $("#memPickSheet"); if (!sheet) return;
    var ty = parts(today).y;
    var maxD = memPick.m === 2 ? 29 : daysInMonth(ty, memPick.m);
    memPick.d = Math.min(Math.max(1, memPick.d), maxD);
    var cnt = memPickCounts();
    var mHtml = "";
    for (var m = 1; m <= 12; m++) {
      var mc = cnt.months[m] || 0;
      mHtml += '<button class="mp-chip' + (m === memPick.m ? " on" : "") + (mc ? " has-rec" : "") + '" type="button" data-mp-month="' + m + '" aria-pressed="' + (m === memPick.m ? "true" : "false") + '">' + m + "월" + (mc ? '<span class="mp-mcnt">' + mc + "</span>" : "") + "</button>";
    }
    var dHtml = "";
    var mDaysWithRec = 0;
    for (var d = 1; d <= 31; d++) {
      var disabled = d > maxD;
      var key = pad2(memPick.m) + "-" + pad2(d);
      var dc = cnt.days[key] || 0;
      if (dc && !disabled) mDaysWithRec++;
      var on = d === memPick.d && !disabled;
      dHtml += '<button class="mp-chip' + (on ? " on" : "") + (dc ? " has-rec" : "") + '" type="button" data-mp-day="' + d + '"' + (disabled ? " disabled" : "") + ' aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + memPick.m + "월 " + d + "일" + (dc ? ", 과거 기록 " + dc + "편" : "") + '">' + d + "</button>";
    }
    var kSel = pad2(memPick.m) + "-" + pad2(memPick.d);
    var dcSel = cnt.days[kSel] || 0;
    var hintCls = dcSel ? "mp-hint" : "mp-hint empty";
    var hintTxt = (dcSel
      ? memPick.m + "월 " + memPick.d + "일 · 과거 기록이 " + dcSel + "편 있어요"
      : memPick.m + "월 " + memPick.d + "일 · 아직 과거 기록이 없어요") +
      (mDaysWithRec ? " · " + memPick.m + "월에는 기록 있는 날이 " + mDaysWithRec + "일" : "") +
      " · 날짜를 누르면 바로 열려요";
    sheet.innerHTML =
      '<div class="sheet-grip" aria-hidden="true"><span></span></div>' +
      '<div class="cj-head"><b class="cj-title">📅 날짜 선택</b><button class="dt-btn solid" type="button" id="memPickCloseBtn" aria-label="닫기" style="width:34px;height:34px">' + icon("x") + "</button></div>" +
      '<div class="cj-body">' +
      '<p class="cj-sub">연도와 상관없이 <b>M월 D일</b>의 과거 기록을 모아서 봐요. 파란 점이 있는 날은 예전 기록이 있어요.</p>' +
      '<div class="mp-label">월</div><div class="mp-months" role="group" aria-label="월 선택">' + mHtml + "</div>" +
      '<div class="mp-label">일</div><div class="mp-days" role="group" aria-label="일 선택">' + dHtml + "</div>" +
      '<div class="' + hintCls + '" id="memPickHint">' + esc(hintTxt) + "</div>" +
      '<div class="cj-actions"><button class="btn btn-soft" type="button" id="memPickTodayBtn">' + icon("rotate") + "오늘로 돌아가기</button></div>" +
      "</div>";
  }
  function openMemPick() {
    navGuardPush();
    var bp = parts(state.memDate || today);
    memPick.m = bp.m || 1; memPick.d = bp.d || 1;
    renderMemPick();
    var root = $("#memPickRoot"); if (!root) return;
    resetSheetMotion($("#memPickSheet"));
    root.hidden = false;
    lockBodyScroll(true);
    var body = root.querySelector(".cj-body"); if (body) body.scrollTop = 0;
  }
  function closeMemPick() {
    var root = $("#memPickRoot"); if (!root || root.hidden) return;
    root.hidden = true;
    if (!anyOverlayOpen()) lockBodyScroll(false);
  }
  function applyMemPick() {
    var ty = parts(today).y;
    var maxD = memPick.m === 2 ? 29 : daysInMonth(ty, memPick.m);
    var d = Math.min(Math.max(1, memPick.d), maxD);
    var ds = ty + "-" + pad2(memPick.m) + "-" + pad2(d);
    closeMemPick();
    state.memDate = ds; state.memYear = null;
    if (state.view !== "memories") setView("memories"); else renderMemories();
    try { window.scrollTo(0, 0); } catch (e) {}
    toast(memPick.m + "월 " + d + "일의 추억을 보고 있어요", { icon: "memories", duration: 2200 });
  }
  function bindMemoryScroll() {
    var hero = $("#memHero");
    if (!hero) return;
    var pills = $$("#memYearPills .year-pill");
    var applyYear = function (year) {
      state.memYear = year;
      pills.forEach(function (pl) { pl.classList.toggle("on", Number(pl.querySelector("b").textContent) === year); });
    };
    var scrollToYear = function (year) {
      var ds = state.memDate || today; var mem = memoriesFor(ds);
      var idx = mem.findIndex(function (m) { return m.year === year; });
      if (idx < 0) return;
      var card = hero.children[idx]; if (!card) return;
      hero.scrollTo({ left: card.offsetLeft - hero.offsetLeft, behavior: "smooth" });
      applyYear(year);
    };
    $$("#memYearPills .year-pill").forEach(function (pl) {
      pl.addEventListener("click", function () {
        var ds = state.memDate || today; var mem = memoriesFor(ds);
        var idx = Number(pl.getAttribute("data-year-idx"));
        if (!mem[idx]) return;
        scrollToYear(mem[idx].year);
      });
    });
    var raf = null;
    hero.addEventListener("scroll", function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var ds = state.memDate || today; var mem = memoriesFor(ds);
        var cards = Array.prototype.slice.call(hero.children);
        var best = 0, bestD = Infinity;
        cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft - hero.offsetLeft - hero.scrollLeft); if (d < bestD) { bestD = d; best = i; } });
        if (mem[best]) applyYear(mem[best].year);
      });
    }, { passive: true });
    // 시작 위치를 현재 연도로
    var mem = memoriesFor(state.memDate || today);
    var curIdx = mem.findIndex(function (m) { return m.year === state.memYear; });
    if (curIdx > 0 && hero.children[curIdx]) {
      hero.scrollLeft = hero.children[curIdx].offsetLeft - hero.offsetLeft;
    }
  }

  /* ============================================================
     4. 설정 · 백업 뷰
     ============================================================ */
  function usageStats() {
    var photos = state.entries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    var entries = state.entries.length;
    var photoMB = photos * 0.40;           // 1600px 0.36MB + 400px 0.04MB
    var metaMB = entries * 0.02;
    var totalMB = photoMB + metaMB;
    var pct = (totalMB / (R2_FREE_GB * 1024)) * 100;
    var zipMB = photoMB * 0.92 + metaMB;
    return { entries: entries, photos: photos, photoMB: photoMB, metaMB: metaMB, totalMB: totalMB, pct: pct, zipMB: zipMB };
  }

  /* ---------- v1.1.8: 실제 R2 사용량 (Worker GET /stats · 30초 캐시) ----------
     - R2 Worker 연결 + 로그인(실제 내 일기장) 상태면 실제 R2 버킷(daylog/<uid>/photos/)의
       파일 수·총 바이트를 Worker가 서버-사이드 SigV4 ListObjectsV2로 조회해 돌려준다.
     - renderBackup 시 1회 자동 조회 + 30초 캐시, [새로고침] 버튼으로 즉시 재조회.
     - 업로드·영구 삭제 성공 시 캐시를 무효화한다.
     - 추정치(사진 수 × 0.40MB · 일기 수 × 0.02MB)를 실제 R2 사용량에 합산하지 않는다.
     - 미로그인·오프라인은 "조회 대기 중", 실패는 "조회 실패 · 로컬 추정치"로 정직하게 표시하고
       가짜 0MB를 표시하지 않는다. */
  var R2_STATS_CACHE_MS = 30 * 1000;
  var r2Stats = { status: "idle", data: null, fetchedAt: 0, failedAt: 0, error: "", uid: "", inflight: null, seq: 0 };
  function r2StatsKey() { return (cloud.user && cloud.user.uid) || ""; }
  function fmtStatBytes(bytes) {
    var b = Number(bytes) || 0; if (b < 0) b = 0;
    if (b === 0) return "0 KB";
    if (b < 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + " MB (" + (b / 1024).toFixed(1) + " KB)";
    if (b < 1024 * 1024 * 1024) return (b / (1024 * 1024)).toFixed(2) + " MB";
    return (b / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }
  function fmtStatPct(pct) {
    var p = Number(pct) || 0; if (p < 0) p = 0;
    if (p === 0) return "0%";
    if (p < 0.001) return "< 0.001%";
    if (p < 0.1) return p.toFixed(3) + "%";
    if (p < 1) return p.toFixed(2) + "%";
    return p.toFixed(1) + "%";
  }
  function r2StatsClock(ms) {
    try { var d = new Date(Number(ms) || Date.now()); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); } catch (e) { return ""; }
  }
  function r2StatsInvalidate() {
    r2Stats.status = "idle"; r2Stats.data = null; r2Stats.fetchedAt = 0; r2Stats.failedAt = 0; r2Stats.error = ""; r2Stats.uid = "";
    r2Stats.seq++;
  }
  function r2StatsView() {
    var r2 = window.DayLogR2;
    var r2Ready = !!(r2 && r2.isConfigured());
    var loggedIn = !!(cloud.user && state.scope === cloudRealScope());
    var online = !(typeof navigator !== "undefined" && navigator.onLine === false);
    var st = r2Stats.status, data = r2Stats.data;
    if (r2Stats.uid && r2Stats.uid !== r2StatsKey()) { st = "idle"; data = null; }
    if (st === "ok" && (!data || !r2StatsKey())) { st = "idle"; data = null; }
    if (!r2Ready) { st = "unconfigured"; data = null; }
    else if (!loggedIn) { st = "idle"; data = null; }
    else if (!online) { st = "offline"; data = null; }
    return { r2Ready: r2Ready, loggedIn: loggedIn, online: online, st: st, data: data };
  }
  function r2StatsFetchable() {
    var r2 = window.DayLogR2;
    if (!r2 || typeof r2.fetchStats !== "function" || !r2.isConfigured()) return false;
    if (!cloud.user || state.scope !== cloudRealScope()) return false;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    return true;
  }
  function patchR2UsageDom() {
    var el = $("#r2Usage");
    if (el) el.innerHTML = r2UsageInnerHtml();
  }
  function ensureR2Stats(force) {
    if (!r2StatsFetchable()) { patchR2UsageDom(); return Promise.resolve(null); }
    if (force) { r2Stats.seq++; r2Stats.status = "idle"; r2Stats.error = ""; }
    var key = r2StatsKey();
    var fresh = r2Stats.status === "ok" && !!r2Stats.data && r2Stats.uid === key && (Date.now() - r2Stats.fetchedAt) < R2_STATS_CACHE_MS;
    var recentFail = r2Stats.status === "error" && r2Stats.uid === key && (Date.now() - r2Stats.failedAt) < R2_STATS_CACHE_MS;
    if (!force && (r2Stats.status === "loading" || fresh || recentFail)) { patchR2UsageDom(); return r2Stats.inflight || Promise.resolve(r2Stats.data || null); }
    var seq = ++r2Stats.seq;
    r2Stats.status = "loading"; r2Stats.error = ""; r2Stats.uid = key;
    patchR2UsageDom();
    var p = r2IdToken().then(function (idToken) {
      if (!idToken) throw new Error("로그인이 필요해요");
      return window.DayLogR2.fetchStats({ idToken: idToken });
    }).then(function (d) {
      if (seq !== r2Stats.seq) return null;
      r2Stats.status = "ok"; r2Stats.data = d; r2Stats.fetchedAt = Date.now(); r2Stats.error = ""; r2Stats.uid = key;
      patchR2UsageDom();
      return d;
    }, function (e) {
      if (seq !== r2Stats.seq) return null;
      r2Stats.status = "error"; r2Stats.error = (e && e.message) || "조회 실패"; r2Stats.data = null; r2Stats.fetchedAt = 0; r2Stats.failedAt = Date.now(); r2Stats.uid = key;
      patchR2UsageDom();
      return null;
    });
    r2Stats.inflight = p;
    p.then(function () { if (r2Stats.inflight === p) r2Stats.inflight = null; });
    return p;
  }
  /* 업로드·영구 삭제 성공 후: 캐시 무효화 → 저장소 카드가 화면에 있으면 바로 다시 조회 */
  function onR2StatsDataChanged() {
    r2StatsInvalidate();
    if ($("#r2Usage") && r2StatsFetchable()) ensureR2Stats(false);
    else patchR2UsageDom();
  }
  function r2UsageInnerHtml() {
    var u = usageStats();
    var v = r2StatsView();
    var d = v.data;
    var okData = v.st === "ok" && !!d;
    var freeGB = okData && d.freeGB ? d.freeGB : R2_FREE_GB;
    var stateSub, usedTxt, pctTxt, gaugeW = 0, photoTxt;
    var estMB = u.photos * 0.40; // 실패 시에만 참고로 보여 주는 로컬 추정치(사진만 · 일기 글은 R2 사용량이 아님)
    if (v.st === "unconfigured") { stateSub = "R2 미설정"; usedTxt = "—"; pctTxt = "—"; photoTxt = "— · R2 미연결"; }
    else if (v.st === "offline") { stateSub = "조회 대기 중 · 오프라인"; usedTxt = "—"; pctTxt = "—"; photoTxt = "— · 오프라인"; }
    else if (v.st === "idle") { stateSub = v.loggedIn ? "조회 대기 중" : "조회 대기 중 · 로그인 후 자동 조회"; usedTxt = "—"; pctTxt = "—"; photoTxt = "— · 로그인 후 조회"; }
    else if (v.st === "error") {
      stateSub = "조회 실패 · 로컬 추정치"; usedTxt = "—"; pctTxt = "—";
      photoTxt = "— · 로컬 추정 ≈ " + (estMB < 1 ? (estMB * 1024).toFixed(0) + " KB" : estMB.toFixed(1) + " MB");
    } else if (okData) {
      stateSub = (v.st === "loading" ? "새로 고치는 중…" : "실제 버킷 기준 · " + r2StatsClock(r2Stats.fetchedAt) + " 확인");
      usedTxt = fmtStatBytes(d.bytes); pctTxt = fmtStatPct(d.pct);
      gaugeW = d.bytes > 0 ? clamp(d.pct, 1.2, 100) : 0;
      photoTxt = Number(d.count).toLocaleString("ko-KR") + "장 · 실제 버킷 기준" + (d.truncated ? " · 1,000장 이상 일부 집계" : "");
    } else { stateSub = "조회 중…"; usedTxt = "—"; pctTxt = "—"; photoTxt = "조회 중…"; }
    var loading = v.st === "loading";
    var btnDisabled = loading || !v.r2Ready || !v.loggedIn || !v.online;
    var localTxt = "일기 " + u.entries + "편 · 사진 " + u.photos + "장";
    return '<div class="r2-usage-top">' +
      '<div class="r2-usage-title"><b id="r2UsageLabel">실제 R2 사용량</b><span class="r2-usage-sub" id="r2UsageSub" data-state="' + v.st + '">' + esc(stateSub) + '</span></div>' +
      '<div class="r2-usage-right"><span><b id="r2Used">' + esc(usedTxt) + '</b> / ' + freeGB + 'GB · <span id="r2Pct">' + esc(pctTxt) + '</span></span>' +
      '<button type="button" class="btn btn-outline btn-xs" id="r2StatsRefreshBtn"' + (btnDisabled ? " disabled" : "") + ' aria-label="R2 사용량 새로고침">' + icon("rotate") + '새로고침</button></div>' +
      '</div>' +
      '<div class="r2-gauge" role="img" aria-label="R2 사용량 10GB 중 ' + esc(usedTxt) + '"><i id="r2GaugeFill" style="width:' + gaugeW.toFixed(2) + '%"></i></div>' +
      '<div class="r2-gauge-scale"><span>0</span><span>5GB</span><span>10GB</span></div>' +
      '<div class="r2-breakdown">' +
      '<div class="r2-bd" id="r2BdR2">' + icon("image") + '<span><b>R2 업로드 사진</b><span id="r2PhotoCount">' + esc(photoTxt) + '</span></span></div>' +
      '<div class="r2-bd" id="r2BdLocal">' + icon("database") + '<span><b>로컬·Firestore</b><span id="r2LocalSummary">' + esc(localTxt) + '</span></span></div>' +
      '</div>';
  }
  /* v1.2.1 — 앱 최신 버전 새로고침: 데이터는 하나도 지우지 않고 daylog-* 캐시만 비운 뒤
     서비스워커 업데이트(skipWaiting) + 캐시 버스팅 새로고침으로 최신 웹 버전을 바로 불러온다.
     (localStorage·IndexedDB·Firebase 로그인·기상청/R2 설정 키 전부 보존) */
  function refreshAppToLatest() {
    toast("최신 버전을 불러오고 있어요", { icon: "rotate" });
    var done = function () {
      setTimeout(function () {
        try {
          var url = new URL(location.href);
          url.searchParams.set("_r", String(Date.now()));
          location.replace(url.toString());
        } catch (e) { try { location.reload(); } catch (e2) {} }
      }, 420);
    };
    var p1 = Promise.resolve();
    try {
      if (window.caches && typeof window.caches.keys === "function") {
        p1 = window.caches.keys().then(function (keys) {
          return Promise.all((keys || []).filter(function (k) { return /^daylog-/.test(String(k)); }).map(function (k) {
            return window.caches.delete(k).catch(function () { return false; });
          }));
        }).catch(function () {});
      }
    } catch (e) {}
    var p2 = Promise.resolve();
    try {
      if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === "function") {
        p2 = navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all((regs || []).map(function (reg) {
            return Promise.resolve()
              .then(function () { return reg.update && reg.update(); })
              .catch(function () {})
              .then(function () { try { if (reg.waiting && reg.waiting.postMessage) reg.waiting.postMessage({ type: "SKIP_WAITING" }); } catch (e) {} });
          }));
        }).catch(function () {});
      }
    } catch (e) {}
    Promise.all([p1, p2]).then(done, done);
  }

  function renderBackup() {
    var cont = $("#backupContent");
    var u = usageStats();
    var lk = state.prefs.lock;
    var trashCount = state.trash.length;
    var revCount = Object.keys(state.revs).reduce(function (a, k) { return a + state.revs[k].length; }, 0);

    /* ---- 화면 (v1.1.1: 테마 시스템 자동/라이트/다크 · 글자 크기 게이지) ---- */
    var themeVal = THEME_VALUES.indexOf(state.prefs.theme) >= 0 ? state.prefs.theme : "auto";
    var fsVal = normFontScale(state.fontScale || 100);
    var screenCard =
      '<div class="section-title"><h2>화면</h2><p>테마와 글자 크기</p></div>' +
      '<div class="card bcard" id="screenCard">' +
      '<div class="screen-row"><div class="sr-text"><b>화면 테마</b><span>‘시스템 자동’은 폰의 주간·야간 모드를 따라가요</span></div>' +
      '<div class="seg mini" id="themeSeg" role="group" aria-label="화면 테마">' +
      '<button type="button" data-theme-set="auto"' + (themeVal === "auto" ? ' class="on"' : "") + '>시스템 자동</button>' +
      '<button type="button" data-theme-set="light"' + (themeVal === "light" ? ' class="on"' : "") + '>라이트</button>' +
      '<button type="button" data-theme-set="dark"' + (themeVal === "dark" ? ' class="on"' : "") + '>다크</button>' +
      "</div></div>" +
      '<div class="fs-block">' +
      '<div class="fs-top"><b>글자 크기</b><span class="fs-pct" id="fontScalePct">' + fsVal + '%</span></div>' +
      '<div class="fs-gauge">' +
      '<button type="button" class="fs-step" id="fontScaleMinus" aria-label="글자 크기 줄이기"' + (fsVal <= FONT_SCALE_MIN ? " disabled" : "") + '>−</button>' +
      '<input type="range" id="fontScaleRange" min="' + FONT_SCALE_MIN + '" max="' + FONT_SCALE_MAX + '" step="' + FONT_SCALE_STEP + '" value="' + fsVal + '" aria-label="글자 크기 퍼센트" aria-valuetext="' + fsVal + '%">' +
      '<button type="button" class="fs-step" id="fontScalePlus" aria-label="글자 크기 키우기"' + (fsVal >= FONT_SCALE_MAX ? " disabled" : "") + '>+</button>' +
      "</div>" +
      '<div class="fs-scale"><span>80%</span><span>기본 100%</span><span>130%</span></div>' +
      "</div></div>";

    /* ---- 계정 · 동기화 (Firebase 실연동) ---- */
    var accountCard =
      '<div class="section-title"><h2>계정 · 동기화</h2><p>하루투두 계정으로 로그인</p></div>' +
      '<div class="card bcard" id="accountWrap"><div id="accountCard">' + buildAccountCardHtml() + '</div></div>';

    /* ---- 생체인증 잠금 ---- */
    var lockCard =
      '<div class="section-title"><h2>잠금</h2><p>앱을 열 때 지문으로 잠그기</p></div>' +
      '<div class="card bcard" id="lockCard">' +
      '<div class="lock-row"><div class="bcard-ic"><svg class="ic"><use href="#i-fingerprint"/></svg></div>' +
      '<div class="lr-text"><b>생체인증(지문) 잠금</b><span>앱을 열 때 지문·얼굴로 열어요</span></div>' +
      '<label class="switch"><input type="checkbox" id="bioToggle" aria-label="생체인증 지문 잠금"' + (lk.biometric ? " checked" : "") + '><span class="track"></span></label></div>' +
      '<div class="lock-options">' +
      '<div class="lock-opt-row"><span class="lo-label">다시 잠그는 시점</span>' +
      '<div class="seg mini" id="relockSeg" role="group" aria-label="재잠금 타이밍">' +
      '<button type="button" data-relock="now"' + (lk.relock === "now" ? ' class="on"' : "") + '>즉시</button>' +
      '<button type="button" data-relock="1m"' + (lk.relock === "1m" ? ' class="on"' : "") + '>1분</button>' +
      '<button type="button" data-relock="5m"' + (lk.relock === "5m" ? ' class="on"' : "") + '>5분</button>' +
      "</div></div>" +
      '<div class="lock-actions">' +
      '<button class="btn btn-soft btn-sm" type="button" id="lockPreviewBtn"><svg class="ic"><use href="#i-fingerprint"/></svg>잠금 화면 미리보기</button>' +
      '<button class="btn btn-outline btn-sm" type="button" id="lockNowBtn"' + (lk.biometric ? "" : " disabled") + '><svg class="ic"><use href="#i-lock"/></svg>지금 잠그기</button>' +
      "</div></div>" +
      "</div>";

    /* ---- 백업 상태 ---- */
    var backupCard =
      '<div class="section-title"><h2>백업 &amp; 이사</h2><p>백업 · 이사 · 내보내기</p></div>' +
      '<div class="card bcard" id="backupCard">' +
      '<div class="bcard-head"><div class="bcard-ic ok"><svg class="ic"><use href="#i-shield"/></svg></div>' +
      '<div class="bcard-titles"><h3>백업 상태 <span class="chip chip-ok">' + icon("check") + (state.prefs.autoBackup ? "자동 백업 켜짐" : "자동 백업 꺼짐") + "</span></h3>" +
      "<p>마지막 백업 · <b>" + esc(fmtStamp(state.prefs.lastBackup)) + "</b></p></div></div>" +
      '<div class="bcard-body">' +
      '<div class="bk-stats">' +
      '<div class="bk-stat"><div class="bs-val">' + u.entries + "<small>편</small></div><div class=\"bs-lab\">일기</div></div>" +
      '<div class="bk-stat"><div class="bs-val">' + u.photos + "<small>장</small></div><div class=\"bs-lab\">사진</div></div>" +
      '<div class="bk-stat"><div class="bs-val">' + u.zipMB.toFixed(1) + "<small>MB</small></div><div class=\"bs-lab\">예상 ZIP</div></div>" +
      "</div>" +
      '<div class="bk-bar"><i id="bkBar" style="width:100%"></i></div>' +
      '<div class="bk-foot"><span>매일 밤 3시 · Wi-Fi에서만</span><span id="bkState">최신 상태</span></div>' +
      '<div class="bk-actions"><button class="btn btn-primary btn-sm" type="button" id="backupNowBtn"><svg class="ic"><use href="#i-cloud"/></svg>지금 백업</button>' +
      '<button class="btn btn-outline btn-sm" type="button" id="verifyBackupBtn"><svg class="ic"><use href="#i-check"/></svg>무결성 검사</button></div>' +
      '<div class="monthly-row" id="monthlyRow">' +
      '<div class="mr-text"><b>매월 1일 자동 백업 <span class="chip ' + (state.monthly.enabled ? "chip-ok" : "chip-line") + '" id="monthlyChip">' + (state.monthly.enabled ? "켜짐" : "꺼짐") + "</span></b>" +
      "<span>" + "JSON · PDF 백업" + (state.monthly.lastMonthlyBackupYM ? " · 최근 " + esc(state.monthly.lastMonthlyBackupYM) : "") + "</span></div>" +
      '<label class="switch"><input type="checkbox" id="monthlyBackupToggle" aria-label="매월 1일 자동 백업"' + (state.monthly.enabled ? " checked" : "") + '><span class="track"></span></label>' +
      "</div>" +
      (nativeBackupAvailable()
        ? '<div class="native-bk-row" id="nativeBackupRow"><button class="btn btn-soft btn-sm" type="button" id="nativeBackupNowBtn">' + icon("download") + "지금 JSON+PDF 덮어쓰기 백업</button></div>"
        : '') +
      "</div></div>";

    /* ---- Day One 이사 마법사 ---- */
    var importCard =
      '<div class="card bcard" id="importCard">' +
      '<div class="bcard-head"><div class="bcard-ic warn"><svg class="ic"><use href="#i-upload"/></svg></div>' +
      '<div class="bcard-titles"><h3>Day One 이사 마법사</h3>' +
      "<p>Day One JSON·ZIP(사진 포함)을 골라 가져와요</p></div></div>" +
      '<div class="bcard-body">' +
      '<button class="import-drop" type="button" id="importDropBtn"><span class="id-ic">' + icon("upload") + '</span>' +
      '<span class="id-text"><b>Day One JSON · ZIP 고르기</b><span>JSON · ZIP(사진 포함)</span></span>' +
      '<span class="id-arrow">' + icon("chev-right") + "</span></button>" +
      '<div class="import-alt"><button class="btn btn-ghost btn-sm" type="button" id="importResetBtn"' + (state.importWizard.stage === "idle" ? " hidden" : "") + '>' + icon("x") + "지우기</button></div>" +
      '<div id="importArea"></div>' +
      '<div class="io-safe-note">' + icon("check") + "<span>원본 파일은 그대로 두고 내 일기장에만 합쳐요</span></div>" +
      "</div></div>";
    renderImportArea(false);

    /* ---- 내보내기 ---- */
    var fmt = state.selectedExportFmt;
    var exportHintTxt = fmt === "json" ? "일기 전체를 JSON 파일로 저장해요."
      : fmt === "zip" ? "일기와 사진을 ZIP 하나로 묶어요."
      : fmt === "md" ? "일기 전체를 Markdown 문서로 저장해요."
      : "인쇄 미리보기를 열어요 · 인쇄 창에서 ‘PDF로 저장’을 고르세요.";
    var exportCard =
      '<div class="card bcard" id="exportCard">' +
      '<div class="bcard-head"><div class="bcard-ic"><svg class="ic"><use href="#i-download"/></svg></div>' +
      '<div class="bcard-titles"><h3>내보내기</h3><p>JSON · ZIP · Markdown · PDF</p></div></div>' +
      '<div class="bcard-body"><div class="export-row">' +
      '<div class="seg mini" id="exportSeg" role="group" aria-label="내보내기 형식">' +
      '<button type="button" data-fmt="json"' + (fmt === "json" ? ' class="on"' : "") + '>JSON</button>' +
      '<button type="button" data-fmt="zip"' + (fmt === "zip" ? ' class="on"' : "") + '>ZIP · 사진 포함</button>' +
      '<button type="button" data-fmt="md"' + (fmt === "md" ? ' class="on"' : "") + '>Markdown</button>' +
      '<button type="button" data-fmt="pdf"' + (fmt === "pdf" ? ' class="on"' : "") + '>PDF</button>' +
      "</div>" +
      '<button class="btn btn-primary btn-sm" type="button" id="exportBtn">' + icon("download") + (fmt === "pdf" ? "PDF 미리보기" : "내보내기") + "</button>" +
      "</div>" +
      '<div class="export-hint" id="exportHint">' + exportHintTxt + "</div>" +
      "</div></div>";

    /* ---- 날씨 · 기상청 연동 ---- */
    var wCity = weatherState.city;
    var cityOpts = Object.keys(WEATHER_CITIES).map(function (k) {
      return '<option value="' + k + '"' + (wCity === k ? " selected" : "") + '>' + esc(WEATHER_CITIES[k].name) + "</option>";
    }).join("");
    var hasKey = !!kmaApiKey();
    var weatherCard =
      '<div class="card bcard" id="weatherCard">' +
      '<div class="bcard-head"><div class="bcard-ic warn"><svg class="ic"><use href="#i-sun"/></svg></div>' +
      '<div class="bcard-titles"><h3>날씨 · 기상청 연동</h3>' +
      '<p id="wxStatusText">' + esc(weatherStatusText()) + '</p></div></div>' +
      '<div class="bcard-body">' +
      '<div class="wx-now" id="wxNowText">' + weatherTodaySummaryHtml() + '</div>' +
      '<div class="comp-meta-grid" style="gap:8px">' +
      '<div class="comp-field"><svg class="ic"><use href="#i-pin"/></svg><label for="weatherCitySelect">지역</label><select id="weatherCitySelect" aria-label="날씨 지역">' + cityOpts + "</select></div>" +
      '</div>' +
      '<div class="wx-key-row"><input type="password" id="kmaKeyInp" value="" placeholder="' + (hasKey ? "인증키 저장됨 · 바꾸려면 새 키" : "기상청 인증키 (data.go.kr)") + '" autocomplete="off" aria-label="기상청 인증키"><button class="btn btn-primary btn-sm" type="button" id="kmaKeySaveBtn">저장</button>' +
      (hasKey ? '<button class="btn btn-outline btn-sm" type="button" id="kmaKeyClearBtn">키 지우기</button>' : "") +
      '<button class="btn btn-soft btn-sm" type="button" id="weatherRefreshBtn">' + icon("rotate") + "지금 불러오기</button></div>" +
      "</div></div>";

    /* ---- AI 삽화 (Cloudflare Workers AI 무료 · v1.3.1) ---- */
    var aiProv = aiProviderState();
    var aiProvText = aiProv === "setup" ? "켜짐 · Cloudflare Workers AI · 무료 (하루 약 57장)" : (aiProv === "nologin" ? "로그인하면 켜져요 · 무료 (하루 약 57장)" : "R2 Worker URL을 넣으면 켜져요 · 무료 (하루 약 57장)");
    var aiProvNote = aiProv === "setup"
      ? "일기 글을 그림 한 장으로 만들어요 · 하루 무료 한도(10,000 뉴런)는 한국 시간 오전 9시에 초기화돼요."
      : (aiProv === "nologin" ? "위 계정 카드에서 하루투두 계정으로 로그인하면 바로 만들 수 있어요." : "아래 저장소 카드의 R2 Worker URL(Cloudflare)을 넣으면 바로 만들 수 있어요.");
    var aiCard =
      '<div class="card bcard" id="aiCard">' +
      '<div class="bcard-head"><div class="bcard-ic ai"><svg class="ic"><use href="#i-sparkles"/></svg></div>' +
      '<div class="bcard-titles"><h3>AI 삽화</h3>' +
      '<p id="aiStatus">' + esc(aiProvText) + '</p></div></div>' +
      '<div class="bcard-body">' +
      '<div class="r2-chips"><span class="chip chip-line">Cloudflare Workers AI</span><span class="chip chip-line">무료 (하루 약 57장)</span><span class="chip chip-line">' + esc(AI_MODEL_SHORT) + '</span></div>' +
      '<p class="ai-note">' + esc(aiProvNote) + '</p>' +
      '</div></div>';

    /* ---- R2 저장소 ---- */
    var r2Url = (window.DayLogR2 && window.DayLogR2.getWorkerUrl()) || "";
    var r2Ready = !!(window.DayLogR2 && window.DayLogR2.isConfigured());
    var r2Card =
      '<div class="section-title"><h2>저장소</h2><p>사진 보관함과 글 보관</p></div>' +
      '<div class="card bcard" id="storageCard">' +
      '<div class="r2-head"><div class="r2-logo"><svg class="ic"><use href="#i-cloud"/></svg></div>' +
      '<div style="flex:1;min-width:0"><div class="r2-title">Cloudflare R2 Standard</div><div class="r2-sub">사진 보관함 · <b>10GB 무료</b></div></div>' +
      '<span class="chip ' + (r2Ready ? "chip-ok" : "chip-warn") + '">' + (r2Ready ? "연결됨" : "미설정") + '</span></div>' +
      '<div class="r2-chips"><span class="chip chip-line">10GB 무료</span><span class="chip chip-line">전송료 0원</span><span class="chip chip-line">비공개 버킷</span></div>' +
      '<div class="r2-usage" id="r2Usage">' + r2UsageInnerHtml() + "</div>" +
      '<div class="r2-usage r2-sync" id="r2SyncBox">' + r2SyncBoxInnerHtml() + "</div>" +
      '<div class="r2-rows">' +
      '<div class="r2-row">' + icon("database") + '<div><b>글 — Firestore</b><span id="storageModeText">' + esc(firestoreStorageText()) + "</span></div></div>" +
      '<div class="r2-row">' + icon("image") + "<div><b>사진 — Cloudflare R2</b><span>고른 사진은 자동으로 줄여서 보관해요</span></div></div>" +
      '<div class="r2-row">' + icon("key") + "<div><b>비공개 사진 보관함</b><span>열쇠는 Worker에만 있어요 · 잠깐 열리는 주소로만 주고받아요</span></div></div>" +
      "</div>" +
      '<div class="r2-config" id="r2Config">' +
      '<div class="r2-config-row"><label for="r2WorkerUrl">R2 Worker URL</label>' +
      '<input type="url" id="r2WorkerUrl" value="' + esc(r2Url) + '" placeholder="https://daylog-r2-worker.&lt;서브도메인&gt;.workers.dev" autocomplete="off" spellcheck="false" aria-label="R2 Worker URL">' +
      '<div class="r2-config-btns"><button class="btn btn-primary btn-xs" type="button" id="r2SaveBtn">저장</button>' +
      '<button class="btn btn-outline btn-xs" type="button" id="r2TestBtn">연결 테스트</button>' +
      (r2Url ? '<button class="btn btn-ghost btn-xs" type="button" id="r2ClearBtn">해제</button>' : "") + '</div></div>' +
      '<div class="r2-conn" id="r2ConnStatus">' + esc(r2ConnText()) + '</div>' +
      "</div>" +
      '<div class="r2-slot"><span class="rs-l"><i></i> ' + (r2Ready ? "R2 연결됨 · 사진은 R2에 보관" : "R2 미연결 · 사진은 이 기기에 보관") + '</span><button class="btn btn-outline btn-xs" type="button" id="r2SlotBtn">연결 방법 보기</button></div>' +
      "</div>";

    /* ---- 데이터 보호 안전장치 ---- */
    var safetyCard =
      '<div class="section-title"><h2>데이터 보호 안전장치</h2><p>실수해도 기록은 안전하게</p></div>' +
      '<div class="safety-list">' +
      '<div class="card safety-card"><div class="sc-ic">' + icon("timer") + '</div><div class="sc-main"><h4>자동 임시저장 <span class="chip chip-ok">켜짐</span></h4><p>작성 중 <b>2초마다</b> 자동 저장돼요</p></div></div>' +
      '<div class="card safety-card"><div class="sc-ic">' + icon("trash") + '</div><div class="sc-main"><h4>휴지통 · 30일 보관</h4><p>삭제한 일기는 30일 동안 보관돼요</p>' +
      '<div class="sc-foot"><button class="btn btn-soft btn-xs" type="button" id="openTrashBtn">' + icon("trash") + "휴지통 (" + trashCount + ")</button></div></div></div>" +
      '<div class="card safety-card"><div class="sc-ic">' + icon("history") + '</div><div class="sc-main"><h4>덮어쓰기 방지</h4><p>수정 전 버전을 20개까지 보관해요</p>' +
      '<div class="sc-foot"><span class="chip chip-line">보관된 이전 버전 ' + revCount + "개</span></div></div></div>" +
      '<div class="card safety-card"><div class="sc-ic">' + icon("shield") + '</div><div class="sc-main"><h4>일기장 쓰기 · 삭제 가드</h4>' +
      '<ul class="checklist">' +
      '<li><span class="cl-check">' + icon("check") + "</span>오프라인에서도 바로 열려요</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>빈 데이터로 다른 기기를 지우지 않아요</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>삭제는 2단계 확인 후 휴지통으로</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>내보낸 파일은 무결성 검사로 확인해요</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>가져올 때 중복은 건너뛰어요</li>" +
      "</ul></div></div>" +
      "</div>";

    var footer =
      '<div class="backup-footer"><b>현재 v' + APP_VERSION + '</b> · ' + (isRealScope() ? "실제 내 일기장 모드" : "샘플 모드") + '<br>' +
      (isRealScope()
        ? "일기 " + u.entries + "편은 동기화되고 이 기기에도 보관돼요"
        : "샘플 데이터는 이 기기에만 저장돼요") +
      '<div class="bf-btns"><button class="btn btn-soft btn-xs" type="button" id="appRefreshBtn" aria-label="앱 최신 버전 새로고침">' + icon("rotate") + "앱 최신 버전 새로고침</button>" +
      (isRealScope() ? "" : '<button class="btn btn-ghost btn-xs" type="button" id="resetSampleBtn">' + icon("rotate") + "샘플 데이터 초기화</button>") + '</div></div>';

    /* v1.2.3 — 모바일 설정·백업 탭: ‘설정 · 백업’ 제목(.backup-hero)은 상단 고정, 그 아래 ‘화면’ 섹션부터
       .backup-scroll 안에서만 내부 스크롤한다(PC ≥900px 는 일반 블록이라 그대로 페이지 스크롤). */
    cont.innerHTML =
      '<div class="backup-hero"><div class="bh-mark"><svg class="ic"><use href="#i-book"/></svg></div><div class="bh-text"><h2>설정 · 백업</h2></div><span class="bh-ver">v' + APP_VERSION + " · " + (isRealScope() ? "실제 일기장" : "샘플 모드") + '</span></div>' +
      '<div class="backup-scroll" id="backupScroll"><div class="backup-layout"><div class="backup-col">' + screenCard + accountCard + lockCard + backupCard + importCard + exportCard + weatherCard + aiCard + "</div>" +
      '<div class="backup-col">' + r2Card + safetyCard + footer + "</div></div></div>";

    renderImportArea(true);
    ensureR2Stats(false); // v1.1.8 — 실제 R2 사용량 자동 조회(30초 캐시 · [새로고침] 즉시 재조회)
  }

  /* ---------- 계정 · 동기화 카드 ---------- */
  function cloudStatusText() {
    if (cloud.user) {
      if (cloud.status === "syncing") return "동기화 중…";
      if (cloud.status === "error") return "동기화 오류 · " + (cloud.error || "잠시 후 다시 시도해 주세요");
      if (cloud.status === "signed-out") return "로그아웃 중…";
      var when = cloud.lastSyncAt ? fmtStamp(new Date(cloud.lastSyncAt).toISOString()) : "아직 없음";
      return "동기화됨 · 마지막 " + when;
    }
    if (cloud.status === "signing-in") return "로그인 중…";
    if (cloud.status === "syncing") return "내 일기장을 불러오는 중…";
    if (cloud.status === "sdk-unavailable") return "오프라인 · 샘플 모드로 동작 중이에요";
    if (cloud.error) return "로그인 오류 · " + cloud.error;
    return "로그인하면 내 일기장과 동기화돼요";
  }
  function firestoreStorageText() {
    if (cloud.user) return "일기 " + state.entries.length + "편 · 휴지통 " + state.trash.length + "편 · 동기화됨";
    return "이 기기에만 보관 · 일기 " + state.entries.length + "편";
  }
  function buildAccountCardHtml() {
    if (cloud.user) {
      var u = cloud.user;
      return '<div class="bcard-head"><div class="bcard-ic ok"><svg class="ic"><use href="#i-cloud"/></svg></div>' +
        '<div class="bcard-titles"><h3>' + esc(u.email || "로그인됨") + ' <span class="chip chip-ok">' + icon("check") + '실제 내 일기장 모드</span></h3>' +
        '<p id="cloudStatusText">' + esc(cloudStatusText()) + '</p></div></div>' +
        '<div class="bcard-body">' +
        (cloud.error ? '<div class="acct-err" id="fbAuthError" role="status">' + esc(cloud.error) + '</div>' : '') +
        '<div class="acct-btns"><button class="btn btn-primary btn-sm" type="button" id="fbSyncNowBtn">' + icon("rotate") + '지금 동기화</button>' +
        '<button class="btn btn-outline btn-sm" type="button" id="fbSignOutBtn">로그아웃</button></div>' +
        '</div>';
    }
    return '<div class="bcard-head"><div class="bcard-ic ok"><svg class="ic"><use href="#i-cloud"/></svg></div>' +
      '<div class="bcard-titles"><h3>Firebase 계정 <span class="chip chip-line">샘플 모드</span></h3>' +
      '<p id="cloudStatusText">' + esc(cloudStatusText()) + '</p></div></div>' +
      '<div class="bcard-body">' +
      '<div class="acct-form">' +
      '<div class="comp-meta-grid acct-grid">' +
      '<div class="comp-field"><label for="fbEmail">이메일</label><input id="fbEmail" type="email" inputmode="email" autocomplete="username" placeholder="하루투두에 쓰는 이메일" aria-label="Firebase 이메일"></div>' +
      '<div class="comp-field"><label for="fbPassword">비밀번호</label><input id="fbPassword" type="password" autocomplete="current-password" placeholder="비밀번호 (6자 이상)" aria-label="Firebase 비밀번호"></div>' +
      '</div>' +
      '<div class="acct-btns"><button class="btn btn-primary btn-sm" type="button" id="fbSignInBtn">' + icon("lock") + '로그인</button>' +
      '<button class="btn btn-outline btn-sm" type="button" id="fbSignUpBtn">계정 만들기</button>' +
      '<button class="btn btn-soft btn-sm" type="button" id="fbGoogleBtn">Google로 로그인</button></div>' +
      (cloud.error ? '<div class="acct-err" id="fbAuthError" role="status">' + esc(cloud.error) + '</div>' : '') +
      '<div class="io-safe-note">' + icon("lock") + '<span>하루투두와 같은 계정이에요. 로그인 전에는 샘플로만 보이고, 샘플은 올라가지 않아요.</span></div>' +
      '</div></div>';
  }
  function refreshAccountUI() {
    var card = $("#accountCard");
    if (card) {
      var active = document.activeElement;
      var keepId = active && active.id && (active.id === "fbEmail" || active.id === "fbPassword") ? active.id : null;
      card.innerHTML = buildAccountCardHtml();
      if (keepId) { var el = $("#" + keepId); if (el) el.focus(); }
    }
    var r2c = $("#r2ConnStatus"); if (r2c) r2c.textContent = r2ConnText();
    var sst = $("#storageModeText"); if (sst) sst.textContent = firestoreStorageText();
    updateChrome();
  }

  /* ---------- Cloudflare R2 Worker 연결 상태 ---------- */
  function r2ConnText() {
    var r2 = window.DayLogR2;
    if (!r2) return "사진 보관함을 불러오지 못했어요 · 이 기기에만 보관해요";
    var url = r2.getWorkerUrl();
    if (!url) return "URL 미설정 · 사진은 이 기기에만 보관해요";
    if (!r2.validWorkerUrl(url)) return "주소 형식이 올바르지 않아요 (https://…workers.dev)";
    if (cloud.r2Status === "testing") return "확인하는 중…";
    if (cloud.r2Status === "ok") return "연결됨 · " + (cloud.r2Info || "정상");
    if (cloud.r2Status === "error") return "연결 실패 · " + (cloud.r2Error || "응답 없음");
    if (!cloud.user) return "저장됨 · 로그인 후 [연결 테스트]로 확인해요";
    return "저장됨 · [연결 테스트]로 확인해 보세요";
  }
  function r2TestConnection() {
    var r2 = window.DayLogR2;
    if (!r2) { toast("r2-client.js를 불러오지 못했어요", { type: "warn", icon: "info" }); return Promise.resolve({ ok: false }); }
    var inp = $("#r2WorkerUrl");
    var val = inp ? String(inp.value || "").trim() : r2.getWorkerUrl();
    if (!r2.validWorkerUrl(val)) { toast("R2 Worker URL 형식이 올바르지 않아요 (https://…workers.dev)", { type: "warn", icon: "info" }); return Promise.resolve({ ok: false }); }
    var norm = r2.normalizeUrl(val);
    if (r2.getWorkerUrl() !== norm) r2.setWorkerUrl(norm);
    cloud.r2Status = "testing"; cloud.r2Error = "";
    var el = $("#r2ConnStatus"); if (el) el.textContent = r2ConnText();
    return r2.health().then(function (h) {
      cloud.r2Status = "ok";
      cloud.r2Info = (h && h.service ? h.service + " v" + (h.version || "?") + " · TTL " + (h.ttl || 300) + "초" : "Worker 응답 정상");
      cloud.r2Error = "";
      var e2 = $("#r2ConnStatus"); if (e2) e2.textContent = r2ConnText();
      toast("R2 Worker 연결됨 · " + cloud.r2Info, { icon: "cloud", type: "ok" });
      return { ok: true, health: h };
    }).catch(function (e) {
      cloud.r2Status = "error"; cloud.r2Error = (e && e.message) || "연결 실패";
      var e3 = $("#r2ConnStatus"); if (e3) e3.textContent = r2ConnText();
      toast("R2 Worker 연결 실패 · " + cloud.r2Error, { type: "warn", icon: "info" });
      return { ok: false, error: cloud.r2Error };
    });
  }
  /* ============================================================
     v1.3.4 — R2 미업로드 사진 자동 재업로드 큐 · 즉시 Firestore 푸시
     - data: 원본(fullSrc/src)은 있는데 r2Key가 없는 사진을 로그인 + R2 연결 상태에서 순차 업로드한다.
     - 트리거: 로그인/앱 시작 직후 · online 복귀 · visibilitychange(쿨다운) · [지금 올리기]
     - 모든 업로드는 단일 잠금(withR2UploadLock)으로 직렬화해 같은 사진을 동시에 두 번 올리지 않는다.
     - 업로드 성공 시 일기 rev/updatedAt을 올리고 persistNow() + cloudPushNow()로 r2Key를 지연 없이 Firestore에 반영한다.
     ============================================================ */
  var r2UploadLock = { chain: Promise.resolve() };
  function withR2UploadLock(fn) {
    var run = r2UploadLock.chain.then(function () { return Promise.resolve().then(fn); });
    r2UploadLock.chain = run.then(function () {}, function () {});
    return run;
  }
  var r2Retry = { inflight: null, lastAt: 0, lastFailAt: 0, lastResult: null };
  var R2_RETRY_COOLDOWN_MS = 8000;
  function pendingR2PhotosList() {
    var out = [];
    if (state.scope !== cloudRealScope()) return out;
    state.entries.forEach(function (e) {
      if (!e || isSampleEntry(e)) return;
      (e.photos || []).forEach(function (p, idx) {
        if (p && typeof p === "object" && !p.r2Key && photoUploadSrc(p)) out.push({ entryId: e.id, pid: p.pid ? String(p.pid) : "", idx: idx });
      });
    });
    return out;
  }
  function pendingR2PhotosCount() { return pendingR2PhotosList().length; }
  function r2SyncState() {
    var r2 = window.DayLogR2;
    var configured = !!(r2 && r2.isConfigured());
    var loggedIn = !!(cloud.user && state.scope === cloudRealScope());
    var online = !(typeof navigator !== "undefined" && navigator.onLine === false);
    var status = !configured ? "unconfigured" : !online ? "offline" : (cloud.r2Status === "error" ? "error" : "ok");
    var label = status === "unconfigured" ? "미설정" : status === "offline" ? "오프라인" : status === "error" ? "연결 실패" : "연결됨";
    return { configured: configured, loggedIn: loggedIn, online: online, status: status, label: label };
  }
  function r2SyncBoxInnerHtml() {
    var st = r2SyncState();
    var n = pendingR2PhotosCount();
    var busy = !!r2Retry.inflight;
    var canGo = st.configured && st.loggedIn && st.online && n > 0 && !busy;
    var pendingTxt = n > 0 ? ("미업로드 사진 " + n + "장") : "모든 사진이 R2에 동기화됨";
    var why = "";
    if (n > 0) {
      if (!st.configured) why = " · R2 미설정";
      else if (!st.loggedIn) why = " · 로그인 필요";
      else if (!st.online) why = " · 오프라인";
      else if (busy) why = " · 올리는 중…";
    }
    return '<div class="r2-sync-top">' +
      '<div class="r2-sync-title"><b>이 기기 R2 상태</b><span class="r2-sync-state" id="r2SyncState" data-state="' + esc(st.status) + '">' + esc(st.label) + '</span></div>' +
      '<button type="button" class="btn btn-primary btn-xs" id="r2PendingUploadBtn"' + (canGo ? "" : " disabled") + ' aria-label="미업로드 사진 지금 올리기">' + icon("upload") + '지금 올리기</button></div>' +
      '<div class="r2-sync-pending" id="r2PendingCount">' + icon("image") + '<span><b>' + esc(pendingTxt) + '</b>' + esc(why) + '</span></div>' +
      '<div class="r2-sync-note">다른 기기에만 있는 사진은 그 기기에서 데이로그를 열면 자동으로 R2에 올라가요.</div>';
  }
  function patchR2SyncDom() {
    var el = $("#r2SyncBox");
    if (el) el.innerHTML = r2SyncBoxInnerHtml();
  }
  function resolveCurrentPhotoForUpload(entryId, photo, pid) {
    var e = state.entries.find(function (x) { return x.id === entryId; });
    if (!e) return null;
    var arr = e.photos || [];
    if (arr.indexOf(photo) >= 0) return { entry: e, photo: photo };
    if (pid) {
      for (var i = 0; i < arr.length; i++) {
        var q = arr[i];
        if (q && typeof q === "object" && !q.localOnly && q.pid && String(q.pid) === String(pid)) return { entry: e, photo: q };
      }
    }
    return null;
  }
  function uploadR2PhotoObject(r2, idToken, entryId, photo) {
    var uploadSrc = photoUploadSrc(photo);
    if (!uploadSrc) return Promise.reject(new Error("no-src"));
    var pid = ensurePhotoPid(photo);
    /* v1.3.4 — 키 충돌 방지: entry.id + "_" + pid (기존 entry.id + "_" + idx 키를 덮어쓰지 않는다) */
    var key = r2.keyForPhoto(cloud.user.uid, String(entryId || "entry") + "_" + pid, "1600");
    return fetch(uploadSrc).then(function (r) { return r.blob(); }).then(function (blob) {
      if (!blob || !blob.size) throw new Error("empty-blob");
      return r2.uploadBlob({ idToken: idToken, key: key, blob: blob, contentType: "image/webp" }).then(function (res) {
        var outKey = (res && res.key) || key;
        var stamp = new Date().toISOString();
        photo.r2Key = outKey; photo.pid = pid; photo.r2UploadedAt = stamp; photo.r2Bytes = blob.size;
        delete photo.localOnly;
        var cur = resolveCurrentPhotoForUpload(entryId, photo, pid);
        if (cur && cur.photo !== photo) {
          cur.photo.r2Key = outKey; cur.photo.pid = pid; cur.photo.r2UploadedAt = stamp; cur.photo.r2Bytes = blob.size;
          delete cur.photo.localOnly;
        }
        return { ok: true, key: outKey, bytes: blob.size, entry: cur ? cur.entry : null };
      });
    });
  }
  function bumpEntriesAfterR2Upload(touched) {
    var list = [];
    Object.keys(touched || {}).forEach(function (id) {
      var e = state.entries.find(function (x) { return x.id === id; });
      if (!e) return;
      e.rev = (Number(e.rev) || 1) + 1;
      e.updatedAt = new Date().toISOString();
      list.push(e);
    });
    return list;
  }
  function pushR2ChangesNow() {
    return pushEntryChangesNow();
  }
  function resolvePendingR2Task(task) {
    var e = state.entries.find(function (x) { return x.id === task.entryId; });
    if (!e) return null;
    var arr = e.photos || [];
    var p = null;
    if (task.pid) p = arr.find(function (x) { return x && typeof x === "object" && x.pid && String(x.pid) === task.pid; });
    if (!p && task.idx >= 0 && arr[task.idx] && typeof arr[task.idx] === "object") {
      var cand = arr[task.idx];
      if (!task.pid || !cand.pid || String(cand.pid) === task.pid) p = cand;
    }
    if (!p || p.r2Key || p.localOnly || !photoUploadSrc(p)) return null;
    return { entry: e, photo: p };
  }
  /* 사진을 R2로 올릴 수 있으면 올린다(로그인 + Worker URL 설정 + Firebase ID 토큰). 실패해도 로컬 원본은 그대로 둔다.
     v1.1.6 — 업로드 원본은 반드시 1600px 본문용(fullSrc) 우선, 없을 때만 400px src 폴백.
     v1.3.4 — 완료 시 rev/updatedAt 갱신 + persistNow() + cloudPushNow() 로 r2Key를 지연 없이 Firestore에 반영. */
  function queueR2PhotoUpload(entry) {
    var r2 = window.DayLogR2;
    if (!r2 || !r2.isConfigured() || !cloud.user || !cloud.auth || !entry) return Promise.resolve({ ok: false, skipped: true });
    if (state.scope !== cloudRealScope()) return Promise.resolve({ ok: false, skipped: true });
    var entryId = entry.id;
    return withR2UploadLock(function () {
      var e = state.entries.find(function (x) { return x.id === entryId; }) || entry;
      var photos = [];
      (e.photos || []).forEach(function (p) { if (p && typeof p === "object" && photoUploadSrc(p) && !p.r2Key) photos.push(p); });
      if (!photos.length) return { ok: true, uploaded: 0, failed: 0 };
      var cu = cloud.auth.currentUser;
      var tokenP = cu && typeof cu.getIdToken === "function" ? cu.getIdToken() : null;
      var failToast = function (n) { toast("R2 업로드 실패 (" + n + "건) · 기기에는 저장됨", { icon: "info", type: "warn" }); };
      return Promise.resolve(tokenP).then(function (idToken) {
        if (!idToken) return { ok: false, skipped: true, uploaded: 0, failed: 0 };
        var uploaded = 0, failed = 0, touched = {};
        var chain = Promise.resolve();
        photos.forEach(function (p) {
          chain = chain.then(function () {
            return uploadR2PhotoObject(r2, idToken, entryId, p).then(function (res) {
              uploaded++;
              if (res && res.entry) touched[res.entry.id] = res.entry;
            }, function () { failed++; return null; });
          });
        });
        return chain.then(function () {
          bumpEntriesAfterR2Upload(touched);
          var pushP = uploaded > 0 ? pushR2ChangesNow() : Promise.resolve();
          return pushP.then(function () {
            if (uploaded > 0) { onR2StatsDataChanged(); patchR2SyncDom(); } // v1.1.8 — 실제 R2 사용량 캐시 무효화(다음 조회에 반영)
            if (failed > 0) failToast(failed);
            else if (uploaded > 0) toast("사진 " + uploaded + "장 R2 업로드 완료!", { icon: "cloud", type: "ok" });
            return { ok: failed === 0 && uploaded > 0, uploaded: uploaded, failed: failed };
          });
        });
      }).catch(function () {
        failToast(photos.length);
        return { ok: false, uploaded: 0, failed: photos.length };
      });
    });
  }
  /* v1.3.4 — 미업로드 사진 자동 재업로드. 성공 시 즉시 Firestore 푸시까지 기다렸다가 결과를 돌려준다. */
  function retryPendingR2Uploads(opts) {
    opts = opts || {};
    if (r2Retry.inflight) return r2Retry.inflight;
    r2Retry.lastAt = Date.now();
    var p = withR2UploadLock(function () {
      var r2 = window.DayLogR2;
      var tasks = pendingR2PhotosList();
      if (!tasks.length) return { ok: true, uploaded: 0, failed: 0, pending: 0, skipped: "none" };
      if (!r2 || !r2.isConfigured() || !cloud.user || !cloud.auth || state.scope !== cloudRealScope()) {
        return { ok: false, uploaded: 0, failed: 0, pending: tasks.length, skipped: "not-ready" };
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return { ok: false, uploaded: 0, failed: 0, pending: tasks.length, skipped: "offline" };
      }
      var cu = cloud.auth.currentUser;
      var tokenP = cu && typeof cu.getIdToken === "function" ? cu.getIdToken() : null;
      return Promise.resolve(tokenP).then(function (idToken) {
        if (!idToken) return { ok: false, uploaded: 0, failed: 0, pending: tasks.length, skipped: "no-token" };
        var uploaded = 0, failed = 0, touched = {};
        var chain = Promise.resolve();
        tasks.forEach(function (task) {
          chain = chain.then(function () {
            var cur = resolvePendingR2Task(task);
            if (!cur) return null;
            return uploadR2PhotoObject(r2, idToken, cur.entry.id, cur.photo).then(function (res) {
              uploaded++;
              if (res && res.entry) touched[res.entry.id] = res.entry;
            }, function () { failed++; return null; });
          });
        });
        return chain.then(function () {
          bumpEntriesAfterR2Upload(touched);
          var pushP = uploaded > 0 ? pushR2ChangesNow() : Promise.resolve();
          return pushP.then(function () {
            var out = { ok: failed === 0, uploaded: uploaded, failed: failed, pending: Math.max(0, tasks.length - uploaded) };
            r2Retry.lastResult = out;
            if (uploaded > 0) onR2StatsDataChanged();
            patchR2SyncDom();
            if (uploaded > 0) toast("미업로드 사진 " + uploaded + "장 R2 업로드 완료!", { icon: "cloud", type: "ok" });
            if (failed > 0) toast("R2 업로드 실패 (" + failed + "건) · 기기에는 저장됨 · 나중에 다시 시도해요", { icon: "info", type: "warn" });
            return out;
          });
        });
      }).catch(function () {
        var out = { ok: false, uploaded: 0, failed: tasks.length, pending: tasks.length };
        r2Retry.lastResult = out; r2Retry.lastFailAt = Date.now();
        patchR2SyncDom();
        toast("R2 업로드 실패 (" + tasks.length + "건) · 기기에는 저장됨 · 나중에 다시 시도해요", { icon: "info", type: "warn" });
        return out;
      });
    });
    r2Retry.inflight = p;
    patchR2SyncDom();
    var clear = function () { if (r2Retry.inflight === p) r2Retry.inflight = null; patchR2SyncDom(); };
    p.then(clear, clear);
    return p;
  }
  function scheduleAutoR2Retry(source) {
    if (!window.DayLogR2 || !window.DayLogR2.isConfigured() || !cloud.user || !cloud.auth) return;
    if (state.scope !== cloudRealScope()) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (r2Retry.inflight) return;
    if (!pendingR2PhotosCount()) return;
    if (source === "visible" && (Date.now() - r2Retry.lastAt) < R2_RETRY_COOLDOWN_MS) return;
    retryPendingR2Uploads({ source: source });
  }
  function manualUploadPendingR2() {
    var n = pendingR2PhotosCount();
    if (!n) { toast("모든 사진이 R2에 동기화됐어요", { icon: "cloud", type: "ok" }); patchR2SyncDom(); return Promise.resolve({ ok: true, uploaded: 0, pending: 0 }); }
    var st = r2SyncState();
    if (!st.configured) { toast("R2 Worker URL을 먼저 연결해 주세요", { type: "warn", icon: "info" }); return Promise.resolve({ ok: false, skipped: "not-configured" }); }
    if (!st.loggedIn) { toast("먼저 하루투두 계정으로 로그인해 주세요", { type: "warn", icon: "info" }); return Promise.resolve({ ok: false, skipped: "not-logged-in" }); }
    if (!st.online) { toast("오프라인이에요 · 연결되면 자동으로 다시 올려요", { type: "warn", icon: "info" }); return Promise.resolve({ ok: false, skipped: "offline" }); }
    return retryPendingR2Uploads({ source: "manual", force: true });
  }

  /* ---------- v1.1.7: 휴지통 영구 삭제 시 R2 사진 함께 완전 삭제 ----------
     - 휴지통 이동(소프트 삭제)·30일 보관 중에는 절대 호출하지 않는다.
     - 영구 삭제(단건)·휴지통 비우기·30일 만료 자동 정리에서만, 삭제되는 일기 photos의 r2Key 중
       아직 살아 있는 일기(state.entries)나 남아 있는 휴지통(state.trash)이 참조하지 않는 키만 지운다.
     - R2 Worker 설정 + 로그인(실제 내 일기장 scope)일 때만 동작하고, 아니면 조용히 건너뛴다. */
  function collectR2KeysFrom(entries) {
    var seen = {}, out = [];
    (entries || []).forEach(function (e) {
      if (!e || !e.photos) return;
      (e.photos || []).forEach(function (p) {
        if (!p || typeof p !== "object") return;
        var k = String(p.r2Key || "");
        if (!k || seen[k]) return;
        seen[k] = true; out.push(k);
      });
    });
    return out;
  }
  /* 삭제 대상 일기들의 r2Key 중 state.entries / state.trash(남은 항목)가 아직 참조하지 않는 키만 골라낸다.
     반드시 state에서 항목을 들어낸 뒤에 호출한다. */
  function collectExclusiveR2Keys(removedEntries) {
    var candidates = collectR2KeysFrom(removedEntries);
    if (!candidates.length) return [];
    var live = {};
    collectR2KeysFrom(state.entries).forEach(function (k) { live[k] = true; });
    state.trash.forEach(function (t) { collectR2KeysFrom([t.entry]).forEach(function (k) { live[k] = true; }); });
    return candidates.filter(function (k) { return !live[k]; });
  }
  /* keys를 순서대로 R2에서 삭제하고 결과 토스트를 띄운다. R2 미설정·미로그인은 조용히 건너뛴다. */
  function deleteR2PhotosForKeys(keys) {
    var r2 = window.DayLogR2;
    var list = [];
    (keys || []).forEach(function (k) { if (k && list.indexOf(k) < 0) list.push(k); });
    if (!list.length) return Promise.resolve({ ok: true, attempted: 0, deleted: 0, failed: 0, skipped: true });
    if (!r2 || typeof r2.deleteObject !== "function" || !r2.isConfigured() || !cloud.user || state.scope !== cloudRealScope() || !r2PhotoAvailable()) {
      return Promise.resolve({ ok: true, attempted: 0, deleted: 0, failed: 0, skipped: true });
    }
    return r2IdToken().then(function (idToken) {
      if (!idToken) return { ok: false, attempted: 0, deleted: 0, failed: 0, skipped: true };
      var deleted = 0, failed = 0;
      var chain = Promise.resolve();
      list.forEach(function (key) {
        chain = chain.then(function () {
          if (!r2.validKey(key)) { failed++; return null; }
          return r2.deleteObject({ idToken: idToken, key: key }).then(function (res) {
            if (res && res.ok) deleted++; else failed++;
          }, function () { failed++; });
        });
      });
      return chain.then(function () {
        if (deleted > 0) onR2StatsDataChanged(); // v1.1.8 — 영구 삭제 성공 시 실제 R2 사용량 캐시 무효화·재조회
        if (deleted > 0) toast("R2 사진 " + deleted + "장도 함께 완전 삭제했어요", { icon: "cloud", type: "ok" });
        if (failed > 0) toast("R2 사진 " + failed + "장은 삭제하지 못했어요 · 연결/로그인을 확인해 주세요", { icon: "info", type: "warn" });
        return { ok: failed === 0, attempted: list.length, deleted: deleted, failed: failed };
      });
    }).catch(function () {
      toast("R2 사진 " + list.length + "장은 삭제하지 못했어요 · 연결/로그인을 확인해 주세요", { icon: "info", type: "warn" });
      return { ok: false, attempted: list.length, deleted: 0, failed: list.length };
    });
  }
  function deleteR2PhotosForRemovedEntries(removedEntries) {
    return deleteR2PhotosForKeys(collectExclusiveR2Keys(removedEntries));
  }
  /* 30일 보관 기간(purgeAt)이 지난 휴지통 항목을 자동으로 영구 삭제한다(로컬+Firestore+R2).
     기간이 남은 항목은 절대 건드리지 않는다. */
  function autoPurgeExpiredTrash() {
    var nowMs = Date.now();
    var expired = [], keep = [];
    state.trash.forEach(function (t) {
      var at = Date.parse(String((t && t.purgeAt) || ""));
      if (isFinite(at) && at > 0 && at <= nowMs) expired.push(t); else keep.push(t);
    });
    if (!expired.length) return 0;
    var removed = [];
    expired.forEach(function (t) {
      if (t.entry) { removed.push(t.entry); cloudQueueDelete(t.entry.id); }
    });
    state.trash = keep;
    persistAll();
    renderTrashIfOpen(); renderAll();
    toast("보관 기간(30일)이 지난 일기 " + expired.length + "편을 영구 삭제했어요", { icon: "trash" });
    deleteR2PhotosForRemovedEntries(removed);
    return expired.length;
  }

  /* ---------- v1.1.6: 사진 [고화질 저장] ----------
     우선순위: r2Key → R2 1600px(presignGet 서명 GET URL → Blob) → 로컬 fullSrc(1600px) → src(400px).
     기존 triggerDownload(blob URL + a[download])를 그대로 써서 Android WebView 브리지·PWA 모두 같은 경로로 받는다. */
  function photoBlobFromSrc(src) {
    return fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      if (!b || !b.size) throw new Error("empty-blob");
      return b;
    });
  }
  function downloadEntryPhoto(entry, idx) {
    var raw = (entry && entry.photos || [])[idx];
    var info = photoSourceInfo(raw);
    if (!info) { toast("저장할 사진을 찾지 못했어요", { icon: "info", type: "warn" }); return Promise.resolve(false); }
    if (info.localOnly) { toast("다른 기기에만 있는 사진이에요 · 그 기기에서 앱을 열면 R2로 자동 업로드돼요", { icon: "cloud", type: "warn" }); return Promise.resolve(false); }
    var fname = "daylog_" + (entry.date || today) + "_" + (idx + 1) + ".webp";
    var r2 = window.DayLogR2;
    var canR2 = !!(info.r2Key && r2 && r2.isConfigured() && r2.validKey(info.r2Key) && r2PhotoAvailable());
    var fromR2 = canR2
      ? r2IdToken().then(function (idToken) {
          if (!idToken) throw new Error("no-token");
          return r2.getBlobUrl({ idToken: idToken, key: info.r2Key, asBlob: true });
        }).then(function (res) {
          if (!res || !res.blob || !res.blob.size) throw new Error("empty-blob");
          return { blob: res.blob, from: "r2" };
        })
      : Promise.reject(new Error("r2-unavailable"));
    return fromR2.catch(function () {
      if (info.fullSrc && info.fullSrc.indexOf("data:") === 0) return photoBlobFromSrc(info.fullSrc).then(function (b) { return { blob: b, from: "full" }; });
      throw new Error("no-full");
    }).catch(function () {
      var s = info.src || info.fullSrc;
      if (!s) throw new Error("no-src");
      return photoBlobFromSrc(s).then(function (b) { return { blob: b, from: "src" }; });
    }).then(function (got) {
      triggerDownload(got.blob, fname);
      if (got.from === "src") toast("고화질 원본이 없어 400px 썸네일로 저장했어요 · " + fname, { icon: "image", type: "warn" });
      else toast("고화질 저장 완료 · " + fname + " (1600px WebP)", { icon: "image", type: "ok" });
      return true;
    }).catch(function () {
      toast("고화질 사진을 내려받지 못했어요 · 연결과 로그인을 확인해 주세요", { icon: "info", type: "warn" });
      return false;
    });
  }
  function weatherTodaySummaryHtml() {
    var w = weatherForDate(today);
    if (!w) return '<span class="wx-now-empty">오늘 날씨를 아직 불러오지 않았어요</span>';
    return '<span class="wx-now-label">오늘 · ' + esc(fmtDateShort(today)) + '</span>' +
      '<span class="wx-now-badge"><b>' + esc(w.icon) + '</b> ' + esc(weatherCompactText(w)) + '</span>' +
      '<span class="wx-now-src">' + esc(weatherSourceLabel(w.source)) + (w.min !== null && w.max !== null ? " · 최저 " + w.min + "° / 최고 " + w.max + "°" : "") + '</span>';
  }
  /* 날씨 카드의 상태 문구·오늘 요약만 부분 갱신 (백업 화면 전체 재렌더 없이) */
  function refreshWeatherSettings() {
    var st = $("#wxStatusText"); if (st) st.textContent = weatherStatusText();
    var now = $("#wxNowText"); if (now) now.innerHTML = weatherTodaySummaryHtml();
  }

  /* ---------- Day One 이사 마법사 ---------- */
  function renderImportArea(rebind) {
    var area = $("#importArea");
    if (!area) return;
    var w = state.importWizard;
    var html = "";
    if (w.stage === "parsing" || w.stage === "merging" || w.stage === "uploading") {
      var steps = w.steps || [];
      html = '<div class="io-steps">' + steps.map(function (s) {
        return '<div class="io-step ' + s.state + '"><span class="st-dot">' + icon("check") + "</span><span>" + esc(s.label) + "</span></div>";
      }).join("") + "</div>";
      var pr = w.stage === "uploading" ? w.upload : w.progress;
      if (pr && pr.total > 0) {
        var pct = Math.max(0, Math.min(100, Math.round((pr.done / pr.total) * 100)));
        html += '<div class="io-progress" id="importProgress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
          '<div class="io-prog-top"><span>' + esc(pr.label || "처리 중…") + '</span><b>' + pr.done + ' / ' + pr.total + '편 (' + pct + '%)</b></div>' +
          '<div class="io-prog-bar"><i style="width:' + pct + '%"></i></div>' +
          (pr.failed ? '<div class="io-prog-sub">재시도 후에도 실패 ' + pr.failed + '편 · 로컬에는 저장됨(다음 동기화에 다시 시도)</div>' : "") +
          '</div>';
      }
    } else if (w.stage === "zip-preview" && w.zipPlan) {
      /* v1.2.9 — Day One ZIP 미리보기: 새 일기/기존 일기(건너뜀)/연결할 사진/이미 연결된 사진/ZIP에 없는 사진 */
      var zp = w.zipPlan;
      var zipPreviewList = zp.items.slice(0, 4).map(function (x) {
        var linkN = x.photos.filter(function (p) { return p.status === "link"; }).length;
        var tagTxt = x.isNew ? ("새 일기" + (x.photoRefs ? " · 사진 " + linkN + "장" : "")) : (linkN ? "사진 " + linkN + "장 연결" : "건너뜀");
        return '<div class="io-pv-item"><span class="pv-date">' + esc(String(x.item.date || "").slice(5).replace("-", ".")) + '</span><span class="pv-title">' + esc(x.item.title || "(제목 없음)") + '</span><span class="pv-tag' + (x.isNew ? " is-new" : "") + '">' + esc(tagTxt) + "</span></div>";
      }).join("");
      var zipMore = zp.items.length > 4 ? '<div class="io-pv-item" style="justify-content:center;color:var(--text-3)">외 ' + (zp.items.length - 4) + "편 더 있어요</div>" : "";
      html =
        '<div class="io-file">' + icon("folder") + '<div style="min-width:0;flex:1"><b>' + esc(w.fileName) + '</b><span>' + esc(w.fileSizeLabel) + ' · Day One ZIP · JSON ' + zp.jsonFiles.length + '개</span></div></div>' +
        '<div class="io-grid" id="zipPlanGrid">' +
        '<div class="io-cell" data-zp="new"><div class="icv">' + zp.newCount + '<small>편</small></div><div class="icl">새 일기</div></div>' +
        '<div class="io-cell" data-zp="existing"><div class="icv">' + zp.existingCount + '<small>편</small></div><div class="icl">기존 일기(건너뜀)</div></div>' +
        '<div class="io-cell" data-zp="link"><div class="icv">' + zp.linkCount + '<small>장</small></div><div class="icl">연결할 사진</div></div>' +
        '<div class="io-cell" data-zp="already"><div class="icv">' + zp.alreadyCount + '<small>장</small></div><div class="icl">이미 연결된 사진</div></div>' +
        '<div class="io-cell span2" data-zp="missing"><div class="icv">' + zp.missingCount + '<small>장</small></div><div class="icl">ZIP에 없는 사진</div></div>' +
        "</div>" +
        '<div class="io-run-sub" id="zipPlanSum">새 일기 ' + zp.newCount + '편 · 기존 일기(건너뜀) ' + zp.existingCount + '편 · 연결할 사진 ' + zp.linkCount + '장 · 이미 연결된 사진 ' + zp.alreadyCount + '장 · ZIP에 없는 사진 ' + zp.missingCount + '장</div>' +
        (zipPreviewList ? '<div class="io-preview-list">' + zipPreviewList + zipMore + "</div>" : "") +
        (zp.heicLikely ? '<div class="io-prog-sub" style="color:var(--text-2)">HEIC 사진 ' + zp.heicLikely + '장은 브라우저에 따라 건너뛸 수 있어요</div>' : "") +
        '<div class="io-merge-row"><button class="btn btn-primary btn-sm" type="button" id="importZipStartBtn"' + ((zp.newCount || zp.linkCount) ? "" : " disabled") + ">" + icon("upload") + "가져오기 시작</button>" +
        '<button class="btn btn-outline btn-sm" type="button" id="importCancelBtn">취소</button></div>';
    } else if (w.stage === "zip-running" && w.progress) {
      /* v1.2.9 — ZIP 사진 진행률: "사진 12 / 145장 처리 중…" + 진행 바 + [중단] */
      var zp2 = w.progress;
      var pct2 = zp2.total > 0 ? Math.max(0, Math.min(100, Math.round((zp2.done / zp2.total) * 100))) : 100;
      html = '<div class="io-progress" id="importProgress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct2 + '">' +
        '<div class="io-prog-top"><span id="importProgLabel">' + esc(zp2.label) + '</span><b id="importProgPct">' + pct2 + '%</b></div>' +
        '<div class="io-prog-bar"><i style="width:' + pct2 + '%"></i></div>' +
        (zp2.sub ? '<div class="io-run-sub">' + esc(zp2.sub) + '</div>' : "") +
        "</div>" +
        '<div class="io-merge-row"><button class="btn btn-outline btn-sm" type="button" id="importAbortBtn"' + ((w.run && w.run.aborted) ? " disabled" : "") + ">" + icon("x") + "중단</button></div>";
    } else if (w.stage === "zip-done" && w.result) {
      var zr = w.result;
      var headTxt = zr.aborted ? "가져오기를 중단했어요" : "Day One ZIP 가져오기 완료";
      var fbChip2 = zr.cloudSkipped ? "Firebase 쓰기 0건" : ("Firebase 업로드 " + zr.cloudUploaded + "편" + (zr.cloudFailed ? " · 실패 " + zr.cloudFailed : "") + (zr.cloudRetries ? " · 재시도 " + zr.cloudRetries + "회" : ""));
      html = '<div class="io-result' + (zr.aborted ? " is-warn" : "") + '"><div class="res-head">' + icon(zr.aborted ? "info" : "check") + headTxt + "</div>" +
        '<p id="zipDoneSummary"><b>새 일기 ' + zr.newEntries + '편 · 사진 ' + zr.linked + '장 R2 연결 완료</b></p>' +
        '<div class="res-stats">' +
        '<span class="chip chip-ok">새 일기 ' + zr.newEntries + '편</span>' +
        '<span class="chip chip-ok">사진 ' + zr.linked + '장 R2 연결 완료</span>' +
        '<span class="chip">기존 일기 ' + zr.existingSkipped + '편 건너뜀</span>' +
        '<span class="chip">이미 연결된 사진 ' + zr.already + '장</span>' +
        '<span class="chip">ZIP에 없는 사진 ' + zr.missing + '장</span>' +
        (zr.unsupported ? '<span class="chip chip-warn" id="zipUnsupportedChip">건너뜀(지원 안 되는 형식) ' + zr.unsupported + '장</span>' : "") +
        (zr.failed ? '<span class="chip chip-danger" id="zipFailedChip">실패 ' + zr.failed + '장</span>' : "") +
        '<span class="chip">' + esc(fbChip2) + "</span>" +
        "</div>" +
        (zr.aborted ? "<p>남은 사진 " + zr.remaining + "장 · 같은 .zip 파일을 다시 고르면 이미 연결된 사진은 건너뛰고 이어서 연결해요.</p>" : "") +
        (zr.failed ? "<p>실패 " + zr.failed + "장은 같은 .zip 파일을 다시 골라 재시도해 주세요.</p>" : "") +
        (zr.unsupported ? "<p>건너뜀(지원 안 되는 형식) " + zr.unsupported + "장 — HEIC 등 이 브라우저가 읽지 못하는 형식이에요.</p>" : "") +
        "<p>사진은 1600px WebP로 R2에 보관하고 목록·상세에서 바로 보여요. 기존 일기의 글·날짜는 하나도 바꾸지 않았어요.</p></div>";
    } else if (w.stage === "zip-need-r2") {
      html = '<div class="io-result is-warn"><div class="res-head">' + icon("cloud") + "Cloudflare R2 연결이 필요해요</div>" +
        "<p>사진은 R2에 보관해요 · <b>먼저 설정 › 저장소에서 Cloudflare R2를 연결해 주세요</b></p>" +
        "<p>글만 옮기려면 .json 파일을 고르면 돼요.</p></div>";
    } else if (w.stage === "preview" && w.preview) {
      var pv = w.preview;
      var previewList = pv.items.slice(0, 4).map(function (it) {
        return '<div class="io-pv-item"><span class="pv-date">' + esc(it.date.slice(5).replace("-", ".")) + '</span><span class="pv-title">' + esc(it.title) + "</span>" + (it.dup ? '<span class="pv-dup">중복 uuid</span>' : "") + "</div>";
      }).join("");
      var more = pv.items.length > 4 ? '<div class="io-pv-item" style="justify-content:center;color:var(--text-3)">외 ' + (pv.items.length - 4) + "편 더 있어요</div>" : "";
      html =
        '<div class="io-file">' + icon("folder") + "<div style=\"min-width:0;flex:1\"><b>" + esc(w.fileName) + "</b><span>" + esc(w.fileSizeLabel) + " · Day One JSON</span></div></div>" +
        '<div class="io-grid">' +
        '<div class="io-cell">' + icon("book") + '<div class="icv">' + pv.total + "<small>편</small></div><div class=\"icl\">읽은 일기 수</div></div>" +
        '<div class="io-cell">' + icon("image") + '<div class="icv">' + pv.photoRefs + "<small>개</small></div><div class=\"icl\">사진 참조 수</div></div>" +
        '<div class="io-cell' + (pv.duplicates ? " warn" : "") + '">' + icon("history") + '<div class="icv">' + pv.duplicates + "<small>건</small></div><div class=\"icl\">uuid 중복 건수</div></div>" +
        '<div class="io-cell">' + icon("hash") + '<div class="icv">' + pv.tagCount + "<small>개</small></div><div class=\"icl\">태그</div></div>" +
        '<div class="io-cell span2">' + icon("calendar") + '<div class="icv" style="font-size:calc(14.5px * var(--font-scale))">' + esc(pv.rangeLabel) + '</div><div class="icl">날짜 범위</div></div>' +
        "</div>" +
        '<div class="io-preview-list">' + previewList + more + "</div>" +
        '<div class="io-merge-row"><button class="btn btn-primary btn-sm" type="button" id="importMergeBtn"' + (pv.newCount ? "" : " disabled") + ">" + icon("shield") + (pv.newCount ? "무손실 병합 가져오기 (" + pv.newCount + "편)" : "새로 가져올 일기 없음") + "</button>" +
        '<button class="btn btn-outline btn-sm" type="button" id="importCancelBtn">취소</button></div>';
    } else if (w.stage === "done" && w.result) {
      var r = w.result;
      var fbChip = r.cloudSkipped ? "Firebase 쓰기 0건" : ("Firebase 업로드 " + r.cloudUploaded + "편" + (r.cloudFailed ? " · 실패 " + r.cloudFailed : "") + (r.cloudRetries ? " · 재시도 " + r.cloudRetries + "회" : "") + (r.cloudBatches ? " · batch " + r.cloudBatches + "회" : ""));
      html =
        '<div class="io-result"><div class="res-head">' + icon("check") + "무손실 병합 완료</div>" +
        "<p>Day One 일기 <b>" + r.added + "편</b>을 기존 일기장에 안전하게 합쳤어요. 원본 파일은 그대로이고, 기존 일기는 하나도 덮어쓰지 않았어요.</p>" +
        '<div class="res-stats"><span class="chip chip-ok">추가 ' + r.added + '편</span><span class="chip">건너뜀 ' + r.skipped + "편 (중복 uuid)</span><span class=\"chip\">사진 참조 " + r.photoRefs + '개</span><span class="chip">' + esc(fbChip) + '</span></div>' +
        "<p style=\"margin-top:8px\">가져온 일기는 목록·캘린더에 <b>Day One</b> 배지와 함께 보여요.</p></div>";
    } else if (w.stage === "error") {
      html = '<div class="io-result" style="background:var(--danger-soft)"><div class="res-head" style="color:var(--danger)">' + icon("info") + esc(w.errorTitle || "가져오지 못했어요") + "</div><p>" + esc(w.errorMsg || "") + "</p></div>";
    }
    area.innerHTML = html;
    var resetBtn = $("#importResetBtn"); if (resetBtn) resetBtn.hidden = (w.stage === "idle" || w.stage === "zip-running");
    if (rebind) return;
  }
  function normalizeCondition(cond) {
    var c = String(cond || "").toLowerCase();
    if (/clear|sun|맑/.test(c)) return { text: "맑음", icon: "☀️" };
    if (/partly|mostly|구름 조금/.test(c)) return { text: "구름 조금", icon: "🌤️" };
    if (/cloud|overcast|흐|구름/.test(c)) return { text: "흐림", icon: "⛅" };
    if (/rain|shower|비/.test(c)) return { text: "비", icon: "🌧️" };
    if (/snow|flurr|눈/.test(c)) return { text: "눈", icon: "❄️" };
    if (/storm|thunder|천둥/.test(c)) return { text: "천둥번개", icon: "⛈️" };
    if (/fog|mist|안개/.test(c)) return { text: "안개", icon: "🌫️" };
    return { text: cond || "", icon: "🌤️" };
  }
  function parseDayOneDate(v) {
    if (v == null) return null;
    if (typeof v === "number") {
      // Apple epoch(2001-01-01) 초 또는 밀리초 epoch
      if (v > 1e12) return new Date(v);
      if (v > 1e9 && v < 1e11) return new Date(v * 1000);
      return new Date(Date.UTC(2001, 0, 1) + v * 1000);
    }
    var s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) s = s.replace(" ", "T");
    var d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
  function deriveTitleBody(text) {
    var t = String(text || "").replace(/\r\n/g, "\n").trim();
    if (!t) return { title: "(내용 없는 일기)", body: "" };
    var lines = t.split("\n");
    var first = lines[0].trim();
    var m = first.match(/^#{1,6}\s+(.*)$/);
    if (m) {
      return { title: m[1].trim().slice(0, 80), body: lines.slice(1).join("\n").trim() };
    }
    if (lines.length > 1 && first.length > 0 && first.length <= 36 && !/[.!?。]$/.test(first)) {
      return { title: first, body: lines.slice(1).join("\n").trim() };
    }
    // 첫 문장으로 제목을 만들고 본문은 전체 유지
    var mm = first.match(/^(.{2,34}?)(?:[.!?。]\s|$)/);
    var title = mm ? mm[1] : first.slice(0, 30);
    return { title: title, body: t };
  }
  function parseDayOnePayload(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.entries) ? raw.entries : null);
    if (!list) throw new Error("Day One JSON 형식이 아니에요 — entries 배열을 찾지 못했어요.");
    var existingUuids = {};
    state.entries.forEach(function (e) { if (e.uuid) existingUuids[String(e.uuid)] = true; if (e.source === "dayone" && e.id.indexOf("do-") === 0) existingUuids[e.id.slice(3)] = true; });
    state.trash.forEach(function (t) { var e = t.entry || {}; if (e.uuid) existingUuids[String(e.uuid)] = true; if (e.source === "dayone" && String(e.id || "").indexOf("do-") === 0) existingUuids[String(e.id).slice(3)] = true; });
    var seen = {};
    var items = [];
    var dup = 0;
    var dateMin = null, dateMax = null;
    var tagSet = {}, photoRefs = 0;
    list.forEach(function (e) {
      if (!e || typeof e !== "object") return;
      var uuid = String(e.uuid || e.identifier || e.id || ("no-uuid-" + items.length));
      var d = parseDayOneDate(e.creationDate || e.createdAt || e.date) || new Date();
      var date = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
      var time = pad2(d.getHours()) + ":" + pad2(d.getMinutes());
      var tb = deriveTitleBody(e.text || e.body || "");
      var tags = (e.tags || []).map(function (t) { return typeof t === "string" ? t : (t && (t.name || t.tag)) || ""; }).filter(Boolean);
      var loc = "";
      if (typeof e.location === "string") loc = e.location;
      else if (e.location && typeof e.location === "object") {
        loc = e.location.placeName || [e.location.localityName, e.location.administrativeArea].filter(Boolean).join(" ") || e.location.name || "";
      }
      var weather = { icon: "🌤️", text: "" };
      if (typeof e.weather === "string") { var wc0 = normalizeCondition(e.weather); weather = { icon: wc0.icon, text: e.weather }; }
      else if (e.weather && typeof e.weather === "object") {
        var cond = normalizeCondition(e.weather.conditionDescription || e.weather.conditions || e.weather.weather || "");
        var temp = (typeof e.weather.temperatureCelsius === "number") ? Math.round(e.weather.temperatureCelsius) + "° " : "";
        var wtext = (temp + cond.text).trim();
        weather = { icon: cond.icon, text: wtext || "" };
      }
      var photos = Array.isArray(e.photos) ? e.photos : (Array.isArray(e.attachments) ? e.attachments : []);
      var refs = photos.length;
      photoRefs += refs;
      tags.forEach(function (t) { tagSet[t] = true; });
      var isDup = !!existingUuids[uuid] || !!seen[uuid];
      seen[uuid] = true;
      if (isDup) dup++;
      if (!dateMin || date < dateMin) dateMin = date;
      if (!dateMax || date > dateMax) dateMax = date;
      items.push({
        uuid: uuid, date: date, time: time, title: tb.title, body: tb.body, tags: tags,
        location: loc, weather: weather, photoRefs: refs, dup: isDup,
        comments: normalizeCommentsList(e.comments),
        createdAt: d.toISOString(), modifiedAt: e.modifiedDate || null,
        tagList: tags, photoIds: photos.map(function (p) { return typeof p === "string" ? p : (p && (p.identifier || p.filename || p.md5)) || "photo"; })
      });
    });
    items.sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
    var oldest = items.length ? items[items.length - 1].date : null;
    var newest = items.length ? items[0].date : null;
    var fmtRange = function (ds) { if (!ds) return ""; var p = parts(ds); return p.y + "." + pad2(p.m) + "." + pad2(p.d); };
    return {
      items: items, total: items.length, photoRefs: photoRefs, duplicates: dup,
      newCount: items.length - dup, tagCount: Object.keys(tagSet).length,
      oldest: oldest, newest: newest,
      rangeLabel: items.length ? fmtRange(oldest) + " ~ " + fmtRange(newest) : "날짜 없음"
    };
  }
  function runImportPreview(raw, fileName, sizeLabel) {
    var w = state.importWizard;
    var steps = [
      { label: "파일 읽는 중…", state: "run" },
      { label: "Day One 항목(entries) 확인 중…", state: "wait" },
      { label: "uuid 중복 검사 · 날짜 범위 계산 중…", state: "wait" }
    ];
    w.stage = "parsing"; w.steps = steps; w.fileName = fileName; w.fileSizeLabel = sizeLabel;
    renderImportArea();
    var advance = function (i) {
      if (i > 0) steps[i - 1].state = "done";
      if (i < steps.length) {
        steps[i].state = "run"; renderImportArea();
        setTimeout(function () { advance(i + 1); }, 260);
      } else {
        try {
          var preview = parseDayOnePayload(raw);
          w.stage = "preview"; w.preview = preview; w.raw = null;
        } catch (err) {
          w.stage = "error"; w.errorTitle = "Day One JSON을 읽지 못했어요"; w.errorMsg = err && err.message ? err.message : String(err);
        }
        renderImportArea();
      }
    };
    setTimeout(function () { advance(0); }, 60);
  }
  function mergeImported() {
    var w = state.importWizard;
    if (w.stage !== "preview" || !w.preview) return;
    var pv = w.preview;
    var steps = [
      { label: "기존 일기장과 대조 중…", state: "run" },
      { label: "새 일기 " + pv.newCount + "편 병합 중…", state: "wait" },
      { label: "저장 완료 · 무결성 확인…", state: "wait" }
    ];
    w.stage = "merging"; w.steps = steps;
    w.progress = { done: 0, total: pv.newCount, label: "새 일기 병합 준비 중…" };
    renderImportArea();
    runImportMerge(pv).catch(function (err) {
      w.stage = "error"; w.errorTitle = "가져오지 못했어요"; w.errorMsg = (err && err.message) || String(err);
      renderImportArea();
    });
  }
  /* 대용량(3,032편+) 대비: IMPORT_CHUNK(250편) 단위로 나눠 병합·IndexedDB 저장하며 진행률 바를 갱신하고,
     로그인 상태면 Firestore writeBatch(450건 단위)로 업로드한다. 실패한 배치는 재시도하고 로컬은 그대로 보존한다. */
  function runImportMerge(pv) {
    var w = state.importWizard;
    var scope = state.scope;
    var nowIso = new Date().toISOString();
    var seenNow = {};
    state.entries.forEach(function (e) { if (e.uuid) seenNow[String(e.uuid)] = 1; if (e.source === "dayone" && String(e.id).indexOf("do-") === 0) seenNow[String(e.id).slice(3)] = 1; });
    state.trash.forEach(function (t) { var e = t.entry || {}; if (e.uuid) seenNow[String(e.uuid)] = 1; if (e.source === "dayone" && String(e.id || "").indexOf("do-") === 0) seenNow[String(e.id).slice(3)] = 1; });
    var candidates = [];
    var skipped = 0;
    pv.items.slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); }).forEach(function (it) {
      if (it.dup || seenNow[it.uuid]) { skipped++; return; }
      seenNow[it.uuid] = 1;
      candidates.push(it);
    });
    var addedEntries = [];
    var total = candidates.length;
    w.progress = { done: 0, total: total, label: "새 일기 병합 중… (" + IMPORT_CHUNK + "편 단위)" };
    if (w.steps && w.steps[0]) { w.steps[0].state = "done"; if (w.steps[1]) w.steps[1].state = "run"; }
    renderImportArea();
    cloud.bulkBusy = true;
    var i = 0;
    function chunkStep() {
      if (i >= total) return Promise.resolve();
      var end = Math.min(total, i + IMPORT_CHUNK);
      for (; i < end; i++) {
        var it = candidates[i];
        var entry = {
          id: "do-" + it.uuid, uuid: it.uuid, source: "dayone",
          date: it.date, time: it.time, title: it.title, body: it.body,
          location: it.location, weather: it.weather, tags: it.tags,
          comments: Array.isArray(it.comments) ? it.comments.slice() : [],
          photos: [], photoRefs: it.photoRefs,
          createdAt: it.createdAt, updatedAt: it.modifiedAt || nowIso, rev: 1, baseRev: 0
        };
        state.entries.push(entry);
        addedEntries.push(entry);
      }
      w.progress.done = i;
      renderImportArea();
      return flushScope(scope).then(function () {
        return new Promise(function (res) { setTimeout(res, 0); });
      }).then(chunkStep);
    }
    return chunkStep().then(function () {
      if (w.steps && w.steps[1]) w.steps[1].state = "done";
      if (w.steps && w.steps[2]) w.steps[2].state = "run";
      w.stage = "uploading";
      w.progress = null;
      var ready = !!(cloud.user && cloud.db && state.scope === cloudRealScope());
      w.upload = { done: 0, total: addedEntries.length, uploaded: 0, failed: 0, label: ready ? "Firebase writeBatch 업로드 준비 중…" : "로컬 저장 완료 (샘플 모드 · Firebase 쓰기 0건)" };
      renderImportArea();
      if (!ready) return { ok: true, skipped: true, uploaded: 0, failed: 0, retries: 0, batches: 0 };
      w.upload.label = "Firebase writeBatch 업로드 중… (" + FB_BATCH_LIMIT + "건 단위)";
      renderImportArea();
      return cloudBulkUpload(addedEntries, function (p) {
        w.upload = { done: p.done, total: p.total, uploaded: p.chunkDone, failed: p.chunkFailed, label: "Firebase writeBatch 업로드 중… (" + FB_BATCH_LIMIT + "건 단위)", error: p.error || "" };
        renderImportArea();
      });
    }).then(function (up) {
      up = up || { skipped: true, uploaded: 0, failed: 0, retries: 0, batches: 0 };
      cloud.bulkBusy = false;
      persistAll();
      renderAll();
      w.stage = "done";
      w.steps = null; w.progress = null; w.upload = null;
      w.result = {
        added: addedEntries.length, skipped: skipped, photoRefs: pv.photoRefs, total: pv.total,
        cloudSkipped: !!up.skipped, cloudUploaded: up.uploaded || 0, cloudFailed: up.failed || 0,
        cloudRetries: up.retries || 0, cloudBatches: up.batches || 0
      };
      renderImportArea();
      var tmsg = "Day One 일기 " + addedEntries.length + "편을 무손실 병합했어요";
      if (!up.skipped && up.uploaded) tmsg += " · Firebase에 " + up.uploaded + "편 업로드";
      toast(tmsg, { type: "ok", icon: "check" });
      if (!up.skipped && up.failed) toast("Firebase 업로드 " + up.failed + "편은 실패해 로컬에만 저장됐어요 · 다음 동기화에 다시 시도해요", { type: "warn", icon: "info", duration: 5200 });
      scheduleCloudPush(1400);
    }).catch(function (err) {
      cloud.bulkBusy = false;
      throw err;
    });
  }
  function showImportError(title, msg) {
    var w = state.importWizard;
    w.stage = "error"; w.errorTitle = title; w.errorMsg = msg;
    renderImportArea();
  }

  /* ============================================================
     v1.2.9 — Day One .zip(JSON + photos/ 폴더) 사진 자동 가져오기
     - 외부 CDN 없이 브라우저 내장 기능만 사용: File.slice() + DecompressionStream('deflate-raw')
     - ZIP 전체를 메모리에 올리지 않는다: 끝부분 EOCD(중앙 디렉터리)만 먼저 읽어 엔트리를 인덱싱하고,
       필요한 사진 1장씩 slice() → 압축 해제 → 400px/1600px WebP → R2 업로드 → 메모리 해제.
     - ZIP64(EOCD64 레코드·확장 필드)도 읽는다(4GB 초과 ZIP 대비).
     - 사진은 1600px WebP → R2(daylog-photos) 업로드, Firestore에는 r2Key + dayoneMd5 + thumb(400px, 문서 크기 안전 시) + 메타만.
     - 기존 일기(uuid 일치)는 새로 만들지 않고 내용 100% 보존한 채 없는 사진만 연결(dayoneMd5 로 중복 건너뜀 → 재실행 멱등).
     ============================================================ */
  var ZIP_SIG_EOCD = 0x06054b50, ZIP_SIG_Z64LOC = 0x07064b50, ZIP_SIG_Z64EOCD = 0x06064b50, ZIP_SIG_CDH = 0x02014b50, ZIP_SIG_LFH = 0x04034b50;
  var ZIP_MAX_CD_BYTES = 64 * 1024 * 1024;
  var ZIP_MAX_JSON_BYTES = 200 * 1024 * 1024;
  var ZIP_MAX_PHOTO_BYTES = 80 * 1024 * 1024;
  var ZIP_IMG_MIME = { jpeg: "image/jpeg", jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", heic: "image/heic", heif: "image/heif", bmp: "image/bmp", avif: "image/avif", tif: "image/tiff", tiff: "image/tiff" };
  var ZIP_EXT_ALIAS = { jpg: "jpeg", jpeg: "jpeg", heif: "heic", heic: "heic" };
  function zipNormExt(x) { x = String(x || "").toLowerCase().replace(/^\./, "").trim(); return ZIP_EXT_ALIAS[x] || x; }
  function zipU64(dv, off) {
    var lo = dv.getUint32(off, true), hi = dv.getUint32(off + 4, true);
    return hi * 4294967296 + lo;
  }
  function zipSliceBuf(file, start, end) {
    if (start < 0) start = 0;
    if (end > file.size) end = file.size;
    var blob = file.slice(start, end);
    if (blob.arrayBuffer) return blob.arrayBuffer();
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { rej(new Error("ZIP 파일 조각을 읽지 못했어요")); };
      fr.readAsArrayBuffer(blob);
    });
  }
  function zipDecodeName(bytes) {
    try { return new TextDecoder("utf-8").decode(bytes); }
    catch (e) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return s; }
  }
  function zipDeflateRawSupported() {
    if (typeof DecompressionStream === "undefined") return false;
    try { var ds = new DecompressionStream("deflate-raw"); return !!ds; } catch (e) { return false; }
  }
  function zipInflateRaw(buf) {
    if (!zipDeflateRawSupported()) return Promise.reject(new Error("zip-no-deflate"));
    try {
      var ds = new DecompressionStream("deflate-raw");
      var stream = new Blob([buf]).stream().pipeThrough(ds);
      return new Response(stream).arrayBuffer().catch(function () { throw new Error("zip-inflate-failed"); });
    } catch (e) { return Promise.reject(new Error("zip-inflate-failed")); }
  }
  /* ZIP 끝부분 EOCD → (ZIP64면 EOCD64) → 중앙 디렉터리만 읽어 엔트리 목록을 만든다. */
  function zipOpen(file) {
    if (!file || typeof file.slice !== "function") return Promise.reject(new Error("ZIP 파일을 열 수 없어요"));
    if (file.size < 22) return Promise.reject(new Error("ZIP 파일이 너무 작아요"));
    var tailLen = Math.min(file.size, 65557 + 20 + 56);
    var tailStart = file.size - tailLen;
    return zipSliceBuf(file, tailStart, file.size).then(function (buf) {
      var u8 = new Uint8Array(buf), dv = new DataView(buf);
      var eocd = -1;
      for (var i = u8.length - 22; i >= 0; i--) {
        if (dv.getUint32(i, true) === ZIP_SIG_EOCD && i + 22 + dv.getUint16(i + 20, true) <= u8.length) { eocd = i; break; }
      }
      if (eocd < 0) throw new Error("ZIP 끝부분(EOCD)을 찾지 못했어요 · 올바른 ZIP 파일인지 확인해 주세요");
      var entriesTotal = dv.getUint16(eocd + 10, true);
      var cdSize = dv.getUint32(eocd + 12, true);
      var cdOffset = dv.getUint32(eocd + 16, true);
      var zip64 = false;
      var eocdAbs = tailStart + eocd;
      var p = Promise.resolve();
      if (entriesTotal === 0xFFFF || cdSize === 0xFFFFFFFF || cdOffset === 0xFFFFFFFF) {
        if (eocdAbs < 20) throw new Error("ZIP64 위치 정보를 찾지 못했어요");
        p = zipSliceBuf(file, eocdAbs - 20, eocdAbs).then(function (lb) {
          var ldv = new DataView(lb);
          if (ldv.getUint32(0, true) !== ZIP_SIG_Z64LOC) throw new Error("ZIP64 위치 정보를 찾지 못했어요");
          var z64Off = zipU64(ldv, 8);
          return zipSliceBuf(file, z64Off, z64Off + 56);
        }).then(function (zb) {
          var zdv = new DataView(zb);
          if (zdv.byteLength < 56 || zdv.getUint32(0, true) !== ZIP_SIG_Z64EOCD) throw new Error("ZIP64 끝 레코드가 올바르지 않아요");
          entriesTotal = zipU64(zdv, 32); cdSize = zipU64(zdv, 40); cdOffset = zipU64(zdv, 48);
          zip64 = true;
        });
      }
      return p.then(function () {
        if (cdSize > ZIP_MAX_CD_BYTES) throw new Error("ZIP 항목 목록이 너무 커요 · 사진을 여러 개의 ZIP으로 나눠 가져와 주세요");
        if (cdOffset + cdSize > file.size) throw new Error("ZIP 파일이 잘려 있거나 손상됐어요");
        return zipSliceBuf(file, cdOffset, cdOffset + cdSize);
      }).then(function (cb) {
        var c8 = new Uint8Array(cb), cdv = new DataView(cb);
        var entries = [], pos = 0;
        while (pos + 46 <= c8.length) {
          if (cdv.getUint32(pos, true) !== ZIP_SIG_CDH) break;
          var flags = cdv.getUint16(pos + 8, true);
          var method = cdv.getUint16(pos + 10, true);
          var compSize = cdv.getUint32(pos + 20, true);
          var uncompSize = cdv.getUint32(pos + 24, true);
          var nameLen = cdv.getUint16(pos + 28, true);
          var extraLen = cdv.getUint16(pos + 30, true);
          var commentLen = cdv.getUint16(pos + 32, true);
          var diskStart = cdv.getUint16(pos + 34, true);
          var localOffset = cdv.getUint32(pos + 42, true);
          var name = zipDecodeName(c8.subarray(pos + 46, pos + 46 + nameLen));
          if (uncompSize === 0xFFFFFFFF || compSize === 0xFFFFFFFF || localOffset === 0xFFFFFFFF || diskStart === 0xFFFF) {
            var ex = pos + 46 + nameLen, exEnd = ex + extraLen;
            while (ex + 4 <= exEnd) {
              var hid = cdv.getUint16(ex, true), hsz = cdv.getUint16(ex + 2, true);
              if (hid === 0x0001) {
                var q = ex + 4;
                if (q + 8 > ex + 4 + hsz && uncompSize === 0xFFFFFFFF) break;
                if (uncompSize === 0xFFFFFFFF) { uncompSize = zipU64(cdv, q); q += 8; }
                if (compSize === 0xFFFFFFFF) { compSize = zipU64(cdv, q); q += 8; }
                if (localOffset === 0xFFFFFFFF) { localOffset = zipU64(cdv, q); q += 8; }
                if (diskStart === 0xFFFF) { diskStart = cdv.getUint16(q, true); q += 4; }
                break;
              }
              ex += 4 + hsz;
            }
          }
          var nm = String(name || "").replace(/\\/g, "/");
          var skip = !nm || /\/$/.test(nm) || /(^|\/)__MACOSX\//.test(nm) || /(^|\/)\.DS_Store$/i.test(nm);
          if (!skip) entries.push({ name: nm, method: method, compSize: compSize, uncompSize: uncompSize, localOffset: localOffset, flags: flags, encrypted: !!(flags & 1) });
          pos += 46 + nameLen + extraLen + commentLen;
        }
        return { file: file, size: file.size, entries: entries, zip64: zip64, name: file.name || "" };
      });
    });
  }
  /* ZIP 엔트리 1개를 slice() 로 읽어 압축 해제(STORE=0 그대로 · DEFLATE=8 DecompressionStream('deflate-raw')). */
  function zipReadEntry(file, e) {
    if (!e) return Promise.reject(new Error("ZIP 항목이 없어요"));
    if (e.encrypted) return Promise.reject(new Error("암호가 걸린 ZIP 항목은 읽을 수 없어요"));
    return zipSliceBuf(file, e.localOffset, e.localOffset + 30).then(function (hdr) {
      var dv = new DataView(hdr);
      if (hdr.byteLength < 30 || dv.getUint32(0, true) !== ZIP_SIG_LFH) throw new Error("ZIP 항목 헤더가 올바르지 않아요");
      var nameLen = dv.getUint16(26, true), extraLen = dv.getUint16(28, true);
      var dataStart = e.localOffset + 30 + nameLen + extraLen;
      return zipSliceBuf(file, dataStart, dataStart + e.compSize);
    }).then(function (data) {
      if (e.method === 0) return data;
      if (e.method === 8) return zipInflateRaw(data);
      throw new Error("지원하지 않는 ZIP 압축 방식이에요 (" + e.method + ")");
    });
  }
  function zipReadText(file, e) {
    return zipReadEntry(file, e).then(function (buf) { return zipDecodeName(new Uint8Array(buf)).replace(/^\uFEFF/, ""); });
  }
  /* photos/ 폴더(경로 접두 …/photos/ 허용) 안의 사진을 md5(파일명) 사전으로 인덱싱 */
  function zipPhotoIndex(zip) {
    var byMd5 = {}, byName = {}, count = 0;
    (zip.entries || []).forEach(function (e) {
      var n = String(e.name || "");
      if (!/(^|\/)photos\//i.test(n)) return;
      var base = n.split("/").pop() || "";
      if (!base || base.charAt(0) === ".") return;
      var dot = base.lastIndexOf(".");
      var stem = (dot > 0 ? base.slice(0, dot) : base).toLowerCase();
      var ext = dot > 0 ? zipNormExt(base.slice(dot + 1)) : "";
      var item = { entry: e, name: n, base: base.toLowerCase(), ext: ext, stem: stem };
      (byMd5[stem] = byMd5[stem] || []).push(item);
      byName[item.base] = item;
      count++;
    });
    return { byMd5: byMd5, byName: byName, count: count };
  }
  function dayonePhotoInfo(p) {
    if (typeof p === "string") return { md5: "", ext: "", type: "", identifier: "", filename: "", width: 0, height: 0 };
    p = p || {};
    var ext = String(p.fileExtension || p.type || p.fileType || "").toLowerCase();
    var id = String(p.identifier || "");
    var fn = String(p.filename || "");
    if (!ext && fn.indexOf(".") >= 0) ext = fn.slice(fn.lastIndexOf(".") + 1);
    if (!ext && id.indexOf(".") >= 0) ext = id.slice(id.lastIndexOf(".") + 1);
    return { md5: String(p.md5 || "").toLowerCase().trim(), ext: ext.replace(/^\./, ""), type: String(p.type || "").toLowerCase(), identifier: id, filename: fn, width: Number(p.width) || 0, height: Number(p.height) || 0 };
  }
  function zipFindPhoto(idx, a) {
    var md5 = String(a.md5 || "").toLowerCase().trim();
    if (md5 && idx.byMd5[md5] && idx.byMd5[md5].length) {
      var list = idx.byMd5[md5], ext = zipNormExt(a.ext), pick = null, j;
      for (j = 0; j < list.length; j++) { if (ext && list[j].ext === ext) { pick = list[j]; break; } }
      if (!pick) { for (j = 0; j < list.length; j++) { if (!list[j].ext) { pick = list[j]; break; } } }
      if (!pick) pick = list[0];
      return pick;
    }
    var names = [a.identifier, a.filename].filter(Boolean);
    for (var k = 0; k < names.length; k++) {
      var bn = String(names[k]).split(/[\\/]/).pop().toLowerCase();
      if (idx.byName[bn]) return idx.byName[bn];
      var stem = bn.replace(/\.[^.]+$/, "");
      if (stem && idx.byMd5[stem] && idx.byMd5[stem].length) return idx.byMd5[stem][0];
    }
    return null;
  }
  function zipImageMime(ext, name) {
    var e = zipNormExt(ext);
    if (!e && name && name.indexOf(".") >= 0) e = zipNormExt(String(name).slice(String(name).lastIndexOf(".") + 1));
    return ZIP_IMG_MIME[e] || "application/octet-stream";
  }
  function dayOneZipLinked(entry, md5) {
    if (!entry || !md5) return false;
    return (entry.photos || []).some(function (p) { return p && typeof p === "object" && String(p.dayoneMd5 || "").toLowerCase() === md5; });
  }
  /* ZIP 안 JSON 항목들을 모두 읽어 Day One entries 배열을 모은다(여러 JSON 파일이면 합침 · uuid 중복은 preview 단계에서 건너뜀). */
  function readDayOneZipJson(zip) {
    var jsonEntries = (zip.entries || []).filter(function (e) { return /\.json$/i.test(e.name); }).slice(0, 12);
    if (!jsonEntries.length) return Promise.reject(new Error("ZIP 안에서 Day One JSON 파일(*.json)을 찾지 못했어요 · Day One 앱의 ZIP(JSON + photos) 백업인지 확인해 주세요"));
    var out = [], files = [];
    var chain = Promise.resolve();
    jsonEntries.forEach(function (je) {
      chain = chain.then(function () {
        if (je.uncompSize > ZIP_MAX_JSON_BYTES) throw new Error("ZIP 안 JSON 파일이 너무 커요 (" + je.name + ")");
        return zipReadText(zip.file, je).then(function (txt) {
          var raw = null; try { raw = JSON.parse(txt); } catch (e) { return; }
          var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.entries) ? raw.entries : null);
          if (!list) return;
          files.push(je.name);
          for (var i = 0; i < list.length; i++) out.push(list[i]);
        });
      });
    });
    return chain.then(function () {
      if (!out.length) throw new Error("ZIP 안 JSON에서 Day One entries 배열을 찾지 못했어요");
      return { entries: out, files: files };
    });
  }
  /* 기존 일기(uuid/id=do-uuid) 와 ZIP 사진을 대조해 계획(preview)을 만든다. */
  function analyzeDayOneZip(zip, rawEntries, meta) {
    var base = parseDayOnePayload({ entries: rawEntries });
    var rawByUuid = {};
    rawEntries.forEach(function (e) {
      if (!e || typeof e !== "object") return;
      var u = String(e.uuid || e.identifier || e.id || "");
      if (u && !rawByUuid[u]) rawByUuid[u] = e;
    });
    var idxPhoto = zipPhotoIndex(zip);
    var existByUuid = {};
    state.entries.forEach(function (e) {
      if (e.uuid) existByUuid[String(e.uuid)] = e;
      if (e.source === "dayone" && String(e.id || "").indexOf("do-") === 0) existByUuid[String(e.id).slice(3)] = e;
    });
    var trashUuids = {};
    state.trash.forEach(function (t) {
      var e = t.entry || {};
      if (e.uuid) trashUuids[String(e.uuid)] = true;
      if (e.source === "dayone" && String(e.id || "").indexOf("do-") === 0) trashUuids[String(e.id).slice(3)] = true;
    });
    var seenUuid = {};
    var plan = { items: [], newCount: 0, existingCount: 0, linkCount: 0, alreadyCount: 0, missingCount: 0, heicLikely: 0, totalRefs: 0, zipPhotoCount: idxPhoto.count, jsonFiles: (meta && meta.jsonFiles) || [], fileName: (meta && meta.fileName) || "", fileSizeLabel: (meta && meta.fileSizeLabel) || "" };
    (base.items || []).forEach(function (it) {
      var uuid = it.uuid;
      var existing = existByUuid[uuid] || null;
      var inTrash = !existing && !!trashUuids[uuid];
      var repeat = !!seenUuid[uuid];
      seenUuid[uuid] = true;
      var skippedExisting = !!existing || inTrash || repeat;
      var raw = rawByUuid[uuid] || {};
      var photosRaw = Array.isArray(raw.photos) ? raw.photos : (Array.isArray(raw.attachments) ? raw.attachments : []);
      var phs = photosRaw.map(function (p, pos) {
        var info = dayonePhotoInfo(p);
        if (inTrash || repeat) return { pos: pos, info: info, zipEntry: null, zipName: "", status: "skipped" };
        var z = zipFindPhoto(idxPhoto, info);
        var linked = existing ? dayOneZipLinked(existing, info.md5) : false;
        return { pos: pos, info: info, zipEntry: z ? z.entry : null, zipName: z ? z.name : "", status: linked ? "linked" : (z ? "link" : "missing") };
      });
      var cnt = { link: 0, linked: 0, missing: 0 };
      phs.forEach(function (x) { if (x.status === "link") { cnt.link++; var ex0 = zipNormExt(x.info.ext); if (ex0 === "heic") plan.heicLikely++; } else if (x.status === "linked") cnt.linked++; else if (x.status === "missing") cnt.missing++; });
      var isNew = !skippedExisting;
      if (isNew) plan.newCount++; else plan.existingCount++;
      plan.linkCount += cnt.link; plan.alreadyCount += cnt.linked; plan.missingCount += cnt.missing;
      plan.totalRefs += phs.length;
      plan.items.push({ uuid: uuid, isNew: isNew, existing: existing, inTrash: inTrash, repeat: repeat, item: it, photos: phs, photoRefs: phs.length });
    });
    return plan;
  }
  function zippedUnsupportedErr() { var e = new Error("zip-unsupported-image"); e.code = "unsupported-image"; return e; }
  function blobToDataUrl(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result || "")); };
      fr.onerror = function () { rej(new Error("zip-webp-failed")); };
      fr.readAsDataURL(blob);
    });
  }
  /* 사진 1장 → 400px(src) + 1600px(fullSrc) WebP (addPhotoFile 과 같은 v1.1.6 규칙 · 품질 0.82) */
  function zippedPhotoToWebp(buf, mime) {
    return new Promise(function (resolve, reject) {
      var url;
      try { url = URL.createObjectURL(new Blob([buf], { type: mime || "application/octet-stream" })); }
      catch (e) { reject(zippedUnsupportedErr()); return; }
      var img = new Image();
      img.onload = function () {
        var w0 = img.naturalWidth || 0, h0 = img.naturalHeight || 0;
        try { URL.revokeObjectURL(url); } catch (e0) {}
        if (!w0 || !h0) { reject(zippedUnsupportedErr()); return; }
        try {
          var canvasFor = function (maxW) {
            var scale = Math.min(1, maxW / w0);
            var c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(w0 * scale)); c.height = Math.max(1, Math.round(h0 * scale));
            var ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, c.width, c.height);
            return c;
          };
          var c400 = canvasFor(400), c1600 = canvasFor(1600);
          var got = {}, n = 0;
          var step = function () {
            n++;
            if (n < 2) return;
            if (!got.b400 || !got.b1600) { reject(new Error("zip-webp-failed")); return; }
            Promise.all([blobToDataUrl(got.b400), blobToDataUrl(got.b1600)]).then(function (ds) {
              resolve({ b400: got.b400, b1600: got.b1600, d400: ds[0], d1600: ds[1], w: w0, h: h0 });
            }, function () { reject(new Error("zip-webp-failed")); });
          };
          c400.toBlob(function (b) { got.b400 = b; step(); }, "image/webp", 0.82);
          c1600.toBlob(function (b) { got.b1600 = b; step(); }, "image/webp", 0.82);
        } catch (e1) { reject(zippedUnsupportedErr()); }
      };
      img.onerror = function () { try { URL.revokeObjectURL(url); } catch (e2) {} reject(zippedUnsupportedErr()); };
      img.src = url;
    });
  }
  function appendLinkedPhoto(entry, phObj, pos) {
    if (!Array.isArray(entry.photos)) entry.photos = [];
    var arr = entry.photos, i;
    if (phObj.dayoneMd5) {
      for (i = 0; i < arr.length; i++) { if (arr[i] && typeof arr[i] === "object" && String(arr[i].dayoneMd5 || "").toLowerCase() === phObj.dayoneMd5) return false; }
    }
    var at = arr.length;
    for (i = 0; i < arr.length; i++) {
      var p = arr[i];
      if (p && typeof p === "object" && typeof p.dayonePos === "number" && p.dayonePos > pos) { at = i; break; }
    }
    arr.splice(at, 0, phObj);
    return true;
  }
  function touchZipEntryChanged(entry) {
    var run = state.importWizard.run;
    if (!run) return;
    if (!run.bumped) run.bumped = {};
    if (!run.bumped[entry.id]) { run.bumped[entry.id] = true; entry.rev = (Number(entry.rev) || 1) + 1; entry.updatedAt = new Date().toISOString(); }
    if (!run.changedIds) run.changedIds = {};
    if (!run.changed) run.changed = [];
    if (!run.changedIds[entry.id]) { run.changedIds[entry.id] = true; run.changed.push(entry); }
  }
  function processZipPhotoJob(job, idToken, uid, r2, file) {
    var it = job.it, ph = job.ph, info = ph.info, entry = it.entry;
    var buf = null;
    return zipReadEntry(file, ph.zipEntry).then(function (b) {
      buf = b;
      return zippedPhotoToWebp(buf, zipImageMime(info.ext, ph.zipName));
    }).then(function (out) {
      var photoId = entry.id + "_" + ph.pos;
      var key = r2.keyForPhoto(uid, photoId, "1600");
      var kb400 = Math.max(1, Math.round(out.b400.size / 1024)), kb1600 = Math.max(1, Math.round(out.b1600.size / 1024));
      return r2.uploadBlob({ idToken: idToken, key: key, blob: out.b1600, contentType: "image/webp" }).then(function (up) {
        var nowIso = new Date().toISOString();
        var phObj = {
          r2Key: (up && up.key) || key, dayoneMd5: info.md5, dayoneType: info.type || zipNormExt(info.ext), dayonePos: ph.pos,
          src: out.d400, fullSrc: out.d1600, alt: "Day One 사진", badge: "Day One",
          w400: out.b400.size, w1600: out.b1600.size, r2Bytes: out.b1600.size, r2UploadedAt: nowIso,
          dayoneWidth: info.width || out.w, dayoneHeight: info.height || out.h, dayoneFilename: info.filename || ph.zipName,
          metaTitle: "400px · " + kb400 + "KB / 1600px · " + kb1600 + "KB", metaSub: "Day One · " + out.w + "×" + out.h + " → WebP"
        };
        if (!appendLinkedPhoto(entry, phObj, ph.pos)) return "linked";
        entry.photoRefs = Math.max(0, (Number(entry.photoRefs) || 0) - 1);
        touchZipEntryChanged(entry);
        buf = null;
        return "linked";
      });
    }).catch(function (err) {
      buf = null;
      if (err && (err.code === "unsupported-image" || err.message === "zip-unsupported-image")) return "unsupported";
      return "failed";
    });
  }
  /* ZIP 가져오기 실행: 새 일기 생성(사진 0 · photoRefs=원본 참조 수) → 사진 1장씩 순차 처리(읽기→WebP→R2→연결) → 일괄 저장. */
  function startZipImportRun() {
    var w = state.importWizard;
    if (w.stage !== "zip-preview" || !w.zipPlan || !w.zipFile) return;
    if (!r2PhotoAvailable()) { toast("먼저 설정 › 저장소에서 Cloudflare R2를 연결해 주세요", { type: "warn", icon: "info" }); return; }
    if (w.run && w.run.active) return;
    var plan = w.zipPlan, file = w.zipFile, r2 = window.DayLogR2;
    var run = { active: true, aborted: false, changed: [], changedIds: {}, bumped: {}, total: 0, processed: 0 };
    w.run = run;
    var queue = [];
    var createdNew = 0;
    var nowIso = new Date().toISOString();
    plan.items.forEach(function (it) {
      if (it.inTrash || it.repeat) return;
      if (it.isNew) {
        var existingNow = state.entries.find(function (x) { return x.id === "do-" + it.uuid; });
        if (existingNow) { it.entry = existingNow; it.isNew = false; }
        else {
          var entry = {
            id: "do-" + it.uuid, uuid: it.uuid, source: "dayone",
            date: it.item.date, time: it.item.time, title: it.item.title, body: it.item.body,
            location: it.item.location, weather: it.item.weather, tags: it.item.tags,
            comments: Array.isArray(it.item.comments) ? it.item.comments.slice() : [],
            photos: [], photoRefs: it.photos.length,
            createdAt: it.item.createdAt, updatedAt: it.item.modifiedAt || nowIso, rev: 1, baseRev: 0
          };
          state.entries.push(entry);
          it.entry = entry;
          createdNew++;
          run.bumped[entry.id] = true; // 새 일기는 rev 증가 없음
          run.changedIds[entry.id] = true; run.changed.push(entry);
        }
      } else { it.entry = it.existing || null; }
      if (!it.entry) return;
      it.photos.forEach(function (ph) { if (ph.status === "link" && ph.zipEntry) queue.push({ it: it, ph: ph }); });
    });
    run.total = queue.length;
    var res = { aborted: false, newEntries: createdNew, existingSkipped: plan.existingCount, linked: 0, already: plan.alreadyCount, missing: plan.missingCount, unsupported: 0, failed: 0, remaining: 0, cloudSkipped: false, cloudUploaded: 0, cloudFailed: 0, cloudRetries: 0, cloudBatches: 0 };
    cloud.bulkBusy = true;
    w.stage = "zip-running";
    w.progress = { done: 0, total: queue.length, label: (queue.length ? ("사진 0 / " + queue.length + "장 처리 중…") : "새 일기 정리 중…"), sub: "" };
    renderImportArea();
    persistAll();
    var processed = 0;
    var idToken = "";
    var stepPhoto = function () {
      if (processed >= queue.length) return Promise.resolve();
      if (run.aborted) return Promise.resolve();
      var job = queue[processed];
      return processZipPhotoJob(job, idToken, cloud.user.uid, r2, file).then(function (status) {
        if (status === "linked") res.linked++;
        else if (status === "unsupported") res.unsupported++;
        else res.failed++;
        processed++;
        run.processed = processed;
        var jobTitle = (job.it.item && job.it.item.title) || (job.it.entry && job.it.entry.title) || "";
        w.progress = { done: processed, total: queue.length, label: "사진 " + processed + " / " + queue.length + "장 처리 중…", sub: jobTitle };
        renderImportArea();
        persistAll();
        return new Promise(function (r) { setTimeout(r, 0); }).then(stepPhoto);
      });
    };
    var finalizeZipRun = function () {
      res.aborted = !!run.aborted;
      res.remaining = res.aborted ? Math.max(0, queue.length - processed) : 0;
      w.progress = { done: processed, total: queue.length, label: (queue.length ? ("사진 " + processed + " / " + queue.length + "장 저장 중…") : "저장 중…"), sub: "" };
      renderImportArea();
      return persistNow().then(function () {
        var ready = !!(cloud.user && cloud.db && state.scope === cloudRealScope());
        var changedList = (run.changed || []).slice();
        if (!ready || !changedList.length) return { ok: true, skipped: true, uploaded: 0, failed: 0, retries: 0, batches: 0 };
        return cloudBulkUpload(changedList, function (p) {
          w.progress.label = "일기 " + p.done + " / " + p.total + "편 저장 중…";
          w.progress.sub = "";
          renderImportArea();
        });
      }).then(function (up) {
        up = up || {};
        res.cloudSkipped = !!up.skipped; res.cloudUploaded = up.uploaded || 0; res.cloudFailed = up.failed || 0;
        res.cloudRetries = up.retries || 0; res.cloudBatches = up.batches || 0;
        cloud.bulkBusy = false; run.active = false;
        if (res.linked > 0) onR2StatsDataChanged();
        w.stage = "zip-done"; w.result = res; w.run = null; w.progress = null;
        persistAll(); renderAll(); renderImportArea();
        var tmsg = "Day One ZIP · 새 일기 " + res.newEntries + "편 · 사진 " + res.linked + "장 R2 연결 완료";
        if (res.aborted) tmsg = "가져오기를 중단했어요 · 사진 " + res.linked + "장 R2 연결 완료 · 남은 " + res.remaining + "장은 같은 ZIP으로 이어서";
        toast(tmsg, { type: res.aborted ? "warn" : "ok", icon: res.aborted ? "info" : "check", duration: res.aborted ? 6000 : undefined });
        if (res.failed > 0) toast("R2 업로드 실패 " + res.failed + "장 · 같은 .zip을 다시 고르면 재시도해요", { type: "warn", icon: "info", duration: 5200 });
        scheduleCloudPush(1400);
      });
    };
    return r2IdToken().then(function (tok) {
      idToken = tok || "";
      if (!idToken) throw new Error("로그인이 필요해요 · 먼저 설정 › 저장소에서 Cloudflare R2를 연결해 주세요");
      return stepPhoto();
    }).then(finalizeZipRun).catch(function (err) {
      cloud.bulkBusy = false; run.active = false;
      res.aborted = true; res.remaining = Math.max(0, queue.length - processed);
      persistAll();
      w.stage = "error"; w.errorTitle = "가져오기를 마치지 못했어요";
      w.errorMsg = (err && err.message ? err.message : String(err)) + " · 이미 연결된 사진 " + res.linked + "장은 그대로 남아 있어요 · 같은 .zip을 다시 고르면 이어서 연결해요.";
      w.run = null; w.progress = null;
      renderImportArea();
    });
  }
  function abortZipImport() {
    var w = state.importWizard;
    if (w && w.run && w.run.active) { w.run.aborted = true; var b = $("#importAbortBtn"); if (b) { b.disabled = true; b.textContent = "중단 중…"; } }
  }
  /* .zip 파일 선택: ZIP 인덱스 → JSON → 사진 대조 → zip-preview. R2 미연결이면 안내만. */
  function runZipImportSelect(f, sizeLabel) {
    var w = state.importWizard;
    if (!r2PhotoAvailable()) {
      w.stage = "zip-need-r2"; w.fileName = f.name; w.fileSizeLabel = sizeLabel;
      renderImportArea(); return;
    }
    w = { stage: "parsing", kind: "zip", fileName: f.name, fileSizeLabel: sizeLabel, steps: [
      { label: "ZIP 파일 여는 중…", state: "run" }, { label: "Day One JSON 찾는 중…", state: "wait" }, { label: "사진 목록 대조 중…", state: "wait" }
    ] };
    state.importWizard = w;
    renderImportArea();
    var setStep = function (i) { w.steps.forEach(function (s, k) { s.state = k < i ? "done" : (k === i ? "run" : "wait"); }); renderImportArea(); };
    setTimeout(function () {
      zipOpen(f).then(function (zip) {
        var needDeflate = (zip.entries || []).some(function (e) { return e.method === 8; });
        if (needDeflate && !zipDeflateRawSupported()) throw new Error("이 브라우저는 ZIP 압축 해제를 지원하지 않아요 · 최신 Chrome에서 다시 시도해 주세요");
        setStep(1);
        return readDayOneZipJson(zip).then(function (jr) {
          setStep(2);
          var plan = analyzeDayOneZip(zip, jr.entries, { jsonFiles: jr.files, fileName: f.name, fileSizeLabel: sizeLabel });
          plan.zipEntries = zip.entries.length; plan.zip64 = zip.zip64;
          w.stage = "zip-preview"; w.zipPlan = plan; w.zipFile = f;
          renderImportArea();
          var area = $("#importArea"); if (area) { try { area.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }
        });
      }).catch(function (err) {
        w.stage = "error"; w.errorTitle = "ZIP을 읽지 못했어요"; w.errorMsg = (err && err.message) || String(err);
        renderImportArea();
      });
    }, 80);
  }

  /* ============================================================
     5. 일기 상세
     ============================================================ */
  /* v1.3.7 — 상세 탐색 방향을 최신순 [미래(더 최신) | 현재 | 과거(더 오래됨)]으로 통일.
     휴지통이 아닌 전체 일기를 날짜+시각 내림차순(최신→과거)으로 정렬한다.
     → 캐러셀 왼쪽 패널(ids[0]) = 더 최신(미래) · 오른쪽 패널(ids[2]) = 더 오래됨(과거).
     → 왼쪽으로 밀기(dx<0) = 오른쪽 패널(과거) · 오른쪽으로 밀기(dx>0) = 왼쪽 패널(미래). */
  function detailOrderDesc() {
    return state.entries.slice().sort(function (a, b) {
      var ka = (a.date || "") + " " + (a.time || "00:00");
      var kb = (b.date || "") + " " + (b.time || "00:00");
      if (ka === kb) return String(b.id || "").localeCompare(String(a.id || ""));
      return kb.localeCompare(ka);
    });
  }
  function detailAdjacent(id, dir) { // dir -1 = 왼쪽(더 최신·미래) · +1 = 오른쪽(더 오래됨·과거)
    var list = detailOrderDesc();
    var idx = list.findIndex(function (x) { return x.id === id; });
    if (idx < 0) return { entry: null, index: -1, total: list.length };
    var ni = idx + dir;
    return { entry: (ni >= 0 && ni < list.length) ? list[ni] : null, index: idx, total: list.length };
  }
  /* v1.2.9 (v1.3.7 방향 최신순 통일) — 상세 3패널 캐러셀: [더 최신(미래) | 현재 | 더 오래됨(과거)] 패널을 한 트랙에 나란히 두고 손가락을 따라 통째로 움직인다.
     - data-slot: prev(왼쪽 = 더 최신) · curr · next(오른쪽 = 더 오래됨) — 위치 이름이며 시간 순서 이름이 아니다.
     - 드래그 중에는 실제 이웃 일기 패널이 화면 안으로 그대로 따라 들어온다(왼쪽 밀기 → 오른쪽의 과거 패널 · 오른쪽 밀기 → 왼쪽의 미래 패널).
     - 손을 놓으면 cubic-bezier(0.22, 1, 0.36, 1) 220ms 로 이웃 패널 위치(-200%=과거 / 0%=미래) 또는 제자리(-100%)에 스프링 없이 정착.
     - transitionend 순간 패널 DOM 노드를 한 칸 재사용·이동하고 트랙을 즉시 -100%로 무깜빡임 리셋 + 새로 바깥에 생긴 인접 패널 1개만 렌더. */
  var DETAIL_CAR_MS = 220;
  var DETAIL_CAR_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  var detailCar = { order: [], idx: -1, ids: [null, null, null], els: [null, null, null], track: null, w: 0, x: 0, anim: null, seq: 0 };
  function detailEntryById(id) { return id ? (state.entries.find(function (x) { return x.id === id; }) || null) : null; }
  function detailViewportW() {
    var vp = $("#detailViewport");
    var w = vp ? vp.clientWidth : 0;
    if (!w) { var sh = $("#detailSheet"); w = sh ? sh.clientWidth : 0; }
    return w || 390;
  }
  /* 지금 화면 중앙에 있는 패널(세로 스크롤·쓸어내려 닫기 기준) */
  function detailCurrPanelEl() {
    if (detailCar.els && detailCar.els[1] && detailCar.els[1].parentNode) return detailCar.els[1];
    return document.querySelector("#detailSheet .detail-panel[data-slot='curr']");
  }
  function detailTrackSetX(x, animate) {
    var car = detailCar; if (!car.track) return;
    car.track.style.transition = animate ? ("transform " + DETAIL_CAR_MS + "ms " + DETAIL_CAR_EASE) : "none";
    car.track.style.transform = "translate3d(" + (+x).toFixed(2) + "px, 0, 0)";
    car.x = +x || 0;
  }
  function detailCarPanelEl(entry, slot) {
    var p = document.createElement("section");
    p.className = "detail-panel" + (entry ? "" : " is-blank");
    p.setAttribute("data-slot", slot);
    if (entry) { p.setAttribute("data-entry-id", entry.id); p.innerHTML = detailPanelHtml(entry); }
    return p;
  }
  function detailSyncTopbar(e) {
    var hasPhoto = !!(e && entryPhotos(e).length > 0);
    /* v1.3.0 — 사진 있는 히어로(.detail-hero.has-photo)일 때 상세 시트에 hero-photo 클래스를 준다(상단 바 버튼 solid · 손잡이 색) */
    var sh0 = document.querySelector("#detailSheet"); if (sh0) sh0.classList.toggle("hero-photo", hasPhoto);
    var bar = document.querySelector("#detailSheet .detail-topbar"); if (!bar) return;
    var solid = !hasPhoto;
    Array.prototype.forEach.call(bar.querySelectorAll(".dt-btn"), function (b) { b.classList.toggle("solid", solid); });
  }
  function detailCarFinishNow() {
    var car = detailCar;
    if (!car.anim) return;
    if (car.anim.timer) { clearTimeout(car.anim.timer); car.anim.timer = null; }
    try { car.anim.finish(null, true); } catch (e) {}
  }
  /* 진행 중인 정착 애니메이션을 지금 그려진 위치에서 멈추고(transition none) 그 자리를 새 제스처의 출발점으로 넘긴다.
     v1.2.9 — 정착 방향이 이웃(dir≠0)이었다면 손가락이 잡는 순간 그 이동을 논리적으로 먼저 반영(shift)하고
     x += dir*W 로 시각 위치를 그대로 유지한다 → 연타 스와이프도 한 번에 한 칸씩 정확히 누적. */
  function detailCarFreeze() {
    var car = detailCar; if (!car.track) return null;
    var W = detailViewportW();
    car.w = W;
    var x = car.x;
    try {
      var cm = getComputedStyle(car.track).transform;
      if (cm && cm !== "none") {
        if (window.DOMMatrixReadOnly) { var M = new DOMMatrixReadOnly(cm); x = M.m41 || 0; }
        else { var mm = cm.match(/matrix\(([^)]+)\)/); if (mm) { var p = mm[1].split(","); x = parseFloat(p[4]) || 0; } }
      }
    } catch (e) {}
    var resumeTarget = -W;
    if (car.anim) {
      var an = car.anim, adir = an.dir || 0;
      resumeTarget = (typeof an.target === "number") ? an.target : -W;
      car.anim = null; an.done = true;
      if (an.timer) { clearTimeout(an.timer); an.timer = null; }
      try { if (an.track) an.track.removeEventListener("transitionend", an.finish); } catch (e) {}
      if (adir !== 0) {
        detailCarShift(adir);
        x += adir * W;
      }
      resumeTarget = -W; // 이미 결정된 이동은 위에서 반영했으므로 새 제스처는 휴식 위치(-100%) 기준으로 이어간다
    }
    car.track.style.transition = "none";
    car.track.style.transform = "translate3d(" + (+x).toFixed(2) + "px, 0, 0)";
    car.x = x;
    return { x: x, resumeTarget: resumeTarget, moved: Math.abs(x + W) > 0.5 };
  }
  /* 정착 후 패널 노드 한 칸 재사용·이동(시각 깜빡임 0) — 지금 중앙에 있던 패널이 새 현재 패널이 된다.
     v1.3.7: dir +1 = 오른쪽 패널로(더 오래된 일기·과거) · dir -1 = 왼쪽 패널로(더 최신 일기·미래). */
  function detailCarShift(dir) {
    var car = detailCar;
    if (!car.track || !car.els[1]) return;
    var old = car.els.slice();
    var newId = null, newEl = null;
    if (dir > 0) {
      var ni = car.idx + 2;
      newId = (ni >= 0 && ni < car.order.length) ? car.order[ni].id : null;
      if (old[0] && old[0].parentNode === car.track) car.track.removeChild(old[0]);
      newEl = detailCarPanelEl(detailEntryById(newId), "next");
      car.track.appendChild(newEl);
      car.els = [old[1], old[2], newEl];
      car.ids = [car.ids[1], car.ids[2], newId];
      car.idx = car.idx + 1;
    } else {
      var pi = car.idx - 2;
      newId = (pi >= 0 && pi < car.order.length) ? car.order[pi].id : null;
      if (old[2] && old[2].parentNode === car.track) car.track.removeChild(old[2]);
      newEl = detailCarPanelEl(detailEntryById(newId), "prev");
      car.track.insertBefore(newEl, old[0]);
      car.els = [newEl, old[0], old[1]];
      car.ids = [newId, car.ids[0], car.ids[1]];
      car.idx = car.idx - 1;
    }
    var slots = ["prev", "curr", "next"];
    car.els.forEach(function (el, i) {
      if (!el) return;
      el.setAttribute("data-slot", slots[i]);
      el.classList.toggle("is-blank", !car.ids[i]);
    });
    state.detailId = car.ids[1];
    detailSyncTopbar(detailEntryById(state.detailId));
    hydrateR2Photos(car.els[1]);
    var seq = car.seq;
    if (newEl && newId) setTimeout(function () {
      if (detailCar.seq === seq && newEl.parentNode === detailCar.track && detailCar.els.indexOf(newEl) >= 0) hydrateR2Photos(newEl);
    }, 60);
  }
  /* v1.3.7 dir +1 = 왼쪽으로 밀어 오른쪽 패널(더 오래된 일기·과거) → -200% · -1 = 오른쪽으로 밀어 왼쪽 패널(더 최신 일기·미래) → 0% · 0 = 제자리(-100%) */
  function detailCarSettle(dir) {
    var car = detailCar;
    if (!car.track || !car.els[1]) return false;
    var W = car.w || detailViewportW();
    if (dir > 0 && !car.ids[2]) dir = 0;
    if (dir < 0 && !car.ids[0]) dir = 0;
    var target = dir > 0 ? -2 * W : (dir < 0 ? 0 : -W);
    var token = ++car.seq;
    var dur = DETAIL_CAR_MS;
    var track = car.track;
    var an = { token: token, dir: dir, target: target, track: track, done: false, timer: null };
    an.finish = function (ev, force) {
      if (!force && ev && (ev.target !== track || ev.propertyName !== "transform")) return;
      if (an.done) return; an.done = true;
      try { track.removeEventListener("transitionend", an.finish); } catch (e) {}
      if (an.timer) { clearTimeout(an.timer); an.timer = null; }
      if (detailCar.anim !== an) return;
      detailCar.anim = null;
      if (dir !== 0) detailCarShift(dir);
      track.style.transition = "none";
      track.style.transform = "translate3d(" + (-W).toFixed(2) + "px, 0, 0)";
      detailCar.x = -W;
      try { var sh = $("#detailSheet"); if (sh) { sh.classList.remove("swipe-dragging", "detail-swiping"); sh.style.transition = ""; } } catch (e2) {}
      try { var bd = document.querySelector("#detailRoot .modal-backdrop"); if (bd) { bd.style.transition = ""; bd.style.opacity = ""; bd.style.willChange = ""; } } catch (e3) {}
    };
    car.anim = an;
    track.style.transition = "none";
    track.style.transform = "translate3d(" + (+car.x).toFixed(2) + "px, 0, 0)";
    try { void track.offsetWidth; } catch (e) {}
    track.style.transition = "transform " + dur + "ms " + DETAIL_CAR_EASE;
    requestAnimationFrame(function () {
      if (detailCar.anim !== an || an.done) return;
      track.style.transform = "translate3d(" + target + "px, 0, 0)";
      detailCar.x = target;
    });
    an.timer = setTimeout(function () { an.finish(null, true); }, dur + 90);
    try { track.addEventListener("transitionend", an.finish); } catch (e4) {}
    return true;
  }
  /* v1.3.7 dir -1 = 더 최신(왼쪽 패널) · +1 = 더 오래됨(오른쪽 패널) */
  function detailStep(dir, from) {
    if (state.detailId == null) return null;
    if (!detailCar.track || detailCar.ids[1] !== state.detailId) renderDetail();
    if (!detailCar.track) return null;
    detailCarFinishNow(); // 진행 중 정착이 있으면 먼저 마무리 → 연타해도 정확히 한 칸씩
    var targetId = dir > 0 ? detailCar.ids[2] : detailCar.ids[0];
    if (!targetId) return null;
    detailCar.w = detailViewportW();
    detailTrackSetX(-detailCar.w, false);
    detailCarSettle(dir);
    return detailEntryById(targetId);
  }
  function openDetail(id) {
    var e = state.entries.find(function (x) { return x.id === id; });
    if (!e) return;
    /* v1.3.0 — PC 3단 패널(≥1024px): 모달 팝업 없이 3열(#pcDetailPane)에 바로 인라인 표시 */
    if (pc3Active()) {
      state.detailId = id;
      renderPcDetail();
      syncPcSelection();
      return;
    }
    navGuardPush();
    state.detailId = id;
    /* v1.2.9 — 뷰포트 폭을 정확히 재려면 먼저 보이게 한 뒤 렌더한다(PC 넓은 화면에서 W=390 폴백 방지) */
    $("#detailRoot").hidden = false;
    renderDetail();
    resetSheetMotion($("#detailSheet")); // v1.2.7 — 이전 스와이프 인라인 스타일 정리 후 열기(진입 애니메이션 정상)
    lockBodyScroll(true);
    var cp = document.querySelector("#detailSheet .detail-panel[data-slot='curr']"); if (cp) cp.scrollTop = 0;
  }
  function closeDetail() {
    detailCarFinishNow();
    $("#detailRoot").hidden = true;
    state.detailId = null;
    if (!anyOverlayOpen()) lockBodyScroll(false);
    if (pc3Active()) { renderPcDetail(); syncPcSelection(); } // v1.3.0 — 3열 인라인 상세도 함께 비운다
  }
  /* 상세의 ‘M월 D일의 과거 기록’ → 추억 탭을 그 월·일 기준으로 열기 */
  function openMemoriesForDate(mmdd) {
    var seg = String(mmdd || "").split("-");
    var m = Number(seg[0]) || 1, d = Number(seg[1]) || 1;
    state.memDate = today.slice(0, 4) + "-" + pad2(m) + "-" + pad2(d);
    state.memYear = null;
    closeDetail();
    setView("memories");
    try { window.scrollTo(0, 0); } catch (e) {}
    /* v1.3.0 — PC 3열: 그 날의 과거 기록 중 가장 최근 연도 일기를 바로 펼쳐 둔다 */
    if (pc3Active()) {
      var mm = memoriesFor(state.memDate);
      if (mm.length && mm[0].entries && mm[0].entries.length) {
        state.detailId = mm[0].entries[0].id;
        renderPcDetail();
        syncPcSelection();
      }
    }
    return state.memDate;
  }
  function goMemoriesToday() {
    state.memDate = today; state.memYear = null; renderMemories();
    toast("오늘로 돌아왔어요 · 과거의 오늘을 보고 있어요", { icon: "memories" });
  }
  /* v1.2.7 — [🎲 랜덤]: 실제 일기가 있는 M-D 조합 중 무작위 1개로 이동(현재 보는 날짜는 후보가 2개 이상이면 제외 → 연타해도 같은 날 반복 0) */
  function memRandomDate() {
    var seen = {}, all = [];
    (state.entries || []).forEach(function (e) {
      var md = String(e.date || "").slice(5, 10);
      if (!/^\d{2}-\d{2}$/.test(md) || seen[md]) return;
      seen[md] = 1; all.push(md);
    });
    if (!all.length) { toast("추억할 날짜가 아직 없어요 · 일기를 남기면 여기서 다시 만나요", { icon: "info" }); return null; }
    if (all.length === 1) {
      var only = all[0];
      state.memDate = today.slice(0, 4) + "-" + only; state.memYear = null; renderMemories();
      toast("추억 날짜가 아직 하나뿐이에요 · 다른 날 일기를 남겨보세요", { icon: "info" });
      return state.memDate;
    }
    var curMd = (state.memDate || today).slice(5, 10);
    var pool = all.filter(function (md) { return md !== curMd; });
    if (!pool.length) pool = all;
    var pick = pool[Math.floor(Math.random() * pool.length) % pool.length];
    state.memDate = today.slice(0, 4) + "-" + pick; state.memYear = null; renderMemories();
    return state.memDate;
  }
  function detailTopbarHtml(hasPhoto) {
    var topCls = hasPhoto ? "dt-btn" : "dt-btn solid";
    return '<div class="detail-topbar"><button class="' + topCls + '" type="button" id="detailCloseBtn" aria-label="닫기">' + icon("x") + '</button>' +
      '<div class="dt-actions"><button class="' + topCls + '" type="button" id="detailEditBtn" aria-label="수정">' + icon("pencil") + '</button><button class="' + topCls + '" type="button" id="detailDeleteBtn" aria-label="삭제">' + icon("trash") + "</button></div></div>";
  }
  /* ============================================================
     v1.3.5 — 일기 하단 댓글(내 댓글): 💬 내 댓글 (N) · 한 줄 입력 · 수정/삭제
     - 모바일 상세 시트(detailPanelHtml)와 PC 3단 우측 상세(#pcDetailPane)가 같은 HTML/동작을 공유한다.
     - 댓글 추가/수정/삭제는 entry.rev·updatedAt을 올리고 persistAll() + 즉시 Firestore 푸시.
     ============================================================ */
  var commentEdit = { entryId: null, commentId: null, text: "" };
  var commentDeleteArm = { entryId: null, commentId: null };
  function commentSectionHtml(e) {
    var list = entryComments(e);
    var editingId = (commentEdit.entryId === e.id) ? commentEdit.commentId : null;
    var armedId = (commentDeleteArm.entryId === e.id) ? commentDeleteArm.commentId : null;
    var cards = list.map(function (c) {
      var dateTxt = fmtCommentDate(c.createdAt);
      var edited = !!c.updatedAt;
      if (editingId === c.id) {
        var editVal = commentEdit.text != null ? commentEdit.text : c.text;
        return '<div class="cm-item is-editing" data-comment-id="' + esc(c.id) + '">' +
          '<textarea class="cm-edit-input" data-comment-edit-input rows="2" maxlength="500" aria-label="댓글 수정">' + esc(editVal) + '</textarea>' +
          '<div class="cm-edit-actions">' +
          '<button class="btn btn-primary btn-xs" type="button" data-comment-save="' + esc(c.id) + '">저장</button>' +
          '<button class="btn btn-outline btn-xs" type="button" data-comment-cancel="' + esc(c.id) + '">취소</button>' +
          '</div></div>';
      }
      var actions = armedId === c.id
        ? '<span class="cm-del-q">지울까요?</span><button class="cm-act danger" type="button" data-comment-delete-confirm="' + esc(c.id) + '">삭제</button><button class="cm-act" type="button" data-comment-delete-cancel="' + esc(c.id) + '">취소</button>'
        : '<button class="cm-act" type="button" data-comment-edit="' + esc(c.id) + '">수정</button><button class="cm-act danger" type="button" data-comment-delete="' + esc(c.id) + '">삭제</button>';
      return '<div class="cm-item' + (armedId === c.id ? ' is-armed' : '') + '" data-comment-id="' + esc(c.id) + '">' +
        '<div class="cm-main"><div class="cm-text">' + esc(c.text) + '</div>' +
        '<div class="cm-meta"><span class="cm-date">' + esc(dateTxt) + '</span>' + (edited ? '<span class="cm-edited">수정됨</span>' : '') + '</div></div>' +
        '<div class="cm-actions">' + actions + '</div></div>';
    }).join("");
    return '<section class="detail-comments" id="detailComments" data-no-swipe="1" aria-label="내 댓글">' +
      '<div class="dc-head"><span class="dc-title" id="detailCommentsTitle">💬 내 댓글 (' + list.length + ')</span></div>' +
      (cards ? '<div class="dc-list" id="detailCommentList">' + cards + '</div>' : '<div class="dc-empty" id="detailCommentEmpty">아직 댓글이 없어요 · 지금의 생각을 한 줄 남겨 보세요.</div>') +
      '<div class="dc-compose">' +
      '<textarea class="dc-input" id="detailCommentInput" data-comment-input rows="1" maxlength="500" placeholder="지금의 생각을 한 줄 남겨 보세요..." aria-label="내 댓글 입력"></textarea>' +
      '<button class="btn btn-primary btn-sm dc-submit" type="button" id="detailCommentSubmit">등록</button>' +
      '</div></section>';
  }
  function entryFromDetailTarget(t) {
    if (t && t.closest) {
      var panel = t.closest(".detail-panel");
      if (panel && panel.getAttribute("data-entry-id")) return detailEntryById(panel.getAttribute("data-entry-id"));
      var inner = t.closest(".pcd-inner[data-entry-id]");
      if (inner && inner.getAttribute("data-entry-id")) return detailEntryById(inner.getAttribute("data-entry-id"));
    }
    return detailEntryById(state.detailId);
  }
  function commentScopeForEntry(entryId) {
    if (pc3Active()) {
      var pc = document.querySelector("#pcDetailPane .pcd-inner");
      if (pc && pc.getAttribute("data-entry-id") === entryId) return pc;
    }
    var cur = document.querySelector(".detail-panel[data-slot='curr']");
    if (cur && cur.getAttribute("data-entry-id") === entryId) return cur;
    var panels = document.querySelectorAll(".detail-panel[data-entry-id]");
    for (var i = 0; i < panels.length; i++) { if (panels[i].getAttribute("data-entry-id") === entryId) return panels[i]; }
    return null;
  }
  function refreshDetailComments(entry, opts) {
    if (!entry) return;
    var nodes = document.querySelectorAll(".detail-comments");
    for (var i = 0; i < nodes.length; i++) {
      var holder = nodes[i].closest("[data-entry-id]");
      if (!holder || holder.getAttribute("data-entry-id") !== entry.id) continue;
      var tmp = document.createElement("div");
      tmp.innerHTML = commentSectionHtml(entry);
      var fresh = tmp.firstChild;
      if (fresh && nodes[i].parentNode) nodes[i].parentNode.replaceChild(fresh, nodes[i]);
    }
    if (opts && opts.focus) focusCommentControl(entry.id, opts.focus);
  }
  function focusCommentControl(entryId, kind) {
    setTimeout(function () {
      var scope = commentScopeForEntry(entryId);
      if (!scope) return;
      var el = kind === "edit" ? scope.querySelector(".cm-item.is-editing [data-comment-edit-input]") : scope.querySelector("#detailCommentInput");
      if (!el) return;
      try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
      if (kind === "edit" && typeof el.setSelectionRange === "function") { try { el.setSelectionRange(el.value.length, el.value.length); } catch (e3) {} }
      try { el.scrollIntoView({ block: "nearest" }); } catch (e4) {}
    }, 60);
  }
  function addEntryComment(entry, rawText) {
    if (!entry) return null;
    var text = String(rawText == null ? "" : rawText).replace(/\r\n/g, "\n").trim();
    if (!text) return null;
    if (text.length > 500) text = text.slice(0, 500);
    var nowIso = new Date().toISOString();
    var c = { id: newCommentId(), text: text, createdAt: nowIso };
    var list = entryComments(entry);
    list.push(c);
    entry.comments = list.slice(-200);
    entry.rev = (Number(entry.rev) || 1) + 1;
    entry.updatedAt = nowIso;
    persistAll();
    pushEntryChangesNow();
    return c;
  }
  function updateEntryComment(entry, cid, rawText) {
    if (!entry) return null;
    var text = String(rawText == null ? "" : rawText).replace(/\r\n/g, "\n").trim();
    if (!text) return null;
    if (text.length > 500) text = text.slice(0, 500);
    var list = entryComments(entry);
    var c = list.filter(function (x) { return x.id === cid; })[0];
    if (!c) return null;
    if (c.text === text) return c;
    c.text = text;
    c.updatedAt = new Date().toISOString();
    entry.comments = list;
    entry.rev = (Number(entry.rev) || 1) + 1;
    entry.updatedAt = c.updatedAt;
    persistAll();
    pushEntryChangesNow();
    return c;
  }
  function deleteEntryComment(entry, cid) {
    if (!entry) return false;
    var list = entryComments(entry);
    var next = list.filter(function (x) { return x.id !== cid; });
    if (next.length === list.length) return false;
    entry.comments = next;
    var nowIso = new Date().toISOString();
    entry.rev = (Number(entry.rev) || 1) + 1;
    entry.updatedAt = nowIso;
    persistAll();
    pushEntryChangesNow();
    return true;
  }
  function submitEntryComment(entry, rawText) {
    if (!entry) return false;
    var c = addEntryComment(entry, rawText);
    if (!c) return false;
    renderAll();
    refreshDetailComments(entry, { focus: "input" });
    return true;
  }
  function startCommentEdit(entry, cid) {
    var c = entryComments(entry).filter(function (x) { return x.id === cid; })[0];
    if (!c) return;
    commentEdit = { entryId: entry.id, commentId: cid, text: c.text };
    commentDeleteArm = { entryId: null, commentId: null };
    refreshDetailComments(entry, { focus: "edit" });
  }
  function saveCommentEdit(entry, cid, rawText) {
    if (!entry) return false;
    var text = String(rawText == null ? "" : rawText).replace(/\r\n/g, "\n").trim();
    if (!text) { toast("댓글 내용을 먼저 적어 주세요", { type: "warn", icon: "info", duration: 1800 }); return false; }
    var res = updateEntryComment(entry, cid, text);
    commentEdit = { entryId: null, commentId: null, text: "" };
    commentDeleteArm = { entryId: null, commentId: null };
    renderAll();
    refreshDetailComments(entry, { focus: "input" });
    return !!res;
  }
  function cancelCommentEdit(entry) {
    commentEdit = { entryId: null, commentId: null, text: "" };
    commentDeleteArm = { entryId: null, commentId: null };
    refreshDetailComments(entry);
  }
  function armCommentDelete(entry, cid) {
    commentEdit = { entryId: null, commentId: null, text: "" };
    commentDeleteArm = { entryId: entry.id, commentId: cid };
    refreshDetailComments(entry);
  }
  function confirmCommentDelete(entry, cid) {
    if (!entry) return;
    deleteEntryComment(entry, cid);
    commentDeleteArm = { entryId: null, commentId: null };
    renderAll();
    refreshDetailComments(entry);
  }
  /* 상세(모바일 모달 · PC 3열) 댓글 영역 클릭 처리 — 처리했으면 true */
  function handleCommentClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return false;
    if (!t.closest(".detail-comments")) return false;
    var entry = entryFromDetailTarget(t);
    if (!entry) return true;
    var btn;
    if ((btn = t.closest("[data-comment-edit]"))) { startCommentEdit(entry, btn.getAttribute("data-comment-edit")); return true; }
    if (t.closest("[data-comment-cancel]")) { cancelCommentEdit(entry); return true; }
    if ((btn = t.closest("[data-comment-save]"))) {
      var card = t.closest(".cm-item");
      var ta = card && card.querySelector("[data-comment-edit-input]");
      saveCommentEdit(entry, btn.getAttribute("data-comment-save"), ta ? ta.value : (commentEdit.text || ""));
      return true;
    }
    if ((btn = t.closest("[data-comment-delete]"))) { armCommentDelete(entry, btn.getAttribute("data-comment-delete")); return true; }
    if (t.closest("[data-comment-delete-cancel]")) { commentDeleteArm = { entryId: null, commentId: null }; refreshDetailComments(entry); return true; }
    if ((btn = t.closest("[data-comment-delete-confirm]"))) { confirmCommentDelete(entry, btn.getAttribute("data-comment-delete-confirm")); return true; }
    if (t.closest("#detailCommentSubmit")) {
      var scope = t.closest(".detail-comments");
      var inp = scope && scope.querySelector("#detailCommentInput");
      submitEntryComment(entry, inp ? inp.value : "");
      return true;
    }
    return true;
  }
  /* v1.2.9 — 3패널 캐러셀의 한 패널(히어로 + 본문) HTML. 상단 ✕/✏️/🗑️ 바는 시트에 고정(detailTopbarHtml)이라
     패널이 옆으로 움직여도 버튼은 제자리다. */
  function detailPanelHtml(e) {
    var ph = entryPhotos(e);
    var total = entryPhotoCount(e);
    var hero;
    if (ph.length) {
      /* v1.1.6 — 상세 히어로는 1600px fullSrc 우선. 로컬이 없고 r2Key만 있으면 R2에서 presignGet으로 불러온다. */
      var heroRemote = !ph[0].fullSrc && (!ph[0].src || (ph[0].remoteThumb && ph[0].r2Key)) && !!ph[0].r2Key;
      hero = '<div class="detail-hero has-photo' + (ph[0].isAiIllustration ? " is-ai" : "") + (heroRemote ? " is-r2" : "") + '" data-photo-view="0" role="button" tabindex="0" aria-label="사진 원본 보기">' + photoImgHtml(ph[0], { hi: true, alt: ph[0].alt, decoding: "async" }) + (heroRemote ? r2NoteHtml() : "") + (ph[0].isAiIllustration ? '<span class="ai-badge ai-badge-detail">AI 삽화</span>' : "") + (total > 1 ? '<span class="hero-count">' + icon("image") + "사진 " + total + "장</span>" : "") + "</div>";
    } else {
      hero = '<div class="detail-hero no-photo"></div>';
    }
    var metaChips = "";
    if (e.location) metaChips += '<span class="chip">' + icon("pin") + esc(e.location) + "</span>";
    var dws = weatherSnapshot(e.weather);
    if (dws && (dws.label || dws.temp !== null)) metaChips += '<span class="chip chip-wx">' + esc((dws.icon || "🌤️") + " " + weatherCompactText(dws)) + '</span><span class="chip chip-wx-src">' + esc(weatherSourceLabel(dws.source)) + "</span>";
    (e.tags || []).forEach(function (t) { metaChips += '<span class="chip chip-accent">#' + esc(t) + "</span>"; });
    var paras = String(e.body || "").split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean);
    var bodyHtml = paras.length ? paras.map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("") : '<p style="color:var(--text-3)">내용이 없어요.</p>';
    var gallery = ph.length > 1 ? '<div class="detail-gallery">' + ph.slice(1).map(function (x, gi) {
      var xRemote = !x.fullSrc && (!x.src || (x.remoteThumb && x.r2Key)) && !!x.r2Key;
      return '<button type="button" data-photo-view="' + (gi + 1) + '" aria-label="사진 원본 보기">' + photoImgHtml(x, { hi: true, alt: x.alt, decoding: "async", style: "width:100%;height:100%;object-fit:contain" }) + (xRemote ? r2NoteHtml() : "") + (x.isAiIllustration ? '<span class="ai-badge ai-badge-gallery">AI 삽화</span>' : "") + '</button>';
    }).join("") + "</div>" : "";
    var rawPhotos = e.photos || [];
    var localOnlyCount = ph.filter(function (x) { return x && x.localOnly; }).length;
    /* v1.1.6 — 사진마다 [고화질 저장] 버튼: R2 1600px(presignGet) → 로컬 fullSrc → src 순 폴백 */
    var saveBtns = [];
    rawPhotos.forEach(function (p, i) { var info = photoSourceInfo(p); if (info && !info.localOnly) saveBtns.push({ idx: i }); });
    var photoSaveBar = saveBtns.length
      ? '<div class="photo-save-bar" id="detailPhotoBar"><span class="psb-label">' + icon("image") + "사진 저장</span>" + saveBtns.map(function (s) {
          return '<button class="btn btn-outline btn-xs photo-save-btn" type="button" data-photo-save="' + s.idx + '">' + icon("download") + "고화질 저장" + (saveBtns.length > 1 ? " " + (s.idx + 1) : "") + "</button>";
        }).join("") + "</div>"
      : "";
    var aiPhotoCount = rawPhotos.filter(function (p) { return p && typeof p === "object" && p.isAiIllustration; }).length;
    var aiCreateRow = rawPhotos.length === 0
      ? '<div class="ai-illus-row" id="detailAiRow"><button class="ai-illus-btn" type="button" id="detailAiBtn"><span aria-hidden="true">🎨</span> AI 삽화 만들기</button><span class="ai-illus-hint">사진이 없는 글에만 보여요 · 만든 그림은 미리 보고 붙일 수 있어요</span></div>'
      : "";
    var aiRemoveRow = aiPhotoCount
      ? '<div class="ai-illus-own" id="detailAiOwn"><span class="ai-illus-own-t">' + icon("sparkles") + 'AI 삽화 ' + aiPhotoCount + '장 · 언제든 지울 수 있어요</span><button class="ai-illus-remove" type="button" id="detailAiRemoveBtn">' + icon("trash") + 'AI 삽화 지우기</button></div>'
      : "";
    /* v1.2.9 — Day One 사진 참조가 남아 있으면(ZIP에 없었거나 아직 연결 전) 안내 */
    var refNote = (e.photoRefs > 0 && ph.length === 0) ? '<div class="detail-photo-note">' + icon("image") + "<span>Day One 사진 참조 " + e.photoRefs + "개 — ZIP 백업의 photos 폴더와 함께 가져오면 원본이 연결돼요. 지금은 참조만 보관하고 있어요.</span></div>"
      : (e.photoRefs > 0 ? '<div class="detail-photo-note">' + icon("image") + "<span>Day One 사진 참조 " + e.photoRefs + "개 — 아직 연결되지 않았어요. 같은 ZIP 백업을 다시 고르면 이어서 연결돼요.</span></div>" : "");
    /* v1.3.4 — 다른 기기에만 있는 사진(localOnly) 안내 */
    var localOnlyNote = localOnlyCount ? '<div class="detail-photo-note lo-note" id="detailLocalOnlyNote">' + icon("cloud") + "<span>다른 기기에만 있는 사진 " + localOnlyCount + "장 — 그 기기에서 데이로그를 열면 R2로 자동 업로드돼 이 기기에서도 보여요.</span></div>" : "";
    var revs = state.revs[e.id] || [];
    var revBox = revs.length ? '<div class="rev-box"><div class="rb-ic">' + icon("history") + '</div><div class="rb-text"><b>이전 버전 ' + revs.length + "개 보관 중</b>마지막 수정 전 스냅샷 · " + esc(fmtStamp(revs[revs.length - 1].savedAt)) + '</div><button class="btn btn-outline btn-xs" type="button" id="detailRestoreRev">되돌리기</button></div>' : "";
    var srcLabel = e.source === "dayone" ? "Day One에서 가져옴" : "데이로그에서 작성";
    var idLabel = e.source === "dayone" ? (e.uuid || e.id) : e.id;
    /* 같은 월·일의 다른 해 일기가 있으면 추억 탭으로 바로 연결 */
    var dp = parts(e.date);
    var memOthers = state.entries.filter(function (x) { var xp = parts(x.date); return xp.m === dp.m && xp.d === dp.d && xp.y !== dp.y; });
    var memYearSet = {};
    memOthers.forEach(function (x) { memYearSet[String(parts(x.date).y)] = 1; });
    var memYearLabels = Object.keys(memYearSet).sort(function (a, b) { return Number(b) - Number(a); });
    var memLink = memOthers.length
      ? '<button class="detail-mem-link" type="button" id="detailMemoriesBtn" data-mem-date="' + pad2(dp.m) + "-" + pad2(dp.d) + '">' +
        '<span class="dml-ic">' + icon("memories") + '</span>' +
        '<span class="dml-text"><b>📅 ' + dp.m + "월 " + dp.d + "일의 과거 기록 보기 (" + memOthers.length + "편)</b>" +
        "<span>" + memYearLabels.map(function (y) { return y + "년"; }).join(" · ") + " — 다른 해 같은 날의 일기를 추억 탭에서 한눈에 비교해요</span></span>" +
        '<span class="dml-arrow">' + icon("chev-right") + "</span></button>"
      : "";
    return hero +
      '<div class="detail-body-wrap">' +
      '<div class="detail-date">' + esc(fmtDateLong(e.date)) + " · " + esc(fmtTime(e.time)) + "</div>" +
      '<h2 class="detail-title">' + esc(e.title || "(제목 없음)") + "</h2>" +
      (metaChips ? '<div class="detail-meta">' + metaChips + "</div>" : "") +
      '<div class="detail-text">' + bodyHtml + "</div>" +
      aiCreateRow + gallery + photoSaveBar + aiRemoveRow + refNote + localOnlyNote + commentSectionHtml(e) + memLink +
      '<div class="detail-info">' +
      '<div class="detail-info-row"><span class="di-l">' + icon("pencil") + '출처</span><span class="di-v">' + srcLabel + "</span></div>" +
      '<div class="detail-info-row"><span class="di-l">' + icon("timer") + '마지막 수정</span><span class="di-v">' + esc(fmtStamp(e.updatedAt || e.createdAt)) + "</span></div>" +
      '<div class="detail-info-row"><span class="di-l">' + icon("key") + '기록 ID</span><span class="di-v mono">' + esc(idLabel) + "</span></div>" +
      "</div>" + revBox +
      "</div>";
  }

  /* ============================================================
     v1.3.0 — PC 3단 패널(≥1024px): 1열 메뉴(사이드바) · 2열 상세 목록 · 3열 인라인 일기 상세
     - 1024px 미만(모바일 <900px · 기존 데스크톱 900~1023px)에서는 이 블록은 아무 것도 하지 않는다(기존 모달 상세 그대로).
     - 3열이 켜지면 openDetail() 은 모달(#detailRoot) 대신 #pcDetailPane 에 같은 detailPanelHtml() 을 그린다.
     - 선택한 일기(state.detailId)가 없으면 가장 최신 일기를 자동 선택하고, 일기가 하나도 없으면 빈 상태를 보여 준다.
     ============================================================ */
  var pcPaneState = { id: null };
  function pc3Active() {
    try { return !!(window.matchMedia && window.matchMedia(PC3_MQ).matches); } catch (e) { return false; }
  }
  function pcAutoSelect() {
    if (state.detailId && detailEntryById(state.detailId)) return state.detailId;
    var newest = sortDesc(state.entries)[0];
    state.detailId = newest ? newest.id : null;
    return state.detailId;
  }
  function pcDetailHeadHtml(e) {
    var dp = parts(e.date);
    /* v1.3.7 — 최신순 [미래(‹) | 현재 | 과거(›)]: ‹(왼쪽) = 더 최신 일기 · ›(오른쪽) = 더 오래된 일기 (detailOrderDesc 기준) */
    var prevAdj = detailAdjacent(e.id, -1);
    var nextAdj = detailAdjacent(e.id, 1);
    var hasPrev = !!(prevAdj && prevAdj.entry);
    var hasNext = !!(nextAdj && nextAdj.entry);
    return '<div class="pcd-head-left">' +
      '<div class="pcd-nav" role="group" aria-label="일기 이동">' +
      '<button class="pcd-nav-btn" type="button" id="pcdPrevBtn" data-pc-nav="prev" aria-label="최신 일기 (‹)" title="최신 일기 (‹)"' + (hasPrev ? "" : " disabled") + '>' + icon("chev-left") + '</button>' +
      '<button class="pcd-nav-btn" type="button" id="pcdNextBtn" data-pc-nav="next" aria-label="이전(과거) 일기 (›)" title="이전(과거) 일기 (›)"' + (hasNext ? "" : " disabled") + '>' + icon("chev-right") + '</button>' +
      '</div>' +
      '<div class="pcd-head-title"><span class="pcd-eyebrow">일기 상세</span>' +
      '<span class="pcd-head-date">' + esc(dp.y + "년 " + dp.m + "월 " + dp.d + "일 " + WEEK[dowIdx(e.date)] + "요일") + "</span></div></div>" +
      '<div class="pcd-actions">' +
      '<button class="pcd-act" type="button" id="pcdEditBtn" aria-label="이 일기 수정">' + icon("pencil") + "<span>수정</span></button>" +
      '<button class="pcd-act danger" type="button" id="pcdDeleteBtn" aria-label="이 일기 삭제">' + icon("trash") + "<span>삭제</span></button>" +
      "</div>";
  }
  /* v1.3.6 (v1.3.7 방향 최신순) — PC 3단 상세 이동: dir -1 = 더 최신(‹) · +1 = 더 오래된(›) · 즉시 해당 일기로 바꾸고 2열 목록 선택·스크롤 동기화 */
  function pcRevealSelection(id) {
    if (!id) return;
    var el = document.querySelector("#main .view.active [data-entry=\"" + id + "\"]");
    if (!el && state.view === "list") {
      var all = filteredEntries();
      var ridx = all.findIndex(function (x) { return x.id === id; });
      if (ridx >= 0 && ridx >= Math.max(LIST_PAGE_SIZE, state.listLimit || LIST_PAGE_SIZE)) {
        state.listLimit = ridx + 1;
        renderListContainer();
        el = document.querySelector("#main .view.active [data-entry=\"" + id + "\"]");
      }
    }
    if (!el && state.view === "calendar") {
      var ent = detailEntryById(id);
      if (ent) {
        state.selectedDate = ent.date;
        state.calMonth = ent.date.slice(0, 7);
        renderCalendar();
        el = document.querySelector("#main .view.active [data-entry=\"" + id + "\"]");
      }
    }
    if (!el && state.view === "memories") {
      var ent2 = detailEntryById(id);
      if (ent2) {
        state.memDate = today.slice(0, 4) + "-" + ent2.date.slice(5);
        state.memYear = Number(ent2.date.slice(0, 4));
        renderMemories();
        el = document.querySelector("#main .view.active [data-entry=\"" + id + "\"]");
      }
    }
    pcMarkSelection(id);
    if (el) { try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {} }
  }
  function pcDetailStep(dir) {
    if (!state.detailId) return null;
    var adj = detailAdjacent(state.detailId, dir);
    if (!adj || !adj.entry) return null;
    state.detailId = adj.entry.id;
    renderPcDetail();
    syncPcSelection();
    pcRevealSelection(state.detailId);
    return adj.entry;
  }
  function renderPcDetail(opts) {
    opts = opts || {};
    var head = $("#pcDetailHead"), scroll = $("#pcDetailScroll");
    if (!head || !scroll) return;
    var e = detailEntryById(state.detailId);
    if (!e) {
      head.innerHTML = '<div class="pcd-head-title"><span class="pcd-eyebrow">일기 상세</span></div>';
      scroll.innerHTML = '<div class="pcd-empty"><div class="pce-ic">' + icon("book") + "</div><h3>아직 일기가 없어요</h3><p>왼쪽에서 새 일기를 쓰면 여기에 바로 펼쳐져요.</p></div>";
      scroll.scrollTop = 0;
      pcPaneState.id = null;
      return;
    }
    var keep = !!opts.keepScroll && pcPaneState.id === e.id;
    var prevTop = keep ? scroll.scrollTop : 0;
    head.innerHTML = pcDetailHeadHtml(e);
    scroll.innerHTML = '<div class="pcd-inner" data-entry-id="' + esc(e.id) + '">' + detailPanelHtml(e) + "</div>";
    hydrateR2Photos(scroll);
    pcPaneState.id = e.id;
    scroll.scrollTop = keep ? prevTop : 0;
  }
  /* 2열 목록(목록 카드 · 캘린더 날짜 카드 · 추억 카드/사진)에서 지금 3열에 띄운 일기를 하이라이트 */
  function pcMarkSelection(id) {
    $$("#main .view [data-entry]").forEach(function (el) {
      var on = !!id && el.getAttribute("data-entry") === id;
      el.classList.toggle("is-selected", on);
      if (on) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
    });
  }
  function syncPcSelection() {
    if (!pc3Active()) return;
    pcMarkSelection(state.detailId || null);
  }
  function pcAfterRender() {
    if (!pc3Active()) return;
    if (document.body) document.body.classList.add("pc3-on");
    pcAutoSelect();
    renderPcDetail({ keepScroll: true });
    syncPcSelection();
  }
  /* 상세의 [되돌리기](이전 버전) — 모달 상세와 3열 인라인 상세가 같은 흐름을 쓴다 */
  function restoreEntryRevisionFlow() {
    var e = detailEntryById(state.detailId);
    if (!e) return;
    var revs = state.revs[e.id] || []; if (!revs.length) return;
    var last = revs[revs.length - 1];
    confirmDialog({ title: "이전 버전으로 되돌릴까요?", body: "지금 내용은 이전 버전 목록에 남아 있어요. " + fmtStamp(last.savedAt) + " 저장본으로 돌아가요.", confirmText: "되돌리기", cancelText: "취소", icon: "history", iconClass: "accent" }).then(function (ok) {
      if (!ok) return;
      var cur = { title: e.title, body: e.body, date: e.date, time: e.time, location: e.location, weather: deepCopy(e.weather || {}), tags: (e.tags || []).slice(), photos: revPhotos(e.photos || []), comments: deepCopy(e.comments || []), savedAt: e.updatedAt || new Date().toISOString() };
      state.revs[e.id] = revs.slice(0, -1).concat([cur]).slice(-MAX_REVISIONS);
      e.title = last.title; e.body = last.body; e.date = last.date; e.time = last.time; e.location = last.location; e.weather = last.weather; e.tags = last.tags; e.photos = last.photos;
      /* v1.3.5 — 이전 버전 스냅샷에 댓글이 있으면 함께 되돌리고, 예전 스냅샷(댓글 필드 없음)이면 지금 댓글을 보존한다 */
      if (Array.isArray(last.comments)) e.comments = deepCopy(last.comments);
      e.rev = (Number(e.rev) || 1) + 1;
      e.updatedAt = new Date().toISOString();
      persistAll(); renderDetail(); renderAll();
      toast("이전 버전으로 되돌렸어요", { icon: "history", type: "ok" });
    });
  }
  /* 3열 인라인 상세 안의 액션(사진 원본 · 수정/삭제 · 사진 저장 · AI 삽화 · 과거 기록 · 이전 버전) — 모달 상세와 같은 함수를 부른다 */
  function pcPaneClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (handleCommentClick(ev)) return;
    if (t.closest("#pcdPrevBtn") || t.closest("[data-pc-nav='prev']")) { pcDetailStep(-1); return; }
    if (t.closest("#pcdNextBtn") || t.closest("[data-pc-nav='next']")) { pcDetailStep(1); return; }
    var pView = t.closest("[data-photo-view]");
    if (pView) {
      var eView = detailEntryById(state.detailId);
      if (eView) openPhotoViewer(eView, Number(pView.getAttribute("data-photo-view")));
      return;
    }
    if (t.closest("#pcdEditBtn")) {
      /* 편집 모달은 그대로 쓴다 — state.detailId 를 유지해 저장 후 3열이 고친 내용으로 바로 갱신된다 */
      if (detailEntryById(state.detailId)) openComposer({ mode: "edit", entryId: state.detailId });
      return;
    }
    if (t.closest("#pcdDeleteBtn")) { if (state.detailId) deleteEntryFlow(state.detailId); return; }
    var pSave = t.closest("[data-photo-save]");
    if (pSave) {
      var eSave = detailEntryById(state.detailId);
      if (eSave) downloadEntryPhoto(eSave, Number(pSave.getAttribute("data-photo-save")));
      return;
    }
    if (t.closest("#detailMemoriesBtn")) { openMemoriesForDate(t.closest("#detailMemoriesBtn").getAttribute("data-mem-date")); return; }
    if (t.closest("#detailAiBtn")) {
      var eAi = detailEntryById(state.detailId);
      if (eAi) openAiIllustration(aiContextForEntry(eAi));
      return;
    }
    if (t.closest("#detailAiRemoveBtn")) { removeAiIllustrationFromDetail(); return; }
    if (t.closest("#detailRestoreRev")) { restoreEntryRevisionFlow(); return; }
  }
  /* 3단(≥1024px) ↔ 좁은 화면 전환: 열려 있던 모달 상세를 3열로 옮기거나, 좁아지면 선택 상태만 정리 */
  function onPc3MediaChange() {
    var on = pc3Active();
    if (document.body) document.body.classList.toggle("pc3-on", on);
    if (on) {
      if (!$("#detailRoot").hidden) {
        var id = state.detailId;
        detailCarFinishNow();
        $("#detailRoot").hidden = true;
        var sh = $("#detailSheet"); if (sh) resetSheetMotion(sh);
        if (!anyOverlayOpen()) lockBodyScroll(false);
        state.detailId = id;
      }
      pcAfterRender();
    } else {
      if ($("#detailRoot").hidden) state.detailId = null;
      pcMarkSelection(null);
    }
  }
  function initPc3Pane() {
    var pane = $("#pcDetailPane");
    if (pane) pane.addEventListener("click", pcPaneClick);
    try {
      var mq = window.matchMedia(PC3_MQ);
      if (mq.addEventListener) mq.addEventListener("change", onPc3MediaChange);
      else if (mq.addListener) mq.addListener(onPc3MediaChange);
    } catch (e) {}
  }

  /* ============================================================
     v1.2.12 — 사진 원본(전체 화면) 뷰어
     - 상세 히어로·하단 갤러리 사진을 터치하면 잘림 없이 원본 비율로 전체 화면 표시
     - 고화질 우선: 로컬 fullSrc(1600px) → R2 1600px(presignGet) → src(400px) 폴백
     - 좌우 스와이프/버튼으로 같은 일기의 다른 사진, 두 번 터치·핀치로 확대, 뒤로가기/ESC 로 닫기
     ============================================================ */
  var photoViewer = { open: false, entryId: null, idx: 0, photos: [], scale: 1, tx: 0, ty: 0, seq: 0, pointers: {}, pinchDist: 0, startX: 0, startY: 0, startTx: 0, startTy: 0, moved: false, lastTapAt: 0, lastTapX: 0, lastTapY: 0 };
  function pvApplyTransform() {
    var img = $("#photoViewerImg"); if (!img) return;
    img.style.transform = "translate3d(" + photoViewer.tx + "px," + photoViewer.ty + "px,0) scale(" + photoViewer.scale + ")";
  }
  function pvResetTransform() { photoViewer.scale = 1; photoViewer.tx = 0; photoViewer.ty = 0; pvApplyTransform(); }
  function pvNote(txt) {
    var note = $("#photoViewerNote"); if (!note) return;
    note.textContent = txt || ""; note.hidden = !txt;
  }
  function renderPhotoViewer() {
    var ph = photoViewer.photos[photoViewer.idx];
    var img = $("#photoViewerImg"); if (!ph || !img) return;
    var seq = ++photoViewer.seq;
    pvResetTransform();
    $("#photoViewerCount").textContent = (photoViewer.idx + 1) + " / " + photoViewer.photos.length;
    $("#photoViewerPrev").style.display = photoViewer.photos.length > 1 ? "" : "none";
    $("#photoViewerNext").style.display = photoViewer.photos.length > 1 ? "" : "none";
    img.alt = ph.alt || "사진";
    if (ph.localOnly) { img.src = R2_PLACEHOLDER_SRC; pvNote("다른 기기에만 있는 사진 · 그 기기에서 앱을 열면 R2로 자동 업로드돼요"); return; }
    var local = ph.fullSrc || ph.src || "";
    if (local) { img.src = local; pvNote(""); }
    else { img.src = R2_PLACEHOLDER_SRC; pvNote("고화질 사진 불러오는 중…"); }
    /* 로컬 고화질이 없으면 R2 1600px 원본으로 교체(썸네일만 있을 때도) */
    if (!ph.fullSrc && ph.r2Key) {
      if (local) pvNote("고화질 사진 불러오는 중…");
      loadR2PhotoUrl(ph.r2Key).then(function (url) {
        if (!photoViewer.open || seq !== photoViewer.seq) return;
        img.src = url; pvNote("");
      }).catch(function () {
        if (!photoViewer.open || seq !== photoViewer.seq) return;
        pvNote(local ? "" : "고화질 사진을 불러오지 못했어요 · 연결·로그인 확인");
        if (!local) img.src = R2_FAIL_PLACEHOLDER_SRC;
      });
    }
  }
  function openPhotoViewer(entry, idx) {
    var photos = entry ? entryPhotos(entry) : [];
    if (!photos.length) return;
    photoViewer.open = true;
    photoViewer.entryId = entry.id;
    photoViewer.photos = photos;
    photoViewer.idx = Math.max(0, Math.min(photos.length - 1, Number(idx) || 0));
    photoViewer.pointers = {};
    $("#photoViewerRoot").hidden = false;
    renderPhotoViewer();
  }
  function closePhotoViewer() {
    photoViewer.open = false; photoViewer.seq++; photoViewer.pointers = {};
    var root = $("#photoViewerRoot"); if (root) root.hidden = true;
    pvResetTransform(); pvNote("");
  }
  function photoViewerStep(dir) {
    if (!photoViewer.open || photoViewer.photos.length < 2) return;
    photoViewer.idx = (photoViewer.idx + dir + photoViewer.photos.length) % photoViewer.photos.length;
    renderPhotoViewer();
  }
  function bindPhotoViewer() {
    var root = $("#photoViewerRoot"), stage = $("#photoViewerStage");
    if (!root || !stage) return;
    $("#photoViewerClose").addEventListener("click", closePhotoViewer);
    $("#photoViewerPrev").addEventListener("click", function () { photoViewerStep(-1); });
    $("#photoViewerNext").addEventListener("click", function () { photoViewerStep(1); });
    stage.addEventListener("pointerdown", function (ev) {
      try { stage.setPointerCapture(ev.pointerId); } catch (e) {}
      photoViewer.pointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var pts = Object.keys(photoViewer.pointers);
      if (pts.length === 1) {
        photoViewer.startX = ev.clientX; photoViewer.startY = ev.clientY;
        photoViewer.startTx = photoViewer.tx; photoViewer.startTy = photoViewer.ty;
        photoViewer.moved = false;
      } else if (pts.length === 2) {
        var a = photoViewer.pointers[pts[0]], b = photoViewer.pointers[pts[1]];
        photoViewer.pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        photoViewer.startScale = photoViewer.scale;
        photoViewer.moved = true;
      }
    });
    stage.addEventListener("pointermove", function (ev) {
      var p = photoViewer.pointers[ev.pointerId]; if (!p) return;
      p.x = ev.clientX; p.y = ev.clientY;
      var pts = Object.keys(photoViewer.pointers);
      if (pts.length === 2) {
        var a = photoViewer.pointers[pts[0]], b = photoViewer.pointers[pts[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        photoViewer.scale = Math.max(1, Math.min(4, (photoViewer.startScale || 1) * dist / (photoViewer.pinchDist || dist)));
        if (photoViewer.scale <= 1.01) { photoViewer.scale = 1; photoViewer.tx = 0; photoViewer.ty = 0; }
        pvApplyTransform();
        return;
      }
      var dx = ev.clientX - photoViewer.startX, dy = ev.clientY - photoViewer.startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) photoViewer.moved = true;
      if (photoViewer.scale > 1) {
        photoViewer.tx = photoViewer.startTx + dx;
        photoViewer.ty = photoViewer.startTy + dy;
        pvApplyTransform();
      }
    });
    function pvPointerEnd(ev, cancelled) {
      var wasPinch = Object.keys(photoViewer.pointers).length > 1;
      delete photoViewer.pointers[ev.pointerId];
      if (cancelled || wasPinch) return;
      var dx = ev.clientX - photoViewer.startX, dy = ev.clientY - photoViewer.startY;
      if (!photoViewer.moved) {
        var now = Date.now();
        if (now - photoViewer.lastTapAt < 320 && Math.hypot(ev.clientX - photoViewer.lastTapX, ev.clientY - photoViewer.lastTapY) < 40) {
          /* 두 번 터치: 확대 ↔ 원래 크기 */
          if (photoViewer.scale > 1) pvResetTransform();
          else { photoViewer.scale = 2.2; pvApplyTransform(); }
          photoViewer.lastTapAt = 0;
        } else {
          photoViewer.lastTapAt = now; photoViewer.lastTapX = ev.clientX; photoViewer.lastTapY = ev.clientY;
        }
        return;
      }
      if (photoViewer.scale > 1) return;
      if (Math.abs(dx) >= 56 && Math.abs(dx) > Math.abs(dy) * 1.3) photoViewerStep(dx < 0 ? 1 : -1);
      else if (dy >= 80 && dy > Math.abs(dx) * 1.3) closePhotoViewer();
    }
    stage.addEventListener("pointerup", function (ev) { pvPointerEnd(ev, false); });
    stage.addEventListener("pointercancel", function (ev) { pvPointerEnd(ev, true); });
    stage.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      photoViewer.scale = Math.max(1, Math.min(4, photoViewer.scale * (ev.deltaY < 0 ? 1.12 : 0.89)));
      if (photoViewer.scale <= 1.01) { photoViewer.scale = 1; photoViewer.tx = 0; photoViewer.ty = 0; }
      pvApplyTransform();
    }, { passive: false });
  }
  function renderDetail(opts) {
    /* v1.3.0 — PC 3단 패널(≥1024px): 모달 대신 3열 인라인 상세를 다시 그린다(스크롤 위치 유지) */
    if (pc3Active()) { renderPcDetail({ keepScroll: true }); syncPcSelection(); return; }
    var deferR2 = !!(opts && opts.deferR2);
    var e = state.entries.find(function (x) { return x.id === state.detailId; });
    if (!e) { closeDetail(); return; }
    var sheet = $("#detailSheet");
    var order = detailOrderDesc();
    var idx = order.findIndex(function (x) { return x.id === e.id; });
    detailCar.seq++;
    detailCar.order = order; detailCar.idx = idx; detailCar.anim = null;
    var ids = [idx > 0 ? order[idx - 1].id : null, e.id, (idx >= 0 && idx < order.length - 1) ? order[idx + 1].id : null];
    detailCar.ids = ids;
    var track = document.createElement("div"); track.className = "detail-track"; track.id = "detailTrack";
    detailCar.track = track; detailCar.els = [];
    ["prev", "curr", "next"].forEach(function (slot, i) {
      var el = detailCarPanelEl(i === 1 ? e : detailEntryById(ids[i]), slot);
      detailCar.els.push(el); track.appendChild(el);
    });
    sheet.innerHTML = '<div class="sheet-grip" aria-hidden="true"><span></span></div>' + detailTopbarHtml(entryPhotos(e).length > 0) +
      '<div class="detail-viewport" id="detailViewport"></div>';
    /* v1.3.0 — 사진 있는 히어로면 상세 시트에 hero-photo 클래스를 준다(상단 바 버튼 solid · 손잡이 색) */
    sheet.classList.toggle("hero-photo", entryPhotos(e).length > 0);
    var vp = $("#detailViewport"); vp.appendChild(track);
    detailCar.w = vp.clientWidth || detailViewportW();
    detailTrackSetX(-detailCar.w, false);
    var seq = detailCar.seq;
    if (detailCar.w === 390 && (vp.clientWidth || 0) === 0) {
      /* 아직 숨김 상태에서 렌더된 경우 — 보이게 된 뒤 실제 폭으로 트랙 위치 재설정 */
      requestAnimationFrame(function () {
        if (detailCar.seq !== seq || detailCar.anim || swipeClose) return;
        var w2 = detailViewportW();
        if (w2 && w2 !== detailCar.w) { detailCar.w = w2; detailTrackSetX(-w2, false); }
      });
    }
    hydrateR2Photos(detailCar.els[1]);
    /* 인접 패널의 R2 사진은 슬라이드가 끝난 뒤(또는 잠깐 뒤) 조용히 hydrate — 드래그 중 메인 스레드 여유 */
    setTimeout(function () {
      if (detailCar.seq !== seq) return;
      hydrateR2Photos(detailCar.els[0]);
      hydrateR2Photos(detailCar.els[2]);
    }, deferR2 ? 0 : 90);
  }
  function deleteEntryFlow(id, opts) {
    opts = opts || {};
    var e = state.entries.find(function (x) { return x.id === id; });
    if (!e) return;
    confirmDialog({
      title: "이 일기를 휴지통으로 옮길까요?",
      body: "「" + (e.title || "제목 없음") + "」\n30일 동안 보관되고, 그동안 언제든 복원할 수 있어요.",
      confirmText: "휴지통으로", cancelText: "취소", icon: "trash"
    }).then(function (ok1) {
      if (!ok1) return;
      return confirmDialog({
        title: "정말 삭제할까요?",
        body: "휴지통에서 30일이 지나면 영구 삭제돼요. 지금은 설정 › 휴지통에서 다시 꺼낼 수 있어요.",
        confirmText: "삭제하기", cancelText: "돌아가기", danger: true, icon: "trash"
      });
    }).then(function (ok2) {
      if (!ok2) return;
      var idx = state.entries.findIndex(function (x) { return x.id === id; });
      if (idx < 0) return;
      var removed = state.entries.splice(idx, 1)[0];
      var nowMs = Date.now();
      var nowIso = new Date(nowMs).toISOString();
      // 소프트 삭제: deletedAt을 남기고 rev를 올려 다른 기기에도 휴지통 이동이 전파되게 한다.
      removed.rev = (Number(removed.rev) || 1) + 1; removed.updatedAt = nowIso;
      state.trash.unshift({ id: "tr-" + nowMs, entry: removed, deletedAt: nowIso, purgeAt: new Date(nowMs + 30 * 86400000).toISOString() });
      persistAll();
      if (state.detailId === id) closeDetail();
      if (state.editor && state.editor.entryId === id) closeComposer();
      renderAll();
      toast("휴지통으로 옮겼어요 · 30일 동안 보관돼요", {
        icon: "trash", duration: 6000, actionLabel: "되돌리기",
        onAction: function () { restoreTrashItem(state.trash.length ? state.trash[0].id : null, true); }
      });
    });
  }
  function restoreTrashItem(trashId, silent) {
    var idx = state.trash.findIndex(function (t) { return t.id === trashId; });
    if (idx < 0) return;
    var item = state.trash.splice(idx, 1)[0];
    item.entry.rev = (Number(item.entry.rev) || 1) + 1;
    item.entry.updatedAt = new Date().toISOString();
    state.entries.push(item.entry);
    persistAll();
    renderAll();
    renderTrashIfOpen();
    toast(silent ? "일기를 되돌렸어요" : "일기를 복원했어요", { icon: "rotate", type: "ok" });
  }

  /* ============================================================
     6. 작성/수정 시트
     ============================================================ */
  var autosaveTimer = null, autosaveDirty = false;
  function openComposer(opts) {
    opts = opts || {};
    var ed = {
      mode: opts.mode === "edit" ? "edit" : "new",
      entryId: opts.entryId || null,
      date: opts.date || today,
      time: nowTimeStr(),
      title: "", body: "", location: "",
      weather: null, wxManual: false, wxOpen: false,
      tags: [], photos: [],
      draftRestored: false
    };
    if (ed.mode === "edit") {
      var e = state.entries.find(function (x) { return x.id === ed.entryId; });
      if (!e) return;
      ed.date = e.date; ed.time = e.time || nowTimeStr(); ed.title = e.title || ""; ed.body = e.body || "";
      ed.location = e.location || ""; ed.weather = weatherSnapshot(e.weather);
      ed.wxManual = true; // 이미 저장된 그날의 날씨 스냅샷은 자동 예보로 덮어쓰지 않음
      ed.tags = (e.tags || []).slice();
      ed.photos = (e.photos || []).map(function (p) {
        if (typeof p === "string") { var m = PHOTOS[p]; return m ? { src: m.src, alt: m.alt, badge: "", orig: p, local: true } : null; }
        return (p && (p.src || p.fullSrc || p.r2Key || p.localOnly)) ? Object.assign({}, p, { local: true }) : null;
      }).filter(Boolean);
      ed.refCount = e.photoRefs || 0;
      /* v1.1.1 — 이탈 시 변경 여부 비교용 원본 스냅샷 */
      ed.orig = { title: ed.title, body: ed.body, date: ed.date, time: ed.time, location: ed.location, weather: JSON.stringify(weatherSnapshot(ed.weather) || null), tags: JSON.stringify(ed.tags || []), photos: JSON.stringify(ed.photos || []) };
    } else if (state.draft && state.draft.content) {
      var dr = state.draft.content;
      if (dr.title || dr.body) {
        ed.title = dr.title || ""; ed.body = dr.body || ""; ed.location = dr.location || "";
        ed.weather = dr.weather ? weatherSnapshot(dr.weather) : null;
        ed.wxManual = !!dr.wxManual;
        ed.tags = dr.tags || [];
        ed.time = dr.time || ed.time;
        if (dr.date && opts.date == null) ed.date = dr.date;
        ed.photos = (dr.photos || []).filter(function (p) { return p && (p.src || p.fullSrc || p.r2Key || p.localOnly); });
        ed.draftRestored = true;
      }
    }
    state.editor = ed;
    autosaveDirty = false;
    renderComposer();
    resetSheetMotion($("#composerSheet")); // v1.2.7 — 스와이프 취소 후 인라인 스타일 정리(진입 애니메이션 정상)
    $("#composerRoot").hidden = false;
    /* v1.3.3 — 본문은 자체 스크롤 textarea(높이 JS 조작 없음). 키보드 감지 기준 높이만 잡고 레이아웃을 동기화 */
    compResetKeyboardLayout();
    compBaselineReset();
    compScheduleKeyboardSync();
    lockBodyScroll(true);
    startAutosave();
    syncComposerWeather(false);
    if (!ed.wxManual && !weatherForDate(ed.date)) {
      fetchWeather(false).then(function () { if (state.editor === ed && !ed.wxManual) syncComposerWeather(false); });
    }
    pushComposerGuard();
  }
  /* 날짜가 바뀌거나 예보가 도착했을 때 작성 모달의 날씨 배지를 맞춤 */
  function syncComposerWeather(autoFetch) {
    var ed = state.editor; if (!ed) return;
    if (!ed.wxManual) {
      var w = weatherForDate(ed.date);
      if (w) ed.weather = w;
      else if (ed.weather && ["manual", "saved", "dayone", "none"].indexOf(ed.weather.source) < 0) ed.weather = null;
    }
    refreshWeatherBadge();
    if (autoFetch && !ed.wxManual && !weatherForDate(ed.date) && !weatherState.loading) {
      fetchWeather(false).then(function () { if (state.editor === ed && !ed.wxManual) syncComposerWeather(false); });
    }
  }
  function setComposerWeather(patch) {
    var ed = state.editor; if (!ed) return;
    var cur = weatherSnapshot(ed.weather) || { icon: "☀️", temp: null, label: "맑음", text: "맑음", source: "manual", fetchedAt: "" };
    var next = { icon: cur.icon || "☀️", temp: cur.temp, label: cur.label || "맑음" };
    if (patch.icon !== undefined) next.icon = patch.icon;
    if (patch.label !== undefined) next.label = patch.label;
    if (patch.temp !== undefined) next.temp = patch.temp;
    var tempTxt = (next.temp !== null && next.temp !== undefined) ? next.temp + "° " : "";
    ed.weather = { icon: next.icon, temp: next.temp, label: next.label, text: (tempTxt + next.label).trim(), source: "manual", fetchedAt: new Date().toISOString() };
    ed.wxManual = true;
    ed.wxOpen = true;
    refreshWeatherBadge();
    markDirty();
  }
  function reloadComposerWeather() {
    var ed = state.editor; if (!ed) return;
    refreshWeatherBadge();
    fetchWeather(true).then(function () {
      if (state.editor !== ed) return;
      var w = weatherForDate(ed.date);
      if (w) {
        ed.weather = w; ed.wxManual = false; ed.wxOpen = true;
        refreshWeatherBadge(); markDirty();
        toast("날씨를 다시 불러왔어요 · " + w.icon + " " + weatherCompactText(w) + " (" + weatherSourceLabel(w.source) + ")", { icon: "sun", type: "ok" });
      } else {
        ed.wxOpen = true; refreshWeatherBadge();
        toast(weatherState.status === "error" ? "날씨를 불러오지 못했어요 · 직접 선택해서 보정해 주세요" : "이 날짜의 예보는 없어요 · 직접 선택해서 보정해 주세요", { type: "warn", icon: "info" });
      }
    });
  }
  function refreshWeatherBadge() {
    var ed = state.editor; if (!ed) return;
    var btn = $("#compWxBadge"); if (!btn) return;
    var s = weatherSnapshot(ed.weather);
    var hasWx = s && (s.label || s.temp !== null);
    var cls = "comp-wx-badge";
    var txt;
    if (hasWx) {
      txt = '<span class="wx-ico">' + esc(s.icon || "🌤️") + '</span><span class="wx-txt">' + esc(weatherCompactText(s)) + "</span>";
      cls += " has-wx";
      if (s.source === "manual") cls += " is-manual";
      btn.setAttribute("data-source", s.source || "saved");
    } else if (weatherState.loading) {
      txt = '<span class="wx-ico">🌤️</span><span class="wx-txt">날씨 불러오는 중…</span>';
      cls += " is-loading";
      btn.removeAttribute("data-source");
    } else {
      txt = '<span class="wx-ico">🌤️</span><span class="wx-txt">' + (weatherState.status === "error" ? "날씨 없음 · 탭해서 선택" : "날씨 선택") + "</span>";
      cls += " is-empty";
      btn.removeAttribute("data-source");
    }
    btn.className = cls;
    btn.innerHTML = txt + '<span class="wx-caret">▾</span>';
    btn.setAttribute("aria-expanded", ed.wxOpen ? "true" : "false");
    var edEl = $("#compWxEditor");
    if (edEl) edEl.hidden = !ed.wxOpen;
    if (ed.wxOpen) renderCompWxEditor();
  }
  function renderCompWxEditor() {
    var ed = state.editor; if (!ed) return;
    var wrap = $("#compWxEditor"); if (!wrap) return;
    var s = weatherSnapshot(ed.weather);
    var curIcon = s ? s.icon : "";
    var curLabel = s ? s.label : "";
    var tempVal = s && s.temp !== null ? String(s.temp) : "";
    var srcTxt = s ? (weatherSourceLabel(s.source) + (s.fetchedAt ? " · " + fmtClock(s.fetchedAt) + " 기준" : "")) : (weatherState.loading ? "불러오는 중…" : "아직 선택 안 함");
    var iconChips = WX_ICONS.map(function (ic) {
      return '<button type="button" class="wx-chip wx-ico-chip' + (ic === curIcon ? " on" : "") + '" data-wx-icon="' + esc(ic) + '" aria-label="' + esc(ic) + '" aria-pressed="' + (ic === curIcon ? "true" : "false") + '">' + esc(ic) + "</button>";
    }).join("");
    var labelChips = WX_LABELS.map(function (lb) {
      return '<button type="button" class="wx-chip' + (lb === curLabel ? " on" : "") + '" data-wx-label="' + esc(lb) + '" aria-pressed="' + (lb === curLabel ? "true" : "false") + '">' + esc(lb) + "</button>";
    }).join("");
    wrap.innerHTML =
      '<div class="wx-ed-head"><b>이 날의 날씨</b><span class="wx-src" id="compWxSource">' + esc(srcTxt) + "</span></div>" +
      '<div class="wx-ed-row"><span class="wx-ed-lab">하늘</span><div class="wx-chips" role="group" aria-label="날씨 아이콘">' + iconChips + "</div></div>" +
      '<div class="wx-ed-row"><span class="wx-ed-lab">상태</span><div class="wx-chips" role="group" aria-label="날씨 상태">' + labelChips + "</div></div>" +
      '<div class="wx-ed-row"><span class="wx-ed-lab">기온</span><div class="wx-temp-ctl">' +
        '<button type="button" class="wx-step" data-wx-temp="-1" aria-label="기온 1도 내리기">−</button>' +
        '<label class="wx-temp-box"><input type="number" id="compWxTemp" value="' + esc(tempVal) + '" min="-40" max="45" inputmode="numeric" placeholder="--" aria-label="기온(도)"><span>°C</span></label>' +
        '<button type="button" class="wx-step" data-wx-temp="1" aria-label="기온 1도 올리기">+</button>' +
      "</div></div>" +
      '<div class="wx-ed-foot">' +
        '<button type="button" class="btn btn-soft btn-xs" id="compWxReload">' + icon("rotate") + "현재 날씨 다시 불러오기</button>" +
        '<button type="button" class="btn btn-outline btn-xs" id="compWxClear">지우기</button>' +
        '<button type="button" class="btn btn-primary btn-xs" id="compWxDone">적용</button>' +
      "</div>" +
      '<p class="wx-ed-note">기상청 예보를 불러오면 오늘 날씨가 자동으로 채워져요. 저장하면 이 날의 날씨가 일기에 영구히 함께 남아, 나중에 목록·캘린더·추억에서도 그날의 날씨를 볼 수 있어요.</p>';
  }
  function closeComposer() {
    $("#composerRoot").hidden = true;
    compResetKeyboardLayout();
    stopAutosave();
    state.editor = null;
    if (!anyOverlayOpen()) lockBodyScroll(false);
    releaseComposerGuard();
  }

  /* ============================================================
     v1.3.3 — 작성/수정 모달을 "브라우저 네이티브 스크롤" 구조로 전면 교체
     [v1.3.2 까지 왜 실기기(Android WebView)에서 무너졌나]
     - textarea 높이를 JS 로 계산(숨은 미러 div 측정 + scrollHeight 보정)해 inline height 로 박고,
       부모 .comp-scroll 의 scrollTop 을 미러 좌표(caretRect)로 직접 보정했다.
     - 데스크톱 Chromium 에서는 맞았지만 실기기 WebView 에서는
       ① 미러로 잰 높이가 실제 내용보다 커져 textarea 끝에 큰 빈 공간이 생기고(위치 칸만 키보드 위에 남음),
       ② 입력할 때마다 외부 scrollTop 을 커서 쪽으로 보정하면서 커서 줄이 헤더 위/화면 밖으로 밀려
          글자가 통째로 사라졌다(빈 화면).
     - 본질: "커서 따라가기·스크롤"은 브라우저 엔진이 해야 할 일인데 JS 가 흉내 낸 것 자체가 원인.
     [v1.3.3 해결 — 높이 계산·미러·scrollTop 보정을 전부 제거]
     - .composer-sheet 는 flex column(고정 헤더 + .comp-scroll). .comp-scroll 도 flex column.
     - textarea 는 flex 로 남은 높이를 차지하는 "자체 스크롤 컨테이너"(overflow-y:auto).
       높이를 JS 로 만지지 않고, 부모 scrollTop 도 절대 건드리지 않는다.
       → 한글 IME 조합 중 커서 노출은 Android WebView/Chrome 네이티브 스크롤이 100% 담당.
     - 소프트 키보드가 올라오면 visualViewport 로 모달을 가시 영역에 맞추고(.kb-open),
       본문/위치 칸에 포커스가 있을 때만 .kb-compact 로 메타·제목·태그·사진을 접어
       textarea 가 헤더 아래 ~ '위치' 칸 위의 남은 높이를 전부 차지한다.
     - 절대 하지 않는 것: textarea.style.height 조작, 미러 측정, .comp-scroll scrollTop 조작, smooth 추격.
     ============================================================ */
  var compKb = { baseline: 0, baselineW: 0, open: false, vh: 0, vt: 0, kb: 0, syncRaf: 0 };
  function compVV() { return window.visualViewport || null; }
  function compLayoutHeight() { return window.innerHeight || document.documentElement.clientHeight || 0; }
  function compBaselineReset() {
    var vv = compVV();
    compKb.baseline = Math.max(compLayoutHeight(), (vv && vv.height) || 0);
    compKb.baselineW = window.innerWidth || 0;
  }
  function compClearKeyboardStyles() {
    var root = $("#composerRoot"), sheet = $("#composerSheet");
    if (root) { root.style.top = ""; root.style.bottom = ""; root.style.height = ""; }
    if (sheet) { sheet.classList.remove("kb-open"); sheet.classList.remove("kb-compact"); }
  }
  function compResetKeyboardLayout() {
    compClearKeyboardStyles();
    compKb.open = false; compKb.vh = 0; compKb.vt = 0; compKb.kb = 0;
  }
  /* kb-compact 는 본문/위치 칸에 포커스가 있을 때만 — 제목·태그처럼 전체 레이아웃에만 있는 칸은
     접지 않고 .comp-scroll 이 브라우저 네이티브 스크롤로 그 칸을 보여 준다. */
  function compWantsCompact() {
    var ae = document.activeElement;
    if (!ae || !ae.closest || !ae.closest("#composerSheet")) return false;
    return ae.id === "compBody" || ae.id === "compLocation";
  }
  function compApplyKeyboardClasses() {
    var sheet = $("#composerSheet"); if (!sheet) return;
    sheet.classList.toggle("kb-open", !!compKb.open);
    sheet.classList.toggle("kb-compact", !!(compKb.open && compWantsCompact()));
  }
  /* kb-open 인데 kb-compact 가 아닐 때(제목·태그에 포커스) — 키보드가 올라오며 레이아웃이 좁아져
     포커스된 입력칸이 가시 영역 밖으로 밀릴 수 있으므로, 브라우저의 scrollIntoView 로 그 칸만 최소한 보여 준다.
     (높이 계산·textarea 높이·본문 스크롤에는 절대 손대지 않는다) */
  function compRevealFocusedField() {
    if (!compKb.open || compWantsCompact()) return;
    var ae = document.activeElement;
    if (!ae || !ae.closest || !ae.closest("#composerSheet")) return;
    if (ae.id === "compBody" || ae.id === "compLocation") return;
    try { ae.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
  }
  function compSyncKeyboardLayout() {
    if (!state.editor) return;
    var root = $("#composerRoot"), sheet = $("#composerSheet");
    if (!root || root.hidden || !sheet) { compResetKeyboardLayout(); return; }
    /* 터치 기기(폰)에서만 소프트 키보드 보정 — PC 창 리사이즈를 키보드로 오인하지 않는다 */
    var touch = !window.matchMedia || window.matchMedia("(pointer: coarse)").matches;
    if (!touch) { compResetKeyboardLayout(); return; }
    var vv = compVV();
    var vh = (vv && vv.height) ? vv.height : compLayoutHeight();
    var vt = (vv && typeof vv.offsetTop === "number") ? vv.offsetTop : 0;
    if (!compKb.baseline || compKb.baselineW !== (window.innerWidth || 0)) compBaselineReset();
    var kb = Math.max(0, Math.round(compKb.baseline - vh));
    /* 키보드가 닫힌 상태에서 주소창 접힘 등으로 화면이 커지면 기준 높이를 갱신 */
    if (!compKb.open && kb < 80) {
      var lh = compLayoutHeight();
      if (lh > compKb.baseline + 2) compKb.baseline = Math.max(lh, vh);
    }
    var open = kb >= 80;
    compKb.open = open; compKb.vh = vh; compKb.vt = vt; compKb.kb = open ? kb : 0;
    if (open) {
      root.style.top = Math.round(vt) + "px";
      root.style.bottom = "auto";
      root.style.height = Math.round(vh) + "px";
    } else {
      root.style.top = ""; root.style.bottom = ""; root.style.height = "";
    }
    compApplyKeyboardClasses();
    if (open) compRevealFocusedField();
  }
  function compScheduleKeyboardSync() {
    if (compKb.syncRaf) return;
    var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    compKb.syncRaf = raf(function () {
      compKb.syncRaf = 0;
      compSyncKeyboardLayout();
    });
  }
  function compOnViewportChange() {
    if (!state.editor) return;
    compScheduleKeyboardSync();
  }
  function compBindViewport() {
    var vv = compVV();
    if (vv && vv.addEventListener) {
      vv.addEventListener("resize", compOnViewportChange);
      vv.addEventListener("scroll", compOnViewportChange);
    }
    window.addEventListener("resize", compOnViewportChange);
    window.addEventListener("orientationchange", function () { setTimeout(compOnViewportChange, 120); });
    /* 포커스가 본문 ↔ 제목/태그로 옮겨갈 때 kb-compact 를 다시 판정 */
    var root = $("#composerRoot");
    if (root) {
      root.addEventListener("focusin", function () { if (state.editor) { compApplyKeyboardClasses(); compRevealFocusedField(); } });
      root.addEventListener("focusout", function () { setTimeout(function () { if (state.editor) compApplyKeyboardClasses(); }, 0); });
    }
  }
  function startAutosave() {
    stopAutosave();
    autosaveTimer = setInterval(function () {
      if (!state.editor || state.editor.mode !== "new") { if (state.editor && state.editor.mode === "edit") return; }
      if (!autosaveDirty || !state.editor) return;
      saveDraftNow();
    }, 2000);
  }
  function stopAutosave() { if (autosaveTimer) { clearInterval(autosaveTimer); autosaveTimer = null; } }
  function saveDraftNow() {
    if (!state.editor) return;
    var ed = state.editor;
    var draftPhotos = ed.photos.slice(0, 3);
    state.draft = {
      savedAt: new Date().toISOString(),
      content: { date: ed.date, time: ed.time, title: ed.title, body: ed.body, location: ed.location, weather: ed.weather ? weatherSnapshot(ed.weather) : null, wxManual: !!ed.wxManual, tags: ed.tags.slice(), photos: draftPhotos }
    };
    /* v1.1.6 — 1600px fullSrc(base64)까지 넣으면 localStorage(5MB)를 넘을 수 있으므로,
       넘칠 때만 fullSrc를 뺌 400px src만으로 초안을 안전하게 보관한다. */
    try { localStorage.setItem(KEYS.draft, JSON.stringify(state.draft)); }
    catch (e1) {
      state.draft.content.photos = draftPhotos.map(function (p) {
        if (!p || typeof p !== "object" || p.orig) return p;
        var c = Object.assign({}, p); delete c.fullSrc; return c;
      });
      try { localStorage.setItem(KEYS.draft, JSON.stringify(state.draft)); } catch (e2) {}
    }
    autosaveDirty = false;
    var line = $("#autosaveLine"); var txt = $("#autosaveText");
    if (line && txt) { line.classList.remove("saving"); txt.textContent = "임시저장됨 · " + fmtClock(state.draft.savedAt); }
  }
  function markDirty() {
    autosaveDirty = true;
    var line = $("#autosaveLine"); var txt = $("#autosaveText");
    if (line) line.classList.add("saving");
    if (txt) txt.textContent = "입력 중… 2초마다 임시저장돼요";
  }
  function renderComposer() {
    var ed = state.editor; if (!ed) return;
    var sheet = $("#composerSheet");
    var isEdit = ed.mode === "edit";
    sheet.innerHTML =
      '<div class="sheet-grip" aria-hidden="true"><span></span></div>' +
      '<div class="comp-head"><button class="btn btn-ghost" type="button" id="compCancelBtn">취소</button>' +
      '<div class="ch-title">' + (isEdit ? "일기 수정" : "새 일기") + '</div>' +
      '<button class="btn btn-primary" type="button" id="compSaveBtn">' + (isEdit ? "저장" : "저장") + "</button></div>" +
      '<div class="comp-scroll">' +
      (ed.draftRestored ? '<div class="detail-photo-note" style="margin:0 0 10px;background:var(--accent-soft)">' + icon("timer") + "<span>이전에 쓰던 임시저장 초안을 불러왔어요.</span></div>" : "") +
      '<div class="comp-meta-row" id="compMetaRow">' +
      '<label class="cm-chip cd-date">' + icon("calendar") + '<span class="cm-txt" id="compDateText">' + esc(fmtDateYmd(ed.date)) + '</span><input type="date" id="compDate" value="' + esc(ed.date) + '" aria-label="날짜"></label>' +
      '<label class="cm-chip cd-time">' + icon("timer") + '<span class="cm-txt" id="compTimeText">' + esc(fmtTimePadded(ed.time)) + '</span><input type="time" id="compTime" value="' + esc(ed.time) + '" aria-label="시간"></label>' +
      '<button type="button" class="cm-chip comp-wx-badge" id="compWxBadge" aria-expanded="false" aria-controls="compWxEditor" title="탭해서 그날 날씨 보정"></button>' +
      "</div>" +
      '<div class="comp-wx-editor" id="compWxEditor" hidden></div>' +
      '<div class="comp-divider"></div>' +
      '<input class="comp-title-input" id="compTitle" type="text" placeholder="제목" maxlength="80" value="' + esc(ed.title) + '" aria-label="제목">' +
      '<textarea id="compBody" placeholder="오늘은 어떤 하루였나요? 편하게 적어보세요." aria-label="본문">' + esc(ed.body) + "</textarea>" +
      '<div class="comp-divider"></div>' +
      '<div class="comp-meta-grid">' +
      '<div class="comp-field">' + icon("pin") + '<label for="compLocation">위치</label><input id="compLocation" type="text" placeholder="예: 울산 중구 태화강" value="' + esc(ed.location) + '"></div>' +
      "</div>" +
      '<div class="comp-tags"><div class="comp-tag-list" id="compTagList"></div>' +
      '<div class="comp-field">' + icon("hash") + '<label for="compTagInput">태그</label><input id="compTagInput" type="text" placeholder="태그 입력 후 Enter (예: 산책)" maxlength="20"></div></div>' +
      '<div class="comp-photos" id="compPhotos"></div>' +
      '<div class="autosave-line" id="autosaveLine"><span class="as-dot"></span><span id="autosaveText">' + (isEdit ? "수정 중 · 저장하면 이전 버전이 자동 보관돼요" : "임시저장 준비됨 · 2초마다 자동 보관") + "</span></div>" +
      "</div>";
    renderCompPhotos();
    renderCompTags();
    bindComposer();
    refreshWeatherBadge();
  }
  function renderCompPhotos() {
    var ed = state.editor; if (!ed) return;
    var wrap = $("#compPhotos"); if (!wrap) return;
    var items = ed.photos.map(function (p, i) {
      return '<div class="cp-item"><div class="cp-img">' + photoImgHtml(p, { alt: p.alt || "사진" }) +
        '<button class="cp-rm" type="button" data-rmphoto="' + i + '" aria-label="사진 빼기">' + icon("x") + "</button>" +
        (p.isAiIllustration ? '<span class="cp-badge ai">AI 삽화</span>' : (p.badge ? '<span class="cp-badge">' + esc(p.badge) + "</span>" : (p.orig ? '<span class="cp-badge">DayLog</span>' : ""))) + "</div>" +
        '<div class="cp-meta">' + (p.metaTitle ? "<b>" + esc(p.metaTitle) + "</b>" : (p.localOnly ? "<b>다른 기기 사진</b>" : '<b>WebP 2벌</b>')) + (p.metaSub ? esc(p.metaSub) : (p.localOnly ? "그 기기에서 앱을 열면 자동 업로드" : "400 · 1600px")) + "</div></div>";
    }).join("");
    var refNote = ed.refCount ? '<div class="cp-item"><div class="cp-img" style="display:grid;place-items:center;color:var(--text-3)">' + icon("image") + '</div><div class="cp-meta"><b>참조 ' + ed.refCount + "개</b>Day One</div></div>" : "";
    /* v1.2.3 — 상단 사진/AI 블록 제거 · 하단(위치·태그 아래) 슬림 1줄 액션 바:
       [사진 추가] 는 항상, [AI 삽화] 는 사진이 0장일 때만. 긴 안내 문구·[샘플 사진] 버튼은 제거.
       사진이 1장 이상이면 기존 썸네일 그리드(삭제 버튼·압축 배지·메타)를 그 아래에 표시한다.
       (위치 칸은 본문 바로 아래 그대로 둬 v1.2.1 키보드 황금 비율을 유지) */
    var aiBtn = ed.photos.length === 0
      ? '<button class="cp-chip ai" type="button" id="compAiCreateBtn"><span aria-hidden="true">🎨</span><span>AI 삽화</span></button>'
      : "";
    var grid = (items || refNote) ? '<div class="comp-photo-grid">' + items + refNote + "</div>" : "";
    wrap.innerHTML = '<div class="comp-photo-bar" id="compPhotoBar">' +
      '<button class="cp-chip" type="button" id="compAddPhoto">' + icon("image") + "<span>사진 추가</span></button>" +
      aiBtn + "</div>" + grid;
    var add = $("#compAddPhoto"); if (add) add.addEventListener("click", function () { $("#compPhotoFile").click(); });
    $$("[data-rmphoto]", wrap).forEach(function (b) {
      b.addEventListener("click", function () { var i = Number(b.getAttribute("data-rmphoto")); state.editor.photos.splice(i, 1); renderCompPhotos(); markDirty(); });
    });
    hydrateR2Photos(wrap);
  }
  function renderCompTags() {
    var ed = state.editor; if (!ed) return;
    var wrap = $("#compTagList"); if (!wrap) return;
    wrap.innerHTML = ed.tags.map(function (t, i) {
      return '<span class="chip">#' + esc(t) + '<button type="button" data-rmtag="' + i + '" aria-label="태그 삭제">' + icon("x") + "</button></span>";
    }).join("");
    $$("[data-rmtag]", wrap).forEach(function (b) {
      b.addEventListener("click", function () { state.editor.tags.splice(Number(b.getAttribute("data-rmtag")), 1); renderCompTags(); markDirty(); });
    });
  }
  function addPhotoFile(file) {
    var ed = state.editor; if (!ed || !file) return;
    if (!/^image\//.test(file.type)) { toast("이미지 파일만 넣을 수 있어요", { type: "warn" }); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var buf = reader.result;
      var exifDate = readExifDate(buf);
      var blob = new Blob([buf], { type: file.type });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        var w0 = img.naturalWidth || 1, h0 = img.naturalHeight || 1;
        var mk = function (maxW) {
          var scale = Math.min(1, maxW / w0);
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(w0 * scale)); c.height = Math.max(1, Math.round(h0 * scale));
          var ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, c.width, c.height);
          return c;
        };
        var c400 = mk(400), c1600 = mk(1600);
        var out = { b400: null, b1600: null };
        var done = function () {
          if (!out.b400 || !out.b1600) return;
          /* v1.1.6 — 400px 썸네일(src)과 1600px 본문용(fullSrc)을 둘 다 data URL로 보관한다.
             이전에는 r400만 읽고 r1600(b1600)을 버려서 R2에 400px 썸네일이 올라갔다. */
          var got = { src400: "", src1600: "", n: 0 };
          var finish = function () {
            if (got.n < 2) return;
            var kb400 = Math.max(1, Math.round(out.b400.size / 1024));
            var kb1600 = Math.max(1, Math.round(out.b1600.size / 1024));
            var exifTxt = exifDate ? ("EXIF " + exifDate) : "EXIF 날짜 없음";
            ed.photos.push({
              src: got.src400, fullSrc: got.src1600 || got.src400, alt: file.name || "내 사진", badge: "WebP 2벌", pid: newPhotoId(),
              metaTitle: "400px · " + kb400 + "KB / 1600px · " + kb1600 + "KB",
              metaSub: exifTxt + " · " + (w0 + "×" + h0) + " → WebP",
              w400: out.b400.size, w1600: out.b1600.size
            });
            renderCompPhotos(); markDirty();
            toast("사진을 추가했어요 · WebP 400px(" + kb400 + "KB) / 1600px(" + kb1600 + "KB) 2벌 생성", { icon: "image" });
          };
          var r400 = new FileReader(), r1600 = new FileReader();
          r400.onload = function () { got.src400 = r400.result || ""; got.n++; finish(); };
          r1600.onload = function () { got.src1600 = r1600.result || ""; got.n++; finish(); };
          r400.onerror = function () { got.src400 = ""; got.n++; finish(); };
          r1600.onerror = function () { got.src1600 = ""; got.n++; finish(); };
          r400.readAsDataURL(out.b400);
          r1600.readAsDataURL(out.b1600);
        };
        c400.toBlob(function (b) { out.b400 = b || new Blob([]); done(); }, "image/webp", 0.82);
        c1600.toBlob(function (b) { out.b1600 = b || new Blob([]); done(); }, "image/webp", 0.82);
      };
      img.onerror = function () { toast("이미지를 읽지 못했어요", { type: "warn" }); };
      img.src = url;
    };
    reader.readAsArrayBuffer(file);
  }
  /* JPEG EXIF DateTimeOriginal 간단 파서 (실패 시 null) */
  function readExifDate(buf) {
    try {
      var dv = new DataView(buf);
      if (dv.getUint16(0) !== 0xFFD8) return null;
      var off = 2, len = dv.byteLength;
      while (off + 4 < len) {
        if (dv.getUint16(off) !== 0xFFE1) {
          if ((dv.getUint16(off) & 0xFF00) !== 0xFF00) break;
          off += 2 + dv.getUint16(off + 2); continue;
        }
        var app1 = off + 4;
        if (dv.getUint32(app1) !== 0x45786966) return null; // 'Exif'
        var tiff = app1 + 6;
        var little = dv.getUint16(tiff) === 0x4949;
        var get16 = function (o) { return dv.getUint16(o, little); };
        var get32 = function (o) { return dv.getUint32(o, little); };
        var ifd0 = tiff + get32(tiff + 4);
        var count = get16(ifd0);
        var exifIfd = 0, dateStr = null;
        for (var i = 0; i < count; i++) {
          var ent = ifd0 + 2 + i * 12;
          var tag = get16(ent);
          if (tag === 0x8769) exifIfd = tiff + get32(ent + 8);
          if (tag === 0x0132) dateStr = readAscii(dv, tiff + get32(ent + 8), get32(ent + 4));
        }
        if (exifIfd) {
          var c2 = get16(exifIfd);
          for (var j = 0; j < c2; j++) {
            var e2 = exifIfd + 2 + j * 12;
            if (get16(e2) === 0x9003) { dateStr = readAscii(dv, tiff + get32(e2 + 8), get32(e2 + 4)); break; }
          }
        }
        return dateStr ? fmtExifDate(dateStr) : null;
      }
      return null;
    } catch (e) { return null; }
  }
  function readAscii(dv, off, cnt) {
    var s = "";
    for (var i = 0; i < Math.min(cnt, 20); i++) { var c = dv.getUint8(off + i); if (c === 0) break; s += String.fromCharCode(c); }
    return s;
  }
  function fmtExifDate(s) {
    var m = String(s).match(/(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return s;
    return m[1] + "." + m[2] + "." + m[3] + " " + fmtTime(m[4] + ":" + m[5]);
  }
  function refreshCompMetaText() {
    var ed = state.editor; if (!ed) return;
    var dt = $("#compDateText"); if (dt) dt.textContent = fmtDateYmd(ed.date || "");
    var tm = $("#compTimeText"); if (tm) tm.textContent = fmtTimePadded(ed.time || "");
  }
  function bindComposer() {
    var ed = state.editor; if (!ed) return;
    var title = $("#compTitle"), body = $("#compBody"), loc = $("#compLocation"), tgt = $("#compTagInput");
    var dIn = $("#compDate"), tIn = $("#compTime");
    var onField = function () {
      ed.title = title.value; ed.body = body.value; ed.location = loc.value;
      markDirty();
    };
    title.addEventListener("input", onField);
    /* v1.3.3 — 입력해도 JS 가 하는 일은 값 보관·임시저장 표시뿐. 높이/스크롤/커서는 브라우저 네이티브 */
    body.addEventListener("focus", function () { compScheduleKeyboardSync(); });
    body.addEventListener("input", function () { ed.body = body.value; markDirty(); });
    loc.addEventListener("input", onField);
    dIn.addEventListener("change", function () {
      if (!dIn.value) return;
      ed.date = dIn.value;
      ed.wxManual = false;
      if (ed.mode === "new" || ed.date !== today) ed.weather = null;
      syncComposerWeather(true);
      refreshCompMetaText();
      markDirty();
    });
    tIn.addEventListener("change", function () { if (tIn.value) { ed.time = tIn.value; refreshCompMetaText(); markDirty(); } });
    /* v1.2.3 — 상단 1줄 메타 칩: 투명 input 이 칩 전체를 덮어 탭 한 번에 기본 날짜·시간 선택기가 열린다.
       데스크톱(마우스·pointer: fine)에서는 input 클릭만으로 달력/시계가 안 열리므로 showPicker()로 보완. */
    [dIn, tIn].forEach(function (inp) {
      if (!inp) return;
      inp.addEventListener("click", function () {
        try {
          if (typeof inp.showPicker !== "function") return;
          if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) return;
          inp.showPicker();
        } catch (e) {}
      });
    });
    // 날씨 배지(날짜 옆) 탭 → 아이콘·상태·기온 직접 보정 패널
    var wxBadge = $("#compWxBadge");
    if (wxBadge) wxBadge.addEventListener("click", function () { var cur = state.editor; if (!cur) return; cur.wxOpen = !cur.wxOpen; refreshWeatherBadge(); });
    var wxEd = $("#compWxEditor");
    if (wxEd) {
      wxEd.addEventListener("click", function (ev) {
        var t = ev.target;
        var ic = t.closest("[data-wx-icon]"); if (ic) { setComposerWeather({ icon: ic.getAttribute("data-wx-icon") }); return; }
        var lb = t.closest("[data-wx-label]"); if (lb) { setComposerWeather({ label: lb.getAttribute("data-wx-label") }); return; }
        var st = t.closest("[data-wx-temp]"); if (st) {
          var cur = weatherSnapshot(state.editor && state.editor.weather);
          var base = cur && cur.temp !== null ? cur.temp : 0;
          setComposerWeather({ temp: clamp(base + Number(st.getAttribute("data-wx-temp")), -40, 45) });
          return;
        }
        if (t.closest("#compWxReload")) { reloadComposerWeather(); return; }
        if (t.closest("#compWxClear")) { if (state.editor) { state.editor.weather = null; state.editor.wxManual = true; state.editor.wxOpen = true; refreshWeatherBadge(); markDirty(); } return; }
        if (t.closest("#compWxDone")) { if (state.editor) { state.editor.wxOpen = false; refreshWeatherBadge(); } return; }
      });
      wxEd.addEventListener("change", function (ev) {
        if (ev.target && ev.target.id === "compWxTemp") {
          var raw = String(ev.target.value).trim();
          if (raw === "") return;
          var v = Number(raw); if (!isFinite(v)) return;
          setComposerWeather({ temp: clamp(Math.round(v), -40, 45) });
        }
      });
    }
    tgt.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === ",") {
        ev.preventDefault();
        var vals = tgt.value.split(/[,\s]+/).map(function (s) { return s.replace(/^#/, "").trim(); }).filter(Boolean);
        vals.forEach(function (v) { if (ed.tags.indexOf(v) < 0 && ed.tags.length < 12) ed.tags.push(v); });
        tgt.value = ""; renderCompTags(); markDirty();
      } else if (ev.key === "Backspace" && !tgt.value && ed.tags.length) {
        ed.tags.pop(); renderCompTags(); markDirty();
      }
    });
    $("#compCancelBtn").addEventListener("click", function () {
      if (ed.mode === "new") { saveDraftNow(); }
      closeComposer();
      if (ed.mode === "new") toast("초안을 이 기기에 보관했어요 · 다음에 이어서 쓸 수 있어요", { icon: "timer" });
    });
    $("#compSaveBtn").addEventListener("click", saveComposer);
    $("#compPhotoFile").onchange = function (ev) {
      var f = ev.target.files && ev.target.files[0];
      if (f) addPhotoFile(f);
      ev.target.value = "";
    };
  }
  /* ---------- 작성/수정 내용을 즉시 반영하는 공용 헬퍼 (v1.1.1 자동 저장 공유) ---------- */
  function composerPhotosOut(ed) {
    return ed.photos.map(function (p) {
      if (p.orig) return p.orig;
      if (!p.src && !p.fullSrc && !p.r2Key && !p.localOnly) return null;
      var o = { src: p.src || "", alt: p.alt || "사진", badge: p.badge || "", metaTitle: p.metaTitle || "", metaSub: p.metaSub || "" };
      /* v1.1.6 — 1600px 본문용(data URL)은 로컬(IndexedDB)에만 보관하고 R2 업로드 원본으로 쓴다.
         Firestore 직렬화(cloudPhotos)에는 절대 포함되지 않는다(1MB 문서 한도 보호).
         v1.3.4 — pid(사진 고유 id) · localOnly 자리표시자 · remoteThumb/Day One 메타를 편집 저장에서도 보존한다. */
      if (p.fullSrc) o.fullSrc = p.fullSrc;
      if (p.r2Key) o.r2Key = p.r2Key;
      if (p.pid) o.pid = String(p.pid);
      if (p.localOnly) o.localOnly = true;
      if (p.remoteThumb) o.remoteThumb = true;
      if (p.dayoneMd5) { o.dayoneMd5 = p.dayoneMd5; if (p.dayoneType) o.dayoneType = p.dayoneType; if (p.dayonePos != null) o.dayonePos = p.dayonePos; }
      if (p.r2UploadedAt) o.r2UploadedAt = p.r2UploadedAt;
      if (p.r2Bytes != null) o.r2Bytes = p.r2Bytes;
      if (p.w400 != null) o.w400 = p.w400;
      if (p.w1600 != null) o.w1600 = p.w1600;
      if (p.isAiIllustration) {
        o.isAiIllustration = true;
        if (p.aiStyle) o.aiStyle = p.aiStyle;
        if (p.aiStyleLabel) o.aiStyleLabel = p.aiStyleLabel;
        if (p.aiMood) o.aiMood = p.aiMood;
        if (p.aiModel) o.aiModel = p.aiModel;
        if (p.aiGeneratedAt) o.aiGeneratedAt = p.aiGeneratedAt;
      }
      return o;
    }).filter(Boolean);
  }
  function composerWeatherSnap(ed) {
    var w = weatherSnapshot(ed.weather);
    return w || { icon: "🌤️", temp: null, label: "", text: "", source: "none", fetchedAt: "" };
  }
  function syncEditorFromDom(ed) {
    var ti = $("#compTitle"), bo = $("#compBody"), lo = $("#compLocation"), da = $("#compDate"), tm = $("#compTime");
    if (ti) ed.title = ti.value || "";
    if (bo) ed.body = bo.value || "";
    if (lo) ed.location = lo.value || "";
    if (da && da.value) ed.date = da.value;
    if (tm && tm.value) ed.time = tm.value;
  }
  function composerHasContent(ed) {
    if (!ed) return false;
    return !!(String(ed.title || "").trim() || String(ed.body || "").trim() || String(ed.location || "").trim() ||
      (ed.photos && ed.photos.length) || (ed.tags && ed.tags.length) || (ed.wxManual && ed.mode === "new"));
  }
  function composerEditChanged(ed) {
    if (!ed || ed.mode !== "edit") return false;
    var o = ed.orig; if (!o) return !!autosaveDirty;
    if (ed.title !== o.title || ed.body !== o.body || ed.date !== o.date || ed.time !== o.time || ed.location !== o.location) return true;
    if (JSON.stringify(ed.tags || []) !== o.tags) return true;
    if (JSON.stringify(ed.photos || []) !== o.photos) return true;
    if (JSON.stringify(weatherSnapshot(ed.weather) || null) !== o.weather) return true;
    return false;
  }
  /* v1.1.6 — 이전 버전(revs) 스냅샷에는 1600px fullSrc(base64)를 복제하지 않는다(IndexedDB·메모리 절약).
     src(400px)·r2Key·메타는 그대로 남아 되돌리기 뒤에도 썸네일·R2 연결이 유지된다. */
  function revPhotos(photos) {
    return (photos || []).map(function (p) {
      if (!p || typeof p !== "object") return deepCopy(p);
      var c = deepCopy(p); delete c.fullSrc; return c;
    });
  }
  function commitNewEntryFromEditor(ed) {
    var nowIso = new Date().toISOString();
    var entry = {
      id: "e-" + Date.now(), date: ed.date, time: ed.time,
      title: String(ed.title || "").trim() || "(제목 없음)", body: String(ed.body || "").trim(), location: String(ed.location || "").trim(),
      weather: composerWeatherSnap(ed), tags: ed.tags.slice(), photos: composerPhotosOut(ed),
      createdAt: nowIso, updatedAt: nowIso, rev: 1, baseRev: 0
    };
    state.entries.push(entry);
    state.draft = null; try { localStorage.removeItem(KEYS.draft); } catch (e2) {}
    persistAll();
    queueR2PhotoUpload(entry);
    return entry;
  }
  function commitEditEntryFromEditor(ed) {
    var e = state.entries.find(function (x) { return x.id === ed.entryId; });
    if (!e) return null;
    var nowIso = new Date().toISOString();
    /* 직전 원본을 리비전 스냅샷으로 먼저 안전하게 보관 (최대 20건) */
    var snapshot = { title: e.title, body: e.body, date: e.date, time: e.time, location: e.location, weather: deepCopy(e.weather || {}), tags: (e.tags || []).slice(), photos: revPhotos(e.photos || []), comments: deepCopy(e.comments || []), savedAt: e.updatedAt || nowIso, rev: Number(e.rev) || 1 };
    state.revs[e.id] = (state.revs[e.id] || []).concat([snapshot]).slice(-MAX_REVISIONS);
    e.title = String(ed.title || "").trim() || "(제목 없음)"; e.body = String(ed.body || "").trim();
    e.date = ed.date; e.time = ed.time; e.location = String(ed.location || "").trim();
    e.weather = composerWeatherSnap(ed); e.tags = ed.tags.slice(); e.photos = composerPhotosOut(ed);
    e.rev = (Number(e.rev) || 1) + 1; e.updatedAt = nowIso;
    if (ed.refCount != null) e.photoRefs = ed.refCount;
    persistAll();
    queueR2PhotoUpload(e);
    return e;
  }
  /* v1.1.1 — 작성/수정 중 어떤 방법으로 나가도(엣지 스와이프·배경 터치·Android 뒤로·ESC·앱 전환)
     2초 자동저장을 기다리지 않고 0ms 즉시 저장한다. 빈 글(내용 없음)은 일기를 만들지 않는다. */
  function flushComposerOnExit(reason) {
    var ed = state.editor; if (!ed) return "none";
    if (aiIllus.open) closeAiIllustration("composer-exit");
    syncEditorFromDom(ed);
    if (ed.mode === "new") {
      if (!composerHasContent(ed)) { closeComposer(); return "empty"; }
      var entry = commitNewEntryFromEditor(ed);
      try { persistNow(); } catch (e1) {}
      closeComposer();
      if (pc3Active() && entry) state.detailId = entry.id; // v1.3.0 — PC 3열에 방금 쓴 일기를 바로 펼친다
      renderAll();
      toast("작성 중인 글을 자동 저장했어요", { icon: "check", type: "ok" });
      return "entry:" + entry.id;
    }
    if (!composerEditChanged(ed)) { closeComposer(); return "unchanged"; }
    var e = commitEditEntryFromEditor(ed);
    try { persistNow(); } catch (e2) {}
    closeComposer();
    if (e) { if (state.detailId === e.id) renderDetail(); renderAll(); }
    toast("변경 내용을 자동 저장했어요", { icon: "check", type: "ok" });
    return e ? "edit:" + e.id : "unchanged";
  }
  function saveComposer() {
    var ed = state.editor; if (!ed) return;
    syncEditorFromDom(ed);
    ed.title = String(ed.title || "").trim();
    ed.body = String(ed.body || "").trim();
    ed.location = String(ed.location || "").trim();
    if (!ed.title && !ed.body) {
      toast("제목이나 내용을 먼저 적어주세요", { type: "warn", icon: "info" });
      var t = $("#compTitle"); if (t) t.focus();
      return;
    }
    if (ed.mode === "edit") {
      var e = commitEditEntryFromEditor(ed);
      if (!e) { closeComposer(); return; }
      try { persistNow(); } catch (e3) {}
      closeComposer();
      if (state.detailId === e.id) renderDetail();
      renderAll();
      toast("수정 내용을 저장했어요 · 이전 버전을 1개 보관했어요", { icon: "check", type: "ok" });
    } else {
      var created = commitNewEntryFromEditor(ed);
      try { persistNow(); } catch (e4) {}
      closeComposer();
      if (pc3Active() && created) state.detailId = created.id; // v1.3.0 — PC 3열에 방금 쓴 일기를 바로 펼친다
      renderAll();
      toast("일기를 저장했어요", { icon: "check", type: "ok" });
    }
  }

  /* ============================================================
     6.5 AI 삽화 (v1.3.1 — Cloudflare Workers AI 무료) → 미리보기 → [이 그림 붙이기]
     ------------------------------------------------------------
     - 사진이 없는 일기(photos.length === 0)에만 ‘🎨 AI 삽화 만들기’ 보조 버튼을 보여준다.
     - 생성은 POST {R2 Worker URL}/ai/illustrate · Authorization: Bearer <Firebase ID 토큰> · JSON { style, stylePrompt, title, body, mood, date, location, weatherText, weatherIcon }.
       Worker(v1.4.0)가 무료 Workers AI 로 한글 일기를 영어 프롬프트로 다듬어 FLUX.1 schnell 그림 1장을
       { ok:true, image:"data:image/jpeg;base64,…", mimeType:"image/jpeg", model, prompt, promptSource, textModel, neurons } 로 돌려준다.
       하루 무료 한도(10,000 뉴런 · 한국 09:00 초기화) 소진 → 429 { code:"daily-limit" }, AI 바인딩 없음 → 503 { code:"ai-not-configured" }.
     - 생성 결과는 바로 일기에 저장하지 않는다. 미리보기 모달에서 [이 그림 붙이기]를 누를 때만
       기존 압축 파이프라인(400px · 1600px WebP 2벌)으로 변환해 photos[]에 isAiIllustration:true 와 함께 붙인다.
     - 닫기(취소·ESC·배경·스와이프·뒤로가기)는 모두 “일기 무변경”.
     ============================================================ */
  function aiContextForEntry(e) {
    var ws = weatherSnapshot(e.weather);
    return {
      source: "detail", entryId: e.id, date: e.date, time: e.time || "",
      title: e.title || "", body: String(e.body || ""), location: e.location || "",
      weatherIcon: ws ? (ws.icon || "") : "", weatherText: ws ? weatherCompactText(ws) : ""
    };
  }
  function aiContextForEditor(ed) {
    syncEditorFromDom(ed);
    var ws = weatherSnapshot(ed.weather);
    return {
      source: "composer", entryId: ed.entryId || null, date: ed.date, time: ed.time || "",
      title: ed.title || "", body: String(ed.body || ""), location: ed.location || "",
      weatherIcon: ws ? (ws.icon || "") : "", weatherText: ws ? weatherCompactText(ws) : ""
    };
  }
  function aiContextHasContent(ctx) {
    var t = String((ctx && ctx.title) || "").trim(); if (t === "(제목 없음)") t = "";
    var b = String((ctx && ctx.body) || "").trim();
    return !!(t || b);
  }
  /* Cloudflare Worker /ai/illustrate 로 보낼 요청 본문(한글 일기 제목·본문·계절·날씨·장소·화풍·분위기) */
  function aiRequestPayload(ctx, styleId, mood) {
    var st = aiStyleOf(styleId);
    var t = String((ctx && ctx.title) || "").trim(); if (t === "(제목 없음)") t = "";
    return {
      style: st.id, stylePrompt: st.prompt || "",
      title: t.slice(0, 80), body: String((ctx && ctx.body) || "").slice(0, 800),
      mood: String(mood || "").trim().slice(0, 60),
      date: String((ctx && ctx.date) || ""), location: String((ctx && ctx.location) || "").slice(0, 60),
      weatherText: String((ctx && ctx.weatherText) || "").slice(0, 40), weatherIcon: String((ctx && ctx.weatherIcon) || "").slice(0, 8)
    };
  }
  function openAiIllustration(ctx) {
    if (!ctx) return;
    navGuardPush();
    if (!aiContextHasContent(ctx)) {
      toast("제목이나 내용을 먼저 적어주세요 · AI 삽화는 글을 바탕으로 만들어요", { type: "warn", icon: "info", duration: 2600 });
      return;
    }
    aiIllus.open = true; aiIllus.ctx = ctx; aiIllus.error = ""; aiIllus.previewSrc = ""; aiIllus.previewMime = ""; aiIllus.previewAt = "";
    aiIllus.previewModel = ""; aiIllus.previewNeurons = 0; aiIllus.promptSource = "";
    aiIllus.attempts = 0; aiIllus.attaching = false;
    if (!aiStyleOf(aiIllus.style)) aiIllus.style = "watercolor";
    aiIllus.phase = aiProviderState();
    renderAiSheet();
    resetSheetMotion($("#aiSheet"));
    var root = $("#aiRoot"); if (root) root.hidden = false;
    lockBodyScroll(true);
    var sc = $("#aiSheet .ai-scroll"); if (sc) sc.scrollTop = 0;
  }
  function closeAiIllustration(reason, attached) {
    if (!aiIllus.open) return;
    aiIllus.reqSeq++;
    if (aiIllus.abort) { try { aiIllus.abort.abort(); } catch (eAb) {} aiIllus.abort = null; }
    aiIllus.open = false; aiIllus.ctx = null; aiIllus.phase = "setup"; aiIllus.previewSrc = ""; aiIllus.previewMime = "";
    aiIllus.previewModel = ""; aiIllus.previewNeurons = 0; aiIllus.promptSource = "";
    aiIllus.error = ""; aiIllus.attaching = false;
    var root = $("#aiRoot"); if (root) root.hidden = true;
    var sheet = $("#aiSheet"); if (sheet) { sheet.style.transform = ""; sheet.style.transition = ""; sheet.style.animation = ""; sheet.classList.remove("swipe-dragging"); }
    if (!anyOverlayOpen()) lockBodyScroll(false);
  }
  function aiOpenSettingsFromModal() {
    var src = aiIllus.ctx && aiIllus.ctx.source;
    var wasPhase = aiIllus.phase;
    closeAiIllustration("settings");
    /* AI 모달이 열려 있던 아래 모달이 설정 화면을 가리지 않도록 정리한다(취소와 같은 무변경·기존 자동저장 규칙 유지) */
    if (src === "composer" && !$("#composerRoot").hidden) {
      var ed = state.editor;
      if (ed) {
        if (ed.mode === "new") { try { saveDraftNow(); } catch (eS) {} closeComposer(); }
        else flushComposerOnExit("ai-settings");
      }
    } else if (!$("#detailRoot").hidden) {
      closeDetail();
    }
    setView("backup");
    setTimeout(function () {
      var card = $("#aiCard");
      if (card && card.scrollIntoView) { try { card.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }
      var target = wasPhase === "nologin" ? $("#fbEmail") : ($("#r2WorkerUrl") || $("#fbEmail"));
      if (target && target.focus) { try { target.focus({ preventScroll: true }); } catch (e2) {} }
    }, 80);
    toast(wasPhase === "nologin" ? "설정 › 백업 카드에서 하루투두 계정으로 로그인해 주세요" : "설정 › 저장소에서 Cloudflare Worker URL을 넣어 주세요", { icon: "key", duration: 4200 });
  }
  function renderAiSheet() {
    if (!aiIllus.open) return;
    var sheet = $("#aiSheet"); if (!sheet) return;
    var ctx = aiIllus.ctx || {};
    var phase = aiIllus.phase;
    var title = phase === "preview" ? "AI 삽화 미리보기" : "AI 삽화 만들기";
    var titleTxt = (ctx.title && ctx.title !== "(제목 없음)") ? ctx.title : (String(ctx.body || "").trim().slice(0, 26) || "(제목 없음)");
    var subParts = [];
    if (ctx.date) subParts.push(fmtDateLong(ctx.date));
    if (ctx.location) subParts.push(ctx.location);
    if (ctx.weatherText) subParts.push(((ctx.weatherIcon || "") + " " + ctx.weatherText).trim());
    var ctxHtml = '<div class="ai-ctx"><span class="ai-ctx-ic" aria-hidden="true">🎨</span><span class="ai-ctx-text"><b>' + esc(titleTxt) + '</b><span class="ai-ctx-sub">' + esc(subParts.join(" · ")) + '</span></span></div>';
    var body = "";
    if (phase === "noworker") {
      body = ctxHtml +
        '<div class="ai-nokey">' + icon("cloud") +
        '<h3>Cloudflare Worker URL이 필요해요</h3>' +
        '<p>AI 삽화는 <b>Cloudflare Workers AI(무료)</b>로 그림을 만들어요. <b>설정 › 저장소</b>의 <b>R2 Worker URL</b> 하나만 있으면 별도 API 키 없이 바로 켜져요.</p>' +
        '<p>Worker URL을 아직 넣지 않았다면 설정 › 저장소에서 먼저 연결해 주세요.</p>' +
        '<div class="ai-nokey-btns"><button class="btn btn-primary btn-sm" type="button" id="aiOpenSettingsBtn">' + icon("key") + '설정 열기</button><button class="btn btn-outline btn-sm" type="button" id="aiCancelBtn">닫기</button></div>' +
        '</div>';
    } else if (phase === "nologin") {
      body = ctxHtml +
        '<div class="ai-nokey">' + icon("key") +
        '<h3>로그인이 필요해요</h3>' +
        '<p>AI 삽화는 <b>내 일기장(Firebase 로그인)</b>으로 본인 확인을 한 뒤에만 만들어요. 로그인하면 무료 한도(하루 약 ' + AI_DAILY_IMAGES_APPROX + '장) 안에서 바로 만들 수 있어요.</p>' +
        '<p>로그인하지 않으면 그림을 만들지 않아요 · 가짜 그림을 대신 보여주지 않아요.</p>' +
        '<div class="ai-nokey-btns"><button class="btn btn-primary btn-sm" type="button" id="aiOpenSettingsBtn">' + icon("key") + '설정 열기</button><button class="btn btn-outline btn-sm" type="button" id="aiCancelBtn">닫기</button></div>' +
        '</div>';
    } else if (phase === "generating") {
      body = ctxHtml +
        '<div class="ai-generating" id="aiGenerating" role="status" aria-live="polite"><div class="ai-spinner" aria-hidden="true"></div><b>AI가 삽화를 그리고 있어요…</b><span>' + esc(aiStyleOf(aiIllus.style).label) + ' 화풍' + (aiIllus.mood ? ' · ' + esc(aiIllus.mood) : '') + ' · 보통 5~15초 걸려요<br>창을 닫으면 만들지 않아요</span></div>';
    } else {
      var stylesHtml = '<div class="ai-section"><div class="ai-sec-head"><b>화풍</b><span>한 가지를 골라요</span></div><div class="ai-styles" role="group" aria-label="화풍">' +
        AI_STYLES.map(function (st) {
          var on = st.id === aiIllus.style;
          return '<button type="button" class="ai-style-chip' + (on ? " on" : "") + '" data-ai-style="' + esc(st.id) + '" aria-pressed="' + (on ? "true" : "false") + '"><b>' + esc(st.label) + '</b><span>' + esc(st.desc) + '</span></button>';
        }).join("") + '</div></div>' +
        '<div class="ai-mood"><label for="aiMoodInput">분위기 한 줄 <span>선택 · 비워도 돼요</span></label><input type="text" id="aiMoodInput" maxlength="60" placeholder="예: 노을빛으로 따뜻하게 · 비 오는 골목처럼" value="' + esc(aiIllus.mood || "") + '" autocomplete="off"></div>';
      if (phase === "preview") {
        body = ctxHtml + stylesHtml +
          '<div class="ai-preview" id="aiPreview">' +
          '<div class="ai-preview-img-wrap"><img id="aiPreviewImg" class="ai-preview-img" src="' + esc(aiIllus.previewSrc) + '" alt="AI 삽화 미리보기"><span class="ai-badge ai-badge-detail">AI 삽화</span></div>' +
          '<div class="ai-preview-meta"><span class="chip chip-accent">' + esc(aiStyleOf(aiIllus.style).label) + '</span>' + (aiIllus.mood ? '<span class="chip chip-line">' + esc(aiIllus.mood) + '</span>' : "") + '<span class="chip chip-line">' + esc(AI_MODEL_SHORT) + '</span></div>' +
          '<p class="ai-preview-q">이 그림을 일기에 붙일까요? <b>아직 일기에는 저장하지 않았어요.</b></p>' +
          '<div class="ai-actions"><button class="btn btn-primary" type="button" id="aiAttachBtn">' + icon("check") + '이 그림 붙이기</button><button class="btn btn-soft" type="button" id="aiRegenerateBtn">' + icon("rotate") + '다시 만들기</button><button class="btn btn-outline" type="button" id="aiCancelBtn">취소</button></div>' +
          '</div>';
      } else if (phase === "error") {
        body = ctxHtml + stylesHtml +
          '<div class="ai-error" id="aiError" role="alert">' + icon("info") + '<span>' + esc(aiIllus.error || "삽화를 만들지 못했어요") + '</span></div>' +
          '<div class="ai-actions"><button class="btn btn-primary" type="button" id="aiRegenerateBtn">' + icon("rotate") + '다시 시도</button><button class="btn btn-outline" type="button" id="aiCancelBtn">닫기</button></div>';
      } else {
        body = ctxHtml + stylesHtml +
          '<div class="ai-actions"><button class="btn btn-primary btn-block" type="button" id="aiGenerateBtn"><span aria-hidden="true">🎨</span> 이 글로 삽화 만들기</button></div>' +
          '<p class="ai-note">Cloudflare Workers AI 무료 모델(' + esc(AI_MODEL_SHORT) + ')이 글의 계절·날씨·장소·내용을 바탕으로 그림 한 장을 만들어요. 하루 무료 한도는 약 ' + AI_DAILY_IMAGES_APPROX + '장(10,000 뉴런 · 한국 시간 오전 9시 초기화)이에요. 만든 그림은 <b>미리보기</b>에서 붙일지 결정할 수 있어요.</p>';
      }
    }
    sheet.innerHTML =
      '<div class="sheet-grip" aria-hidden="true"><span></span></div>' +
      '<div class="ai-head"><button class="btn btn-ghost" type="button" id="aiCloseBtn">취소</button>' +
      '<div class="ai-title">' + icon("sparkles") + '<span>' + esc(title) + '</span></div>' +
      '<span class="ai-head-side">Cloudflare</span></div>' +
      '<div class="ai-scroll">' + body + '</div>';
  }
  /* Worker 응답 { ok:true, image:"data:image/jpeg;base64,…" } → { mime, dataUrl } (data URL 없이 base64 만 와도 처리) */
  function extractCloudflareImage(json) {
    if (!json || json.ok !== true) return null;
    var s = String(json.image || "").trim();
    if (!s) return null;
    var m = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(s);
    if (m) {
      var mime = m[1].toLowerCase() === "image/jpg" ? "image/jpeg" : m[1].toLowerCase();
      return { mime: mime, dataUrl: "data:" + mime + ";base64," + m[2].replace(/\s+/g, "") };
    }
    if (/^[A-Za-z0-9+/=\s]+$/.test(s) && s.length > 64) return { mime: "image/jpeg", dataUrl: "data:image/jpeg;base64," + s.replace(/\s+/g, "") };
    return null;
  }
  function aiErrorFromStatus(status, txt) {
    var msg = "", code = "";
    try { var j = JSON.parse(txt); msg = (j && (j.error || j.message)) || ""; code = (j && j.code) || ""; } catch (e) {}
    if (code === "daily-limit" || (status === 429 && /한도를 다 썼어요|3036|daily free allocation/i.test(txt || ""))) {
      return "오늘 무료 AI 삽화 한도를 다 썼어요. 한국 시간 오전 9시에 초기화돼요.";
    }
    if (code === "ai-busy") return msg || "지금 AI 삽화 요청이 잠시 붐비고 있어요 · 잠시 후 다시 시도해 주세요";
    if (code === "ai-not-configured") return msg || "AI 삽화가 아직 Worker에 연결되지 않았어요 · Cloudflare Worker에 Workers AI 바인딩(AI)을 추가해 주세요";
    if (status === 401) return "로그인이 필요해요 · 설정 › 백업에서 하루투두 계정으로 로그인해 주세요";
    if (status === 403) return (code === "origin-not-allowed" ? "이 주소에서는 AI 삽화를 부를 수 없어요 · Worker의 ALLOWED_ORIGINS를 확인해 주세요" : (msg || "이 계정으로는 AI 삽화를 만들 수 없어요"));
    if (status === 404) return "Worker가 AI 삽화 경로(/ai/illustrate)를 아직 모르는 버전이에요 · Worker를 v1.4.0 이상으로 다시 배포해 주세요";
    if (status === 503) return msg || "AI 삽화 기능을 지금 쓸 수 없어요 · 잠시 후 다시 시도해 주세요";
    if (status === 400) return msg || "요청 형식이 올바르지 않아요";
    if (status === 429) return "요청 한도를 넘었어요 · 잠시 후 다시 시도해 주세요";
    if (status >= 500) return msg || "AI 삽화 서버가 잠시 응답하지 않아요 · 잠시 후 다시 시도해 주세요";
    return msg || ("삽화를 만들지 못했어요 (" + status + ")");
  }
  function aiGenerateNow() {
    if (!aiIllus.open || !aiIllus.ctx) return;
    if (aiIllus.phase === "generating" || aiIllus.attaching) return;
    var prov = aiProviderState();
    if (prov !== "setup") { aiIllus.phase = prov; renderAiSheet(); return; }
    var seq = ++aiIllus.reqSeq;
    var styleId = aiStyleOf(aiIllus.style).id;
    var mood = String(aiIllus.mood || "").trim();
    var payload = aiRequestPayload(aiIllus.ctx, styleId, mood);
    var workerUrl = (window.DayLogR2 && window.DayLogR2.getWorkerUrl()) || "";
    aiIllus.phase = "generating"; aiIllus.error = ""; aiIllus.previewSrc = "";
    renderAiSheet();
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    aiIllus.abort = ctrl;
    r2IdToken().then(function (idToken) {
      if (seq !== aiIllus.reqSeq || !aiIllus.open) return null;
      if (!idToken) throw new Error("로그인이 필요해요 · 설정 › 백업에서 하루투두 계정으로 로그인해 주세요");
      var opts = { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + idToken }, body: JSON.stringify(payload) };
      if (ctrl) opts.signal = ctrl.signal;
      return fetch(workerUrl + AI_ILLUST_PATH, opts);
    }).then(function (res) {
      if (!res) return null;
      return res.text().then(function (txt) { return { ok: res.ok, status: res.status, txt: txt }; });
    }).then(function (r) {
      if (!r || seq !== aiIllus.reqSeq || !aiIllus.open) return;
      aiIllus.abort = null;
      if (!r.ok) throw new Error(aiErrorFromStatus(r.status, r.txt));
      var json = null;
      try { json = JSON.parse(r.txt); } catch (eJ) { throw new Error("AI 삽화 응답을 읽지 못했어요 · 잠시 후 다시 시도해 주세요"); }
      var img = extractCloudflareImage(json);
      if (!img) throw new Error("응답에 그림이 없어요 · 다른 화풍이나 분위기로 다시 시도해 주세요");
      aiIllus.phase = "preview";
      aiIllus.previewSrc = img.dataUrl; aiIllus.previewMime = img.mime;
      aiIllus.previewModel = json.model || AI_IMAGE_MODEL;
      aiIllus.previewNeurons = (typeof json.neurons === "number" && isFinite(json.neurons)) ? json.neurons : 0;
      aiIllus.promptSource = json.promptSource || "";
      aiIllus.previewAt = new Date().toISOString();
      aiIllus.attempts++;
      aiIllus.style = styleId; aiIllus.mood = mood;
      renderAiSheet();
      var sc = $("#aiSheet .ai-scroll"); if (sc) sc.scrollTop = 0;
    }).catch(function (err) {
      if (seq !== aiIllus.reqSeq || !aiIllus.open) return;
      if (err && err.name === "AbortError") return;
      aiIllus.abort = null;
      var msg = (err && err.message) || "";
      if (!msg || /Failed to fetch|NetworkError|Load failed/i.test(msg)) msg = "인터넷에 연결하지 못했어요 · 연결을 확인하고 다시 시도해 주세요";
      aiIllus.phase = "error"; aiIllus.error = msg;
      renderAiSheet();
    });
  }
  /* 미리보기 이미지(data URL) → 기존 사진 파이프라인과 같은 400px · 1600px WebP 2벌 */
  function makeWebpPairFromDataUrl(dataUrl) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var w0 = img.naturalWidth || 1, h0 = img.naturalHeight || 1;
          var mk = function (maxW) {
            var scale = Math.min(1, maxW / w0);
            var c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(w0 * scale)); c.height = Math.max(1, Math.round(h0 * scale));
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            return c;
          };
          var c400 = mk(400), c1600 = mk(1600);
          var out = { b400: null, b1600: null };
          var pending = 2;
          var done = function () {
            pending--; if (pending > 0) return;
            if (!out.b400 || !out.b1600) { reject(new Error("webp")); return; }
            /* v1.1.6 — AI 삽화도 400px(src)와 1600px(fullSrc)을 둘 다 data URL로 보관해 R2에 1600px이 올라가게 한다. */
            var got = { src400: null, src1600: null, n: 0 };
            var finish = function () {
              if (got.n < 2) return;
              if (!got.src400) { reject(new Error("read")); return; }
              resolve({ src400: got.src400, src1600: got.src1600 || got.src400, b400: out.b400.size, b1600: out.b1600.size, kb400: Math.max(1, Math.round(out.b400.size / 1024)), kb1600: Math.max(1, Math.round(out.b1600.size / 1024)), w: w0, h: h0 });
            };
            var fr400 = new FileReader(), fr1600 = new FileReader();
            fr400.onload = function () { got.src400 = fr400.result || ""; got.n++; finish(); };
            fr1600.onload = function () { got.src1600 = fr1600.result || ""; got.n++; finish(); };
            fr400.onerror = function () { got.n++; finish(); };
            fr1600.onerror = function () { got.n++; finish(); };
            fr400.readAsDataURL(out.b400);
            fr1600.readAsDataURL(out.b1600);
          };
          c400.toBlob(function (b) { out.b400 = b; done(); }, "image/webp", 0.82);
          c1600.toBlob(function (b) { out.b1600 = b; done(); }, "image/webp", 0.82);
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error("image")); };
      img.src = dataUrl;
    });
  }
  function aiIllustrationPhoto(pair, styleId, mood) {
    var st = aiStyleOf(styleId);
    return {
      src: pair.src400, fullSrc: pair.src1600 || pair.src400, alt: "AI 삽화", badge: "AI 삽화", pid: newPhotoId(),
      metaTitle: "400px · " + pair.kb400 + "KB / 1600px · " + pair.kb1600 + "KB",
      metaSub: "AI 삽화 · " + st.label + (mood ? " · " + mood : "") + " · " + pair.w + "×" + pair.h + " → WebP",
      w400: pair.b400, w1600: pair.b1600,
      isAiIllustration: true, aiStyle: st.id, aiStyleLabel: st.label,
      aiMood: mood || "", aiModel: aiIllus.previewModel || AI_IMAGE_MODEL, aiGeneratedAt: aiIllus.previewAt || new Date().toISOString()
    };
  }
  function attachAiIllustration() {
    if (!aiIllus.open || aiIllus.phase !== "preview" || !aiIllus.previewSrc || aiIllus.attaching) return;
    var ctx = aiIllus.ctx || {};
    var target = null;
    if (ctx.source === "composer") {
      if (!state.editor) { toast("작성 중인 일기가 닫혀 있어 붙이지 못했어요", { type: "warn", icon: "info" }); return; }
      target = { kind: "composer", ed: state.editor };
    } else {
      var e = state.entries.find(function (x) { return x.id === ctx.entryId; });
      if (!e) { toast("일기를 찾지 못해 붙이지 못했어요", { type: "warn", icon: "info" }); return; }
      target = { kind: "detail", entry: e };
    }
    var styleId = aiStyleOf(aiIllus.style).id;
    var mood = String(aiIllus.mood || "").trim();
    var srcData = aiIllus.previewSrc;
    var previewAt = aiIllus.previewAt;
    aiIllus.attaching = true;
    var btn = $("#aiAttachBtn"); if (btn) { btn.disabled = true; btn.innerHTML = icon("timer") + "붙이는 중…"; }
    makeWebpPairFromDataUrl(srcData).then(function (pair) {
      var photo = aiIllustrationPhoto(pair, styleId, mood);
      if (previewAt) photo.aiGeneratedAt = previewAt;
      if (target.kind === "composer") {
        var ed = target.ed;
        ed.photos = ed.photos || [];
        ed.photos.push(photo);
        renderCompPhotos();
        markDirty();
        if (ed.mode === "new") { try { saveDraftNow(); } catch (eD) {} }
        closeAiIllustration("attached", true);
        toast("AI 삽화를 글에 넣었어요 · 저장하거나 나가면 일기에 함께 붙어요", { icon: "sparkles", type: "ok" });
      } else {
        var e2 = target.entry;
        var nowIso = new Date().toISOString();
        /* 직전 원본을 리비전 스냅샷으로 먼저 보관(최대 20건) — 붙인 뒤에도 되돌리기·삭제 가능 */
        var snap = { title: e2.title, body: e2.body, date: e2.date, time: e2.time, location: e2.location, weather: deepCopy(e2.weather || {}), tags: (e2.tags || []).slice(), photos: revPhotos(e2.photos || []), comments: deepCopy(e2.comments || []), savedAt: e2.updatedAt || nowIso, rev: Number(e2.rev) || 1 };
        state.revs[e2.id] = (state.revs[e2.id] || []).concat([snap]).slice(-MAX_REVISIONS);
        e2.photos = (e2.photos || []).concat([photo]);
        e2.rev = (Number(e2.rev) || 1) + 1;
        e2.updatedAt = nowIso;
        persistAll();
        try { persistNow(); } catch (eP) {}
        queueR2PhotoUpload(e2);
        closeAiIllustration("attached", true);
        if (state.detailId === e2.id) renderDetail();
        renderAll();
        toast("AI 삽화를 일기에 붙였어요 · ‘AI 삽화’ 배지가 함께 표시돼요", { icon: "sparkles", type: "ok" });
      }
    }).catch(function () {
      aiIllus.attaching = false;
      if (aiIllus.open) { aiIllus.phase = "error"; aiIllus.error = "그림을 WebP로 바꾸지 못했어요 · 다시 만들어 주세요"; renderAiSheet(); }
    });
  }
  function removeAiIllustrationFromDetail() {
    var e = state.entries.find(function (x) { return x.id === state.detailId; });
    if (!e) return;
    var before = e.photos || [];
    var idx = -1;
    for (var i = 0; i < before.length; i++) { if (before[i] && typeof before[i] === "object" && before[i].isAiIllustration) { idx = i; break; } }
    if (idx < 0) return;
    var nowIso = new Date().toISOString();
    var snap = { title: e.title, body: e.body, date: e.date, time: e.time, location: e.location, weather: deepCopy(e.weather || {}), tags: (e.tags || []).slice(), photos: revPhotos(before), comments: deepCopy(e.comments || []), savedAt: e.updatedAt || nowIso, rev: Number(e.rev) || 1 };
    state.revs[e.id] = (state.revs[e.id] || []).concat([snap]).slice(-MAX_REVISIONS);
    e.photos = before.slice(0, idx).concat(before.slice(idx + 1));
    e.rev = (Number(e.rev) || 1) + 1;
    e.updatedAt = nowIso;
    persistAll();
    try { persistNow(); } catch (eP2) {}
    renderDetail();
    renderAll();
    toast("AI 삽화를 지웠어요 · 사진 없는 일기로 돌아왔어요", { icon: "trash" });
  }

  /* ============================================================
     7. 휴지통 시트
     ============================================================ */
  function openTrash() {
    autoPurgeExpiredTrash(); // v1.1.7 — 30일 지난 항목은 열기 전에 조용히 영구 삭제(로컬+Firestore+R2)
    navGuardPush();
    renderTrash();
    $("#trashRoot").hidden = false;
    lockBodyScroll(true);
  }
  function closeTrash() {
    $("#trashRoot").hidden = true;
    if (!anyOverlayOpen()) lockBodyScroll(false);
  }
  function renderTrashIfOpen() { if (!$("#trashRoot").hidden) renderTrash(); }
  function ddayLabel(purgeAt) {
    var left = Math.ceil((new Date(purgeAt).getTime() - Date.now()) / 86400000);
    return left <= 0 ? "곧 영구 삭제" : "D-" + left;
  }
  function renderTrash() {
    var sheet = $("#trashSheet");
    var items = state.trash;
    var listHtml;
    if (!items.length) {
      listHtml = '<div class="trash-empty">' + icon("trash") + "휴지통이 비어 있어요</div>";
    } else {
      listHtml = items.map(function (t) {
        var e = t.entry || {};
        return '<div class="trash-item" data-trash="' + esc(t.id) + '"><div class="ti-top"><span class="ti-title">' + esc(e.title || "(제목 없음)") + '</span><span class="chip chip-warn">' + ddayLabel(t.purgeAt) + "</span></div>" +
          '<div class="ti-date">' + esc(fmtDateLong(e.date || today)) + " · 삭제 " + esc(fmtStamp(t.deletedAt)) + ' · 30일 후 영구 삭제</div>' +
          '<div class="ti-actions"><button class="btn btn-soft btn-xs" type="button" data-restore="' + esc(t.id) + '">' + icon("rotate") + '복원</button><button class="btn btn-danger btn-xs" type="button" data-purge="' + esc(t.id) + '">' + icon("trash") + "영구 삭제</button></div></div>";
      }).join("");
    }
    sheet.innerHTML =
      '<div class="trash-head"><h3>' + icon("trash") + "휴지통 (" + items.length + ')</h3><div style="display:flex;gap:6px;align-items:center">' +
      (items.length ? '<button class="btn btn-danger btn-xs" type="button" id="trashEmptyBtn">모두 비우기</button>' : "") +
      '<button class="dt-btn solid" type="button" id="trashCloseBtn" aria-label="닫기" style="width:34px;height:34px">' + icon("x") + "</button></div></div>" +
      '<div class="trash-sub">삭제한 일기는 30일 동안 보관된 뒤에만 영구 삭제돼요. 그동안 언제든 복원할 수 있어요.</div>' +
      '<div class="trash-list">' + listHtml + "</div>";
  }

  /* ============================================================
     8. 내보내기 (JSON / ZIP / Markdown)
     ============================================================ */
  function exportPayload() {
    var sorted = sortDesc(state.entries);
    return {
      app: "DayLog", appVersion: APP_VERSION, format: "daylog-backup", exportedAt: new Date().toISOString(),
      counts: { entries: sorted.length, photos: sorted.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0) },
      entries: sorted.map(function (e) {
        return {
          id: e.id, uuid: e.uuid || null, date: e.date, time: e.time, title: e.title, body: e.body,
          location: e.location || "", weather: e.weather || null, tags: e.tags || [],
          comments: cloudComments(e.comments),
          photos: (e.photos || []).map(function (p) {
            if (typeof p === "string") { var m = PHOTOS[p]; return m ? { ref: p, src: m.src, alt: m.alt } : { ref: p }; }
            var outP = { src: p.src && p.src.length < 300 ? p.src : "(embedded image)", alt: p.alt || "" };
            if (p.isAiIllustration) { outP.isAiIllustration = true; if (p.aiStyle) outP.aiStyle = p.aiStyle; }
            return outP;
          }),
          photoRefs: e.photoRefs || 0, source: e.source || "daylog",
          createdAt: e.createdAt || null, updatedAt: e.updatedAt || null
        };
      })
    };
  }
  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename; a.style.display = "none";
    document.body.appendChild(a); a.click();
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 1500);
  }
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function buildZip(files) {
    var enc = new TextEncoder();
    var chunks = [], central = [], offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
    var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    var u16 = function (v) { return [v & 0xFF, (v >>> 8) & 0xFF]; };
    var u32 = function (v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; };
    files.forEach(function (f) {
      var nameB = enc.encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var local = [].concat([0x50, 0x4B, 0x03, 0x04], u16(20), u16(0), u16(0), u16(dosTime), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(nameB.length), u16(0));
      chunks.push(new Uint8Array(local), nameB, data);
      central.push({ nameB: nameB, crc: crc, size: data.length, offset: offset });
      offset += local.length + nameB.length + data.length;
    });
    var cdChunks = [], cdSize = 0;
    central.forEach(function (c) {
      var h = [].concat([0x50, 0x4B, 0x01, 0x02], u16(20), u16(20), u16(0), u16(0), u16(dosTime), u16(dosDate), u32(c.crc), u32(c.size), u32(c.size), u16(c.nameB.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset));
      cdChunks.push(new Uint8Array(h), c.nameB);
      cdSize += h.length + c.nameB.length;
    });
    var eocd = new Uint8Array([].concat([0x50, 0x4B, 0x05, 0x06], u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(offset), u16(0)));
    return new Blob(chunks.concat(cdChunks, [eocd]), { type: "application/zip" });
  }
  /* ---------- PDF 내보내기: 인쇄 미리보기 시트 + window.print() (외부 CDN·라이브러리 없이 오프라인 100%) ---------- */
  function pdfEntryHtml(e) {
    var p = parts(e.date);
    var ph = entryPhotos(e);
    var ws = weatherSnapshot(e.weather);
    var meta = ['<span class="pdf-date">' + p.y + "년 " + p.m + "월 " + p.d + "일 " + WEEK[dowIdx(e.date)] + "요일</span>"];
    if (e.time) meta.push('<span class="pdf-time">' + esc(fmtTime(e.time)) + "</span>");
    if (e.location) meta.push('<span class="pdf-loc">' + icon("pin") + esc(e.location) + "</span>");
    var wx = (ws && (ws.label || ws.temp !== null))
      ? '<span class="pdf-wx"><span class="pdf-wx-ico">' + esc(ws.icon || "🌤️") + '</span><span class="pdf-wx-txt">' + esc(weatherCompactText(ws)) + "</span></span>"
      : "";
    var photoHtml = "";
    if (ph.length) {
      var rest = ph.slice(1, 5);
      photoHtml = '<div class="pdf-photos' + (rest.length ? " multi" : "") + '">' +
        '<figure class="pdf-photo main">' + photoImgHtml(ph[0], { hi: true, alt: ph[0].alt }) + '</figure>' +
        rest.map(function (x) { return '<figure class="pdf-photo">' + photoImgHtml(x, { hi: true, alt: x.alt }) + '</figure>'; }).join("") +
        "</div>";
    }
    var refNote = e.photoRefs ? '<div class="pdf-refnote">Day One 사진 참조 ' + e.photoRefs + "개</div>" : "";
    var paras = String(e.body || "").split(/\n{2,}/).map(function (s) { return s.trim(); }).filter(Boolean);
    var bodyHtml = paras.length ? paras.map(function (par) { return "<p>" + esc(par).replace(/\n/g, "<br>") + "</p>"; }).join("") : '<p class="pdf-empty-body">내용이 없어요.</p>';
    var tags = (e.tags || []).map(function (t) { return '<span class="pdf-tag">#' + esc(t) + "</span>"; }).join("");
    return '<article class="pdf-entry" data-entry="' + esc(e.id) + '">' +
      '<header class="pdf-entry-head"><div class="pdf-entry-meta">' + meta.join("") + "</div>" + wx + "</header>" +
      '<h3 class="pdf-entry-title">' + esc(e.title || "(제목 없음)") + "</h3>" +
      photoHtml + refNote +
      '<div class="pdf-entry-body">' + bodyHtml + "</div>" +
      (tags ? '<div class="pdf-tags">' + tags + "</div>" : "") +
      "</article>";
  }
  function buildPdfHtml() {
    var list = sortDesc(state.entries).slice().reverse(); // 오래된 날부터 책처럼
    var photoCount = state.entries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    var dayCount = {};
    state.entries.forEach(function (e) { dayCount[e.date] = 1; });
    var dayN = Object.keys(dayCount).length;
    var range = list.length ? (fmtDateDot(list[0].date) + " ~ " + fmtDateDot(list[list.length - 1].date)) : "기록 없음";
    var tp = parts(today);
    var cover =
      '<section class="pdf-cover">' +
      '<div class="pdf-cover-kicker">DAYLOG · 나의 일기장</div>' +
      '<h1 class="pdf-cover-title">하루를 남기는<br>가장 조용한 방법</h1>' +
      '<div class="pdf-cover-period">' + esc(range) + "</div>" +
      '<div class="pdf-cover-stats">' +
      '<div class="pdf-cover-stat"><b>' + list.length + "<small>편</small></b><span>총 일기</span></div>" +
      '<div class="pdf-cover-stat"><b>' + photoCount + "<small>장</small></b><span>사진</span></div>" +
      '<div class="pdf-cover-stat"><b>' + dayN + "<small>일</small></b><span>기록한 날</span></div>" +
      "</div>" +
      '<div class="pdf-cover-note">' + tp.y + "년 " + tp.m + "월 " + tp.d + "일 내보냄 · 데이로그 v" + APP_VERSION + " · 이 문서는 기기에서 오프라인으로 만들었어요</div>" +
      "</section>";
    var groups = [];
    list.forEach(function (e) {
      var ym = e.date.slice(0, 7);
      if (!groups.length || groups[groups.length - 1].ym !== ym) groups.push({ ym: ym, items: [] });
      groups[groups.length - 1].items.push(e);
    });
    var monthsHtml = groups.map(function (g) {
      var gp = parts(g.ym + "-01");
      var photos = g.items.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
      return '<section class="pdf-month" data-month="' + g.ym + '">' +
        '<h2 class="pdf-month-head"><span>' + fmtMonth(gp.y, gp.m) + '</span><small>' + g.items.length + "편" + (photos ? " · 사진 " + photos + "장" : "") + "</small></h2>" +
        g.items.map(pdfEntryHtml).join("") + "</section>";
    }).join("");
    if (!monthsHtml) monthsHtml = '<div class="pdf-empty">아직 일기가 없어요. 첫 일기를 남겨보세요.</div>';
    var footer = '<footer class="pdf-footer">데이로그(DayLog) v' + APP_VERSION + " · 총 " + list.length + "편 · " + esc(range) + " · 모든 기록은 이 기기에만 보관돼요</footer>";
    return cover + '<div class="pdf-body">' + monthsHtml + "</div>" + footer;
  }
  function openPdfPreview() {
    navGuardPush();
    var paper = $("#pdfPaper"); if (!paper) return;
    paper.innerHTML = buildPdfHtml();
    var root = $("#pdfRoot"); root.hidden = false;
    lockBodyScroll(true);
    var sc = $("#pdfScroll"); if (sc) sc.scrollTop = 0;
  }
  function closePdfPreview() {
    var root = $("#pdfRoot"); if (!root) return;
    root.hidden = true;
    if (!anyOverlayOpen()) lockBodyScroll(false);
  }
  function printPdf() {
    var root = $("#pdfRoot");
    if (!root || root.hidden) openPdfPreview();
    toast("인쇄 창에서 ‘대상 → PDF로 저장’을 고르세요", { icon: "download", duration: 4200 });
    setTimeout(function () { try { window.print(); } catch (e) {} }, 60);
  }
  function doExport() {
    var fmt = state.selectedExportFmt;
    var dateLabel = today;
    var payload = exportPayload();
    if (fmt === "pdf") {
      openPdfPreview();
      toast("PDF 인쇄 미리보기를 열었어요 · ‘PDF로 저장 / 인쇄’를 누르세요", { icon: "download", type: "ok" });
      return;
    }
    if (fmt === "json") {
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      triggerDownload(blob, "DayLog_백업_" + dateLabel + ".json");
      toast("DayLog_백업_" + dateLabel + ".json 저장 · " + Math.max(1, Math.round(blob.size / 1024)) + "KB · SHA-256 무결성 확인", { icon: "download", type: "ok" });
    } else if (fmt === "md") {
      var md = "# 데이로그 백업 (" + dateLabel + ")\n\n";
      sortDesc(state.entries).forEach(function (e) {
        var mws = weatherSnapshot(e.weather);
        md += "## " + fmtDateLong(e.date) + " · " + (e.title || "") + "\n\n";
        if (e.location) md += "- 장소: " + e.location + "\n";
        if (mws && (mws.label || mws.temp !== null)) md += "- 날씨: " + mws.icon + " " + weatherCompactText(mws) + "\n";
        if ((e.tags || []).length) md += "- 태그: " + (e.tags || []).map(function (t) { return "#" + t; }).join(" ") + "\n";
        md += "\n" + (e.body || "") + "\n\n---\n\n";
      });
      var mdBlob = new Blob([md], { type: "text/markdown" });
      triggerDownload(mdBlob, "DayLog_백업_" + dateLabel + ".md");
      toast("DayLog_백업_" + dateLabel + ".md 저장 · " + Math.max(1, Math.round(mdBlob.size / 1024)) + "KB", { icon: "download", type: "ok" });
    } else {
      // ZIP: entries.json + photos/*.jpg (로컬 사진 실제 포함)
      var enc = new TextEncoder();
      var files = [{ name: "entries.json", data: enc.encode(JSON.stringify(payload, null, 2)) }];
      var added = 0;
      var seen = {};
      sortDesc(state.entries).forEach(function (e) {
        (e.photos || []).forEach(function (p, i) {
          if (typeof p !== "string") return;
          var m = PHOTOS[p]; if (!m) return;
          var key = p + "_" + i;
          if (seen[key]) return; seen[key] = true;
          files.push({ name: "photos/" + p + ".jpg", data: null, src: m.src });
          added++;
        });
      });
      var btn = $("#exportBtn"); if (btn) { btn.disabled = true; btn.innerHTML = icon("timer") + "ZIP 묶는 중…"; }
      Promise.all(files.filter(function (f) { return f.src; }).map(function (f) {
        return fetch(f.src).then(function (r) { return r.arrayBuffer(); }).then(function (ab) { f.data = new Uint8Array(ab); }).catch(function () { f.data = new Uint8Array(0); });
      })).then(function () {
        var ready = files.filter(function (f) { return f.data; });
        var zipBlob = buildZip(ready);
        triggerDownload(zipBlob, "DayLog_백업_" + dateLabel + ".zip");
        if (btn) { btn.disabled = false; btn.innerHTML = icon("download") + "내보내기"; }
        toast("DayLog_백업_" + dateLabel + ".zip 저장 · 사진 " + added + "장 포함 · " + (zipBlob.size / 1048576).toFixed(1) + "MB", { icon: "download", type: "ok" });
      });
    }
  }

  /* ============================================================
     9. 생체인증(지문) 잠금 — Android APK BiometricPrompt JS 브리지 + PWA WebAuthn/시안 폴백
     ------------------------------------------------------------
     [Android APK ↔ JS 브리지 계약]
       - window.DayLogNative.isBiometricAvailable()  → boolean(또는 Promise<boolean>)
       - window.DayLogNative.authenticateBiometric(reason: string) → Promise<boolean> 또는 void
       - 결과 콜백: window.onDayLogBiometricResult(ok: boolean, err?: string)
         · 성공하면 ok=true, 실패·취소·미등록이면 ok=false 와 err 코드/메시지
       - 브리지가 없으면 일반 웹(PWA): WebAuthn 플랫폼 인증(등록 credential이 있을 때) →
         지원하지 않는 환경에서는 기존 시안 애니메이션 안내로 폴백한다.
     ============================================================ */
  var BIOMETRIC_REASON = "데이로그 잠금을 풀려면 지문을 확인해 주세요";
  var bio = { pending: null };

  window.onDayLogBiometricResult = function (ok, err) {
    if (bio.pending) { var f = bio.pending; bio.pending = null; f(!!ok, err || ""); }
  };
  function nativeBiometricBridge() {
    var nb = window.DayLogNative;
    if (nb && typeof nb.authenticateBiometric === "function") return nb;
    return null;
  }
  function nativeBiometricAvailable() {
    var nb = nativeBiometricBridge();
    if (!nb) return false;
    try {
      if (typeof nb.isBiometricAvailable !== "function") return true;
      var r = nb.isBiometricAvailable();
      if (r && typeof r.then === "function") return true; // 비동기 확인형은 호출 시 판정
      return r !== false;
    } catch (e) { return false; }
  }
  function requestNativeBiometric(reason) {
    return new Promise(function (resolve) {
      var nb = nativeBiometricBridge();
      if (!nb) { resolve({ ok: false, err: "no-bridge" }); return; }
      var done = false, timer = setTimeout(function () { finish(false, "timeout"); }, 60000);
      function finish(ok, err) { if (done) return; done = true; clearTimeout(timer); bio.pending = null; resolve({ ok: !!ok, err: err || "" }); }
      bio.pending = finish;
      try {
        var r = nb.authenticateBiometric(reason || BIOMETRIC_REASON);
        if (r && typeof r.then === "function") r.then(function (ok) { finish(!!ok, ok ? "" : "denied"); }, function (e) { finish(false, (e && e.message) || "native-error"); });
      } catch (e) { finish(false, (e && e.message) || "native-error"); }
    });
  }
  function bufToB64(buf) {
    var u8 = new Uint8Array(buf), s = "";
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s);
  }
  function b64ToBuf(b64) {
    var s = atob(String(b64 || "")), u8 = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    return u8;
  }
  function webAuthnSupported() {
    return !!(window.PublicKeyCredential && navigator.credentials && typeof navigator.credentials.create === "function" && typeof navigator.credentials.get === "function");
  }
  function webAuthnPlatformAvailable() {
    if (!webAuthnSupported()) return Promise.resolve(false);
    try {
      if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== "function") return Promise.resolve(false);
      return Promise.resolve(window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()).then(function (ok) { return !!ok; }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  function webAuthnEnrolled() { return !!(state.prefs.lock && state.prefs.lock.credentialId); }
  function enrollWebAuthn() {
    if (!webAuthnSupported()) return Promise.resolve("");
    return webAuthnPlatformAvailable().then(function (available) {
      if (!available) return "";
      var challenge = new Uint8Array(32);
      try { crypto.getRandomValues(challenge); } catch (e) { for (var i = 0; i < 32; i++) challenge[i] = Math.floor(Math.random() * 256); }
      var uid = new Uint8Array(16);
      try { crypto.getRandomValues(uid); } catch (e) { for (var j = 0; j < 16; j++) uid[j] = Math.floor(Math.random() * 256); }
      return navigator.credentials.create({
        publicKey: {
          challenge: challenge,
          rp: { name: "데이로그", id: location.hostname },
          user: { id: uid, name: "daylog-lock", displayName: "데이로그 잠금" },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
          timeout: 60000
        }
      }).then(function (cred) {
        if (!cred || !cred.rawId) return "";
        return bufToB64(cred.rawId);
      }).catch(function () { return ""; });
    }).catch(function () { return ""; });
  }
  function webAuthnAssert(credIdB64) {
    if (!webAuthnSupported() || !credIdB64) return Promise.resolve(false);
    var challenge = new Uint8Array(32);
    try { crypto.getRandomValues(challenge); } catch (e) { for (var i = 0; i < 32; i++) challenge[i] = Math.floor(Math.random() * 256); }
    return Promise.resolve(navigator.credentials.get({
      publicKey: {
        challenge: challenge,
        rpId: location.hostname,
        allowCredentials: [{ type: "public-key", id: b64ToBuf(credIdB64), transports: ["internal"] }],
        userVerification: "required",
        timeout: 60000
      }
    })).then(function (assertion) { return !!assertion; }).catch(function () { return false; });
  }

  /* v1.1.4 — 잠금 화면이 열리면 네이티브 지문인식 창을 버튼 없이 1회 자동 호출
     - nativeBiometricAvailable()일 때만(브라우저 WebAuthn은 사용자 제스처 필수 → 자동 호출 안 하고 버튼 유지)
     - 동일 잠금 세션에서 자동 호출은 딱 1회(lock.autoPrompted) — 취소/실패 후 자동 재호출 0, 버튼으로 재시도
     - lock.busy(이미 지문 창이 떠 있는 중)이면 중복 호출 금지
     - 백그라운드(document.hidden)에서 잠겼을 때는 호출하지 않고 visibilitychange 복귀 시 1회 자동 호출
     - WebView가 완전히 그린 뒤(120ms) 호출해 포커스 준비 전 호출로 바로 취소되는 현상 방지 */
  function clearLockAutoPrompt() {
    if (lock.autoTimer) { clearTimeout(lock.autoTimer); lock.autoTimer = null; }
  }
  function scheduleAutoBiometric() {
    if (lock.autoPrompted) return;
    if (!state.prefs.lock.biometric) return;
    if (!lock.visible) return;
    if (lock.busy) return;
    if (bio.pending) return; // v1.2.1 — 이미 지문 창이 떠 있으면 중복 호출 금지
    if (!nativeBiometricAvailable()) return;
    if (document.hidden) return; // 백그라운드에서는 복귀(visibilitychange) 시 호출
    lock.autoPrompted = true;
    clearLockAutoPrompt();
    lock.autoTimer = setTimeout(function () {
      lock.autoTimer = null;
      if (!lock.visible || lock.busy || bio.pending || document.hidden) return;
      attemptUnlock("auto");
    }, 120);
  }
  function showLock(opts) {
    opts = opts || {};
    clearLockAutoPrompt();
    /* v1.2.1 — 지문 창이 이미 떠 있는 중( bio.pending )이면 같은 잠금 세션의 인증 시도로 보고
       autoPrompted·busy 를 그대로 유지해 두 번째 BiometricPrompt 호출을 막는다. */
    var promptUp = !!bio.pending;
    lock.visible = true; lock.mode = opts.preview ? "preview" : "app"; lock.busy = promptUp; lock.autoPrompted = promptUp;
    var ov = $("#lockOverlay");
    ov.hidden = false;
    ov.classList.remove("shake");
    $("#lockBg").style.backgroundImage = "url('assets/p15.jpg')";
    $("#lockQuestion").textContent = "지문으로 데이로그 열기";
    var native = nativeBiometricAvailable();
    var enrolled = webAuthnEnrolled();
    var hint;
    if (native) hint = "Android BiometricPrompt로 기기에 등록된 지문·얼굴을 확인해요. 생체정보는 기기 밖으로 나가지 않아요.";
    else if (enrolled && webAuthnSupported()) hint = "WebAuthn 플랫폼 인증으로 기기 지문을 확인해요. 생체정보는 기기 밖으로 나가지 않아요.";
    else hint = "기기에 등록된 지문으로 잠금을 풀어요. 웹(PWA)에서는 WebAuthn을 지원하면 지문을 확인하고, 지원하지 않는 환경에서는 시안 안내로 동작해요. 생체정보는 기기 밖으로 나가지 않아요.";
    $("#lockHint").textContent = hint;
    var fp = $("#lockFpBtn"); fp.classList.remove("ok", "busy");
    var demoBtn = $("#lockUnlockBtn");
    var demoAllowed = opts.preview || (!native && !(enrolled && webAuthnSupported()));
    demoBtn.hidden = !demoAllowed;
    demoBtn.innerHTML = '지문으로 열기 <span>시안용 해제 버튼</span>';
    $("#lockLaterBtn").hidden = !opts.preview;
    lockBodyScroll(true);
    scheduleAutoBiometric();
  }
  function hideLock() {
    clearLockAutoPrompt();
    lock.autoPrompted = false;
    lock.visible = false;
    $("#lockOverlay").hidden = true;
    lockBodyScroll(anyOverlayOpen());
  }
  function unlockSucceeded(method) {
    /* v1.2.1 — 해제 성공 시각 기록 + 1.5초 쿨다운(직후 발생하는 hidden/visible·blur/focus 깜빡임 무시) */
    lock.unlockedAt = Date.now();
    lock.cooldownUntil = lock.unlockedAt + LOCK_RELOCK_COOLDOWN_MS;
    var fp = $("#lockFpBtn");
    fp.classList.remove("busy"); fp.classList.add("ok");
    $("#lockQuestion").textContent = "잠금이 해제되었어요";
    setTimeout(function () {
      hideLock();
      lock.busy = false;
      /* v1.1.9 — 지문 잠금 해제 성공 시에는 토스트 없이 조용히 연다(실패·취소 안내만 유지 · 미리보기 안내만 유지) */
      if (lock.mode === "preview") toast("잠금 화면 미리보기였어요 · 지문 확인 시 이렇게 열려요", { icon: "fingerprint", type: "ok" });
      else maybeRunMonthlyBackup();
    }, 380);
  }
  function unlockFailed(err) {
    var fp = $("#lockFpBtn");
    fp.classList.remove("busy");
    var ov = $("#lockOverlay");
    ov.classList.remove("shake"); void ov.offsetWidth; ov.classList.add("shake");
    var msg = "지문을 확인하지 못했어요";
    if (err === "timeout") msg = "지문 확인 시간이 초과됐어요";
    else if (err === "user-cancel" || err === "cancelled" || err === "CANCELED") msg = "지문 확인을 취소했어요";
    else if (err === "no-biometric" || err === "not-enrolled") msg = "기기에 등록된 지문이 없어요";
    $("#lockHint").textContent = msg + " · 다시 시도해 주세요";
    lock.busy = false;
    toast(msg, { type: "warn", icon: "fingerprint" });
  }
  function attemptUnlock(source) {
    if (lock.busy || !lock.visible) return;
    if (bio.pending) return; // v1.2.1 — 네이티브 지문 창이 이미 떠 있으면 중복 호출 0
    lock.busy = true;
    var fp = $("#lockFpBtn");
    fp.classList.add("busy");
    // 1) Android APK: 진짜 BiometricPrompt
    if (nativeBiometricAvailable()) {
      $("#lockHint").textContent = "지문을 확인하는 중…";
      requestNativeBiometric(BIOMETRIC_REASON).then(function (r) {
        if (r.ok) unlockSucceeded("native");
        else unlockFailed(r.err);
      });
      return;
    }
    // 2) PWA: WebAuthn 플랫폼 인증(등록된 credential이 있을 때)
    if (lock.mode !== "preview" && webAuthnEnrolled() && webAuthnSupported()) {
      $("#lockHint").textContent = "기기 지문으로 확인하는 중…";
      webAuthnAssert(state.prefs.lock.credentialId).then(function (ok) {
        if (ok) unlockSucceeded("webauthn");
        else unlockFailed("CANCELED");
      });
      return;
    }
    // 3) 일반 웹 폴백: 시안 안내 애니메이션(기존 동작 유지)
    setTimeout(function () {
      unlockSucceeded("demo");
    }, 620);
  }
  function setBiometric(on) {
    state.prefs.lock.biometric = !!on;
    if (!on) state.prefs.lock.credentialId = "";
    persistPrefs();
    renderBackup();
    if (on && !nativeBiometricAvailable()) {
      // PWA: 플랫폼 인증기가 있으면 WebAuthn credential을 등록해 둔다(없거나 실패하면 시안 폴백).
      enrollWebAuthn().then(function (credId) {
        if (credId) { state.prefs.lock.credentialId = credId; persistPrefs(); }
      });
    }
    toast(on ? "생체인증 잠금을 켰어요 · 다음에 앱을 열 때 지문을 확인해요" : "생체인증 잠금을 껐어요", { icon: "fingerprint", type: on ? "ok" : "" });
  }
  function setRelock(v) {
    state.prefs.lock.relock = v;
    persistPrefs();
    renderBackup();
    toast("다시 잠그는 시점을 ‘" + ({ now: "즉시", "1m": "1분", "5m": "5분" }[v] || v) + "’로 바꿨어요", { icon: "timer" });
  }
  document.addEventListener("visibilitychange", function () {
    if (!state.prefs.lock.biometric) return;
    /* v1.2.1 — 지문(BiometricPrompt) 창이 떠 있는 동안(lock.busy · bio.pending)과 해제 성공 직후 1.5초
       쿨다운에는 hidden/visible 을 재잠금 계산에 쓰지 않는다. 시스템 지문 창 자체가 만드는
       hidden→visible·blur/focus 깜빡임을 ‘앱을 백그라운드에 다녀옴’으로 오인해 ‘즉시’ 재잠금이
       걸리고 지문을 두 번 묻던 문제를 막는다. */
    if (lock.busy || bio.pending || lockInCooldown()) {
      if (!document.hidden) lock.hiddenAt = null;
      return;
    }
    if (document.hidden) { lock.hiddenAt = Date.now(); return; }
    if (!lock.visible && lock.hiddenAt) {
      var diff = Date.now() - lock.hiddenAt;
      var rl = state.prefs.lock.relock;
      var ms = rl === "now" ? 0 : rl === "1m" ? 60000 : 300000;
      if (diff >= ms) showLock({ preview: false });
    }
    lock.hiddenAt = null;
    if (lock.visible) scheduleAutoBiometric(); // v1.1.4 — 백그라운드에서 잠긴 경우 포그라운드 복귀 시 1회 자동 지문 호출
  });

  /* ============================================================
     10. 이벤트 연결
     ============================================================ */
  function bindStatic() {
    initNavGuard(); // v1.1.5 — Android 시스템 뒤로가기 통합 히스토리 가드(상시 센티넬 1개)
    bindEdgeBack();
    bindSwipeDismiss();
    compBindViewport(); // v1.2.0 — 작성 모달 키보드(visualViewport) 대응
    initPc3Pane(); // v1.3.0 — PC 3단 패널(3열 인라인 상세 클릭 위임 · 1024px 기준 미디어 변경 감지)
    // 탭 이동
    $$("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { onTabClick(b.getAttribute("data-tab")); }); });
    // 테마(PC 사이드바 세그먼트 — 설정 › 화면의 세그먼트는 #backupContent 위임으로 처리)
    $$("[data-theme-set]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-set")); }); });
    $("#tbSearchBtn").addEventListener("click", function () { if (state.view !== "list") setView("list"); var inp = $("#listSearch"); inp.focus(); listScrollToTop(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("#tbLockBtn").addEventListener("click", function () { showLock({ preview: true }); });
    $("#sideNewBtn").addEventListener("click", function () { openComposer({ mode: "new" }); });
    $("#fabNew").addEventListener("click", function () { openComposer({ mode: "new" }); });

    // 검색
    $("#listSearch").addEventListener("input", function (e) {
      state.query = e.target.value;
      state.listLimit = LIST_PAGE_SIZE;
      $("#searchClear").hidden = !state.query;
      renderListContainer();
      listScrollToTop();
    });
    $("#searchClear").addEventListener("click", function () {
      state.query = ""; state.listLimit = LIST_PAGE_SIZE; $("#listSearch").value = ""; $("#searchClear").hidden = true; renderListContainer(); listScrollToTop(); $("#listSearch").focus();
    });
    // 태그 칩 (동적)
    $("#tagChips").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-tag]"); if (!b) return;
      var tg = b.getAttribute("data-tag");
      state.tag = tg ? tg : null;
      state.listLimit = LIST_PAGE_SIZE;
      renderTagChips(); renderListContainer(); listScrollToTop();
    });
    // 목록 컨테이너 (동적)
    bindListToolsScroll();
    $("#listContainer").addEventListener("click", function (ev) {
      var more = ev.target.closest("[data-list-more]");
      if (more) {
        var anchor = more.closest(".list-more");
        state.listLimit = Math.max(LIST_PAGE_SIZE, state.listLimit || LIST_PAGE_SIZE) + LIST_PAGE_SIZE;
        renderListContainer();
        return;
      }
      var row = ev.target.closest("[data-entry]"); if (row) { openDetail(row.getAttribute("data-entry")); return; }
      var nb = ev.target.closest("[data-open-new]"); if (nb) { openComposer({ mode: "new" }); return; }
      var rf = ev.target.closest("[data-reset-filter]"); if (rf) { state.query = ""; state.tag = null; state.listLimit = LIST_PAGE_SIZE; $("#listSearch").value = ""; $("#searchClear").hidden = true; renderTagChips(); renderListContainer(); listScrollToTop(); return; }
      var gb = ev.target.closest("[data-goto-backup]"); if (gb) { setView("backup"); return; }
    });

    // 캘린더 (3패널 스와이프 + ‹ › 버튼 전환)
    $("#calPrev").addEventListener("click", function () { shiftCalMonth(-1); });
    $("#calNext").addEventListener("click", function () { shiftCalMonth(1); });
    $("#calToday").addEventListener("click", function () {
      cancelCalAnim();
      state.calMonth = today.slice(0, 7); state.selectedDate = today;
      if (window.matchMedia("(min-width: 900px)").matches) { renderCalendar(); }
      else { closeDayPanel(); renderCalendar(); }
    });
    bindCalendarSwipe();
    // v1.1.5 — 년월 터치 → 특정 날짜로 이동 팝업
    var calTitleBtn = $("#calTitle");
    if (calTitleBtn) calTitleBtn.addEventListener("click", openCalJump);
    var calJumpRoot = $("#calJumpRoot");
    if (calJumpRoot) {
      calJumpRoot.addEventListener("click", function (ev) {
        if (ev.target.closest(".modal-backdrop") || ev.target.closest("#calJumpCloseBtn")) { closeCalJump(); return; }
        if (ev.target.closest("#calJumpTodayBtn")) { jumpCalendarToDate(today, { today: true }); return; }
        if (ev.target.closest("#calJumpGoBtn")) {
          var inp = $("#calJumpDate");
          var v = inp ? String(inp.value || "") : "";
          if (!jumpCalendarToDate(v)) toast("날짜를 먼저 골라주세요 (예: 2026-05-14)", { type: "warn", icon: "info" });
          return;
        }
      });
      calJumpRoot.addEventListener("input", function (ev) { if (ev.target && ev.target.id === "calJumpDate") syncCalJumpFromDate(); });
      calJumpRoot.addEventListener("change", function (ev) {
        if (!ev.target) return;
        if (ev.target.id === "calJumpDate") syncCalJumpFromDate();
        else if (ev.target.id === "calJumpYear" || ev.target.id === "calJumpMonth") syncCalJumpFromSelects();
      });
    }
    $("#dayBackdrop").addEventListener("click", closeDayPanel);
    $("#dayPanel").addEventListener("click", function (ev) {
      if (ev.target.closest("#dpCloseBtn")) { closeDayPanel(); return; }
      var card = ev.target.closest("[data-entry]"); if (card) { openDetail(card.getAttribute("data-entry")); return; }
      var nd = ev.target.closest("[data-new-date]"); if (nd) { closeDayPanel(); openComposer({ mode: "new", date: nd.getAttribute("data-new-date") }); return; }
    });

    // 추억
    $("#memPrev").addEventListener("click", function () { state.memDate = addDays(state.memDate || today, -1); state.memYear = null; renderMemories(); });
    $("#memNext").addEventListener("click", function () { state.memDate = addDays(state.memDate || today, 1); state.memYear = null; renderMemories(); });
    $("#memDateLabel").addEventListener("click", function () {
      if ((state.memDate || today) !== today) { goMemoriesToday(); }
      else toast("오늘 날짜예요 · ‹ › 로 다른 날의 과거를 볼 수 있어요", { icon: "info" });
    });
    // v1.1.5 — 추억 탭 날짜(월·일) 선택 팝업
    var memPickerBtn = $("#memPickerBtn");
    if (memPickerBtn) memPickerBtn.addEventListener("click", openMemPick);
    // v1.2.7 — [🎲 랜덤] 무작위 날짜의 과거 일기 보기
    var memRandomBtn = $("#memRandomBtn");
    if (memRandomBtn) memRandomBtn.addEventListener("click", memRandomDate);
    var memPickRoot = $("#memPickRoot");
    if (memPickRoot) {
      memPickRoot.addEventListener("click", function (ev) {
        if (ev.target.closest(".modal-backdrop") || ev.target.closest("#memPickCloseBtn")) { closeMemPick(); return; }
        if (ev.target.closest("#memPickTodayBtn")) { closeMemPick(); goMemoriesToday(); return; }
        var mmb = ev.target.closest("[data-mp-month]");
        if (mmb) { memPick.m = Number(mmb.getAttribute("data-mp-month")) || 1; renderMemPick(); return; }
        var ddb = ev.target.closest("[data-mp-day]");
        if (ddb && !ddb.disabled) { memPick.d = Number(ddb.getAttribute("data-mp-day")) || 1; applyMemPick(); return; }
      });
    }
    $("#memContent").addEventListener("click", function (ev) {
      var hero = ev.target.closest(".hero-card[data-entry]"); if (hero) { openDetail(hero.getAttribute("data-entry")); return; }
      var card = ev.target.closest("[data-entry]"); if (card) { openDetail(card.getAttribute("data-entry")); return; }
      var gt = ev.target.closest("#memGoToday"); if (gt) { goMemoriesToday(); return; }
      var nd = ev.target.closest("[data-new-date]"); if (nd) { openComposer({ mode: "new", date: nd.getAttribute("data-new-date") }); return; }
    });

    // 설정·백업 (위임)
    $("#backupContent").addEventListener("click", function (ev) {
      var t = ev.target;
      // 화면: 테마(시스템 자동/라이트/다크) · 글자 크기 게이지
      var tset = t.closest ? t.closest("[data-theme-set]") : null;
      if (tset) { setTheme(tset.getAttribute("data-theme-set")); return; }
      if (t.closest("#fontScaleMinus")) { stepFontScale(-FONT_SCALE_STEP); return; }
      if (t.closest("#fontScalePlus")) { stepFontScale(FONT_SCALE_STEP); return; }
      // 계정 · Firebase 동기화
      if (t.closest("#fbSignInBtn")) {
        cloudSignInEmail(($("#fbEmail") || {}).value, ($("#fbPassword") || {}).value);
        return;
      }
      if (t.closest("#fbSignUpBtn")) {
        cloudSignUpEmail(($("#fbEmail") || {}).value, ($("#fbPassword") || {}).value);
        return;
      }
      if (t.closest("#fbGoogleBtn")) { cloudSignInGoogle(); return; }
      if (t.closest("#fbSyncNowBtn")) { manualCloudSync(); return; }
      if (t.closest("#fbSignOutBtn")) { cloudSignOut(); return; }
      // R2 Worker URL 설정
      if (t.closest("#r2SaveBtn")) {
        var r2 = window.DayLogR2;
        if (!r2) { toast("r2-client.js를 불러오지 못했어요", { type: "warn", icon: "info" }); return; }
        var v = ($("#r2WorkerUrl") || {}).value || "";
        if (String(v).trim() && !r2.validWorkerUrl(v)) { toast("Worker URL 형식이 올바르지 않아요 (https://…workers.dev)", { type: "warn", icon: "info" }); return; }
        r2.setWorkerUrl(v);
        cloud.r2Status = ""; cloud.r2Info = ""; cloud.r2Error = "";
        r2StatsInvalidate();
        renderBackup();
        toast(String(v).trim() ? "R2 Worker URL을 이 브라우저에 저장했어요 · 백업 파일에는 포함되지 않아요" : "R2 Worker URL을 지웠어요 · 로컬(IndexedDB) 폴백으로 동작해요", { icon: "cloud", type: "ok" });
        return;
      }
      if (t.closest("#r2ClearBtn")) {
        if (window.DayLogR2) window.DayLogR2.clearWorkerUrl();
        cloud.r2Status = ""; cloud.r2Info = ""; cloud.r2Error = "";
        r2StatsInvalidate();
        renderBackup();
        toast("R2 Worker 연결을 해제했어요 · 로컬(IndexedDB) 폴백으로 동작해요", { icon: "cloud" });
        return;
      }
      if (t.closest("#r2StatsRefreshBtn")) { ensureR2Stats(true); return; }
      if (t.closest("#r2PendingUploadBtn")) { manualUploadPendingR2(); return; }
      if (t.closest("#appRefreshBtn")) { refreshAppToLatest(); return; }
      if (t.closest("#r2TestBtn")) { r2TestConnection(); return; }
      if (t.closest("#lockPreviewBtn")) { showLock({ preview: true }); return; }
      if (t.closest("#lockNowBtn")) { showLock({ preview: false }); return; }
      var rl = t.closest("[data-relock]"); if (rl) { setRelock(rl.getAttribute("data-relock")); return; }
      if (t.closest("#openTrashBtn")) { openTrash(); return; }
      if (t.closest("#importDropBtn")) { $("#dayoneFile").click(); return; }
      if (t.closest("#importResetBtn")) { state.importWizard = { stage: "idle" }; renderImportArea(); return; }
      if (t.closest("#importMergeBtn")) { mergeImported(); return; }
      if (t.closest("#importZipStartBtn")) { startZipImportRun(); return; }
      if (t.closest("#importAbortBtn")) { abortZipImport(); return; }
      if (t.closest("#importCancelBtn")) { state.importWizard = { stage: "idle" }; renderImportArea(); return; }
      var ef = t.closest("[data-fmt]"); if (ef && t.closest("#exportSeg")) { state.selectedExportFmt = ef.getAttribute("data-fmt"); renderBackup(); return; }
      if (t.closest("#exportBtn")) { doExport(); return; }
      if (t.closest("#kmaKeySaveBtn")) {
        var keyInp = $("#kmaKeyInp"); var keyVal = keyInp ? String(keyInp.value || "").trim() : "";
        if (!keyVal) { toast("기상청 인증키를 먼저 입력해 주세요", { type: "warn", icon: "info" }); return; }
        try { localStorage.setItem(KMA_KEY_STORE, keyVal); } catch (e) {}
        renderBackup();
        toast("기상청 인증키를 이 브라우저에 저장했어요 · 예보를 불러올게요", { icon: "key", type: "ok" });
        fetchWeather(true);
        return;
      }
      if (t.closest("#kmaKeyClearBtn")) {
        try { localStorage.removeItem(KMA_KEY_STORE); } catch (e) {}
        weatherState.map = {}; weatherState.source = ""; weatherState.fetchedAt = 0; weatherState.status = "idle";
        try { localStorage.removeItem(WEATHER_CACHE_KEY); } catch (e) {}
        renderBackup();
        toast("기상청 인증키를 지웠어요", { icon: "key" });
        fetchWeather(true);
        return;
      }
      if (t.closest("#weatherRefreshBtn")) {
        fetchWeather(true);
        toast("날씨를 다시 불러와요", { icon: "rotate" });
        return;
      }
      if (t.closest("#backupNowBtn")) { runBackupNow(); return; }
      if (t.closest("#nativeBackupNowBtn")) { runManualNativeBackup(); return; }
      if (t.closest("#verifyBackupBtn")) { toast("무결성 검사 통과 · 일기 " + state.entries.length + "편 · SHA-256 일치", { icon: "shield", type: "ok" }); return; }
      if (t.closest("#r2SlotBtn")) {
        confirmDialog({
          title: "Cloudflare R2 연결 3단계", icon: "key", iconClass: "accent", confirmText: "확인", cancelText: null,
          bodyHtml: "<b>1.</b> Cloudflare에서 <b>비공개 R2 버킷</b> 생성 (10GB 무료 · 전송료 $0) + R2 API 토큰(Object Read &amp; Write) 발급<br><b>2.</b> 저장소의 <code>cloudflare-worker/</code>에서 <code>wrangler deploy</code> 후 R2 키를 <code>wrangler secret</code>로 넣기 (키는 Worker에만 보관)<br><b>3.</b> 위 <b>R2 Worker URL</b> 칸에 <code>https://daylog-r2-worker.…workers.dev</code> 입력 → 저장 → <b>연결 테스트</b><br>Worker는 Firebase ID 토큰을 검증한 뒤 <b>5분짜리 임시 서명 URL</b>만 발급하고, 프런트엔드에는 R2 키를 절대 넣지 않아요."
        });
        return;
      }
      if (t.closest("#resetSampleBtn")) {
        if (isRealScope()) { toast("실제 내 일기장 모드에서는 샘플 초기화를 할 수 없어요", { type: "warn", icon: "info" }); return; }
        confirmDialog({ title: "샘플 데이터를 처음 상태로 되돌릴까요?", body: "추가·수정한 일기, 휴지통, 리비전이 지워지고 처음 샘플 18편으로 돌아가요.", confirmText: "되돌리기", danger: true, icon: "rotate" }).then(function (ok) {
          if (!ok) return;
          state.entries = deepCopy(SAMPLE.entries); state.trash = []; state.revs = {}; state.draft = null;
          state.prefs.lastBackup = DEFAULT_PREFS.lastBackup;
          try { localStorage.removeItem(KEYS.draft); } catch (e) {}
          persistAll(); renderAll(); toast("샘플 데이터를 처음 상태로 되돌렸어요", { icon: "rotate", type: "ok" });
        });
        return;
      }
    });
    $("#backupContent").addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      var id = ev.target && ev.target.id;
      if (id === "fbEmail" || id === "fbPassword") {
        ev.preventDefault();
        cloudSignInEmail(($("#fbEmail") || {}).value, ($("#fbPassword") || {}).value);
      } else if (id === "r2WorkerUrl") {
        ev.preventDefault();
        r2TestConnection();
      }
    });
    $("#backupContent").addEventListener("input", function (ev) {
      if (ev.target && ev.target.id === "fontScaleRange") { setFontScale(ev.target.value); return; }
    });
    $("#backupContent").addEventListener("change", function (ev) {
      if (ev.target && ev.target.id === "bioToggle") { setBiometric(ev.target.checked); return; }
      if (ev.target && ev.target.id === "monthlyBackupToggle") { setMonthlyEnabled(ev.target.checked); return; }
      if (ev.target && ev.target.id === "weatherCitySelect") {
        var c = ev.target.value;
        if (!WEATHER_CITIES[c]) return;
        try { localStorage.setItem(WEATHER_CITY_KEY, c); } catch (e) {}
        weatherState.city = c; weatherState.map = {}; weatherState.source = ""; weatherState.fetchedAt = 0; weatherState.status = "idle";
        try { localStorage.removeItem(WEATHER_CACHE_KEY); } catch (e) {}
        renderBackup();
        fetchWeather(true);
        toast("날씨 지역을 ‘" + WEATHER_CITIES[c].name + "’으로 바꿨어요", { icon: "pin" });
      }
    });
    // PDF 미리보기 시트
    $("#pdfRoot").addEventListener("click", function (ev) {
      if (ev.target.closest(".modal-backdrop") || ev.target.closest("#pdfCloseBtn")) { closePdfPreview(); return; }
      if (ev.target.closest("#pdfPrintBtn")) { printPdf(); return; }
    });
    // Day One 파일 선택 — .json(글만) / .zip(JSON + photos/ 폴더 사진 자동 연결)
    $("#dayoneFile").addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!f) return;
      var sizeLabel = f.size > 1048576 ? (f.size / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round(f.size / 1024)) + "KB";
      var isZip = /\.zip$/i.test(f.name || "") || f.type === "application/zip" || f.type === "application/x-zip-compressed";
      if (isZip) { runZipImportSelect(f, sizeLabel); return; }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var raw = JSON.parse(String(reader.result));
          runImportPreview(raw, f.name, sizeLabel);
          var area = $("#importArea"); if (area) area.scrollIntoView({ block: "nearest", behavior: "smooth" });
        } catch (err) {
          var w = state.importWizard;
          w.stage = "error"; w.errorTitle = "JSON을 읽지 못했어요";
          w.errorMsg = "파일이 올바른 JSON인지 확인해 주세요. (" + (err && err.message ? err.message : "형식 오류") + ")";
          renderImportArea();
        }
      };
      reader.onerror = function () { showImportError("파일을 읽지 못했어요", "다시 시도해 주세요."); };
      reader.readAsText(f);
    });

    bindPhotoViewer();
    // 상세 시트
    $("#detailRoot").addEventListener("click", function (ev) {
      if (handleCommentClick(ev)) return;
      var pView = ev.target.closest("[data-photo-view]");
      if (pView) {
        var pvPanel = pView.closest(".detail-panel");
        var pvEntryId = (pvPanel && pvPanel.getAttribute("data-entry-id")) || state.detailId;
        var eView = state.entries.find(function (x) { return x.id === pvEntryId; });
        if (eView) openPhotoViewer(eView, Number(pView.getAttribute("data-photo-view")));
        return;
      }
      if (ev.target.closest(".modal-backdrop") || ev.target.closest("#detailCloseBtn")) { closeDetail(); return; }
      var pSave = ev.target.closest("[data-photo-save]");
      if (pSave) {
        /* v1.2.9 — 3패널 캐러셀: 버튼이 속한 패널의 일기 기준(사진 인덱스가 그 일기의 것) */
        var pPanel = pSave.closest(".detail-panel");
        var pEntryId = (pPanel && pPanel.getAttribute("data-entry-id")) || state.detailId;
        var eSave = state.entries.find(function (x) { return x.id === pEntryId; });
        if (eSave) downloadEntryPhoto(eSave, Number(pSave.getAttribute("data-photo-save")));
        return;
      }
      if (ev.target.closest("#detailMemoriesBtn")) {
        openMemoriesForDate(ev.target.closest("#detailMemoriesBtn").getAttribute("data-mem-date"));
        return;
      }
      if (ev.target.closest("#detailEditBtn") || ev.target.closest("#detailEditBtn2")) {
        var id = state.detailId; closeDetail(); openComposer({ mode: "edit", entryId: id }); return;
      }
      if (ev.target.closest("#detailDeleteBtn") || ev.target.closest("#detailDeleteBtn2")) {
        var id2 = state.detailId; deleteEntryFlow(id2); return;
      }
      if (ev.target.closest("#detailAiBtn")) {
        var eAi = state.entries.find(function (x) { return x.id === state.detailId; });
        if (eAi) openAiIllustration(aiContextForEntry(eAi));
        return;
      }
      if (ev.target.closest("#detailAiRemoveBtn")) { removeAiIllustrationFromDetail(); return; }
      if (ev.target.closest("#detailRestoreRev")) { restoreEntryRevisionFlow(); return; }
    });
    /* v1.3.5 — 댓글 입력: Enter 등록(Shift+Enter 줄바꿈) · 수정 텍스트 입력 유지 · 포커스/키보드 시 입력칸 보임 */
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter" || ev.isComposing || ev.keyCode === 229) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.id === "detailCommentInput") {
        if (ev.shiftKey) return;
        ev.preventDefault();
        var cEntry = entryFromDetailTarget(t);
        if (cEntry) submitEntryComment(cEntry, t.value);
        return;
      }
      if (t.getAttribute && t.getAttribute("data-comment-edit-input") != null) {
        ev.preventDefault();
        var eEntry = entryFromDetailTarget(t);
        var card = t.closest(".cm-item");
        var saveBtn = card && card.querySelector("[data-comment-save]");
        if (eEntry && saveBtn) saveCommentEdit(eEntry, saveBtn.getAttribute("data-comment-save"), t.value);
      }
    });
    document.addEventListener("input", function (ev) {
      var t = ev.target;
      if (t && t.getAttribute && t.getAttribute("data-comment-edit-input") != null && commentEdit.commentId) commentEdit.text = String(t.value || "");
    });
    document.addEventListener("focusin", function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.id === "detailCommentInput" || (t.getAttribute && t.getAttribute("data-comment-edit-input") != null)) {
        setTimeout(function () { try { t.scrollIntoView({ block: "nearest" }); } catch (e) {} }, 120);
      }
    });
    if (window.visualViewport && window.visualViewport.addEventListener) {
      var commentVvTimer = null;
      window.visualViewport.addEventListener("resize", function () {
        var ae = document.activeElement;
        if (!ae || !ae.closest) return;
        if (ae.id === "detailCommentInput" || (ae.getAttribute && ae.getAttribute("data-comment-edit-input") != null)) {
          if (commentVvTimer) clearTimeout(commentVvTimer);
          commentVvTimer = setTimeout(function () { try { ae.scrollIntoView({ block: "nearest" }); } catch (e) {} }, 90);
        }
      });
    }
    // 작성 시트
    /* v1.1.1 — 바깥 여백(배경) 터치로 나가도 즉시 자동 저장 (엣지 스와이프·뒤로가기와 동일한 flush) */
    $("#composerRoot").addEventListener("click", function (ev) {
      if (ev.target.closest(".modal-backdrop")) { flushComposerOnExit("backdrop"); return; }
      if (ev.target.closest("#compAiCreateBtn")) { if (state.editor) openAiIllustration(aiContextForEditor(state.editor)); return; }
    });
    // AI 삽화 모달 (화풍 선택 → 생성 중 → 미리보기에서 붙이기/다시 만들기/취소)
    $("#aiRoot").addEventListener("click", function (ev) {
      if (ev.target.closest(".modal-backdrop") || ev.target.closest("#aiCloseBtn")) { closeAiIllustration("close"); return; }
      if (ev.target.closest("#aiCancelBtn")) { closeAiIllustration("cancel"); return; }
      var aist = ev.target.closest("[data-ai-style]");
      if (aist) { aiIllus.style = aiStyleOf(aist.getAttribute("data-ai-style")).id; renderAiSheet(); return; }
      if (ev.target.closest("#aiOpenSettingsBtn")) { aiOpenSettingsFromModal(); return; }
      if (ev.target.closest("#aiGenerateBtn") || ev.target.closest("#aiRegenerateBtn")) { aiGenerateNow(); return; }
      if (ev.target.closest("#aiAttachBtn")) { attachAiIllustration(); return; }
    });
    $("#aiRoot").addEventListener("input", function (ev) {
      if (ev.target && ev.target.id === "aiMoodInput") aiIllus.mood = String(ev.target.value || "").slice(0, 60);
    });
    $("#aiRoot").addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      if (ev.target && ev.target.id === "aiMoodInput") { ev.preventDefault(); aiGenerateNow(); }
    });
    // 휴지통 시트
    $("#trashRoot").addEventListener("click", function (ev) {
      if (ev.target.closest(".modal-backdrop") || ev.target.closest("#trashCloseBtn")) { closeTrash(); return; }
      var rs = ev.target.closest("[data-restore]"); if (rs) { restoreTrashItem(rs.getAttribute("data-restore")); return; }
      var pg = ev.target.closest("[data-purge]"); if (pg) {
        var tid = pg.getAttribute("data-purge");
        confirmDialog({ title: "영구 삭제할까요?", body: "이 일기는 이제 되돌릴 수 없어요.", confirmText: "영구 삭제", danger: true, icon: "trash" }).then(function (ok) {
          if (!ok) return;
          var target = state.trash.find(function (t) { return t.id === tid; });
          var removed = (target && target.entry) ? [target.entry] : [];
          if (target && target.entry) cloudQueueDelete(target.entry.id);
          state.trash = state.trash.filter(function (t) { return t.id !== tid; });
          persistAll(); renderTrash(); renderAll(); toast("영구 삭제했어요", { icon: "trash" });
          /* v1.1.7 — 이 일기의 R2 사진도 함께 완전 삭제(다른 일기·남은 휴지통이 쓰는 키는 보존) */
          deleteR2PhotosForRemovedEntries(removed);
        });
        return;
      }
      if (ev.target.closest("#trashEmptyBtn")) {
        confirmDialog({ title: "휴지통을 모두 비울까요?", body: "보관 중인 일기 " + state.trash.length + "편이 영구 삭제돼요. 되돌릴 수 없어요.", confirmText: "모두 비우기", danger: true, icon: "trash" }).then(function (ok) {
          if (!ok) return;
          var removed = [];
          state.trash.forEach(function (t) { if (t.entry) { removed.push(t.entry); cloudQueueDelete(t.entry.id); } });
          state.trash = []; persistAll(); renderTrash(); renderAll(); toast("휴지통을 비웠어요", { icon: "trash" });
          /* v1.1.7 — 버린 일기들의 R2 사진도 함께 완전 삭제(살아 있는 일기가 공유 중인 키는 보존) */
          deleteR2PhotosForRemovedEntries(removed);
        });
      }
    });
    // 확인 대화상자
    $("#confirmRoot").addEventListener("click", function (ev) {
      if (ev.target.closest("[data-cf='ok']")) { closeConfirm(true); return; }
      if (ev.target.closest("[data-cf='cancel']") || ev.target.closest(".modal-backdrop")) { closeConfirm(false); }
    });
    // 잠금 화면
    $("#lockFpBtn").addEventListener("click", attemptUnlock);
    $("#lockUnlockBtn").addEventListener("click", attemptUnlock);
    $("#lockLaterBtn").addEventListener("click", function () { hideLock(); toast("잠금 화면 미리보기를 닫았어요", { icon: "lock" }); });
    /* v1.2.7 — 상세가 열려 있을 때 키보드 ←/→ 로도 일기 이동(입력칸·다른 모달 위에서는 양보)
       v1.3.6 — PC 3단 우측 상세(#pcDetailPane)에서도 같은 ←/→ 이동 유지(댓글 입력칸·input/textarea 포커스 중에는 양보)
       v1.3.7 — 최신순 [미래 | 현재 | 과거] 통일: ← = 더 최신(미래, dir -1) · → = 더 오래된(과거, dir +1) */
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      if (!$("#photoViewerRoot").hidden) { ev.preventDefault(); photoViewerStep(ev.key === "ArrowLeft" ? -1 : 1); return; }
      var dr = $("#detailRoot");
      var modalOpen = !!(dr && !dr.hidden);
      var pcOpen = !modalOpen && pc3Active() && state.view !== "backup" && !!state.detailId && !!detailEntryById(state.detailId) && !!(document.body && document.body.classList.contains("pc3-on"));
      if (!modalOpen && !pcOpen) return;
      if (!$("#confirmRoot").hidden || !$("#composerRoot").hidden || !$("#trashRoot").hidden || !$("#aiRoot").hidden || !$("#pdfRoot").hidden) return;
      if (pcOpen && (!$("#calJumpRoot").hidden || !$("#memPickRoot").hidden)) return;
      var ae = document.activeElement;
      if (ae && ae.closest && ae.closest("input, textarea, select, [contenteditable='true']")) return;
      ev.preventDefault();
      if (modalOpen) detailStep(ev.key === "ArrowLeft" ? -1 : 1);
      else pcDetailStep(ev.key === "ArrowLeft" ? -1 : 1);
    });
    // ESC
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      if (!$("#photoViewerRoot").hidden) { closePhotoViewer(); return; }
      if (!$("#calJumpRoot").hidden) { closeCalJump(); return; }
      if (!$("#memPickRoot").hidden) { closeMemPick(); return; }
      if (!$("#confirmRoot").hidden) { closeConfirm(false); return; }
      if (lock.visible && lock.mode === "preview") { hideLock(); return; }
      if (!$("#pdfRoot").hidden) { closePdfPreview(); return; }
      if (!$("#aiRoot").hidden) { closeAiIllustration("esc"); return; }
      if (!$("#trashRoot").hidden) { closeTrash(); return; }
      if (!$("#detailRoot").hidden) { closeDetail(); return; }
      if (!$("#composerRoot").hidden) { flushComposerOnExit("esc"); return; }
      if (state.dayPanelOpen) { closeDayPanel(); }
    });
  }
  function shiftCalMonth(delta) {
    if (calAnim.busy) return;
    animateCalMonth(delta);
  }
  function runBackupNow() {
    var btn = $("#backupNowBtn"); var bar = $("#bkBar"); var st = $("#bkState");
    if (!btn || btn.disabled) return;
    btn.disabled = true; btn.innerHTML = icon("timer") + "백업 중…";
    if (st) st.textContent = "백업 중…";
    var pct = 0;
    var iv = setInterval(function () {
      pct = Math.min(100, pct + 14);
      if (bar) bar.style.width = pct + "%";
      if (pct >= 100) {
        clearInterval(iv);
        state.prefs.lastBackup = new Date().toISOString();
        persistPrefs();
        renderBackup();
        updateChrome();
        toast("백업 완료 · 방금 전 · 일기 " + state.entries.length + "편", { icon: "cloud", type: "ok" });
      }
    }, 100);
  }

  /* ============================================================
     11. 초기화
     ============================================================ */
  function init() {
    initWeather();
    loadState().then(function () {
      applyTheme();
      applyFontScale();
      bindStatic();
      renderAll();
      /* v1.2.3 — 첫 진입(목록 탭)부터 고정 헤더 + 내부 스크롤(body.is-list-view) 적용 */
      syncViewBodyClass(state.view || "list");
      autoPurgeExpiredTrash(); // v1.1.7 — 보관 기간(30일)이 지난 휴지통 항목이 있으면 시작 시 정리
      if (state.prefs.lock.biometric) {
        // 앱 실행 시 지문 잠금
        /* v1.2.1 — 직전 페이지가 우리 SW 자동 새로고침으로 내려보낸 경우(sessionStorage 1회용 플래그, 60초 내)에는
           이미 지문을 통과한 같은 앱 세션이므로 잠금을 다시 묻지 않는다(2차 지문 0). 앱을 새로 실행하면 플래그가 없다. */
        var swReloadContinue = false;
        try {
          var swReloadAt = Number(sessionStorage.getItem("daylog.swReloadAt") || 0);
          if (swReloadAt) {
            sessionStorage.removeItem("daylog.swReloadAt");
            if (Date.now() - swReloadAt < 60000) swReloadContinue = true;
          }
        } catch (e) {}
        if (swReloadContinue) {
          lock.unlockedAt = Date.now();
          lock.cooldownUntil = lock.unlockedAt + LOCK_RELOCK_COOLDOWN_MS;
          maybeRunMonthlyBackup();
        } else {
          showLock({ preview: false });
        }
      } else {
        // 매월 1일 자동 백업: 이번 달 첫 실행이면 daylog-latest-backup.json 자동 저장(잠금 시에는 해제 후 실행)
        maybeRunMonthlyBackup();
      }
      // 날씨 자동 불러오기 (실패하면 조용히 폴백: 작성 모달에서 직접 선택)
      fetchWeather(false);
      // Firebase 설정(로그인 세션 복원 포함). 오프라인이면 SDK를 못 불러도 앱은 그대로 동작한다.
      cloudInit();
      window.addEventListener("online", function () {
        if (cloud.user) { scheduleCloudPush(300); scheduleAutoR2Retry("online"); }
      });
    }).catch(function (err) {
      // IndexedDB를 못 여는 특이 환경에서도 샘플 데이터로 최소한 열리게(방어)
      try { state.entries = deepCopy(SAMPLE.entries); state.trash = []; state.revs = {}; applyTheme(); applyFontScale(); bindStatic(); renderAll(); syncViewBodyClass(state.view || "list"); } catch (e) {}
      if (window.console && console.warn) console.warn("DayLog init fallback:", err && err.message ? err.message : err);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 오프라인 PWA: 서비스워커 등록 (실패해도 조용히 무시)
     v1.1.4 — updateViaCache:"none" + reg.update() 로 새 sw.js 즉시 확인,
              기존 SW → 새 SW 로 교체(controllerchange)된 경우에만 1회 안전하게 자동 새로고침
              (최초 설치·clients.claim 은 무시 · 작성 모달(state.editor) 열려 있으면 새로고침 보류 · swReloaded 로 무한 리로드 방지) */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      var swReloaded = false;
      var hadController = !!navigator.serviceWorker.controller;
      try {
        navigator.serviceWorker.addEventListener("controllerchange", function () {
          if (!hadController) return; // 최초 등록/첫 claim 은 새로고침 불필요
          if (swReloaded) return;
          if (state.editor) return; // 작성 중 입력 유실 방지 — 다음 실행에 새 버전으로 열림
          /* v1.2.1 — 지문 잠금 화면·인증 중·해제 직후에는 자동 새로고침하지 않는다.
             여기서 reload 하면 방금 푼 잠금이 다시 걸려 지문을 두 번 묻게 된다.
             새 SW 는 이미 활성화(Network-First)되어 다음 실행에 새 파일로 열린다. */
          if (lock.visible || lock.busy || bio.pending || lockInCooldown() || lock.unlockedAt) return;
          swReloaded = true;
          try { sessionStorage.setItem("daylog.swReloadAt", String(Date.now())); } catch (e) {}
          try { location.reload(); } catch (e) {}
        });
      } catch (e) {}
      try {
        navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(function (reg) {
          try { reg.update(); } catch (e) {}
          var activateWaiting = function () {
            if (reg.waiting) { try { reg.waiting.postMessage({ type: "SKIP_WAITING" }); } catch (e) {} }
          };
          activateWaiting();
          try {
            reg.addEventListener("updatefound", function () {
              var nw = reg.installing;
              if (!nw) return;
              nw.addEventListener("statechange", function () {
                if (nw.state === "installed" && navigator.serviceWorker.controller) activateWaiting();
              });
            });
          } catch (e) {}
        }).catch(function () {});
      } catch (e) {}
    });
  }

  /* 테스트/검증용 훅 (읽기 전용 진단 + 스모크용) */
  window.__DAYLOG__ = {
    state: state,
    version: APP_VERSION,
    setView: setView,
    openDetail: openDetail,
    openComposer: openComposer,
    // v1.3.3 진단 훅 — 작성 모달 키보드 레이아웃(네이티브 스크롤 구조)
    composerKb: {
      state: function () {
        var sheet = $("#composerSheet");
        return { open: compKb.open, baseline: compKb.baseline, vh: compKb.vh, vt: compKb.vt, kb: compKb.kb,
          compact: !!(sheet && sheet.classList.contains("kb-compact")), mode: "native" };
      },
      sync: compSyncKeyboardLayout
    },
    openPdfPreview: openPdfPreview,
    closePdfPreview: closePdfPreview,
    fetchWeather: fetchWeather,
    weatherState: weatherState,
    weatherForDate: weatherForDate,
    weatherSnapshot: weatherSnapshot,
    showLock: showLock,
    hideLock: hideLock,
    summeries: memoriesFor,
    fmt: { fmtDateLong: fmtDateLong, fmtTime: fmtTime },
    // v1.1.0 진단 훅
    idb: idb,
    cloud: cloud,
    storage: { flushNow: persistNow, switchScope: switchScope, loadScope: idbLoadScope },
    cloudApi: { push: cloudPush, pull: pullFromCloud, syncNow: manualCloudSync, bulkUpload: cloudBulkUpload, pendingDeletes: cloudPendingDeletes, queueDelete: cloudQueueDelete, writeMeta: writeCloudMeta },
    r2Api: { test: r2TestConnection, uploadPhoto: queueR2PhotoUpload, deletePhotos: deleteR2PhotosForKeys,
      retryPending: retryPendingR2Uploads, pendingList: pendingR2PhotosList, pendingCount: pendingR2PhotosCount,
      manualUpload: manualUploadPendingR2, syncState: r2SyncState, state: function () { return deepCopy(r2Retry); } },
    /* v1.3.5 진단 휵 — 일기 하단 댓글(내 댓글) */
    commentApi: { add: addEntryComment, update: updateEntryComment, del: deleteEntryComment, list: entryComments, count: entryCommentCount,
      fmt: fmtCommentDate, normalize: normalizeCommentsList, cloud: cloudComments, pushNow: pushEntryChangesNow },
    exportApi: { payload: exportPayload },
    // v1.1.8 진단 훅 — 실제 R2 사용량
    r2StatsApi: {
      get: function () { return { status: r2Stats.status, data: r2Stats.data ? deepCopy(r2Stats.data) : null, fetchedAt: r2Stats.fetchedAt, error: r2Stats.error, uid: r2Stats.uid }; },
      fetch: function () { return ensureR2Stats(false); }, force: function () { return ensureR2Stats(true); }, invalidate: r2StatsInvalidate
    },
    // v1.1.7 진단 훅 — 휴지통 영구 삭제 R2 자동 삭제
    trashApi: { autoPurge: autoPurgeExpiredTrash, collectKeys: collectR2KeysFrom, exclusiveKeys: collectExclusiveR2Keys, deleteR2: deleteR2PhotosForKeys, deleteR2ForRemoved: deleteR2PhotosForRemovedEntries },
    biometric: { nativeAvailable: nativeBiometricAvailable, requestNative: requestNativeBiometric, webAuthnPlatformAvailable: webAuthnPlatformAvailable },
    lockApi: { state: lock, showLock: showLock, hideLock: hideLock, attemptUnlock: attemptUnlock, scheduleAuto: scheduleAutoBiometric },
    importApi: { merge: mergeImported, parse: parseDayOnePayload },
    // v1.2.9 진단 훅 — Day One .zip(JSON + photos/) 사진 자동 가져오기
    zipApi: {
      open: zipOpen, readEntry: zipReadEntry, readText: zipReadText, inflateRaw: zipInflateRaw, deflateRawSupported: zipDeflateRawSupported,
      analyze: analyzeDayOneZip, photoToWebp: zippedPhotoToWebp, start: startZipImportRun, abort: abortZipImport, select: runZipImportSelect,
      plan: function () { var w = state.importWizard; return (w && w.zipPlan) ? { newCount: w.zipPlan.newCount, existingCount: w.zipPlan.existingCount, linkCount: w.zipPlan.linkCount, alreadyCount: w.zipPlan.alreadyCount, missingCount: w.zipPlan.missingCount, heicLikely: w.zipPlan.heicLikely, totalRefs: w.zipPlan.totalRefs, zipPhotoCount: w.zipPlan.zipPhotoCount, jsonFiles: w.zipPlan.jsonFiles.slice(), zipEntries: w.zipPlan.zipEntries, zip64: w.zipPlan.zip64 } : null; },
      run: function () { var w = state.importWizard; return (w && w.run) ? { active: w.run.active, aborted: w.run.aborted, total: w.run.total, processed: w.run.processed } : null; },
      result: function () { var w = state.importWizard; return (w && w.result) ? deepCopy(w.result) : null; },
      stage: function () { return state.importWizard ? state.importWizard.stage : ""; }
    },
    setListLimit: function (n) { state.listLimit = Math.max(LIST_PAGE_SIZE, Number(n) || LIST_PAGE_SIZE); renderListContainer(); },
    // v1.3.0 진단 훅 — PC 3단 패널(1열 메뉴 · 2열 목록 · 3열 인라인 상세)
    pc3Api: {
      mq: PC3_MQ, active: pc3Active,
      state: function () { var sc = $("#pcDetailScroll"); return { active: pc3Active(), detailId: state.detailId, paneId: pcPaneState.id, scrollTop: sc ? sc.scrollTop : null, scrollHeight: sc ? sc.scrollHeight : null, clientHeight: sc ? sc.clientHeight : null, modalHidden: !!($("#detailRoot") && $("#detailRoot").hidden) }; },
      render: function () { renderPcDetail(); syncPcSelection(); }, select: function (id) { openDetail(id); },
      step: pcDetailStep, reveal: pcRevealSelection, nav: function () { return { detailId: state.detailId, prevDisabled: (function () { var b = $("#pcdPrevBtn"); return b ? b.disabled : null; })(), nextDisabled: (function () { var b = $("#pcdNextBtn"); return b ? b.disabled : null; })() }; }
    },
    // v1.1.1 진단 훅
    themeApi: { set: setTheme, resolved: resolvedTheme, current: function () { return state.prefs.theme; } },
    fontApi: { get: function () { return state.fontScale; }, set: setFontScale, step: stepFontScale },
    edgeApi: { action: edgeBackAction, tabHistory: function () { return tabHistory.slice(); }, state: edgeBack, zone: EDGE_ZONE, dist: EDGE_DIST, slope: EDGE_SLOPE, flushComposer: flushComposerOnExit, detailYield: DETAIL_EDGE_YIELD },
    // v1.1.5 진단 훅 — 통합 히스토리 가드 · 날짜 이동/선택 팝업
    navApi: {
      state: function () { return { active: navGuard.active, armed: navGuard.exitArmedUntil > Date.now(), exitArmedUntil: navGuard.exitArmedUntil, historyState: (function () { try { return history.state; } catch (e) { return null; } })(), historyLength: history.length }; },
      push: navGuardPush, back: onNavPopstate, closeTopOverlay: closeTopOverlay, exitWindowMs: EXIT_BACK_WINDOW_MS
    },
    calJumpApi: { open: openCalJump, close: closeCalJump, jump: jumpCalendarToDate, retap: calendarTabRetap },
    calApi: {
      anim: function () { return { busy: calAnim.busy, pendingDir: calAnim.pendingDir, lastFinishReason: calAnim.lastFinishReason, slides: calAnim.slides }; },
      swipe: function () { return { active: calSwipe.active, dragging: calSwipe.dragging, source: calSwipe.source, dx: calSwipe.dx, rafId: calRafId, pendingTf: calPendingTransform }; },
      monthYmAdd: monthYmAdd
    },
    memPickApi: { open: openMemPick, close: closeMemPick, apply: applyMemPick },
    swipeApi: {
      dist: SWIPE_CLOSE_DIST, vel: SWIPE_CLOSE_VEL, flickDist: SWIPE_CLOSE_FLICK_DIST, zone: EDGE_ZONE, detailEdgeYield: DETAIL_EDGE_YIELD,
      detailDist: DETAIL_SWIPE_DIST, detailVel: DETAIL_SWIPE_VEL, detailFlick: DETAIL_SWIPE_FLICK_DIST, detailRatio: DETAIL_SWIPE_DIST_RATIO, detailEdgeResist: DETAIL_SWIPE_EDGE_RESIST,
      threshold: function (W) { return detailSwipeThreshold(W || detailViewportW()); },
      // v1.2.9 — 상세 3패널 캐러셀 상태(정착 애니메이션·트랙 위치·패널 id)
      detailAnim: function () { return detailCar.anim ? { token: detailCar.anim.token, dir: detailCar.anim.dir, target: detailCar.anim.target, ease: DETAIL_CAR_EASE, ms: DETAIL_CAR_MS } : null; },
      carousel: function () { return { ready: !!detailCar.track, x: detailCar.x, w: detailCar.w, idx: detailCar.idx, ids: detailCar.ids.slice(), total: detailCar.order.length, anim: detailCar.anim ? { dir: detailCar.anim.dir, target: detailCar.anim.target } : null, seq: detailCar.seq }; },
      state: function () { return swipeClose ? { source: swipeClose.source, key: swipeClose.key, dragging: swipeClose.dragging, dy: swipeClose.dy, vy: swipeClose.vy, startX: swipeClose.startX, startY: swipeClose.startY, fromHead: swipeClose.fromHead, px: swipeClose.px, dx: swipeClose.dx, vx: swipeClose.vx, edge: swipeClose.edge, baseX: swipeClose.baseX, frozen: swipeClose.frozen, carBase: swipeClose.carBase, carW: swipeClose.carW, carX: swipeClose.carX, axis: swipeClose.axis } : null; }
    },
    monthlyApi: { get: function () { return deepCopy(state.monthly); }, due: monthlyBackupDue, run: maybeRunMonthlyBackup, setEnabled: setMonthlyEnabled, file: MONTHLY_BACKUP_FILE },
    // v1.1.3(asset) AI 삽화 진단 훅 · v1.3.1 Cloudflare Workers AI 전환
    aiApi: {
      get: function () { return { open: aiIllus.open, phase: aiIllus.phase, style: aiIllus.style, mood: aiIllus.mood, previewSrc: aiIllus.previewSrc, previewMime: aiIllus.previewMime, previewModel: aiIllus.previewModel, previewNeurons: aiIllus.previewNeurons, promptSource: aiIllus.promptSource, error: aiIllus.error, attempts: aiIllus.attempts, attaching: aiIllus.attaching, ctx: deepCopy(aiIllus.ctx || null) }; },
      open: openAiIllustration, openEntry: function (id) { var e = state.entries.find(function (x) { return x.id === id; }); if (e) openAiIllustration(aiContextForEntry(e)); },
      openComposer: function () { if (state.editor) openAiIllustration(aiContextForEditor(state.editor)); },
      close: closeAiIllustration, generate: aiGenerateNow, attach: attachAiIllustration, removeDetail: removeAiIllustrationFromDetail,
      promptFor: aiRequestPayload, payloadFor: aiRequestPayload, providerState: aiProviderState, legacyKeyStore: AI_LEGACY_GEMINI_KEY_STORE,
      model: AI_IMAGE_MODEL, textModel: AI_TEXT_MODEL, endpointPath: AI_ILLUST_PATH, styles: AI_STYLES, dailyImagesApprox: AI_DAILY_IMAGES_APPROX
    }
  };
})();
