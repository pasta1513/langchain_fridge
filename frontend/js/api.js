/* =========================================================
   api.js — FastAPI(langchain_fridge) 호출 전용
   ---------------------------------------------------------
   · 백엔드 API 명세 그대로 사용 (URL·Method 변경 없음)
     재료  : POST /ingre · GET /ingre/search · GET /ingre/{id} · PUT /ingre/update/{id} · DELETE /ingre/delete/{id}
     레시피: POST /recipe · GET /recipe/search · GET /recipe/{id} · PUT /recipe/update/{id} · DELETE /recipe/delete/{id}
     승인  : POST /agent/resume
   · 기본 경로 '/api' → server.py 프록시 → http://127.0.0.1:1218
     백엔드는 5500 포트 CORS를 허용하므로 window.FRIDGE_API_BASE 로 직접 주소를 지정해도 된다.
   · 생성/검색/수정/삭제 응답 = {status, messages | actions}
     → { text, pendingTools, status } 로 풀어서 돌려준다. text는 표시용 문자열로만 쓴다.
     → status 'pending'(수정·삭제 승인 대기)이면 agent.resume(approve|reject)로 이어서 처리한다.
   · 상세 조회(GET /ingre/{id}, GET /recipe/{id})만 JSON 객체로 처리한다.
   ========================================================= */
