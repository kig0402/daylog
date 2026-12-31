/* ============================================================
   데이로그(DayLog) v1.0.1 디자인 초안 — app.js
   - 4탭(목록/캘린더/추억/설정·백업) · 작성/상세/휴지통 · 라이트/다크
   - v1.0.1: 기상청(KMA) 날씨 연동·일기별 스냅샷 · 3패널 캘린더 스와이프 · 전체 일기 PDF 내보내기
   - Cloudflare R2 저장 슬롯(10GB 무료) · 생체인증(지문) 잠금 · Day One JSON 이사 마법사
   - 시안: 실제 Firebase/R2 연결 없음. 모든 데이터는 브라우저 localStorage에만 저장.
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
    draft: "daylog.draft.v1"
  };
  var DEFAULT_PREFS = {
    theme: "light",
    autoBackup: true,
    lastBackup: "2026-12-31T23:12:00+09:00",
    lock: { biometric: false, relock: "1m" },
    exportFmt: "json"
  };
  var APP_VERSION = "1.0.1";
  var R2_FREE_GB = 10;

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
      label = parsed2.label || text;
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
    if (weatherState.source === "kma" && cnt) return "기상청 단기·중기예보 수신 중 · " + cityName;
    if (hasK && weatherState.status === "error") return "기상청 키 저장됨 · 지금은 불러오지 못해 직접 선택칩으로 보정해요";
    if (hasK && cnt) return "기상청 키 저장됨 · Open-Meteo 데이터 표시 중";
    if (hasK) return "기상청 키 저장됨 · 아직 불러오기 전";
    if (cnt) return "Open-Meteo 대체 예보 표시 중 · 기상청 인증키를 넣으면 기상청 예보로 바뀌어요";
    if (weatherState.status === "error") return "오프라인 · 날씨를 불러오지 못해 직접 선택칩으로 보정해요";
    return "기상청 인증키 없음 · Open-Meteo 대체 사용";
  }

  /* ---------- 상태 ---------- */
  var state = {
    view: "list",
    entries: [],
    trash: [],
    revs: {},
    prefs: deepCopy(DEFAULT_PREFS),
    query: "",
    tag: null,
    calMonth: null,          // 'YYYY-MM'
    selectedDate: null,
    dayPanelOpen: false,
    memDate: null,
    memYear: null,
    detailId: null,
    editor: null,
    draft: null,
    importWizard: { stage: "idle" },
    selectedExportFmt: "json"
  };
  var today = todayStr();
  var lock = { visible: false, mode: "app", busy: false, hiddenAt: null };

  /* ---------- 저장/불러오기 ---------- */
  function readJSON(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function loadState() {
    var e = readJSON(KEYS.entries, null);
    state.entries = Array.isArray(e) ? e : deepCopy(SAMPLE.entries);
    var t = readJSON(KEYS.trash, null);
    state.trash = Array.isArray(t) ? t : [];
    var r = readJSON(KEYS.revs, null);
    state.revs = r && typeof r === "object" ? r : {};
    var p = readJSON(KEYS.prefs, null);
    state.prefs = Object.assign(deepCopy(DEFAULT_PREFS), p || {});
    state.prefs.lock = Object.assign({ biometric: false, relock: "1m" }, state.prefs.lock || {});
    state.draft = readJSON(KEYS.draft, null);
    today = todayStr();
    state.memDate = today;
    state.calMonth = today.slice(0, 7);
    state.selectedDate = today;
  }
  function persistAll() {
    writeJSON(KEYS.entries, state.entries);
    writeJSON(KEYS.trash, state.trash);
    writeJSON(KEYS.revs, state.revs);
    writeJSON(KEYS.prefs, state.prefs);
  }
  function persistPrefs() { writeJSON(KEYS.prefs, state.prefs); }

  /* ---------- 사진 ---------- */
  function resolvePhoto(p) {
    if (typeof p === "string") {
      var m = PHOTOS[p];
      return m ? { src: m.src, alt: m.alt || "사진" } : null;
    }
    if (p && p.src) return { src: p.src, alt: p.alt || "사진" };
    return null;
  }
  function entryPhotos(e) { return (e.photos || []).map(resolvePhoto).filter(Boolean); }
  function entryPhotoCount(e) { return entryPhotos(e).length + (e.photoRefs || 0); }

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

  /* ---------- 테마 ---------- */
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function resolvedTheme() {
    if (state.prefs.theme === "auto") return mq && mq.matches ? "dark" : "light";
    return state.prefs.theme === "dark" ? "dark" : "light";
  }
  function applyTheme() {
    var th = resolvedTheme();
    document.documentElement.dataset.theme = th;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", th === "dark" ? "#0F1115" : "#F6F7F9");
    var tbIcon = $("#tbThemeBtn use");
    if (tbIcon) tbIcon.setAttribute("href", th === "dark" ? "#i-sun" : "#i-moon");
    $$("[data-theme-set]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-theme-set") === state.prefs.theme);
    });
  }
  function setTheme(v) { state.prefs.theme = v; persistPrefs(); applyTheme(); }
  function toggleQuickTheme() { setTheme(resolvedTheme() === "dark" ? "light" : "dark"); }
  if (mq) {
    var onMQ = function () { if (state.prefs.theme === "auto") applyTheme(); };
    if (mq.addEventListener) mq.addEventListener("change", onMQ); else if (mq.addListener) mq.addListener(onMQ);
  }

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
  function anyOverlayOpen() { return !$("#detailRoot").hidden || !$("#composerRoot").hidden || !$("#trashRoot").hidden || !$("#confirmRoot").hidden || !$("#pdfRoot").hidden; }
  function closeAllSheets() {
    $("#detailRoot").hidden = true; $("#composerRoot").hidden = true; $("#trashRoot").hidden = true; $("#pdfRoot").hidden = true;
    state.detailId = null;
    if (state.editor) stopAutosave();
    state.editor = null;
    lockBodyScroll(false);
  }

  /* ---------- 상단/하단 내비게이션 ---------- */
  function setView(name) {
    if (["list", "calendar", "memories", "backup"].indexOf(name) < 0) return;
    state.view = name;
    $$(".view").forEach(function (v) { v.classList.toggle("active", v.dataset.view === name); });
    $$("[data-tab]").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-tab") === name); });
    var fab = $("#fabNew"); if (fab) fab.classList.toggle("fab-off", name === "backup");
    renderView(name);
    window.scrollTo(0, 0);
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
  }
  function updateChrome() {
    var mem = memoriesFor(today);
    var badge = $("#sideMemBadge"); if (badge) { badge.textContent = String(mem.length); badge.hidden = mem.length === 0; }
    var sub = $("#sideStatusSub"); if (sub) sub.textContent = "마지막 백업 · " + fmtStamp(state.prefs.lastBackup);
  }

  /* ============================================================
     1. 목록 뷰
     ============================================================ */
  function renderList() {
    var mem = memoriesFor(today);
    renderBanner(mem);
    renderTagChips();
    renderListContainer();
  }
  function renderBanner(mem) {
    var el = $("#todayBanner");
    var p = parts(today);
    var photos = [];
    mem.forEach(function (y) { y.entries.forEach(function (e) { entryPhotos(e).forEach(function (ph) { photos.push(ph); }); }); });
    var oldest = mem.length ? mem[mem.length - 1].ago : 0;
    var years = mem.map(function (y) { return y.year; }).join(" · ");
    if (!mem.length) {
      el.innerHTML = '<span class="tb-badge">' + icon("memories") + '</span><span class="tb-text"><span class="tb-kicker"><i></i>과거의 오늘 · ' + p.m + "월 " + p.d + '일</span><span class="tb-title">오늘의 기록을 남겨보세요</span><span class="tb-sub">내년 오늘, 이 글이 추억이 돼요</span></span><span class="tb-chev">' + icon("chev-right") + "</span>";
      return;
    }
    var thumbs = photos.slice(0, 2).map(function (ph) { return '<img src="' + esc(ph.src) + '" alt="">'; }).join("");
    el.innerHTML =
      '<span class="tb-badge">' + icon("memories") + "</span>" +
      '<span class="tb-text">' +
      '<span class="tb-kicker"><i></i>과거의 오늘 · ' + p.m + "월 " + p.d + "일</span>" +
      '<span class="tb-title">' + oldest + "년 전 오늘의 기록</span>" +
      '<span class="tb-sub">사진 ' + photos.length + "장 · " + mem.length + "년의 기록</span>" +
      "</span>" +
      '<span class="tb-thumbs">' + thumbs + "</span>" +
      '<span class="tb-chev">' + icon("chev-right") + "</span>";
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
    var metaHtml = '<span class="meta-time">' + esc(fmtTime(e.time)) + "</span>";
    if (e.location) metaHtml += '<span class="dot"></span><span class="meta-loc">' + esc(e.location) + "</span>";
    if (ws && (ws.label || ws.temp !== null)) metaHtml += '<span class="dot"></span><span class="meta-wx" title="' + esc(weatherSourceLabel(ws.source)) + '">' + esc((ws.icon || "🌤️") + " " + weatherCompactText(ws)) + "</span>";
    var tagsHtml = (e.tags || []).slice(0, 2).map(function (t) { return '<span class="meta-tag">#' + esc(t) + "</span>"; }).join("");
    metaHtml += tagsHtml;
    var excerpt = String(e.body || "").replace(/\n+/g, " ").trim();
    var thumb = "";
    if (ph.length) {
      thumb = '<span class="entry-thumb"><img src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '" loading="lazy">' + (total > 1 ? '<span class="thumb-count">' + total + "</span>" : "") + "</span>";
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
    var list = filteredEntries();
    var headCount = $("#listHeadCount");
    if (headCount) headCount.textContent = "일기 " + state.entries.length + "편 · 사진 " + state.entries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0) + "장";
    if (!list.length) {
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
      return '<section class="month-group" data-month="' + g.ym + '">' +
        '<header class="month-head"><h2>' + fmtMonth(gp.y, gp.m) + '</h2><span class="m-count">' + g.items.length + "편" + (photos ? " · 사진 " + photos + "장" : "") + '</span><span class="m-line"></span></header>' +
        '<ul class="entry-list">' + g.items.map(entryRowHTML).join("") + "</ul></section>";
    }).join("");
    var endnote = '<div class="list-endnote">' + icon("lock") + "여기까지 " + list.length + "편 · 모든 기록은 이 기기에 안전하게 보관돼요</div>";
    var sideHtml = buildListSide();
    cont.innerHTML = '<div class="list-layout"><div class="list-main">' + groupsHtml + endnote + '</div><aside class="list-side">' + sideHtml + "</aside></div>";
  }
  function buildListSide() {
    var ym = today.slice(0, 7), mp = parts(today);
    var monthEntries = entriesForMonth(ym);
    var monthPhotos = monthEntries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    var latestPhotos = [];
    sortDesc(state.entries).forEach(function (e) { entryPhotos(e).forEach(function (ph) { if (latestPhotos.length < 4) latestPhotos.push(ph); }); });
    var totalPhotos = state.entries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    return (
      '<div class="card side-card"><h4>' + icon("calendar") + fmtMonth(mp.y, mp.m) + " 기록</h4>" +
      '<div class="sc-mini-stats"><div class="sc-mini"><b>' + monthEntries.length + '</b><span>일기</span></div><div class="sc-mini"><b>' + monthPhotos + '</b><span>사진</span></div><div class="sc-mini"><b>' + state.entries.length + '</b><span>전체 일기</span></div></div></div>' +
      '<div class="card side-card"><h4>' + icon("image") + "최근 사진</h4>" +
      (latestPhotos.length ? '<div class="side-photo-strip">' + latestPhotos.map(function (ph) { return '<img src="' + esc(ph.src) + '" alt="' + esc(ph.alt) + '">'; }).join("") + "</div>" : '<p>아직 사진이 없어요.</p>') +
      "</div>" +
      '<div class="card side-card"><h4>' + icon("shield") + "기록 지킴이</h4><p>마지막 백업 · " + esc(fmtStamp(state.prefs.lastBackup)) + "<br>일기 " + state.entries.length + "편 · 사진 " + totalPhotos + "장 · WebP 2벌 보관</p>" +
      '<button class="btn btn-soft btn-sm btn-block" type="button" data-goto-backup="1" style="margin-top:11px">백업 · 안전장치 보기</button></div>'
    );
  }

  /* ============================================================
     2. 캘린더 뷰
     ============================================================ */
  /* 3패널 스와이프 트랙: harutodo/styles.css .cal-pager·.cal-track·.cal-panel(300% · translate3d(-33.333333%,0,0)) 구조를 그대로 참고 */
  var CAL_ANIM_MS = 240;
  var calAnim = { busy: false, timer: null };
  var calSwipe = { active: false, dragging: false, pointerId: null, startX: 0, startY: 0, lastX: 0, lastT: 0, startT: 0, lastMoveT: 0, dx: 0, vx: 0, width: 0, axis: null, suppressClick: false };
  function monthYmAdd(ym, delta) {
    var p = parts(ym + "-01");
    var d = new Date(p.y, p.m - 1 + delta, 1);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1);
  }
  function buildMonthGridHtml(ym) {
    var p = parts(ym + "-01");
    var monthEntries = entriesForMonth(ym);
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
      var ws = null;
      for (var wi = 0; wi < list.length && !ws; wi++) { var cand = weatherSnapshot(list[wi].weather); if (cand && (cand.label || cand.temp !== null)) ws = cand; }
      var wxHtml = ws ? '<span class="cal-wx">' + esc((ws.icon || "🌤️") + (ws.temp !== null ? " " + ws.temp + "°" : "")) + '</span>' : "";
      var cls = "cal-cell";
      var inner = "";
      if (count > 0) {
        cls += " has-photo";
        if (ph.length) inner += '<img src="' + esc(ph[0].src) + '" alt="" loading="lazy">';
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
      if (wxHtml) { cls += " has-wx"; inner += wxHtml; }
      if (ds === today) cls += " is-today";
      if (ds === state.selectedDate) cls += " is-selected";
      var label = p.m + "월 " + d + "일 " + WEEK[dowIdx(ds)] + "요일" + (list.length ? ", 일기 " + list.length + "편" : ", 기록 없음") + (ws ? ", " + weatherCompactText(ws) : "");
      html += '<button class="' + cls + '" type="button" data-date="' + ds + '" aria-label="' + esc(label) + '">' + inner + "</button>";
    }
    return html;
  }
  function resetCalTrack() {
    var track = $("#calTrack"); if (!track) return;
    track.classList.remove("cal-animating", "cal-dragging");
    track.style.transition = "none";
    track.style.transform = "translate3d(-33.333333%,0,0)";
  }
  function cancelCalAnim() {
    if (calAnim.timer) { clearTimeout(calAnim.timer); calAnim.timer = null; }
    calAnim.busy = false;
  }
  function renderCalendar() {
    cancelCalAnim();
    var ym = state.calMonth || today.slice(0, 7);
    var p = parts(ym + "-01");
    var monthEntries = entriesForMonth(ym);
    var photoTotal = monthEntries.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    $("#calTitle").textContent = fmtMonth(p.y, p.m);
    $("#calSub").textContent = monthEntries.length ? "이 달 일기 " + monthEntries.length + "편 · 사진 " + photoTotal + "장" : "이 달에는 아직 기록이 없어요";
    $("#calWeekdays").innerHTML = WEEK.map(function (w) { return "<span>" + w + "</span>"; }).join("");
    var prevEl = $("#calGridPrev"), curEl = $("#calGrid"), nextEl = $("#calGridNext");
    if (prevEl && nextEl) {
      prevEl.innerHTML = buildMonthGridHtml(monthYmAdd(ym, -1));
      curEl.innerHTML = buildMonthGridHtml(ym);
      nextEl.innerHTML = buildMonthGridHtml(monthYmAdd(ym, 1));
    } else {
      curEl.innerHTML = buildMonthGridHtml(ym);
    }
    resetCalTrack();
    renderDayPanel();
  }
  /* 240ms ease 전환 후 조용히 재정렬 (dir: +1 다음 달 · -1 이전 달 · 0 제자리) */
  function animateCalMonth(dir) {
    var track = $("#calTrack");
    if (!track) {
      if (dir) setCalMonth(monthYmAdd(state.calMonth || today.slice(0, 7), dir));
      return;
    }
    if (calAnim.busy) return;
    if (!dir) {
      if (calSwipe.dragging) return;
      track.classList.remove("cal-dragging");
      track.style.transition = "transform " + CAL_ANIM_MS + "ms cubic-bezier(.22,.8,.24,1)";
      track.style.transform = "translate3d(-33.333333%,0,0)";
      calAnim.busy = true;
      calAnim.timer = setTimeout(function () {
        calAnim.timer = null; calAnim.busy = false;
        resetCalTrack();
      }, CAL_ANIM_MS + 10);
      return;
    }
    var pager = $("#calPager");
    var w = (pager && pager.clientWidth) || 360;
    cancelCalAnim();
    calAnim.busy = true;
    track.classList.add("cal-animating");
    track.style.transition = "transform " + CAL_ANIM_MS + "ms cubic-bezier(.22,.8,.24,1)";
    var target = dir > 0 ? -2 * w : 0;
    track.style.transform = "translate3d(" + target + "px,0,0)";
    calAnim.timer = setTimeout(function () {
      calAnim.timer = null; calAnim.busy = false;
      track.classList.remove("cal-animating");
      var base = state.calMonth || today.slice(0, 7);
      setCalMonth(monthYmAdd(base, dir));
    }, CAL_ANIM_MS + 10);
  }
  function bindCalendarSwipe() {
    var pager = $("#calPager"); if (!pager) return;
    var nowMs = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };
    pager.addEventListener("pointerdown", function (ev) {
      if (calAnim.busy || calSwipe.dragging || calSwipe.active) return;
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      var track = $("#calTrack"); if (!track) return;
      calSwipe.active = true; calSwipe.dragging = false; calSwipe.axis = null;
      calSwipe.pointerId = ev.pointerId;
      calSwipe.startX = ev.clientX; calSwipe.startY = ev.clientY; calSwipe.lastX = ev.clientX;
      calSwipe.startT = calSwipe.lastT = calSwipe.lastMoveT = nowMs();
      calSwipe.dx = 0; calSwipe.vx = 0;
      calSwipe.width = pager.clientWidth || 360;
    });
    pager.addEventListener("pointermove", function (ev) {
      if (!calSwipe.active || ev.pointerId !== calSwipe.pointerId) return;
      var dx = ev.clientX - calSwipe.startX, dy = ev.clientY - calSwipe.startY;
      if (!calSwipe.dragging) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (calSwipe.axis === null) {
          if (Math.abs(dx) > Math.abs(dy) + 1) calSwipe.axis = "x";
          else if (Math.abs(dy) > Math.abs(dx)) { calSwipe.axis = "y"; calSwipe.active = false; return; }
          else return;
        }
        if (calSwipe.axis !== "x") return;
        calSwipe.dragging = true;
        var t0 = $("#calTrack");
        if (t0) { t0.classList.add("cal-dragging"); t0.classList.remove("cal-animating"); t0.style.transition = "none"; }
        try { pager.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      if (!calSwipe.dragging) return;
      if (ev.cancelable) ev.preventDefault();
      var now = nowMs();
      var dt = now - calSwipe.lastT;
      if (dt > 0) { calSwipe.vx = (ev.clientX - calSwipe.lastX) / dt; calSwipe.lastX = ev.clientX; calSwipe.lastT = now; calSwipe.lastMoveT = now; }
      var clamped = dx;
      var lim = calSwipe.width * 0.98;
      if (clamped > lim) clamped = lim + (clamped - lim) * 0.22;
      if (clamped < -lim) clamped = -lim + (clamped + lim) * 0.22;
      calSwipe.dx = clamped;
      var track = $("#calTrack");
      if (track) track.style.transform = "translate3d(" + (-calSwipe.width + clamped).toFixed(2) + "px,0,0)";
    }, { passive: false });
    var endDrag = function (ev, cancelled) {
      if (!calSwipe.active) return;
      if (ev && ev.pointerId !== undefined && calSwipe.pointerId !== undefined && ev.pointerId !== calSwipe.pointerId) return;
      var wasDragging = calSwipe.dragging;
      var pid = calSwipe.pointerId;
      calSwipe.active = false; calSwipe.dragging = false; calSwipe.axis = null;
      try { if (pager.hasPointerCapture && pager.hasPointerCapture(pid)) pager.releasePointerCapture(pid); } catch (e) {}
      if (ev && ev.type === "pointercancel") cancelled = true;
      if (!wasDragging) return;
      var track = $("#calTrack"); if (track) track.classList.remove("cal-dragging");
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
      animateCalMonth(dir);
    };
    pager.addEventListener("pointerup", function (ev) { if (calSwipe.active) endDrag(ev, false); });
    pager.addEventListener("pointercancel", function (ev) { if (calSwipe.active) endDrag(ev, true); });
    window.addEventListener("pointerup", function (ev) { if (calSwipe.active) endDrag(ev, false); });
    window.addEventListener("pointercancel", function (ev) { if (calSwipe.active) endDrag(ev, true); });
    pager.addEventListener("click", function (ev) {
      if (calSwipe.suppressClick) { ev.preventDefault(); ev.stopPropagation(); return; }
      var cell = ev.target.closest(".cal-cell[data-date]"); if (!cell) return;
      var panel = cell.closest(".cal-panel");
      if (panel && !panel.classList.contains("cal-panel-cur")) return;
      openDayPanel(cell.getAttribute("data-date"));
    }, true);
  }
  function openDayPanel(ds) {
    state.selectedDate = ds;
    state.dayPanelOpen = true;
    renderCalendar();
    var panel = $("#dayPanel");
    panel.classList.add("open");
    panel.setAttribute("aria-hidden", "false");
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = false;
  }
  function closeDayPanel() {
    state.dayPanelOpen = false;
    var panel = $("#dayPanel");
    panel.classList.remove("open");
    panel.setAttribute("aria-hidden", "true");
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = true;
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
    var panel = $("#dayPanel"); panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true");
    var bd = $("#dayBackdrop"); if (bd) bd.hidden = true;
  }
  function renderDayPanel() {
    var ds = state.selectedDate || today;
    var p = parts(ds);
    var list = entriesForDate(ds);
    var photos = list.reduce(function (a, e) { return a + entryPhotoCount(e); }, 0);
    var sub = p.y + "년 · " + (list.length ? "일기 " + list.length + "편" + (photos ? " · 사진 " + photos + "장" : "") : "기록 없음");
    var html = '<div class="dp-head"><div><div class="dp-date">' + p.m + "월 " + p.d + "일 " + WEEK[dowIdx(ds)] + '요일</div><div class="dp-sub">' + sub + '</div></div><button class="dp-close" type="button" id="dpCloseBtn" aria-label="닫기">' + icon("x") + "</button></div>";
    if (list.length) {
      html += '<div class="dp-list">' + list.map(function (e) {
        var ph = entryPhotos(e);
        var thumb = ph.length ? '<img src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '">' : "";
        var ex = String(e.body || "").replace(/\n+/g, " ").trim();
        var dws = weatherSnapshot(e.weather);
        var dwx = (dws && (dws.label || dws.temp !== null)) ? '<span class="dp-wx">' + esc((dws.icon || "🌤️") + " " + weatherCompactText(dws)) + "</span>" : "";
        return '<button class="dp-card" type="button" data-entry="' + esc(e.id) + '">' + thumb +
          '<span class="dp-card-body"><span class="dp-card-title">' + esc(e.title || "(제목 없음)") + "</span>" +
          (ex ? '<span class="dp-card-excerpt">' + esc(ex) + "</span>" : "") +
          '<span class="dp-card-meta">' + esc(fmtTime(e.time)) + (e.location ? " · " + esc(e.location) : "") + dwx + "</span></span></button>";
      }).join("") + "</div>";
      html += '<button class="btn btn-soft btn-block dp-add" type="button" data-new-date="' + ds + '">' + icon("plus") + " 이 날 일기 쓰기</button>";
    } else {
      html += '<div class="dp-empty">' + icon("calendar") + "<p>이 날의 기록이 없어요. 지금 남겨볼까요?</p>" +
        '<button class="btn btn-primary btn-sm" type="button" data-new-date="' + ds + '">' + icon("plus") + " 이 날 일기 쓰기</button></div>";
    }
    $("#dayPanelInner").innerHTML = html;
  }

  /* ============================================================
     3. 추억(과거의 오늘) 뷰
     ============================================================ */
  function renderMemories() {
    var ds = state.memDate || today;
    var p = parts(ds);
    var mem = memoriesFor(ds);
    var isToday = ds === today;
    var sub = p.m + "월 " + p.d + "일 · " + (mem.length ? mem.length + "년의 기록" : "아직 기록이 없어요");
    if (isToday) sub += " · 오늘";
    $("#memSub").textContent = sub;
    var badge = $("#memYearsBadge");
    badge.innerHTML = icon("sparkles") + (mem.length ? mem.length + "년의 기록" : "0년의 기록");
    var label = $("#memDateLabel");
    label.innerHTML = p.m + "월 " + p.d + '일 <span class="date-today-chip' + (isToday ? "" : " ghost") + '">' + (isToday ? "오늘" : WEEK[dowIdx(ds)] + "요일") + "</span>";
    var cont = $("#memContent");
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
      var img = ph.length ? '<img class="hero-img" src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '">' : '<div class="hero-img" style="background:linear-gradient(150deg,#4CC0FF,#1D9BF0 55%,#2B6FCB)"></div>';
      var count = entryPhotoCount(e);
      var meta = [];
      if (e.location) meta.push('<span>' + icon("pin") + esc(e.location) + "</span>");
      var hws = weatherSnapshot(e.weather);
      if (hws && (hws.label || hws.temp !== null)) meta.push('<span class="hero-wx" title="' + esc(weatherSourceLabel(hws.source)) + '">' + esc((hws.icon || "🌤️") + " " + weatherCompactText(hws)) + "</span>");
      meta.push("<span>" + esc(fmtTime(e.time)) + "</span>");
      return '<button class="hero-card" type="button" data-hero-idx="' + i + '" data-entry="' + esc(e.id) + '" aria-label="' + m.year + "년 " + m.ago + '년 전 오늘 일기">' +
        img +
        '<span class="hero-top"><span class="hero-year"><span class="hy-num">' + m.year + '</span><span class="hy-ago">' + icon("memories") + m.ago + '년 전 오늘</span></span>' +
        (count ? '<span class="hero-photos-chip">' + icon("image") + "사진 " + count + "장</span>" : "") +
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
        var thumb = ph.length ? '<img src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '" loading="lazy">' : "";
        var ex = String(e.body || "").replace(/\n+/g, " ").trim();
        var tws = weatherSnapshot(e.weather);
        var twx = (tws && (tws.label || tws.temp !== null)) ? '<span class="tl-wx" title="' + esc(weatherSourceLabel(tws.source)) + '">' + esc((tws.icon || "🌤️") + " " + weatherCompactText(tws)) + "</span>" : "";
        return '<div class="tl-row"><div class="tl-year"><b>' + y + '</b><span>' + ago + "년 전 오늘</span>" + (found.entries.length > 1 ? "<span>· " + (idx + 1) + "/" + found.entries.length + "</span>" : "") + "</div>" +
          '<button class="tl-card" type="button" data-entry="' + esc(e.id) + '">' + thumb +
          '<span class="tl-card-body"><span class="tl-card-title">' + esc(e.title || "(제목 없음)") + "</span>" +
          (ex ? '<span class="tl-card-excerpt">' + esc(ex) + "</span>" : "") +
          '<span class="tl-card-meta">' + twx + esc(fmtTime(e.time)) + (e.location ? " · " + esc(e.location) : "") + "</span></span></button></div>";
      }).join("");
      tlHtml += cards;
    }
    /* 사진 릴 */
    var reel = [];
    mem.forEach(function (m) {
      m.entries.forEach(function (e) {
        var ph = entryPhotos(e);
        ph.forEach(function (x, i) {
          reel.push({ src: x.src, alt: x.alt, year: m.year, entryId: e.id, more: i === 0 && ph.length > 1 ? ph.length : 0 });
        });
      });
    });
    var reelHtml = reel.length
      ? '<div class="photo-grid">' + reel.map(function (r) {
          return '<button class="reel-item" type="button" data-entry="' + esc(r.entryId) + '" aria-label="' + r.year + "년 사진 " + esc(r.alt) + '"><img src="' + esc(r.src) + '" alt="' + esc(r.alt) + '" loading="lazy"><span class="reel-year">' + r.year + "</span>" + (r.more ? '<span class="reel-more">+' + (r.more - 1) + "</span>" : "") + "</button>";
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
  function renderBackup() {
    var cont = $("#backupContent");
    var u = usageStats();
    var lk = state.prefs.lock;
    var trashCount = state.trash.length;
    var revCount = Object.keys(state.revs).reduce(function (a, k) { return a + state.revs[k].length; }, 0);
    var usedTxt = u.totalMB < 1 ? (u.totalMB * 1024).toFixed(0) + "KB" : u.totalMB.toFixed(1) + "MB";
    var pctTxt = u.pct < 0.01 ? "< 0.01%" : u.pct.toFixed(2) + "%";
    var gaugeW = clamp(u.pct, 1.2, 100);

    /* ---- 생체인증 잠금 ---- */
    var lockCard =
      '<div class="section-title"><h2>잠금</h2><p>앱을 열 때 나만 볼 수 있게</p></div>' +
      '<div class="card bcard" id="lockCard">' +
      '<div class="lock-row"><div class="bcard-ic"><svg class="ic"><use href="#i-fingerprint"/></svg></div>' +
      '<div class="lr-text"><b>생체인증(지문) 잠금</b><span>앱을 열 때 지문·얼굴로 잠금을 풀어요. 생체정보는 기기 밖으로 나가지 않아요.</span></div>' +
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
      '<div class="lock-note"><svg class="ic"><use href="#i-info"/></svg><span>PWA에서는 <b>WebAuthn(플랫폼 인증)</b>, Android APK에서는 <b>BiometricPrompt</b>로 기기 지문을 확인해요. 시안에서는 ‘잠금 화면 미리보기’로 동작을 확인할 수 있어요. <em>(상태: ' + (lk.biometric ? "켜짐" : "꺼짐") + " · 재잠금 " + ({ now: "즉시", "1m": "1분", "5m": "5분" }[lk.relock] || "1분") + ")</em></span></div>" +
      "</div>";

    /* ---- 백업 상태 ---- */
    var backupCard =
      '<div class="section-title"><h2>백업 &amp; 이사</h2><p>기록을 안전하게 꺼내고 옮겨요</p></div>' +
      '<div class="card bcard" id="backupCard">' +
      '<div class="bcard-head"><div class="bcard-ic ok"><svg class="ic"><use href="#i-shield"/></svg></div>' +
      '<div class="bcard-titles"><h3>백업 상태 <span class="chip chip-ok">' + icon("check") + (state.prefs.autoBackup ? "자동 백업 켜짐" : "자동 백업 꺼짐") + "</span></h3>" +
      "<p>마지막 백업 · <b>" + esc(fmtStamp(state.prefs.lastBackup)) + "</b></p></div></div>" +
      '<div class="bcard-body">' +
      '<div class="bk-stats">' +
      '<div class="bk-stat"><div class="bs-val">' + u.entries + "<small>편</small></div><div class=\"bs-lab\">일기</div></div>" +
      '<div class="bk-stat"><div class="bs-val">' + u.photos + "<small>장</small></div><div class=\"bs-lab\">사진 (WebP 2벌)</div></div>" +
      '<div class="bk-stat"><div class="bs-val">' + u.zipMB.toFixed(1) + "<small>MB</small></div><div class=\"bs-lab\">ZIP 예상 크기</div></div>" +
      "</div>" +
      '<div class="bk-bar"><i id="bkBar" style="width:100%"></i></div>' +
      '<div class="bk-foot"><span>매일 밤 3시 · Wi-Fi에서만 · 원본은 그대로 보관</span><span id="bkState">최신 상태</span></div>' +
      '<div class="bk-actions"><button class="btn btn-primary btn-sm" type="button" id="backupNowBtn"><svg class="ic"><use href="#i-cloud"/></svg>지금 백업</button>' +
      '<button class="btn btn-outline btn-sm" type="button" id="verifyBackupBtn"><svg class="ic"><use href="#i-check"/></svg>무결성 검사</button></div>' +
      "</div></div>";

    /* ---- Day One 이사 마법사 ---- */
    var importCard =
      '<div class="card bcard" id="importCard">' +
      '<div class="bcard-head"><div class="bcard-ic warn"><svg class="ic"><use href="#i-upload"/></svg></div>' +
      '<div class="bcard-titles"><h3>Day One 이사 마법사 <span class="chip chip-accent">.json 실제 인식</span></h3>' +
      "<p>Day One JSON 백업 파일을 골라 내용을 먼저 확인한 뒤, 무손실로 병합해요.</p></div></div>" +
      '<div class="bcard-body">' +
      '<button class="import-drop" type="button" id="importDropBtn"><span class="id-ic">' + icon("upload") + '</span>' +
      '<span class="id-text"><b>Day One JSON 파일 고르기</b><span>entries[] · uuid · creationDate · text · tags · location · weather · photos[]</span></span>' +
      '<span class="id-arrow">' + icon("chev-right") + "</span></button>" +
      '<div class="import-alt"><button class="btn btn-soft btn-sm" type="button" id="importSampleBtn">' + icon("sparkles") + '샘플 파일로 시험해보기</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="importResetBtn"' + (state.importWizard.stage === "idle" ? " hidden" : "") + '>' + icon("x") + "지우기</button></div>" +
      '<div id="importArea"></div>' +
      '<div class="io-safe-note">' + icon("check") + "<span>원본 파일은 수정하지 않아요 · 지금은 시안이라 이 브라우저 안에서만 병합되고 실제 Firebase에는 0건 기록돼요.</span></div>" +
      "</div></div>";
    renderImportArea(false);

    /* ---- 내보내기 ---- */
    var fmt = state.selectedExportFmt;
    var exportHintTxt = fmt === "json" ? "일기·메타데이터 전체를 JSON으로 저장해요. 내보내기 파일은 SHA-256으로 무결성을 확인해요."
      : fmt === "zip" ? "일기 JSON + 사진 원본(WebP 2벌)을 ZIP 하나로 묶어요. 내보내기 파일은 SHA-256으로 무결성을 확인해요."
      : fmt === "md" ? "일기 전체를 Markdown 문서로 저장해요. 다른 앱으로 옮기기 좋아요."
      : "전체 일기를 저널 레이아웃의 인쇄 미리보기로 열어요. 표지·월별 구분·날짜·요일·날씨·위치·태그·사진·본문을 담고, 브라우저 인쇄 창에서 ‘대상 → PDF로 저장’을 고르면 PDF 파일이 돼요 (외부 CDN 없이 오프라인 100%).";
    var exportCard =
      '<div class="card bcard" id="exportCard">' +
      '<div class="bcard-head"><div class="bcard-ic"><svg class="ic"><use href="#i-download"/></svg></div>' +
      '<div class="bcard-titles"><h3>내보내기</h3><p>DayLog 일기를 JSON · ZIP(사진 포함) · Markdown · PDF로 꺼내요.</p></div></div>' +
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
      '<div class="bcard-titles"><h3>날씨 · 기상청 연동 <span class="chip chip-line">기상청 API</span></h3>' +
      '<p id="wxStatusText">' + esc(weatherStatusText()) + '</p></div></div>' +
      '<div class="bcard-body">' +
      '<div class="wx-now" id="wxNowText">' + weatherTodaySummaryHtml() + '</div>' +
      '<div class="comp-meta-grid" style="gap:8px">' +
      '<div class="comp-field"><svg class="ic"><use href="#i-pin"/></svg><label for="weatherCitySelect">지역</label><select id="weatherCitySelect" aria-label="날씨 지역">' + cityOpts + "</select></div>" +
      '</div>' +
      '<div class="wx-key-row"><input type="password" id="kmaKeyInp" value="" placeholder="' + (hasKey ? "인증키 저장됨 · 바꾸려면 새 키를 입력" : "data.go.kr 기상청 인증키 (단기·중기예보)") + '" autocomplete="off" aria-label="기상청 인증키"><button class="btn btn-primary btn-sm" type="button" id="kmaKeySaveBtn">저장</button>' +
      (hasKey ? '<button class="btn btn-outline btn-sm" type="button" id="kmaKeyClearBtn">키 지우기</button>' : "") +
      '<button class="btn btn-soft btn-sm" type="button" id="weatherRefreshBtn">' + icon("rotate") + "지금 불러오기</button></div>" +
      '<div class="io-safe-note">' + icon("lock") + "<span>인증키는 <b>이 브라우저(localStorage)에만</b> 보관하고 data.go.kr 기상청 호출에만 사용해요. JSON·ZIP·PDF 백업 파일에는 포함되지 않아요. 키가 없거나 오프라인이면 Open-Meteo 폴백 → 그래도 안 되면 작성 모달의 날씨 배지를 탭해 직접 고를 수 있어요.</span></div>" +
      "</div></div>";

    /* ---- R2 저장소 ---- */
    var r2Card =
      '<div class="section-title"><h2>저장소</h2><p>사진은 R2 · 글은 Firestore</p></div>' +
      '<div class="card bcard" id="storageCard">' +
      '<div class="r2-head"><div class="r2-logo"><svg class="ic"><use href="#i-cloud"/></svg></div>' +
      '<div style="flex:1;min-width:0"><div class="r2-title">Cloudflare R2 Standard</div><div class="r2-sub">사진 보관함 · <b>10GB 무료 · 전송료 0원</b></div></div>' +
      '<span class="chip chip-warn">연결 슬롯 · 시안</span></div>' +
      '<div class="r2-chips"><span class="chip chip-line">10GB 무료</span><span class="chip chip-line">전송료 $0 (egress 0)</span><span class="chip chip-line">WebP 2벌 · 400px / 1600px</span><span class="chip chip-line">비공개 버킷</span></div>' +
      '<div class="r2-usage"><div class="r2-usage-top"><b>예상 사용량</b><span><b id="r2Used">' + usedTxt + '</b> / 10GB · <span id="r2Pct">' + pctTxt + "</span></span></div>" +
      '<div class="r2-gauge" role="img" aria-label="R2 사용량 10GB 중 ' + usedTxt + '"><i id="r2GaugeFill" style="width:' + gaugeW.toFixed(2) + '%"></i></div>' +
      '<div class="r2-gauge-scale"><span>0</span><span>5GB</span><span>10GB</span></div>' +
      '<div class="r2-breakdown">' +
      '<div class="r2-bd">' + icon("image") + "<span><b>1600px 본문 " + u.photos + "장</b>× 0.36MB = " + (u.photos * 0.36).toFixed(1) + "MB</span></div>" +
      '<div class="r2-bd">' + icon("image") + "<span><b>400px 썸네일 " + u.photos + "장</b>× 0.04MB = " + (u.photos * 0.04).toFixed(1) + "MB</span></div>" +
      "</div></div>" +
      '<div class="r2-rows">' +
      '<div class="r2-row">' + icon("database") + "<div><b>글 · 메타데이터 — Firestore (서울 리전)</b><span>일기 " + u.entries + "편 · 약 " + u.metaMB.toFixed(2) + "MB · 시안에서는 로컬에만 보관</span></div></div>" +
      '<div class="r2-row">' + icon("image") + "<div><b>사진 — Cloudflare R2 · WebP 2벌 압축</b><span>사진을 고르면 브라우저에서 <b>400px 썸네일</b>과 <b>1600px 본문</b>용 WebP를 만들어 2벌로 저장해요.</span></div></div>" +
      '<div class="r2-row">' + icon("key") + "<div><b>보안 원칙 — 프런트엔드에 R2 키를 넣지 않아요</b><span>R2 API 키는 Cloudflare Worker에만 보관해요. 앱은 로그인한 사용자임을 확인받은 뒤 <code>짧게 만료되는 임시 서명 URL</code>(예: 5분)을 발급받아 업로드·조회만 해요. 버킷은 비공개라 서명 URL 없이는 접근할 수 없어요.</span></div></div>" +
      "</div>" +
      '<div class="r2-slot"><span class="rs-l"><i></i> R2 버킷 연결 슬롯 · 키 입력 전 (시안)</span><button class="btn btn-outline btn-xs" type="button" id="r2SlotBtn">연결 방법 보기</button></div>' +
      "</div>";

    /* ---- 데이터 보호 안전장치 ---- */
    var safetyCard =
      '<div class="section-title"><h2>데이터 보호 안전장치</h2><p>한 번의 실수로도 기록을 잃지 않게</p></div>' +
      '<div class="safety-list">' +
      '<div class="card safety-card"><div class="sc-ic">' + icon("timer") + '</div><div class="sc-main"><h4>자동 임시저장 <span class="chip chip-ok">켜짐</span></h4><p>작성 중 <b>2초마다</b> 초안을 기기에 보관해요. 앱이 꺼져도 이어서 쓸 수 있어요.</p></div></div>' +
      '<div class="card safety-card"><div class="sc-ic">' + icon("trash") + '</div><div class="sc-main"><h4>휴지통 · 30일 보관</h4><p>삭제한 일기는 30일 동안 보관된 뒤에만 영구 삭제돼요. 삭제는 2단계 확인을 거쳐요.</p>' +
      '<div class="sc-foot"><button class="btn btn-soft btn-xs" type="button" id="openTrashBtn">' + icon("trash") + "휴지통 (" + trashCount + ")</button></div></div></div>" +
      '<div class="card safety-card"><div class="sc-ic">' + icon("history") + '</div><div class="sc-main"><h4>덮어쓰기 방지 · 리비전</h4><p>수정하기 전 버전을 스냅샷으로 보관하고, 원격 충돌이 나면 둘 다 남겨 무손실로 병합해요.</p>' +
      '<div class="sc-foot"><span class="chip chip-line">보관된 이전 버전 ' + revCount + "개</span></div></div></div>" +
      '<div class="card safety-card"><div class="sc-ic">' + icon("shield") + '</div><div class="sc-main"><h4>일기장 쓰기 · 삭제 가드</h4>' +
      '<ul class="checklist">' +
      '<li><span class="cl-check">' + icon("check") + "</span>비어 있는 기본값으로 일기장을 덮어쓰지 않아요</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>삭제는 2단계 확인 후 휴지통으로 이동해요</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>내보내기 파일은 SHA-256으로 무결성을 검증해요</li>" +
      '<li><span class="cl-check">' + icon("check") + "</span>가져오기는 uuid 중복을 건너뛰고 기존 일기를 그대로 보존해요</li>" +
      "</ul></div></div>" +
      "</div>";

    var footer =
      '<div class="backup-footer"><b>데이로그 v' + APP_VERSION + "</b> · 디자인 초안 (정적 PWA 시안)<br>모든 샘플 데이터는 이 기기의 브라우저에만 저장돼요 · 외부 전송 없음" +
      '<div class="bf-btns"><button class="btn btn-ghost btn-xs" type="button" id="resetSampleBtn">' + icon("rotate") + "샘플 데이터 초기화</button></div></div>";

    cont.innerHTML =
      '<div class="backup-hero"><div class="bh-mark"><svg class="ic"><use href="#i-book"/></svg></div><div class="bh-text"><h2>설정 · 백업</h2><p>잠금, 백업, 저장소, 안전장치를 한곳에서</p></div><span class="bh-ver">v' + APP_VERSION + " 초안</span></div>" +
      '<div class="backup-layout"><div class="backup-col">' + lockCard + backupCard + importCard + exportCard + weatherCard + "</div>" +
      '<div class="backup-col">' + r2Card + safetyCard + footer + "</div></div>";

    renderImportArea(true);
  }
  function weatherTodaySummaryHtml() {
    var w = weatherForDate(today);
    if (!w) return '<span class="wx-now-empty">오늘(' + esc(fmtDateShort(today)) + ') 날씨 데이터가 아직 없어요 · ‘지금 불러오기’를 눌러보세요</span>';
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
    if (w.stage === "parsing" || w.stage === "merging") {
      var steps = w.steps || [];
      html = '<div class="io-steps">' + steps.map(function (s) {
        return '<div class="io-step ' + s.state + '"><span class="st-dot">' + icon("check") + "</span><span>" + esc(s.label) + "</span></div>";
      }).join("") + "</div>";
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
        '<div class="io-cell span2">' + icon("calendar") + '<div class="icv" style="font-size:14.5px">' + esc(pv.rangeLabel) + '</div><div class="icl">날짜 범위</div></div>' +
        "</div>" +
        '<div class="io-preview-list">' + previewList + more + "</div>" +
        '<div class="io-merge-row"><button class="btn btn-primary btn-sm" type="button" id="importMergeBtn"' + (pv.newCount ? "" : " disabled") + ">" + icon("shield") + (pv.newCount ? "무손실 병합 가져오기 (" + pv.newCount + "편)" : "새로 가져올 일기 없음") + "</button>" +
        '<button class="btn btn-outline btn-sm" type="button" id="importCancelBtn">취소</button></div>';
    } else if (w.stage === "done" && w.result) {
      var r = w.result;
      html =
        '<div class="io-result"><div class="res-head">' + icon("check") + "무손실 병합 완료</div>" +
        "<p>Day One 일기 <b>" + r.added + "편</b>을 기존 일기장에 안전하게 합쳤어요. 원본 파일은 그대로이고, 기존 일기는 하나도 덮어쓰지 않았어요.</p>" +
        '<div class="res-stats"><span class="chip chip-ok">추가 ' + r.added + '편</span><span class="chip">건너뜀 ' + r.skipped + "편 (중복 uuid)</span><span class=\"chip\">사진 참조 " + r.photoRefs + '개</span><span class="chip">Firebase 쓰기 0건</span></div>' +
        "<p style=\"margin-top:8px\">가져온 일기는 목록·캘린더에 <b>Day One</b> 배지와 함께 보여요.</p></div>";
    } else if (w.stage === "error") {
      html = '<div class="io-result" style="background:var(--danger-soft)"><div class="res-head" style="color:var(--danger)">' + icon("info") + esc(w.errorTitle || "가져오지 못했어요") + "</div><p>" + esc(w.errorMsg || "") + "</p></div>";
    }
    area.innerHTML = html;
    var resetBtn = $("#importResetBtn"); if (resetBtn) resetBtn.hidden = (w.stage === "idle");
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
    w.stage = "merging"; w.steps = steps; renderImportArea();
    var advance = function (i) {
      if (i > 0) steps[i - 1].state = "done";
      if (i < steps.length) { steps[i].state = "run"; renderImportArea(); setTimeout(function () { advance(i + 1); }, 260); }
      else {
        var added = 0, skipped = 0;
        var nowIso = new Date().toISOString();
        pv.items.slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); }).forEach(function (it) {
          if (it.dup) { skipped++; return; }
          // 중복 재검사(안전)
          if (state.entries.some(function (e) { return e.uuid === it.uuid || e.id === "do-" + it.uuid; })) { skipped++; return; }
          state.entries.push({
            id: "do-" + it.uuid, uuid: it.uuid, source: "dayone",
            date: it.date, time: it.time, title: it.title, body: it.body,
            location: it.location, weather: it.weather, tags: it.tags,
            photos: [], photoRefs: it.photoRefs,
            createdAt: it.createdAt, updatedAt: it.modifiedAt || nowIso
          });
          added++;
        });
        persistAll();
        w.stage = "done"; w.result = { added: added, skipped: skipped, photoRefs: pv.photoRefs, total: pv.total };
        renderAll();
        toast("Day One 일기 " + added + "편을 무손실 병합했어요", { type: "ok", icon: "check" });
      }
    };
    setTimeout(function () { advance(0); }, 60);
  }
  function showImportError(title, msg) {
    var w = state.importWizard;
    w.stage = "error"; w.errorTitle = title; w.errorMsg = msg;
    renderImportArea();
  }

  /* ============================================================
     5. 일기 상세
     ============================================================ */
  function openDetail(id) {
    var e = state.entries.find(function (x) { return x.id === id; });
    if (!e) return;
    state.detailId = id;
    renderDetail();
    $("#detailRoot").hidden = false;
    lockBodyScroll(true);
    var sc = $("#detailSheet .detail-scroll"); if (sc) sc.scrollTop = 0;
  }
  function closeDetail() {
    $("#detailRoot").hidden = true;
    state.detailId = null;
    if (!anyOverlayOpen()) lockBodyScroll(false);
  }
  function renderDetail() {
    var e = state.entries.find(function (x) { return x.id === state.detailId; });
    if (!e) { closeDetail(); return; }
    var sheet = $("#detailSheet");
    var ph = entryPhotos(e);
    var total = entryPhotoCount(e);
    var hero;
    if (ph.length) {
      hero = '<div class="detail-hero"><img src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '">' + (total > 1 ? '<span class="hero-count">' + icon("image") + "사진 " + total + "장</span>" : "") + "</div>";
    } else {
      hero = '<div class="detail-hero no-photo"></div>';
    }
    var topCls = ph.length ? "dt-btn" : "dt-btn solid";
    var metaChips = "";
    if (e.location) metaChips += '<span class="chip">' + icon("pin") + esc(e.location) + "</span>";
    var dws = weatherSnapshot(e.weather);
    if (dws && (dws.label || dws.temp !== null)) metaChips += '<span class="chip chip-wx">' + esc((dws.icon || "🌤️") + " " + weatherCompactText(dws)) + '</span><span class="chip chip-wx-src">' + esc(weatherSourceLabel(dws.source)) + "</span>";
    (e.tags || []).forEach(function (t) { metaChips += '<span class="chip chip-accent">#' + esc(t) + "</span>"; });
    var paras = String(e.body || "").split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean);
    var bodyHtml = paras.length ? paras.map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("") : '<p style="color:var(--text-3)">내용이 없어요.</p>';
    var gallery = ph.length > 1 ? '<div class="detail-gallery">' + ph.slice(1).map(function (x) { return '<figure style="margin:0;position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:var(--surface-2)"><img src="' + esc(x.src) + '" alt="' + esc(x.alt) + '" style="width:100%;height:100%;object-fit:cover"></figure>'; }).join("") + "</div>" : "";
    var refNote = (e.photoRefs && ph.length === 0) ? '<div class="detail-photo-note">' + icon("image") + "<span>Day One 사진 참조 " + e.photoRefs + "개 — ZIP 백업의 photos 폴더와 함께 가져오면 원본이 연결돼요. 지금은 참조만 보관하고 있어요.</span></div>" : "";
    var revs = state.revs[e.id] || [];
    var revBox = revs.length ? '<div class="rev-box"><div class="rb-ic">' + icon("history") + '</div><div class="rb-text"><b>이전 버전 ' + revs.length + "개 보관 중</b>마지막 수정 전 스냅샷 · " + esc(fmtStamp(revs[revs.length - 1].savedAt)) + '</div><button class="btn btn-outline btn-xs" type="button" id="detailRestoreRev">되돌리기</button></div>' : "";
    var srcLabel = e.source === "dayone" ? "Day One에서 가져옴" : "데이로그에서 작성";
    var idLabel = e.source === "dayone" ? (e.uuid || e.id) : e.id;
    sheet.innerHTML =
      '<div class="detail-scroll">' + hero +
      '<div class="detail-topbar"><button class="' + topCls + '" type="button" id="detailCloseBtn" aria-label="닫기">' + icon("x") + '</button>' +
      '<div class="dt-actions"><button class="' + topCls + '" type="button" id="detailEditBtn" aria-label="수정">' + icon("pencil") + '</button><button class="' + topCls + '" type="button" id="detailDeleteBtn" aria-label="삭제">' + icon("trash") + "</button></div></div>" +
      '<div class="detail-body-wrap">' +
      '<div class="detail-date">' + esc(fmtDateLong(e.date)) + " · " + esc(fmtTime(e.time)) + "</div>" +
      '<h2 class="detail-title">' + esc(e.title || "(제목 없음)") + "</h2>" +
      (metaChips ? '<div class="detail-meta">' + metaChips + "</div>" : "") +
      '<div class="detail-text">' + bodyHtml + "</div>" +
      gallery + refNote +
      '<div class="detail-info">' +
      '<div class="detail-info-row"><span class="di-l">' + icon("pencil") + '출처</span><span class="di-v">' + srcLabel + "</span></div>" +
      '<div class="detail-info-row"><span class="di-l">' + icon("timer") + '마지막 수정</span><span class="di-v">' + esc(fmtStamp(e.updatedAt || e.createdAt)) + "</span></div>" +
      '<div class="detail-info-row"><span class="di-l">' + icon("key") + '기록 ID</span><span class="di-v mono">' + esc(idLabel) + "</span></div>" +
      "</div>" + revBox +
      "</div></div>" +
      '<div class="detail-actions-bottom"><button class="btn btn-outline" type="button" id="detailEditBtn2">' + icon("pencil") + '수정</button><button class="btn btn-danger" type="button" id="detailDeleteBtn2">' + icon("trash") + "삭제</button></div>";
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
      state.trash.unshift({ id: "tr-" + nowMs, entry: removed, deletedAt: new Date(nowMs).toISOString(), purgeAt: new Date(nowMs + 30 * 86400000).toISOString() });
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
        return p && p.src ? Object.assign({}, p, { local: true }) : null;
      }).filter(Boolean);
      ed.refCount = e.photoRefs || 0;
    } else if (state.draft && state.draft.content) {
      var dr = state.draft.content;
      if (dr.title || dr.body) {
        ed.title = dr.title || ""; ed.body = dr.body || ""; ed.location = dr.location || "";
        ed.weather = dr.weather ? weatherSnapshot(dr.weather) : null;
        ed.wxManual = !!dr.wxManual;
        ed.tags = dr.tags || [];
        ed.time = dr.time || ed.time;
        if (dr.date && opts.date == null) ed.date = dr.date;
        ed.photos = (dr.photos || []).filter(function (p) { return p && p.src; });
        ed.draftRestored = true;
      }
    }
    state.editor = ed;
    autosaveDirty = false;
    renderComposer();
    $("#composerRoot").hidden = false;
    lockBodyScroll(true);
    startAutosave();
    syncComposerWeather(false);
    if (!ed.wxManual && !weatherForDate(ed.date)) {
      fetchWeather(false).then(function () { if (state.editor === ed && !ed.wxManual) syncComposerWeather(false); });
    }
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
    stopAutosave();
    state.editor = null;
    if (!anyOverlayOpen()) lockBodyScroll(false);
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
    state.draft = {
      savedAt: new Date().toISOString(),
      content: { date: ed.date, time: ed.time, title: ed.title, body: ed.body, location: ed.location, weather: ed.weather ? weatherSnapshot(ed.weather) : null, wxManual: !!ed.wxManual, tags: ed.tags.slice(), photos: ed.photos.slice(0, 3) }
    };
    writeJSON(KEYS.draft, state.draft);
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
      '<div class="comp-head"><button class="btn btn-ghost" type="button" id="compCancelBtn">취소</button>' +
      '<div class="ch-title">' + (isEdit ? "일기 수정" : "새 일기") + '</div>' +
      '<button class="btn btn-primary" type="button" id="compSaveBtn">' + (isEdit ? "저장" : "저장") + "</button></div>" +
      '<div class="comp-scroll">' +
      (ed.draftRestored ? '<div class="detail-photo-note" style="margin:0 0 10px;background:var(--accent-soft)">' + icon("timer") + "<span>이전에 쓰던 임시저장 초안을 불러왔어요.</span></div>" : "") +
      '<div class="comp-date-row">' +
      '<label class="cd-date">' + icon("calendar") + '<input type="date" id="compDate" value="' + esc(ed.date) + '" aria-label="날짜"></label>' +
      '<button type="button" class="comp-wx-badge" id="compWxBadge" aria-expanded="false" aria-controls="compWxEditor" title="탭해서 그날 날씨 보정"></button>' +
      "</div>" +
      '<div class="comp-date-row comp-time-row">' +
      '<label class="cd-time">' + icon("timer") + '<input type="time" id="compTime" value="' + esc(ed.time) + '" aria-label="시간"></label>' +
      "</div>" +
      '<div class="comp-wx-editor" id="compWxEditor" hidden></div>' +
      '<div class="comp-photos" id="compPhotos"></div>' +
      '<div class="comp-divider"></div>' +
      '<input class="comp-title-input" id="compTitle" type="text" placeholder="제목" maxlength="80" value="' + esc(ed.title) + '" aria-label="제목">' +
      '<textarea id="compBody" placeholder="오늘은 어떤 하루였나요? 편하게 적어보세요." aria-label="본문">' + esc(ed.body) + "</textarea>" +
      '<div class="comp-divider"></div>' +
      '<div class="comp-meta-grid">' +
      '<div class="comp-field">' + icon("pin") + '<label for="compLocation">위치</label><input id="compLocation" type="text" placeholder="예: 울산 중구 태화강" value="' + esc(ed.location) + '"></div>' +
      "</div>" +
      '<div class="comp-tags"><div class="comp-tag-list" id="compTagList"></div>' +
      '<div class="comp-field">' + icon("hash") + '<label for="compTagInput">태그</label><input id="compTagInput" type="text" placeholder="태그 입력 후 Enter (예: 산책)" maxlength="20"></div></div>' +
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
      return '<div class="cp-item"><div class="cp-img"><img src="' + esc(p.src) + '" alt="' + esc(p.alt || "사진") + '">' +
        '<button class="cp-rm" type="button" data-rmphoto="' + i + '" aria-label="사진 빼기">' + icon("x") + "</button>" +
        (p.badge ? '<span class="cp-badge">' + esc(p.badge) + "</span>" : (p.orig ? '<span class="cp-badge">DayLog</span>' : "")) + "</div>" +
        '<div class="cp-meta">' + (p.metaTitle ? "<b>" + esc(p.metaTitle) + "</b>" : '<b>WebP 2벌</b>') + (p.metaSub ? esc(p.metaSub) : "400 · 1600px") + "</div></div>";
    }).join("");
    var refNote = ed.refCount ? '<div class="cp-item"><div class="cp-img" style="display:grid;place-items:center;color:var(--text-3)">' + icon("image") + '</div><div class="cp-meta"><b>참조 ' + ed.refCount + "개</b>Day One</div></div>" : "";
    wrap.innerHTML = '<div class="comp-photo-grid">' + items + refNote +
      '<button class="cp-add" type="button" id="compAddPhoto">' + icon("image") + "<span>사진 추가</span></button>" +
      '<button class="cp-add sample" type="button" id="compSamplePhoto">' + icon("sparkles") + "<span>샘플 사진</span></button>" +
      "</div>";
    var add = $("#compAddPhoto"); if (add) add.addEventListener("click", function () { $("#compPhotoFile").click(); });
    var smp = $("#compSamplePhoto"); if (smp) smp.addEventListener("click", addSamplePhoto);
    $$("[data-rmphoto]", wrap).forEach(function (b) {
      b.addEventListener("click", function () { var i = Number(b.getAttribute("data-rmphoto")); state.editor.photos.splice(i, 1); renderCompPhotos(); markDirty(); });
    });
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
  var samplePhotoCycle = 0;
  var SAMPLE_PHOTO_IDS = ["p05", "p01", "p14", "p10", "p13", "p06"];
  function addSamplePhoto() {
    var ed = state.editor; if (!ed) return;
    var id = SAMPLE_PHOTO_IDS[samplePhotoCycle % SAMPLE_PHOTO_IDS.length]; samplePhotoCycle++;
    var m = PHOTOS[id]; if (!m) return;
    ed.photos.push({
      src: m.src, alt: m.alt, badge: "WebP 2벌",
      metaTitle: "400px · 28KB / 1600px · 212KB",
      metaSub: "EXIF 2026.12.31 오후 5:22 · 울산 중구"
    });
    renderCompPhotos(); markDirty();
    toast("샘플 사진을 넣었어요 · 400px/1600px WebP 2벌로 압축했어요", { icon: "image" });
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
          var r400 = new FileReader();
          r400.onload = function () {
            var kb400 = Math.max(1, Math.round(out.b400.size / 1024));
            var kb1600 = Math.max(1, Math.round(out.b1600.size / 1024));
            var exifTxt = exifDate ? ("EXIF " + exifDate) : "EXIF 날짜 없음";
            ed.photos.push({
              src: r400.result, alt: file.name || "내 사진", badge: "WebP 2벌",
              metaTitle: "400px · " + kb400 + "KB / 1600px · " + kb1600 + "KB",
              metaSub: exifTxt + " · " + (w0 + "×" + h0) + " → WebP",
              w400: out.b400.size, w1600: out.b1600.size
            });
            renderCompPhotos(); markDirty();
            toast("사진을 추가했어요 · WebP 400px(" + kb400 + "KB) / 1600px(" + kb1600 + "KB) 2벌 생성", { icon: "image" });
          };
          r400.readAsDataURL(out.b400);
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
  function bindComposer() {
    var ed = state.editor; if (!ed) return;
    var title = $("#compTitle"), body = $("#compBody"), loc = $("#compLocation"), tgt = $("#compTagInput");
    var dIn = $("#compDate"), tIn = $("#compTime");
    var onField = function () {
      ed.title = title.value; ed.body = body.value; ed.location = loc.value;
      markDirty();
    };
    title.addEventListener("input", onField);
    body.addEventListener("input", function () { ed.body = body.value; body.style.height = "auto"; body.style.height = Math.max(190, body.scrollHeight) + "px"; markDirty(); });
    loc.addEventListener("input", onField);
    dIn.addEventListener("change", function () {
      if (!dIn.value) return;
      ed.date = dIn.value;
      ed.wxManual = false;
      if (ed.mode === "new" || ed.date !== today) ed.weather = null;
      syncComposerWeather(true);
      markDirty();
    });
    tIn.addEventListener("change", function () { if (tIn.value) { ed.time = tIn.value; markDirty(); } });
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
  function saveComposer() {
    var ed = state.editor; if (!ed) return;
    ed.title = ($("#compTitle").value || "").trim();
    ed.body = ($("#compBody").value || "").trim();
    ed.location = ($("#compLocation").value || "").trim();
    if (!ed.title && !ed.body) {
      toast("제목이나 내용을 먼저 적어주세요", { type: "warn", icon: "info" });
      var t = $("#compTitle"); if (t) t.focus();
      return;
    }
    var nowIso = new Date().toISOString();
    var photosOut = ed.photos.map(function (p) { return p.orig ? p.orig : (p.src ? { src: p.src, alt: p.alt || "사진", badge: p.badge || "", metaTitle: p.metaTitle || "", metaSub: p.metaSub || "" } : null); }).filter(Boolean);
    var wxSnap = weatherSnapshot(ed.weather);
    if (!wxSnap) wxSnap = { icon: "🌤️", temp: null, label: "", text: "", source: "none", fetchedAt: "" };
    if (ed.mode === "edit") {
      var e = state.entries.find(function (x) { return x.id === ed.entryId; });
      if (!e) { closeComposer(); return; }
      // 이전 버전 스냅샷 (최대 5개)
      var snapshot = { title: e.title, body: e.body, date: e.date, time: e.time, location: e.location, weather: deepCopy(e.weather || {}), tags: (e.tags || []).slice(), photos: deepCopy(e.photos || []), savedAt: e.updatedAt || nowIso };
      state.revs[e.id] = (state.revs[e.id] || []).concat([snapshot]).slice(-5);
      e.title = ed.title || "(제목 없음)"; e.body = ed.body; e.date = ed.date; e.time = ed.time;
      e.location = ed.location; e.weather = wxSnap; e.tags = ed.tags.slice();
      e.photos = photosOut; e.updatedAt = nowIso;
      if (ed.refCount != null) e.photoRefs = ed.refCount;
      persistAll();
      closeComposer();
      if (state.detailId === e.id) renderDetail();
      renderAll();
      if (state.view === "calendar" && state.dayPanelOpen) { /* re-rendered already */ }
      toast("수정 내용을 저장했어요 · 이전 버전을 1개 보관했어요", { icon: "check", type: "ok" });
    } else {
      var entry = {
        id: "e-" + Date.now(), date: ed.date, time: ed.time,
        title: ed.title || "(제목 없음)", body: ed.body, location: ed.location,
        weather: wxSnap, tags: ed.tags.slice(), photos: photosOut,
        createdAt: nowIso, updatedAt: nowIso
      };
      state.entries.push(entry);
      state.draft = null; try { localStorage.removeItem(KEYS.draft); } catch (e2) {}
      persistAll();
      closeComposer();
      renderAll();
      toast("일기를 저장했어요", { icon: "check", type: "ok" });
    }
  }

  /* ============================================================
     7. 휴지통 시트
     ============================================================ */
  function openTrash() {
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
          photos: (e.photos || []).map(function (p) {
            if (typeof p === "string") { var m = PHOTOS[p]; return m ? { ref: p, src: m.src, alt: m.alt } : { ref: p }; }
            return { src: p.src && p.src.length < 300 ? p.src : "(embedded image)", alt: p.alt || "" };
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
        '<figure class="pdf-photo main"><img src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '"></figure>' +
        rest.map(function (x) { return '<figure class="pdf-photo"><img src="' + esc(x.src) + '" alt="' + esc(x.alt) + '"></figure>'; }).join("") +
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
     9. 생체인증(지문) 잠금 화면
     ============================================================ */
  function showLock(opts) {
    opts = opts || {};
    lock.visible = true; lock.mode = opts.preview ? "preview" : "app"; lock.busy = false;
    var ov = $("#lockOverlay");
    ov.hidden = false;
    ov.classList.remove("shake");
    $("#lockBg").style.backgroundImage = "url('assets/p15.jpg')";
    $("#lockQuestion").textContent = "지문으로 데이로그 열기";
    $("#lockHint").textContent = "기기에 등록된 지문으로 잠금을 풀어요. 생체정보는 기기 밖으로 나가지 않아요.";
    var fp = $("#lockFpBtn"); fp.classList.remove("ok", "busy");
    $("#lockUnlockBtn").innerHTML = '지문으로 열기 <span>시안용 해제 버튼</span>';
    $("#lockLaterBtn").hidden = !opts.preview;
    lockBodyScroll(true);
  }
  function hideLock() {
    lock.visible = false;
    $("#lockOverlay").hidden = true;
    lockBodyScroll(anyOverlayOpen());
  }
  function attemptUnlock() {
    if (lock.busy || !lock.visible) return;
    lock.busy = true;
    var fp = $("#lockFpBtn");
    fp.classList.add("busy");
    setTimeout(function () {
      fp.classList.remove("busy"); fp.classList.add("ok");
      $("#lockQuestion").textContent = "잠금이 해제되었어요";
      setTimeout(function () {
        hideLock();
        lock.busy = false;
        toast(lock.mode === "preview" ? "잠금 화면 미리보기였어요 · 지문 확인 시 이렇게 열려요" : "지문이 확인되어 잠금을 풀었어요", { icon: "fingerprint", type: "ok" });
      }, 380);
    }, 620);
  }
  function setBiometric(on) {
    state.prefs.lock.biometric = !!on;
    persistPrefs();
    renderBackup();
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
    if (document.hidden) { lock.hiddenAt = Date.now(); return; }
    if (!lock.visible && lock.hiddenAt) {
      var diff = Date.now() - lock.hiddenAt;
      var rl = state.prefs.lock.relock;
      var ms = rl === "now" ? 0 : rl === "1m" ? 60000 : 300000;
      if (diff >= ms) showLock({ preview: false });
    }
    lock.hiddenAt = null;
  });

  /* ============================================================
     10. 이벤트 연결
     ============================================================ */
  function bindStatic() {
    // 탭 이동
    $$("[data-tab]").forEach(function (b) { b.addEventListener("click", function () { setView(b.getAttribute("data-tab")); }); });
    // 테마
    $$("[data-theme-set]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-set")); }); });
    $("#tbThemeBtn").addEventListener("click", toggleQuickTheme);
    $("#tbSearchBtn").addEventListener("click", function () { if (state.view !== "list") setView("list"); var inp = $("#listSearch"); inp.focus(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("#tbLockBtn").addEventListener("click", function () { showLock({ preview: true }); });
    $("#sideNewBtn").addEventListener("click", function () { openComposer({ mode: "new" }); });
    $("#fabNew").addEventListener("click", function () { openComposer({ mode: "new" }); });

    // 목록 배너 → 추억 탭
    $("#todayBanner").addEventListener("click", function () {
      state.memDate = today; state.memYear = null;
      setView("memories");
    });
    // 검색
    $("#listSearch").addEventListener("input", function (e) {
      state.query = e.target.value;
      $("#searchClear").hidden = !state.query;
      renderListContainer();
    });
    $("#searchClear").addEventListener("click", function () {
      state.query = ""; $("#listSearch").value = ""; $("#searchClear").hidden = true; renderListContainer(); $("#listSearch").focus();
    });
    // 태그 칩 (동적)
    $("#tagChips").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-tag]"); if (!b) return;
      var tg = b.getAttribute("data-tag");
      state.tag = tg ? tg : null;
      renderTagChips(); renderListContainer();
    });
    // 목록 컨테이너 (동적)
    $("#listContainer").addEventListener("click", function (ev) {
      var row = ev.target.closest("[data-entry]"); if (row) { openDetail(row.getAttribute("data-entry")); return; }
      var nb = ev.target.closest("[data-open-new]"); if (nb) { openComposer({ mode: "new" }); return; }
      var rf = ev.target.closest("[data-reset-filter]"); if (rf) { state.query = ""; state.tag = null; $("#listSearch").value = ""; $("#searchClear").hidden = true; renderTagChips(); renderListContainer(); return; }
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
      if ((state.memDate || today) !== today) { state.memDate = today; state.memYear = null; renderMemories(); toast("오늘로 돌아왔어요 · 과거의 오늘을 보고 있어요", { icon: "memories" }); }
      else toast("오늘 날짜예요 · ‹ › 로 다른 날의 과거를 볼 수 있어요", { icon: "info" });
    });
    $("#memContent").addEventListener("click", function (ev) {
      var hero = ev.target.closest(".hero-card[data-entry]"); if (hero) { openDetail(hero.getAttribute("data-entry")); return; }
      var card = ev.target.closest("[data-entry]"); if (card) { openDetail(card.getAttribute("data-entry")); return; }
      var gt = ev.target.closest("#memGoToday"); if (gt) { state.memDate = today; state.memYear = null; renderMemories(); return; }
      var nd = ev.target.closest("[data-new-date]"); if (nd) { openComposer({ mode: "new", date: nd.getAttribute("data-new-date") }); return; }
    });

    // 설정·백업 (위임)
    $("#backupContent").addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.closest("#lockPreviewBtn")) { showLock({ preview: true }); return; }
      if (t.closest("#lockNowBtn")) { showLock({ preview: false }); return; }
      var rl = t.closest("[data-relock]"); if (rl) { setRelock(rl.getAttribute("data-relock")); return; }
      if (t.closest("#openTrashBtn")) { openTrash(); return; }
      if (t.closest("#importDropBtn")) { $("#dayoneFile").click(); return; }
      if (t.closest("#importSampleBtn")) {
        if (!DAYONE_SAMPLE) { showImportError("샘플 파일을 찾지 못했어요", "samples/dayone-sample.js 를 불러오지 못했어요."); return; }
        runImportPreview(DAYONE_SAMPLE, "dayone-sample.json", "샘플 Day One 백업 · 6편");
        var area = $("#importArea"); if (area) area.scrollIntoView({ block: "nearest", behavior: "smooth" });
        return;
      }
      if (t.closest("#importResetBtn")) { state.importWizard = { stage: "idle" }; renderImportArea(); return; }
      if (t.closest("#importMergeBtn")) { mergeImported(); return; }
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
      if (t.closest("#verifyBackupBtn")) { toast("무결성 검사 통과 · 일기 " + state.entries.length + "편 · SHA-256 일치", { icon: "shield", type: "ok" }); return; }
      if (t.closest("#r2SlotBtn")) {
        confirmDialog({
          title: "R2 버킷 연결 슬롯 (시안)", icon: "key", iconClass: "accent", confirmText: "확인", cancelText: null,
          bodyHtml: "실제 연결은 아직 하지 않았어요.<br><b>1.</b> Cloudflare에 비공개 R2 버킷 생성 (10GB 무료 · 전송료 $0)<br><b>2.</b> R2 API 키는 Cloudflare Worker 환경변수에만 보관<br><b>3.</b> 앱은 로그인 확인 후 Worker에서 <b>5분짜리 임시 서명 URL</b>을 받아 업로드·조회<br><b>4.</b> 프런트엔드 번들·브라우저 저장소에는 키를 절대 넣지 않음"
        });
        return;
      }
      if (t.closest("#resetSampleBtn")) {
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
    $("#backupContent").addEventListener("change", function (ev) {
      if (ev.target && ev.target.id === "bioToggle") { setBiometric(ev.target.checked); return; }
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
    // Day One 파일 선택
    $("#dayoneFile").addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!f) return;
      var sizeLabel = f.size > 1048576 ? (f.size / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round(f.size / 1024)) + "KB";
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

    // 상세 시트
    $("#detailRoot").addEventListener("click", function (ev) {
      if (ev.target.closest(".modal-backdrop") || ev.target.closest("#detailCloseBtn")) { closeDetail(); return; }
      if (ev.target.closest("#detailEditBtn") || ev.target.closest("#detailEditBtn2")) {
        var id = state.detailId; closeDetail(); openComposer({ mode: "edit", entryId: id }); return;
      }
      if (ev.target.closest("#detailDeleteBtn") || ev.target.closest("#detailDeleteBtn2")) {
        var id2 = state.detailId; deleteEntryFlow(id2); return;
      }
      if (ev.target.closest("#detailRestoreRev")) {
        var e = state.entries.find(function (x) { return x.id === state.detailId; });
        if (!e) return;
        var revs = state.revs[e.id] || []; if (!revs.length) return;
        var last = revs[revs.length - 1];
        confirmDialog({ title: "이전 버전으로 되돌릴까요?", body: "지금 내용은 이전 버전 목록에 남아 있어요. " + fmtStamp(last.savedAt) + " 저장본으로 돌아가요.", confirmText: "되돌리기", cancelText: "취소", icon: "history", iconClass: "accent" }).then(function (ok) {
          if (!ok) return;
          var cur = { title: e.title, body: e.body, date: e.date, time: e.time, location: e.location, weather: deepCopy(e.weather || {}), tags: (e.tags || []).slice(), photos: deepCopy(e.photos || []), savedAt: e.updatedAt || new Date().toISOString() };
          state.revs[e.id] = revs.slice(0, -1).concat([cur]);
          e.title = last.title; e.body = last.body; e.date = last.date; e.time = last.time; e.location = last.location; e.weather = last.weather; e.tags = last.tags; e.photos = last.photos;
          e.updatedAt = new Date().toISOString();
          persistAll(); renderDetail(); renderAll();
          toast("이전 버전으로 되돌렸어요", { icon: "history", type: "ok" });
        });
        return;
      }
    });
    // 작성 시트
    $("#composerRoot").addEventListener("click", function (ev) { if (ev.target.closest(".modal-backdrop")) { /* 실수 닫힘 방지: 초안 보관 후 닫기 */ saveDraftNow(); closeComposer(); } });
    // 휴지통 시트
    $("#trashRoot").addEventListener("click", function (ev) {
      if (ev.target.closest(".modal-backdrop") || ev.target.closest("#trashCloseBtn")) { closeTrash(); return; }
      var rs = ev.target.closest("[data-restore]"); if (rs) { restoreTrashItem(rs.getAttribute("data-restore")); return; }
      var pg = ev.target.closest("[data-purge]"); if (pg) {
        var tid = pg.getAttribute("data-purge");
        confirmDialog({ title: "영구 삭제할까요?", body: "이 일기는 이제 되돌릴 수 없어요.", confirmText: "영구 삭제", danger: true, icon: "trash" }).then(function (ok) {
          if (!ok) return;
          state.trash = state.trash.filter(function (t) { return t.id !== tid; });
          persistAll(); renderTrash(); renderAll(); toast("영구 삭제했어요", { icon: "trash" });
        });
        return;
      }
      if (ev.target.closest("#trashEmptyBtn")) {
        confirmDialog({ title: "휴지통을 모두 비울까요?", body: "보관 중인 일기 " + state.trash.length + "편이 영구 삭제돼요. 되돌릴 수 없어요.", confirmText: "모두 비우기", danger: true, icon: "trash" }).then(function (ok) {
          if (!ok) return;
          state.trash = []; persistAll(); renderTrash(); renderAll(); toast("휴지통을 비웠어요", { icon: "trash" });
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
    // ESC
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      if (!$("#confirmRoot").hidden) { closeConfirm(false); return; }
      if (lock.visible && lock.mode === "preview") { hideLock(); return; }
      if (!$("#pdfRoot").hidden) { closePdfPreview(); return; }
      if (!$("#trashRoot").hidden) { closeTrash(); return; }
      if (!$("#detailRoot").hidden) { closeDetail(); return; }
      if (!$("#composerRoot").hidden) { if (state.editor && state.editor.mode === "new") saveDraftNow(); closeComposer(); return; }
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
    loadState();
    initWeather();
    applyTheme();
    bindStatic();
    renderAll();
    if (state.prefs.lock.biometric) {
      // 앱 실행 시 지문 잠금
      showLock({ preview: false });
    }
    // 날씨 자동 불러오기 (실패하면 조용히 폴백: 작성 모달에서 직접 선택)
    fetchWeather(false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* 오프라인 PWA: 서비스워커 등록 (시안이므로 실패해도 조용히 무시) */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      try { navigator.serviceWorker.register("./sw.js").catch(function () {}); } catch (e) {}
    });
  }

  /* 테스트/검증용 훅 (읽기 전용 진단) */
  window.__DAYLOG__ = {
    state: state,
    version: APP_VERSION,
    setView: setView,
    openDetail: openDetail,
    openComposer: openComposer,
    openPdfPreview: openPdfPreview,
    closePdfPreview: closePdfPreview,
    fetchWeather: fetchWeather,
    weatherState: weatherState,
    weatherForDate: weatherForDate,
    weatherSnapshot: weatherSnapshot,
    showLock: showLock,
    hideLock: hideLock,
    summeries: memoriesFor,
    fmt: { fmtDateLong: fmtDateLong, fmtTime: fmtTime }
  };
})();
