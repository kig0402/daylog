/* ============================================================
   데이로그(DayLog) v1.1.8 — Cloudflare R2 presigned client (r2-client.js)
   - 사진 원본은 비공개 R2 버킷에 보관하고, 앱은 Cloudflare Worker가 발급한
     "5분 만료 Presigned PUT/GET URL"로만 업로드·조회한다.
   - v1.1.7: 영구 삭제한 일기의 사진은 Worker의 POST /object/delete로 R2에서
     완전히 지운다(서버-사이드 SigV4 DELETE · 브라우저에 R2 키 미노출).
   - v1.1.8: Worker GET /stats로 실제 R2 버킷(본인 uid 사진 폴더)의 파일 수·바이트를
     조회한다(서버-사이드 SigV4 ListObjectsV2 합산 · 읽기 전용 · R2 키 미노출).
   - Worker URL은 이 브라우저(localStorage)에만 저장하며, JSON/ZIP/PDF 백업과
     GitHub 저장소에는 절대 포함되지 않는다.
   - 브라우저 번들·저장소에는 R2 API 키/시크릿이 들어가지 않는다.
     (R2 키는 Cloudflare Worker 환경변수에만 보관)
   - Worker URL이 비어 있거나 로그인 전이면 isConfigured()가 false이고,
     앱은 로컬(IndexedDB) 폴백을 그대로 유지한다.
   ============================================================ */
