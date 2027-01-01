/* ============================================================
   데이로그(DayLog) v1.3.0 — Cloudflare Worker (R2 presigned URL 발급 · 영구 삭제 · 실제 R2 사용량)
   ----------------------------------------------------------------------------
   흐름:
     1) 앱이 하루투두/데이로그 Firebase 계정으로 로그인해 받은 ID 토큰(JWT)을
        Authorization: Bearer <idToken> 으로 보낸다.
     2) 이 Worker는 Google 공개 JWK로 Firebase ID 토큰의 서명·iss·aud·exp를
        검증하고, 토큰의 uid 폴더(daylog/<uid>/...)에만 접근을 허용한다.
     3) R2 S3 API용 AWS SigV4 Presigned URL(PUT 또는 GET)을 5분 만료로 발급한다.
        - R2 API 키/시크릿은 이 Worker의 환경변수(secret)에만 보관한다.
        - 버킷은 비공개이며 서명 URL 없이는 아무도 객체에 접근할 수 없다.
        - 프런트엔드(브라우저)에는 어떤 R2 키도 내려보내지 않는다.

   엔드포인트:
     GET  /health           → { ok:true, service, version, ttl }
     POST /presign/put      → body { key, contentType }   (로그인 필요)
     POST /presign/get      → body { key }                 (로그인 필요)
     POST /object/delete    → body { key }                 (로그인 필요 · v1.2.0)
         휴지통에서 영구 삭제한 일기의 사진을 Worker가 서버-사이드 S3 SigV4 DELETE로
         R2에서 완전히 지운다. 브라우저에 R2 키가 노출되지 않고, R2 버킷 CORS에
         DELETE를 추가할 필요도 없다. 본인 uid 폴더 키만 허용한다.
         R2 204/404(이미 없음) → 200 { ok:true, key, deleted: status===204 }, 그 외 → 502
     GET  /stats            → { ok:true, count, bytes, freeBytes, pct, truncated, checkedAt }  (로그인 필요 · v1.3.0)
         Worker가 서버-사이드 S3 SigV4 GET(daylog-photos?list-type=2&prefix=daylog/<uid>/photos/)으로
         본인 사진의 실제 파일 수·총 바이트를 합산한다(continuation-token 페이지네이션 최대 20페이지 =
         1,000장 초과도 정확). 읽기 전용 ListObjectsV2만 수행하며 버킷은 일절 변경하지 않는다.
     OPTIONS *              → CORS preflight

   필요한 환경변수/시크릿(wrangler.toml + wrangler secret):
     FIREBASE_PROJECT_ID   = "harutodo-bf5c7"
     R2_ACCOUNT_ID         = Cloudflare 계정 ID
     R2_BUCKET             = 비공개 R2 버킷 이름 (예: daylog-photos)
     R2_ACCESS_KEY_ID      = R2 API 토큰의 Access Key ID
     R2_SECRET_ACCESS_KEY  = R2 API 토큰의 Secret Access Key   (secret)
     ALLOWED_ORIGINS       = "https://kig0402.github.io,http://localhost:8080,capacitor://localhost,https://localhost"
     PRESIGN_TTL           = "300"   (초, 기본 5분 · 최대 600)
     ALLOWED_UIDS          = ""      (비우면 모든 로그인 사용자 허용 · 특정 uid만 허용하려면 쉼표 구분)
   ============================================================ */

const WORKER_VERSION = "1.3.0";
const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const MAX_TTL = 300; // 5분 (요청 값이 더 커도 300초로 제한)
const KEY_RE = /^daylog\/([A-Za-z0-9_-]{1,128})\/photos\/([A-Za-z0-9._-]{1,160})$/;

let _jwkCache = { keys: null, exp: 0 };

function json(status, obj, cors) {
  const headers = Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, cors || {});
  return new Response(JSON.stringify(obj), { status, headers });
}