window.FridgeAPI = (function () {
  'use strict';

  var BASE = (window.FRIDGE_API_BASE || '/api').replace(/\/$/, '');
  var TIMEOUT_MS = 150000; // LLM 에이전트는 응답이 오래 걸릴 수 있다

  function ApiError(kind, message, status, detail) {
    this.name = 'ApiError';
    this.kind = kind;       // network | timeout | notfound | invalid | server | format | busy
    this.message = message; // 사용자에게 보여줄 한국어 메시지
    this.status = status || 0;
    this.detail = detail || '';
  }
  ApiError.prototype = Object.create(Error.prototype);

  function buildUrl(path, params) {
    var url = BASE + path;
    if (params) url += '?' + new URLSearchParams(params).toString();
    return url;
  }

  function pickDetail(body) {
    // 오류 응답 {"detail": "..."} 에서 설명 문자열만 꺼낸다
    try {
      var v = JSON.parse(body);
      if (v && typeof v.detail === 'string') return v.detail;
      if (v && Array.isArray(v.detail)) return v.detail.map(function (d) { return d.msg; }).join(', ');
    } catch (e) { /* plain text */ }
    return (body || '').trim();
  }

  function errorFromStatus(status, body, isProxyError) {
    var detail = pickDetail(body);
    if (status === 404) {
      // FastAPI의 404는 {"detail": ...} JSON이다. HTML 404(Live Server 등 /api 프록시 없이 띄운 경우)를
      // '데이터 없음'으로 처리하면 저장해 둔 재료 목록이 지워지므로 연결 문제로 구분한다.
      var fromApi = false;
      try { var j = JSON.parse(body); fromApi = !!j && typeof j === 'object' && 'detail' in j; } catch (e) { /* not json */ }
      if (!fromApi) return new ApiError('network', 'API 경로를 찾을 수 없어요. 프론트를 python3 server.py로 실행했는지 확인해 주세요.', status, detail);
      return new ApiError('notfound', detail || '요청한 데이터를 찾을 수 없어요.', status, detail);
    }
    if (status === 422) return new ApiError('invalid', '요청 형식이 올바르지 않아요. 입력값을 확인해 주세요.', status, detail);
    if (status === 502 || (isProxyError && status !== 504)) return new ApiError('network', '백엔드 서버에 연결할 수 없어요. FastAPI 서버(1218 포트)가 켜져 있는지 확인해 주세요.', status, detail);
    if (status === 504) return new ApiError('timeout', 'AI 응답이 너무 오래 걸려 요청을 중단했어요. 잠시 후 다시 시도해 주세요.', status, detail);
    if (status === 405) return new ApiError('server', '서버가 이 요청 방식을 지원하지 않아요.', status, detail);
    if (status >= 500) return new ApiError('server', '서버에서 요청을 처리하는 중 문제가 생겼어요. (AI 모델 연결, DB 상태를 확인해 주세요)', status, detail);
    return new ApiError('server', '요청을 처리하지 못했어요. (HTTP ' + status + ')', status, detail);
  }

  /**
   * AI 응답 본문을 "표시용 문자열"로 꺼낸다.
   * FastAPI는 str 반환값을 JSON 문자열 리터럴("...")로 직렬화하므로 따옴표/이스케이프만 풀어 준다.
   * Bedrock 응답이 content block 배열로 올 경우 text 블록만 이어 붙이고,
   * 아직 실행되지 않은 도구 호출(tool_use)은 pendingTools로 따로 돌려준다(HITL 표시용).
   * 결과는 항상 문자열로만 사용하며, 재료 데이터로 변환하지 않는다.
   */
  function decodeAgentText(body, contentType) {
    var raw = body == null ? '' : String(body);
    var result = { text: raw.trim(), pendingTools: [] };
    if (!/json/i.test(contentType || '') || !raw.trim()) return result;

    var v;
    try { v = JSON.parse(raw); } catch (e) { return result; }

    // 백엔드 agent_service 응답 형식
    //   {status: 'done',    messages: 문자열 | content block 배열}
    //   {status: 'pending', actions: [{name, args}]}   ← HITL 승인 대기
    //   {status: 'error',   messages: 문자열}          ← resume 할 작업이 없을 때 등
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.status === 'string') {
      var inner = v.messages == null ? null : decodeAgentText(JSON.stringify(v.messages), 'application/json');
      result.text = inner ? inner.text : '';
      result.status = v.status;
      if (v.status === 'pending') {
        result.pendingTools = (v.actions || []).map(function (a) { return { name: a.name, input: a.args || {} }; });
      }
      if (v.status === 'error') result.error = true;
      return result;
    }

    if (typeof v === 'string') {
      result.text = v.trim();
    } else if (Array.isArray(v)) {
      var texts = [];
      v.forEach(function (b) {
        if (typeof b === 'string') texts.push(b);
        else if (b && b.type === 'text' && typeof b.text === 'string') texts.push(b.text);
        else if (b && (b.type === 'tool_use' || b.type === 'tool_call') && b.name) {
          result.pendingTools.push({ name: b.name, input: b.input || b.args || {} });
        }
      });
      result.text = texts.join('\n').trim();
    } else if (v === null) {
      result.text = '';
    } else {
      // 예상하지 못한 형태 — 원문을 그대로 보여준다
      result.text = raw.trim();
      result.unexpected = true;
    }
    return result;
  }

  function request(method, path, params, expect, jsonBody) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);
    var started = performance.now();
    var headers = { Accept: 'application/json, text/plain, */*' };
    if (jsonBody !== undefined) headers['Content-Type'] = 'application/json';

    return fetch(buildUrl(path, params), {
      method: method,
      headers: headers,
      body: jsonBody !== undefined ? JSON.stringify(jsonBody) : undefined,
      signal: controller.signal
    })
      .catch(function (err) {
        if (err && err.name === 'AbortError') {
          throw new ApiError('timeout', 'AI 응답이 너무 오래 걸려 요청을 중단했어요. 잠시 후 다시 시도해 주세요.');
        }
        throw new ApiError('network', '서버에 연결할 수 없어요. 프론트 서버(server.py)와 FastAPI 서버가 켜져 있는지 확인해 주세요.');
      })
      .then(function (res) {
        return res.text().then(function (body) {
          clearTimeout(timer);
          var elapsed = Math.round(performance.now() - started);
          if (!res.ok) throw errorFromStatus(res.status, body, res.headers.get('X-Proxy-Error') === '1');

          var ctype = res.headers.get('Content-Type') || '';
          if (expect === 'json') {
            var data;
            try { data = JSON.parse(body); } catch (e) { data = null; }
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
              throw new ApiError('format', '서버 응답 형식이 예상과 달라요.', res.status, body.slice(0, 200));
            }
            return { data: data, elapsed: elapsed };
          }
          var decoded = decodeAgentText(body, ctype);
          if (decoded.error) throw new ApiError('server', decoded.text || '요청을 처리하지 못했어요.', res.status, decoded.text);
          decoded.elapsed = elapsed;
          return decoded;
        });
      })
      .finally(function () { clearTimeout(timer); });
  }

  function assertText(req) {
    var s = (req || '').trim();
    if (!s) return Promise.reject(new ApiError('invalid', '내용을 입력해 주세요.'));
    return s;
  }
  function assertId(id) {
    var n = Number(id);
    if (!Number.isInteger(n) || n < 1) return null;
    return n;
  }
  function badId() { return Promise.reject(new ApiError('invalid', '올바른 ID(1 이상의 정수)를 입력해 주세요.')); }

  function textCall(method, path, req) {
    var s = assertText(req);
    if (typeof s !== 'string') return s;
    return request(method, path, { req: s }, 'text');
  }

  /* 재료·레시피 라우터는 같은 모양이다: POST '' · GET /search · GET /{id} · PUT /update/{id} · DELETE /delete/{id} */
  function resource(prefix) {
    return {
      create: function (req) { return textCall('POST', prefix, req); },                       // POST {prefix}?req=
      search: function (req) { return textCall('GET', prefix + '/search', req); },            // GET {prefix}/search?req=
      get: function (id) { var n = assertId(id); return n ? request('GET', prefix + '/' + n, null, 'json') : badId(); },
      update: function (id, req) { var n = assertId(id); return n ? textCall('PUT', prefix + '/update/' + n, req) : badId(); },
      remove: function (id) { var n = assertId(id); return n ? request('DELETE', prefix + '/delete/' + n, null, 'text') : badId(); }
    };
  }

  return {
    ApiError: ApiError,
    base: BASE,

    /* 서버 상태 확인 — FastAPI가 기본 제공하는 OpenAPI 문서로만 확인 (데이터 API 아님) */
    ping: function () {
      return fetch(BASE + '/openapi.json', { method: 'GET' }).then(function (r) { return r.ok; }).catch(function () { return false; });
    },

    ingre: resource('/ingre'),     // 재료
    recipe: resource('/recipe'),   // 레시피 (응답: {id, name, ingredients:[{name, amount, unit}], steps:[{step_no, content}]})


    /* 승인 대기(status: 'pending') 작업 처리 — POST /agent/resume
       decision: 'approve' | 'reject' | 'edit',  args: edit 시 바꿀 값,  message: reject 사유 */
    agent: {
      resume: function (decision, args, message) {
        var body = { decision: decision };
        if (args) body.args = args;
        if (message) body.message = message;
        return request('POST', '/agent/resume', null, 'text', body);
      }
    }
  };
})();
