/* ============================================================
   데이로그(DayLog) v1.4.0 — Cloudflare Worker (R2 presigned URL 발급 · 영구 삭제 · 실제 R2 사용량 · AI 삽화)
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
     POST /ai/illustrate    → { ok:true, image:"data:image/jpeg;base64,…", mimeType, model, prompt, promptSource, textModel, neurons }  (로그인 필요 · v1.4.0)
         한글 일기(제목·본문·계절·날씨·장소·분위기)와 화풍을 Workers AI 무료 텍스트 모델로 짧은 영어
         이미지 프롬프트로 다듬은 뒤(텍스트 모델 실패 시 화풍 영어 키워드 + 원문/제목 폴백),
         @cf/black-forest-labs/flux-1-schnell(1024×1024 · steps 4)로 그림 1장을 만들어 JPEG data URL로 돌려준다.
         하루 무료 한도(10,000 뉴런 · 00:00 UTC = 한국 09:00 초기화) 소진 시 Cloudflare 3036/429를
         429 { code:"daily-limit" } 한국어 안내로 바꿔 응답한다. AI 바인딩(env.AI)이 없으면 503 ai-not-configured.
     OPTIONS *              → CORS preflight

   필요한 환경변수/시크릿(wrangler.toml + wrangler secret):
     [ai] binding = "AI"   → Workers AI 바인딩(무료 10,000 뉴런/일 · AI 삽화에 필요, R2 기능과는 무관)
     FIREBASE_PROJECT_ID   = "harutodo-bf5c7"
     R2_ACCOUNT_ID         = Cloudflare 계정 ID
     R2_BUCKET             = 비공개 R2 버킷 이름 (예: daylog-photos)
     R2_ACCESS_KEY_ID      = R2 API 토큰의 Access Key ID
     R2_SECRET_ACCESS_KEY  = R2 API 토큰의 Secret Access Key   (secret)
     ALLOWED_ORIGINS       = "https://kig0402.github.io,http://localhost:8080,capacitor://localhost,https://localhost"
     PRESIGN_TTL           = "300"   (초, 기본 5분 · 최대 600)
     ALLOWED_UIDS          = ""      (비우면 모든 로그인 사용자 허용 · 특정 uid만 허용하려면 쉼표 구분)
   ============================================================ */

const WORKER_VERSION = "1.4.0";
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

/* ---------- v1.4.0: AI 삽화 (Cloudflare Workers AI · 무료 10,000 뉴런/일) ----------
   POST /ai/illustrate — 로그인한 본인(requireFirebaseUser)만 호출할 수 있다.
     1) 한글 일기(제목·본문·계절·날씨·장소·분위기·화풍)를 무료 Workers AI 텍스트 모델로
        짧은 영어 이미지 프롬프트로 다듬는다.
        - 1순위 @cf/google/gemma-4-26b-a4b-it (messages · enable_thinking:false)
        - 2순위 @cf/ibm-granite/granite-4.0-h-micro (prompt)
        - 둘 다 실패하거나 쓸 만한 영어 문장이 아니면: 화풍 영어 키워드 + 원문/제목 폴백으로 계속 진행
        - 무료 한도 소진(3036) 이면 텍스트 단계에서 바로 429 daily-limit 안내
     2) @cf/black-forest-labs/flux-1-schnell (1024×1024 · steps 4 = 172.8 뉴런/장)로 그림 1장 생성
        (스키마상 입력은 prompt·steps 만 허용 → additionalProperties:false 이므로 seed 등을 보내지 않는다)
     3) { ok:true, image:"data:image/jpeg;base64,…", mimeType:"image/jpeg", model, prompt, promptSource:"ai"|"fallback", textModel, neurons, … }
   Cloudflare 오류 구분: 3036(HTTP 429 · 하루 10,000 뉴런 소진) → 429 daily-limit (한국시간 오전 9시 초기화 안내),
   3040/기타 429(일시 용량) → 429 ai-busy, 5035(유료 전용 모델) → 503 ai-paid-only, 그 외 → 502 ai-failed. */