/* ---------- CORS ---------- */
function corsHeaders(env, request) {
  const origin = request.headers.get("origin") || "";
  if (!origin) return {};
  const list = String(env.ALLOWED_ORIGINS || "https://kig0402.github.io,capacitor://localhost,https://localhost,http://localhost:*")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const allowed = list.some((pat) => {
    if (pat === "*") return true;
    if (pat.endsWith("*")) return origin.startsWith(pat.slice(0, -1));
    return pat === origin;
  });
  if (!allowed) return null; // 신호: 허용되지 않은 origin
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "authorization,content-type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}

/* ---------- util ---------- */
function b64urlToBytes(s) {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlJson(s) {
  const bytes = b64urlToBytes(s);
  return JSON.parse(new TextDecoder().decode(bytes));
}
function bufToHex(buf) {
  const u8 = new Uint8Array(buf);
  let hex = "";
  for (let i = 0; i < u8.length; i++) hex += u8[i].toString(16).padStart(2, "0");
  return hex;
}
function sha256Hex(str) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(bufToHex);
}
function hmac(keyBytes, msg) {
  return crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    .then((k) => crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)))
    .then((sig) => new Uint8Array(sig));
}
function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

/* ---------- Firebase ID 토큰 검증 ---------- */
async function fetchGoogleKeys() {
  const now = Date.now();
  if (_jwkCache.keys && now < _jwkCache.exp) return _jwkCache.keys;
  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error("Google 공개키를 불러오지 못했어요 (" + res.status + ")");
  const data = await res.json();
  const keys = {};
  (data.keys || []).forEach((k) => { if (k && k.kid) keys[k.kid] = k; });
  let maxAge = 3600;
  const cc = res.headers && res.headers.get ? (res.headers.get("cache-control") || "") : "";
  const m = /max-age\s*=\s*(\d+)/i.exec(cc);
  if (m) maxAge = Math.max(60, Math.min(21600, Number(m[1])));
  _jwkCache = { keys, exp: now + maxAge * 1000 };
  return keys;
}

async function verifyFirebaseIdToken(idToken, projectId, nowMs) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) throw authErr("ID 토큰 형식이 올바르지 않아요");
  let header, payload;
  try {
    header = b64urlJson(parts[0]);
    payload = b64urlJson(parts[1]);
  } catch (e) { throw authErr("ID 토큰을 해석하지 못했어요"); }
  if (header.alg !== "RS256" || !header.kid) throw authErr("지원하지 않는 토큰 서명 방식이에요");

  const keys = await fetchGoogleKeys();
  const jwk = keys[header.kid];
  if (!jwk) throw authErr("토큰 서명 키를 찾지 못했어요 (키 회전 직후라면 잠시 후 다시 시도)");

  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const signedPart = new TextEncoder().encode(parts[0] + "." + parts[1]);
  const sig = b64urlToBytes(parts[2]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, signedPart);
  if (!ok) throw authErr("ID 토큰 서명이 일치하지 않아요");

  const nowSec = Math.floor(nowMs / 1000);
  if (payload.aud !== projectId) throw authErr("ID 토큰 대상(aud)이 이 프로젝트가 아니에요");
  if (payload.iss !== "https://securetoken.google.com/" + projectId) throw authErr("ID 토큰 발급자(iss)가 올바르지 않아요");
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) throw authErr("ID 토큰이 만료됐어요");
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 60) throw authErr("ID 토큰 발급 시각(iat)이 올바르지 않아요");
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) throw authErr("ID 토큰 사용자(sub)가 없어요");
  return { uid: payload.sub, email: payload.email || "", exp: payload.exp };
}
function authErr(msg) {
  const e = new Error(msg);
  e.status = 401;
  e.code = "unauthorized";
  return e;
}