(function (global) {
  "use strict";

  var WORKER_URL_KEY = "daylog.r2WorkerUrl.v1";
  var TTL_SECONDS = 300;            // Worker가 발급하는 서명 URL 만료(5분)
  var CACHE_SAFETY_MS = 45 * 1000;  // 만료 45초 전에 미리 재발급
  var KEY_RE = /^daylog\/[A-Za-z0-9_-]{1,128}\/photos\/[A-Za-z0-9._-]{1,160}$/;
  var memCache = {};                // key -> { url, exp }

  function normalizeUrl(u) {
    return String(u == null ? "" : u).trim().replace(/\/+$/, "");
  }
  function validWorkerUrl(u) {
    var s = normalizeUrl(u);
    if (!s) return false;
    if (/^https:\/\/[^\s/]+(\/[^\s]*)?$/i.test(s)) return true;
    // 로컬 개발용(루프백만 허용)
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/[^\s]*)?$/i.test(s);
  }
  function getWorkerUrl() {
    try { return normalizeUrl(localStorage.getItem(WORKER_URL_KEY) || ""); } catch (e) { return ""; }
  }
  function setWorkerUrl(u) {
    var n = normalizeUrl(u);
    try {
      if (n) localStorage.setItem(WORKER_URL_KEY, n);
      else localStorage.removeItem(WORKER_URL_KEY);
    } catch (e) {}
    memCache = {};
    return n;
  }
  function clearWorkerUrl() { return setWorkerUrl(""); }
  function isConfigured() { return validWorkerUrl(getWorkerUrl()); }

  function keyForPhoto(uid, photoId, variant) {
    var safeUid = String(uid || "anon").replace(/[^a-zA-Z0-9_-]/g, "_");
    var safeId = String(photoId || "photo").replace(/[^a-zA-Z0-9._-]/g, "_");
    var suffix = variant ? "_" + String(variant).replace(/[^a-zA-Z0-9_-]/g, "_") : "";
    return "daylog/" + safeUid + "/photos/" + safeId + suffix + ".webp";
  }

  function workerFetch(path, opts) {
    opts = opts || {};
    var base = getWorkerUrl();
    if (!isConfigured()) return Promise.reject(makeErr("R2 Worker URL이 설정되지 않았어요", "not-configured"));
    var headers = { "content-type": "application/json" };
    if (opts.idToken) headers["authorization"] = "Bearer " + opts.idToken;
    var init = { method: opts.method || "GET", headers: headers };
    if (opts.body !== undefined) init.body = JSON.stringify(opts.body);
    return fetch(base + path, init).then(function (res) {
      return res.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) {}
        if (!res.ok) {
          var err = makeErr((data && (data.message || data.error)) || ("R2 Worker 오류 (" + res.status + ")"), (data && data.code) || "http-" + res.status);
          err.status = res.status;
          throw err;
        }
        return data || {};
      });
    });
  }
  function makeErr(msg, code) {
    var e = new Error(msg);
    e.code = code || "r2-error";
    return e;
  }

  function health() {
    return workerFetch("/health", { method: "GET" });
  }
  function validKey(key) { return KEY_RE.test(String(key || "")) && String(key).indexOf("..") < 0; }
  function toEpochMs(v) {
    if (typeof v === "number" && isFinite(v)) return v;
    var t = Date.parse(String(v || ""));
    return isFinite(t) ? t : 0;
  }
  function presignPut(opts) {
    opts = opts || {};
    if (!opts.idToken) return Promise.reject(makeErr("로그인 후 이용할 수 있어요 (Firebase ID 토큰 필요)", "no-token"));
    if (!validKey(opts.key)) return Promise.reject(makeErr("저장 키 형식이 올바르지 않아요 (daylog/<uid>/photos/<파일명>)", "invalid-key"));
    return workerFetch("/presign/put", {
      method: "POST",
      idToken: opts.idToken,
      body: { key: opts.key, contentType: opts.contentType || "application/octet-stream", expires: TTL_SECONDS }
    }).then(function (d) {
      if (!d || !d.url) throw makeErr("Presigned PUT URL을 받지 못했어요", "no-url");
      var exp = toEpochMs(d.expiresAt) || (Date.now() + TTL_SECONDS * 1000);
      return {
        url: d.url,
        method: "PUT",
        key: d.key || opts.key,
        expiresAt: exp,
        headers: d.headers || {}
      };
    });
  }
  function presignGet(opts) {
    opts = opts || {};
    if (!opts.idToken) return Promise.reject(makeErr("로그인 후 이용할 수 있어요 (Firebase ID 토큰 필요)", "no-token"));
    if (!validKey(opts.key)) return Promise.reject(makeErr("저장 키 형식이 올바르지 않아요 (daylog/<uid>/photos/<파일명>)", "invalid-key"));
    var key = opts.key;
    var hit = memCache[key];
    if (!opts.force && hit && hit.exp - Date.now() > CACHE_SAFETY_MS) {
      return Promise.resolve({ url: hit.url, method: "GET", key: key, expiresAt: hit.exp, cached: true });
    }
    return workerFetch("/presign/get", { method: "POST", idToken: opts.idToken, body: { key: key, expires: TTL_SECONDS } }).then(function (d) {
      if (!d || !d.url) throw makeErr("Presigned GET URL을 받지 못했어요", "no-url");
      var exp = toEpochMs(d.expiresAt) || (Date.now() + TTL_SECONDS * 1000);
      memCache[key] = { url: d.url, exp: exp };
      return { url: d.url, method: "GET", key: d.key || key, expiresAt: exp, cached: false };
    });
  }
  /* 사진 업로드: presign PUT → 서명 URL로 본문 PUT (R2에는 Worker만 접근) */
  function uploadBlob(opts) {
    opts = opts || {};
    if (!opts.blob) return Promise.reject(makeErr("업로드할 사진이 없어요", "no-blob"));
    return presignPut({ idToken: opts.idToken, key: opts.key, contentType: opts.contentType || opts.blob.type || "image/webp" }).then(function (p) {
      var headers = { "content-type": opts.contentType || opts.blob.type || "image/webp" };
      if (p.headers) Object.keys(p.headers).forEach(function (k) { headers[k] = p.headers[k]; });
      return fetch(p.url, { method: "PUT", headers: headers, body: opts.blob }).then(function (res) {
        if (!res.ok) throw makeErr("R2 업로드 실패 (" + res.status + ")", "put-" + res.status);
        return { ok: true, key: p.key, method: "PUT", expiresAt: p.expiresAt };
      });
    });
  }
  /* v1.1.7 — R2 객체 영구 삭제: Worker POST /object/delete → Worker가 서버-사이드 SigV4 DELETE 수행.
     성공하면 같은 key의 presignGet 메모리 캐시도 함께 지운다. */
  function deleteObject(opts) {
    opts = opts || {};
    if (!opts.idToken) return Promise.reject(makeErr("로그인 후 이용할 수 있어요 (Firebase ID 토큰 필요)", "no-token"));
    if (!validKey(opts.key)) return Promise.reject(makeErr("저장 키 형식이 올바르지 않아요 (daylog/<uid>/photos/<파일명>)", "invalid-key"));
    var key = opts.key;
    return workerFetch("/object/delete", { method: "POST", idToken: opts.idToken, body: { key: key } }).then(function (d) {
      if (!d || d.ok !== true) throw makeErr("R2 객체를 삭제하지 못했어요", "delete-failed");
      delete memCache[key];
      return { ok: true, key: d.key || key, deleted: d.deleted !== false };
    });
  }
  /* v1.1.8 — 실제 R2 사용량: Worker GET /stats → 서버-사이드 SigV4 ListObjectsV2 합산값
     { ok, count, bytes, freeBytes, freeGB, pct, truncated, checkedAt }. 읽기 전용. */
  function fetchStats(opts) {
    opts = opts || {};
    if (!opts.idToken) return Promise.reject(makeErr("로그인 후 이용할 수 있어요 (Firebase ID 토큰 필요)", "no-token"));
    return workerFetch("/stats", { method: "GET", idToken: opts.idToken }).then(function (d) {
      if (!d || d.ok !== true || typeof d.count !== "number" || typeof d.bytes !== "number" || d.count < 0 || d.bytes < 0) {
        throw makeErr("R2 사용량 응답 형식이 올바르지 않아요", "bad-stats");
      }
      var freeBytes = (typeof d.freeBytes === "number" && d.freeBytes > 0) ? d.freeBytes : 10 * 1024 * 1024 * 1024;
      var pct = (typeof d.pct === "number" && isFinite(d.pct)) ? d.pct : (d.bytes / freeBytes) * 100;
      return {
        ok: true,
        count: d.count,
        bytes: d.bytes,
        freeBytes: freeBytes,
        freeGB: (typeof d.freeGB === "number" && d.freeGB > 0) ? d.freeGB : Math.round(freeBytes / (1024 * 1024 * 1024)),
        pct: pct,
        truncated: d.truncated === true,
        checkedAt: d.checkedAt || new Date().toISOString()
      };
    });
  }
  /* 서명 GET URL 발급 (조회 전용) */
  function getBlobUrl(opts) {
    return presignGet(opts).then(function (p) {
      if (opts.asBlob) {
        return fetch(p.url, { method: "GET" }).then(function (res) {
          if (!res.ok) throw makeErr("R2 조회 실패 (" + res.status + ")", "get-" + res.status);
          return res.blob();
        }).then(function (blob) { return { blob: blob, url: p.url, key: p.key, expiresAt: p.expiresAt }; });
      }
      return { url: p.url, key: p.key, expiresAt: p.expiresAt, cached: !!p.cached };
    });
  }

  global.DayLogR2 = {
    WORKER_URL_KEY: WORKER_URL_KEY,
    TTL_SECONDS: TTL_SECONDS,
    normalizeUrl: normalizeUrl,
    validWorkerUrl: validWorkerUrl,
    getWorkerUrl: getWorkerUrl,
    setWorkerUrl: setWorkerUrl,
    clearWorkerUrl: clearWorkerUrl,
    isConfigured: isConfigured,
    keyForPhoto: keyForPhoto,
    validKey: validKey,
    health: health,
    presignPut: presignPut,
    presignGet: presignGet,
    deleteObject: deleteObject,
    fetchStats: fetchStats,
    uploadBlob: uploadBlob,
    getBlobUrl: getBlobUrl,
    _clearCache: function () { memCache = {}; }
  };
})(typeof window !== "undefined" ? window : this);