const AI_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const AI_IMAGE_STEPS = 4;
const AI_FREE_NEURONS_PER_DAY = 10000;
const AI_IMAGE_NEURONS = 172.8; // 1024×1024=512 타일 4개×4.8 + 4스텝×타일 4개×9.6 = 19.2 + 153.6
const AI_DAILY_IMAGES_APPROX = Math.floor(AI_FREE_NEURONS_PER_DAY / AI_IMAGE_NEURONS); // 약 57장
const AI_TEXT_MODELS = [
  { id: "@cf/google/gemma-4-26b-a4b-it", kind: "messages", inRate: 9091, outRate: 27273, maxTokens: 220 },
  { id: "@cf/ibm-granite/granite-4.0-h-micro", kind: "prompt", inRate: 1542, outRate: 10158, maxTokens: 200 }
];
const AI_STYLE_LABEL_KO = { watercolor: "수채화", "film-sketch": "필름 스케치", minimal: "미니멀 일러스트" };
const AI_STYLE_KEYS = {
  watercolor: "soft watercolor painting, gentle paint bleeding, textured paper grain, warm natural light",
  "film-sketch": "analog film sketch, soft hand-drawn lines, subtle film grain, warm nostalgic color grading",
  minimal: "minimal flat illustration, simple shapes, generous negative space, muted pastel palette"
};
const AI_PROMPT_TAIL = "soft natural light, gentle quiet mood, painterly diary illustration, no text, no letters, no words, no watermark, no signature";
const AI_SYSTEM_PROMPT = [
  "You are an illustrator for a personal Korean diary app.",
  "Read the diary details and write ONE short English text-to-image prompt for a single gentle, warm, quiet illustration inspired by the entry.",
  "Rules:",
  "- Output only the prompt as one plain paragraph, at most 45 words. No quotes, no labels, no Korean, no explanations.",
  "- Describe concrete visual subjects, setting, light, colors and mood in English.",
  "- Never include any text, letters, numbers, captions, watermarks or signatures in the image.",
  "- Keep it painterly and illustrative, not a realistic photo."
].join("\n");

function aiClean(v, maxLen) {
  var s = String(v == null ? "" : v).replace(/\s+/g, " ").trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}