/* ---------- R2 S3 SigV4 Presigned URL (순수 WebCrypto) ---------- */
function uriEncode(s) {
  return encodeURIComponent(String(s)).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function r2Config(env) {
  const accountId = env.R2_ACCOUNT_ID;
  const bucket = env.R2_BUCKET;
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secret = env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !bucket || !accessKeyId || !secret) {
    const e = new Error("Worker에 R2 환경변수(R2_ACCOUNT_ID·R2_BUCKET·R2_ACCESS_KEY_ID·R2_SECRET_ACCESS_KEY)가 설정되지 않았어요");
    e.status = 500; e.code = "worker-not-configured";
    throw e;
  }
  const host = env.R2_ENDPOINT ? String(env.R2_ENDPOINT).replace(/^https?:\/\//, "").replace(/\/+$/, "") : accountId + ".r2.cloudflarestorage.com";
  return { bucket, accessKeyId, secret, host };
}
async function presignR2(env, { method, key, expires, nowMs }) {
  const { bucket, accessKeyId, secret, host } = r2Config(env);
  const region = "auto";
  const service = "s3";
  const d = new Date(nowMs);
  const amzDate = d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z"); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = dateStamp + "/" + region + "/" + service + "/aws4_request";
  const canonicalUri = "/" + uriEncode(bucket) + "/" + key.split("/").map(uriEncode).join("/");
  const params = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", accessKeyId + "/" + credentialScope],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expires)],
    ["X-Amz-SignedHeaders", "host"]
  ].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const canonicalQuery = params.map(([k, v]) => uriEncode(k) + "=" + uriEncode(v)).join("&");
  const canonicalHeaders = "host:" + host + "\n";
  const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, await sha256Hex(canonicalRequest)].join("\n");
  const kDate = await hmac(new TextEncoder().encode("AWS4" + secret), dateStamp);
  const kRegion = await hmac(kDate, region);
  const kService = await hmac(kRegion, service);
  const kSigning = await hmac(kService, "aws4_request");
  const signature = bufToHex(await hmac(kSigning, stringToSign));
  const url = "https://" + host + canonicalUri + "?" + canonicalQuery + "&X-Amz-Signature=" + signature;
  return { url, host, canonicalUri, expiresAt: new Date(nowMs + expires * 1000).toISOString() };
}

/* ---------- v1.2.0: R2 객체 삭제 (서버-사이드 S3 SigV4 DELETE) ----------
   Worker가 자기 시크릿으로 R2 S3 API에 DELETE를 보낸다. 브라우저에는 R2 키가
   전혀 내려가지 않고, R2 버킷 CORS에 DELETE 메서드를 추가할 필요도 없다.
   R2 S3 DELETE는 멱등이라 이미 없는 객체도 204를 돌려준다(일부 404도 허용). */
async function deleteR2Object(env, { key, nowMs }) {
  const { bucket, accessKeyId, secret, host } = r2Config(env);
  const region = "auto";
  const service = "s3";
  const d = new Date(nowMs);
  const amzDate = d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z"); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = dateStamp + "/" + region + "/" + service + "/aws4_request";
  const canonicalUri = "/" + uriEncode(bucket) + "/" + key.split("/").map(uriEncode).join("/");
  const payloadHash = await sha256Hex(""); // DELETE 본문 없음(빈 본문 해시)
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalHeaders = "host:" + host + "\n" + "x-amz-content-sha256:" + payloadHash + "\n" + "x-amz-date:" + amzDate + "\n";
  const canonicalRequest = ["DELETE", canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, await sha256Hex(canonicalRequest)].join("\n");
  const kDate = await hmac(new TextEncoder().encode("AWS4" + secret), dateStamp);
  const kRegion = await hmac(kDate, region);
  const kService = await hmac(kRegion, service);
  const kSigning = await hmac(kService, "aws4_request");
  const signature = bufToHex(await hmac(kSigning, stringToSign));
  const authorization = "AWS4-HMAC-SHA256 Credential=" + accessKeyId + "/" + credentialScope + ", SignedHeaders=" + signedHeaders + ", Signature=" + signature;
  const res = await fetch("https://" + host + canonicalUri, {
    method: "DELETE",
    headers: { "x-amz-date": amzDate, "x-amz-content-sha256": payloadHash, "authorization": authorization }
  });
  return { status: res.status, url: "https://" + host + canonicalUri, signedHeaders, amzDate, payloadHash };
}

/* ---------- v1.3.0: 실제 R2 사용량 (서버-사이드 S3 SigV4 GET ListObjectsV2 · 읽기 전용) ----------
   Worker가 자기 시크릿으로 R2 S3 API에 GET /<bucket>?list-type=2&prefix=daylog/<uid>/photos/를 보낸다.
   버킷은 일절 변경하지 않으며(읽기 전용), 브라우저에는 R2 키가 전혀 내려가지 않는다.
   XML에서는 <KeyCount>/<Contents><Size>/<IsTruncated>/<NextContinuationToken>만 파싱한다.
   페이지네이션은 continuation-token으로 최대 20페이지(1,000장 초과)까지 합산한다. */
const STATS_MAX_PAGES = 20;
const R2_FREE_BYTES = 10 * 1024 * 1024 * 1024; // 10GB 무료
function r2QueryEncode(s) {
  return uriEncode(s);
}
/* S3 SigV4 GET(쿼리 포함) 서명 → { url, headers } */
async function signR2Get(env, { canonicalUri, query, nowMs }) {
  const { accessKeyId, secret, host } = r2Config(env);
  const region = "auto";
  const service = "s3";
  const d = new Date(nowMs);
  const amzDate = d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z"); // YYYYMMDDTHHMMSSZ
  const dateStamp = amzDate.slice(0, 8);
  const credentialScope = dateStamp + "/" + region + "/" + service + "/aws4_request";
  const pairs = Object.keys(query || {}).sort().map((k) => [k, String(query[k])]);
  const canonicalQuery = pairs.map(([k, v]) => r2QueryEncode(k) + "=" + r2QueryEncode(v)).join("&");
  const payloadHash = await sha256Hex(""); // GET 본문 없음(빈 본문 해시)
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalHeaders = "host:" + host + "\n" + "x-amz-content-sha256:" + payloadHash + "\n" + "x-amz-date:" + amzDate + "\n";
  const canonicalRequest = ["GET", canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, await sha256Hex(canonicalRequest)].join("\n");
  const kDate = await hmac(new TextEncoder().encode("AWS4" + secret), dateStamp);
  const kRegion = await hmac(kDate, region);
  const kService = await hmac(kRegion, service);
  const kSigning = await hmac(kService, "aws4_request");
  const signature = bufToHex(await hmac(kSigning, stringToSign));
  const authorization = "AWS4-HMAC-SHA256 Credential=" + accessKeyId + "/" + credentialScope + ", SignedHeaders=" + signedHeaders + ", Signature=" + signature;
  const url = "https://" + host + canonicalUri + (canonicalQuery ? "?" + canonicalQuery : "");
  return { url, headers: { "x-amz-date": amzDate, "x-amz-content-sha256": payloadHash, "authorization": authorization } };
}
/* ListObjectsV2 XML에서 필요한 값만 정규식으로 파싱 */
function parseListV2Xml(xml) {
  const s = String(xml || "");
  const pick = (tag) => {
    const m = new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">").exec(s);
    return m ? m[1] : "";
  };
  const keyCountRaw = pick("KeyCount");
  const keyCount = /^\d+$/.test(keyCountRaw.trim()) ? Number(keyCountRaw.trim()) : null;
  let bytes = 0, seenSizes = 0;
  const re = /<Contents>[\s\S]*?<\/Contents>/g;
  let cm;
  while ((cm = re.exec(s))) {
    const sm = /<Size>\s*(\d+)\s*<\/Size>/.exec(cm[0]);
    if (sm) { bytes += Number(sm[1]); seenSizes++; }
  }
  return {
    keyCount,
    contentsCount: seenSizes,
    bytes,
    truncated: /<IsTruncated>\s*true\s*<\/IsTruncated>/i.test(s),
    nextToken: (() => { const m = /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(s); return m ? m[1].trim() : ""; })()
  };
}
/* 본인 uid 사진 폴더의 실제 파일 수·총 바이트를 페이지네이션으로 합산 */
async function listR2UserStats(env, { uid, nowMs, maxPages }) {
  const { bucket } = r2Config(env);
  const limit = Math.max(1, Math.min(STATS_MAX_PAGES, Number(maxPages) || STATS_MAX_PAGES));
  const prefix = "daylog/" + uid + "/photos/";
  const canonicalUri = "/" + uriEncode(bucket);
  let count = 0, bytes = 0, pages = 0, truncated = false, token = "", keyCountSum = 0;
  for (let i = 0; i < limit; i++) {
    const query = { "list-type": "2", prefix };
    if (token) query["continuation-token"] = token;
    const signed = await signR2Get(env, { canonicalUri, query, nowMs });
    const res = await fetch(signed.url, { method: "GET", headers: signed.headers });
    pages++;
    if (!res.ok) {
      const e = new Error("R2 사용량을 조회하지 못했어요 (R2 HTTP " + res.status + ")");
      e.status = 502; e.code = "r2-stats-failed";
      throw e;
    }
    const parsed = parseListV2Xml(await res.text());
    count += parsed.contentsCount;
    bytes += parsed.bytes;
    if (parsed.keyCount !== null) keyCountSum += parsed.keyCount;
    if (!parsed.truncated || !parsed.nextToken) { truncated = false; break; }
    token = parsed.nextToken;
    truncated = true;
  }
  return { count, bytes, pages, truncated, keyCountSum };
}