function aiSeasonEn(dateStr) {
  var m = Number(String(dateStr || "").slice(5, 7));
  if (!(m >= 1 && m <= 12)) return "";
  return (m === 12 || m <= 2) ? "winter" : (m <= 5 ? "spring" : (m <= 8 ? "summer" : "autumn"));
}
function aiSeasonKo(en) {
  return en === "winter" ? "겨울" : en === "spring" ? "봄" : en === "summer" ? "여름" : en === "autumn" ? "가을" : "";
}
function aiWeatherEn(weatherText, weatherIcon) {
  var s = String(weatherText || "") + " " + String(weatherIcon || "");
  if (/눈|진눈깨비|❄/.test(s)) return "snowy weather";
  if (/비|소나기|장마|🌧|⛈/.test(s)) return "rainy weather";
  if (/안개|미세먼지|황사|🌫/.test(s)) return "misty air";
  if (/흐림|☁/.test(s)) return "overcast sky";
  if (/구름|⛅|🌤/.test(s)) return "partly cloudy sky";
  if (/맑음|☀|🌙/.test(s)) return "clear sky";
  if (/바람|강풍/.test(s)) return "windy weather";
  return "";
}
/* 요청 본문을 정규화 — 알 수 없는 화풍은 watercolor 로, 빈 값은 버린다. */
function aiInputFromBody(body) {
  body = (body && typeof body === "object") ? body : {};
  var style = aiClean(body.style, 24);
  if (!hasOwn(AI_STYLE_KEYS, style)) style = "watercolor";
  var title = aiClean(body.title, 80);
  if (title === "(제목 없음)") title = "";
  var out = {
    style: style,
    styleKey: AI_STYLE_KEYS[style],
    stylePromptKo: aiClean(body.stylePrompt, 120),
    title: title,
    body: aiClean(body.body, 400),
    mood: aiClean(body.mood, 60),
    date: aiClean(body.date, 10),
    location: aiClean(body.location, 60),
    weatherText: aiClean(body.weatherText, 40),
    weatherIcon: aiClean(body.weatherIcon, 8)
  };
  out.season = aiSeasonEn(out.date);
  out.weather = aiWeatherEn(out.weatherText, out.weatherIcon);
  return out;
}
function aiTextPromptFor(inp) {
  var lines = [];
  lines.push("화풍: " + (AI_STYLE_LABEL_KO[inp.style] || inp.style) + (inp.stylePromptKo ? " — " + inp.stylePromptKo : ""));
  if (inp.season) lines.push("계절: " + aiSeasonKo(inp.season) + (inp.date ? " (" + inp.date + ")" : ""));
  if (inp.weatherText || inp.weatherIcon) lines.push("날씨: " + ((inp.weatherIcon || "") + " " + (inp.weatherText || "")).trim());
  if (inp.location) lines.push("장소: " + inp.location);
  if (inp.title) lines.push("제목: " + inp.title);
  if (inp.body) lines.push("본문: " + inp.body);
  if (inp.mood) lines.push("분위기: " + inp.mood);
  return lines.join("\n");
}
function aiTextRequest(model, inp) {
  var user = aiTextPromptFor(inp);
  if (model.kind === "messages") {
    return {
      messages: [{ role: "system", content: AI_SYSTEM_PROMPT }, { role: "user", content: user }],
      max_completion_tokens: model.maxTokens,
      temperature: 0.7,
      top_p: 0.9,
      chat_template_kwargs: { enable_thinking: false }
    };
  }
  return { prompt: AI_SYSTEM_PROMPT + "\n\n" + user, max_tokens: model.maxTokens, temperature: 0.6 };
}
function aiTextFromResult(res) {
  if (!res) return "";
  if (typeof res === "string") return res;
  if (typeof res.response === "string") return res.response;
  var ch = res.choices;
  if (Array.isArray(ch) && ch.length) {
    var m = ch[0] && (ch[0].message || ch[0].delta);
    if (m && typeof m.content === "string") return m.content;
    if (ch[0] && typeof ch[0].text === "string") return ch[0].text;
  }
  if (res.result && typeof res.result.response === "string") return res.result.response;
  return "";
}
/* 모델이 준 문장에서 추론 태그·따옴표·군더더기를 털고 쓸 만한 영어 문장인지 판정 */
function aiCleanPromptText(t) {
  var s = String(t || "");
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, " ").replace(/```[\s\S]*?```/g, " ");
  s = s.replace(/^\s*(?:prompt|image prompt|output)\s*:\s*/i, "");
  s = s.replace(/^["'“”‘’\s]+|["'“”‘’\s]+$/g, "");
  var para = s.split(/\n\s*\n/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean)[0] || "";
  para = para.replace(/^["'“”‘’\s]+|["'“”‘’\s]+$/g, "").trim();
  if (!para) return "";
  // 한글만 들어 있는 줄은 버린다(영어 프롬프트가 아닌 것)
  var latin = (para.match(/[A-Za-z]/g) || []).length;
  if (latin < 12) return "";
  if (para.length > 320) para = para.slice(0, 320).replace(/\s+\S*$/, "");
  return para;
}
/* 텍스트 모델을 못 쓰면: 화풍 영어 키워드 + 계절·날씨·원문/제목 폴백 */
function aiFallbackPrompt(inp) {
  var base = "Quiet, warm diary illustration of a calm everyday moment";
  var d = [];
  if (inp.season) d.push(inp.season + " season");
  if (inp.weather) d.push(inp.weather);
  if (d.length) base += " — " + d.join(", ");
  var o = [];
  if (inp.title) o.push(inp.title);
  if (inp.body) o.push(inp.body);
  if (o.length) base += ". From the diary: " + o.join(" / ").slice(0, 180);
  return base;
}
function aiFinalPrompt(aiText, inp) {
  var head = (aiText && String(aiText).trim()) ? String(aiText) : aiFallbackPrompt(inp);
  head = head.replace(/\s+/g, " ").trim().replace(/[.,\s]+$/, "");
  var tail = [inp.styleKey, AI_PROMPT_TAIL].filter(Boolean).join(", ");
  var out = head + ", " + tail;
  return out.length > 1900 ? out.slice(0, 1900) : out;
}
function aiImageBase64(res) {
  if (!res) return "";
  var v = res.image !== undefined ? res.image : (res.result && res.result.image);
  if (typeof v === "string") return v.replace(/\s+/g, "");
  if (v && typeof v === "object" && typeof v.length === "number") {
    var bytes = v instanceof Uint8Array ? v : new Uint8Array(v);
    var bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return bytes.length ? btoa(bin) : "";
  }
  return "";
}
function aiNeuronsText(model, usage) {
  if (!model || !usage) return 0;
  var pin = usage.prompt_tokens != null ? usage.prompt_tokens : usage.input_tokens;
  var pout = usage.completion_tokens != null ? usage.completion_tokens : usage.output_tokens;
  if (typeof pin !== "number" || typeof pout !== "number") return 0;
  return (pin * model.inRate + pout * model.outRate) / 1e6;
}
function aiErrorText(err) {
  if (!err) return "";
  if (typeof err === "string") return err;
  var parts = [];
  try { if (err.message) parts.push(String(err.message)); } catch (e) {}
  try { if (err.code !== undefined && err.code !== null) parts.push(String(err.code)); } catch (e2) {}
  try { if (err.status !== undefined && err.status !== null) parts.push(String(err.status)); } catch (e3) {}
  try { if (err.error) parts.push(typeof err.error === "string" ? err.error : JSON.stringify(err.error)); } catch (e4) {}
  try { parts.push(JSON.stringify(err)); } catch (e5) {}
  return parts.join(" ");
}
/* Cloudflare Workers AI 오류를 종류로 분류 — 3036(하루 한도) / 3040·429(용량) / 5035(유료 전용) / timeout / unknown */
function aiErrKind(err) {
  var s = aiErrorText(err);
  if (/3036|daily free allocation|used up your daily|10,?000 neurons/i.test(s)) return "quota";
  if (/5035|requires a paid|paid-only|paid plan is required|not available on the free/i.test(s)) return "paid-only";
  if (/3040|capacity temporarily exceeded|out of capacity|overloaded|too busy/i.test(s)) return "busy";
  if (/3006|request too large/i.test(s)) return "too-large";
  if (/3007|3008|timeout|timed out|aborted/i.test(s)) return "timeout";
  if (/(^|[^0-9])429([^0-9]|$)/.test(s)) return "busy";
  return "unknown";
}
function aiQuotaError() {
  var e = new Error("오늘 무료 AI 삽화 한도를 다 썼어요. 한국 시간 오전 9시에 초기화돼요.");
  e.status = 429; e.code = "daily-limit";
  return e;
}
/* 실제 생성: 텍스트 모델(체인) → 프롬프트 조립 → flux-1-schnell */
async function illustrateWithAi(env, tok, body, nowMs) {
  var inp = aiInputFromBody(body);
  if (!inp.title && !inp.body) {
    var ve = new Error("제목이나 내용이 있어야 AI 삽화를 만들 수 있어요");
    ve.status = 400; ve.code = "empty-entry";
    throw ve;
  }
  var started = nowMs || Date.now();
  var ai = env.AI;
  var aiText = "", textModel = "", textNeurons = 0, promptSource = "fallback";
  for (var i = 0; i < AI_TEXT_MODELS.length; i++) {
    var m = AI_TEXT_MODELS[i];
    try {
      var res = await ai.run(m.id, aiTextRequest(m, inp));
      var txt = aiCleanPromptText(aiTextFromResult(res));
      if (txt) {
        aiText = txt; textModel = m.id; promptSource = "ai";
        textNeurons = aiNeuronsText(m, res && res.usage);
        break;
      }
    } catch (err) {
      if (aiErrKind(err) === "quota") throw aiQuotaError();
      /* 모델 은퇴·용량·스키마 오류 → 다음 텍스트 모델 → 그래도 안 되면 폴백 프롬프트로 이미지 생성 계속 */
    }
  }
  var finalPrompt = aiFinalPrompt(aiText, inp);
  var imgRes;
  try {
    imgRes = await ai.run(AI_IMAGE_MODEL, { prompt: finalPrompt, steps: AI_IMAGE_STEPS });
  } catch (err2) {
    var k = aiErrKind(err2);
    if (k === "quota") throw aiQuotaError();
    if (k === "busy") {
      var be = new Error("지금 AI 삽화 요청이 잠시 붐비고 있어요 · 잠시 후 다시 시도해 주세요");
      be.status = 429; be.code = "ai-busy";
      throw be;
    }
    if (k === "paid-only") {
      var pe = new Error("이 이미지 모델은 지금 Cloudflare 유료 요금제에서만 쓸 수 있어요");
      pe.status = 503; pe.code = "ai-paid-only";
      throw pe;
    }
    var ge = new Error("AI 삽화를 만들지 못했어요 · 잠시 후 다시 시도해 주세요");
    ge.status = 502; ge.code = "ai-failed";
    throw ge;
  }
  var b64 = aiImageBase64(imgRes);
  if (!b64) {
    var ee = new Error("AI가 그림을 만들지 못했어요 · 다른 화풍이나 분위기로 다시 시도해 주세요");
    ee.status = 502; ee.code = "ai-empty";
    throw ee;
  }
  var totalNeurons = Math.round((AI_IMAGE_NEURONS + textNeurons) * 10) / 10;
  return {
    ok: true,
    image: "data:image/jpeg;base64," + b64,
    mimeType: "image/jpeg",
    model: AI_IMAGE_MODEL,
    prompt: finalPrompt,
    promptSource: promptSource,
    textModel: textModel,
    neurons: totalNeurons,
    neuronsBreakdown: { text: Math.round(textNeurons * 10) / 10, image: AI_IMAGE_NEURONS },
    freeNeuronsPerDay: AI_FREE_NEURONS_PER_DAY,
    dailyImagesApprox: AI_DAILY_IMAGES_APPROX,
    elapsedMs: Math.max(0, Date.now() - started),
    uid: tok.uid
  };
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
    if (url.pathname === "/ai/illustrate" && request.method === "POST") {
      try {
        const tok = await requireFirebaseUser(request, env);
        if (!env.AI || typeof env.AI.run !== "function") {
          const e = new Error("AI 삽화 기능이 아직 Worker에 연결되지 않았어요 · Cloudflare 대시보드에서 Workers AI 바인딩(AI)을 추가해 주세요");
          e.status = 503; e.code = "ai-not-configured";
          throw e;
        }
        let body = {};
        try { body = await request.json(); } catch (e) { body = {}; }
        const out = await illustrateWithAi(env, tok, body, Date.now());
        return json(200, out, pre);
      } catch (e) {
        const status = e && e.status ? e.status : 500;
        return json(status, { ok: false, code: (e && e.code) || "error", error: (e && e.message) || "요청을 처리하지 못했어요" }, pre);
      }
    }
    return json(404, { ok: false, code: "not-found", error: "없는 경로예요" }, pre);
  }
};

/* 테스트용 내부 노출(Cloudflare Workers 런타임에서는 무해) */
export const __test__ = { presignR2, deleteR2Object, signR2Get, parseListV2Xml, listR2UserStats, verifyFirebaseIdToken, uriEncode, WORKER_VERSION, R2_FREE_BYTES, STATS_MAX_PAGES, illustrateWithAi, aiInputFromBody, aiFinalPrompt, aiFallbackPrompt, aiCleanPromptText, aiTextFromResult, aiErrKind, aiNeuronsText, aiImageBase64, aiSeasonEn, aiWeatherEn, AI_IMAGE_MODEL, AI_TEXT_MODELS, AI_IMAGE_NEURONS, AI_FREE_NEURONS_PER_DAY, AI_DAILY_IMAGES_APPROX, AI_STYLE_KEYS };