/* ---------- 공용 인증(Bearer Firebase ID 토큰 + ALLOWED_UIDS) ---------- */
async function requireFirebaseUser(request, env) {
  const projectId = env.FIREBASE_PROJECT_ID || "harutodo-bf5c7";
  const authz = request.headers.get("authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(authz);
  if (!m) throw authErr("로그인이 필요해요 (Firebase ID 토큰이 없어요)");
  const tok = await verifyFirebaseIdToken(m[1].trim(), projectId, Date.now());
  const allowedUids = String(env.ALLOWED_UIDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (allowedUids.length && !allowedUids.includes(tok.uid)) {
    const e = new Error("이 계정은 데이로그 저장소에 접근할 수 없어요");
    e.status = 403; e.code = "uid-not-allowed";
    throw e;
  }
  return tok;
}

/* ---------- 요청 처리 ---------- */
export default {
  async fetch(request, env) {
    env = env || {};
    const url = new URL(request.url);
    const cors = corsHeaders(env, request);
    if (cors === null) {
      return json(403, { ok: false, code: "origin-not-allowed", error: "허용되지 않은 출처예요" }, {});
    }
    const pre = cors || {};

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: pre });
    }
    if (url.pathname === "/health" && request.method === "GET") {
      return json(200, { ok: true, service: "daylog-r2-worker", version: WORKER_VERSION, ttl: MAX_TTL }, pre);
    }
    if (url.pathname === "/stats" && (request.method === "GET" || request.method === "POST")) {
      try {
        const tok = await requireFirebaseUser(request, env);
        let st;
        try {
          st = await listR2UserStats(env, { uid: tok.uid, nowMs: Date.now(), maxPages: STATS_MAX_PAGES });
        } catch (e) {
          if (e && e.status) throw e; // worker-not-configured(500) · r2-stats-failed(502)
          const be = new Error("R2 사용량을 조회하지 못했어요 · 연결을 확인해 주세요");
          be.status = 502; be.code = "r2-stats-failed";
          throw be;
        }
        const pct = (st.bytes / R2_FREE_BYTES) * 100;
        return json(200, {
          ok: true,
          count: st.count,
          bytes: st.bytes,
          freeBytes: R2_FREE_BYTES,
          freeGB: 10,
          pct: pct,
          truncated: st.truncated,
          pages: st.pages,
          uid: tok.uid,
          checkedAt: new Date(Date.now()).toISOString()
        }, pre);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return json(status, { ok: false, code: (e && e.code) || "error", error: (e && e.message) || "요청을 처리하지 못했어요" }, pre);
      }
    }
    if ((url.pathname === "/presign/put" || url.pathname === "/presign/get") && request.method === "POST") {
      try {
        const tok = await requireFirebaseUser(request, env);
        let body = {};
        try { body = await request.json(); } catch (e) { body = {}; }
        const key = String((body && body.key) || "");
        const km = KEY_RE.exec(key);
        if (!km || key.indexOf("..") >= 0) {
          const e = new Error("저장 키는 daylog/<내 uid>/photos/<파일명> 형식이어야 해요");
          e.status = 400; e.code = "invalid-key";
          throw e;
        }
        if (km[1] !== tok.uid) {
          const e = new Error("다른 사용자의 저장소에는 접근할 수 없어요");
          e.status = 403; e.code = "key-uid-mismatch";
          throw e;
        }
        const reqTtl = Number(body && body.expires);
        const envTtl = Number(env.PRESIGN_TTL);
        let ttl = MAX_TTL;
        if (Number.isFinite(envTtl) && envTtl > 0) ttl = Math.min(MAX_TTL, envTtl);
        if (Number.isFinite(reqTtl) && reqTtl > 0) ttl = Math.min(ttl, reqTtl);
        const method = url.pathname === "/presign/put" ? "PUT" : "GET";
        const signed = await presignR2(env, { method, key, expires: ttl, nowMs: Date.now() });
        return json(200, {
          ok: true, method, key,
          url: signed.url,
          expiresIn: ttl,
          expiresAt: signed.expiresAt,
          headers: method === "PUT" ? { "content-type": String((body && body.contentType) || "application/octet-stream") } : undefined,
          uid: tok.uid
        }, pre);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return json(status, { ok: false, code: (e && e.code) || "error", error: (e && e.message) || "요청을 처리하지 못했어요" }, pre);
      }
    }
    if (url.pathname === "/object/delete" && request.method === "POST") {
      try {
        const tok = await requireFirebaseUser(request, env);
        let body = {};
        try { body = await request.json(); } catch (e) { body = {}; }
        const key = String((body && body.key) || "");
        const km = KEY_RE.exec(key);
        if (!km || key.indexOf("..") >= 0) {
          const e = new Error("저장 키는 daylog/<내 uid>/photos/<파일명> 형식이어야 해요");
          e.status = 400; e.code = "invalid-key";
          throw e;
        }
        if (km[1] !== tok.uid) {
          const e = new Error("다른 사용자의 저장소에는 접근할 수 없어요");
          e.status = 403; e.code = "key-uid-mismatch";
          throw e;
        }
        let del;
        try {
          del = await deleteR2Object(env, { key, nowMs: Date.now() });
        } catch (e) {
          if (e && e.status) throw e; // worker-not-configured(500) 등
          const be = new Error("R2 객체를 삭제하지 못했어요 · 연결을 확인해 주세요");
          be.status = 502; be.code = "r2-delete-failed";
          throw be;
        }
        const st = del.status;
        if (st === 204 || st === 200 || st === 404) {
          return json(200, { ok: true, key, deleted: st === 204 || st === 200 }, pre);
        }
        return json(502, { ok: false, code: "r2-delete-failed", error: "R2 객체를 삭제하지 못했어요 (R2 HTTP " + st + ")" }, pre);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return json(status, { ok: false, code: (e && e.code) || "error", error: (e && e.message) || "요청을 처리하지 못했어요" }, pre);
      }
    }
    return json(404, { ok: false, code: "not-found", error: "없는 경로예요" }, pre);
  }
};

/* 테스트용 내부 노출(Cloudflare Workers 런타임에서는 무해) */
export const __test__ = { presignR2, deleteR2Object, signR2Get, parseListV2Xml, listR2UserStats, verifyFirebaseIdToken, uriEncode, WORKER_VERSION, R2_FREE_BYTES, STATS_MAX_PAGES };
