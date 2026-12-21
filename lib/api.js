// 흑서방사주 - Claude API 연동
const API_URL = 'https://api.anthropic.com/v1';
const DEFAULT_MODEL = 'claude-sonnet-5-5';
const TOTAL_TIMEOUT_MS = 6 * 60 * 1000;   // 요청 하나 최대 6분
const STALL_TIMEOUT_MS = 100 * 1000;      // 100초 동안 아무 응답이 없으면 멈춘 것으로 봄

const HSApi = {
  async getSettings() {
    const s = await chrome.storage.local.get(['apiKey', 'model', 'models']);
    return { apiKey: s.apiKey || '', model: s.model || DEFAULT_MODEL, models: s.models || [] };
  },

  headers(key) {
    return {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true'
    };
  },

  // 키 확인: 모델 목록을 불러와서 유효하면 사용할 모델도 골라 둠
  async validateKey(key) {
    let res;
    try {
      res = await fetch(`${API_URL}/models?limit=100`, { headers: this.headers(key) });
    } catch (e) {
      throw new Error('인터넷 연결을 확인해 주세요.');
    }
    if (res.status === 401) throw new Error('API 키가 올바르지 않아요. 다시 확인해 주세요.');
    if (res.status === 403) throw new Error('이 키로는 접근 권한이 없어요.');
    if (!res.ok) throw new Error(`키 확인 중 문제가 생겼어요. (${res.status})`);
    const data = await res.json();
    return (data.data || []).map(m => ({ id: m.id, name: m.display_name || m.id }));
  },

  pickModel(models) {
    const ids = models.map(m => m.id);
    if (ids.includes(DEFAULT_MODEL)) return DEFAULT_MODEL;
    return ids.find(i => i.includes('sonnet')) || ids.find(i => i.includes('opus')) || ids[0] || DEFAULT_MODEL;
  },

  async request(body, signal) {
    const { apiKey, model } = await this.getSettings();
    if (!apiKey) throw Object.assign(new Error(window.HS_APP ? 'API 키가 없어요. 처음 화면의 톱니바퀴(설정)에서 키를 먼저 등록해 주세요.' : 'API 키가 없어요. 확장 아이콘을 눌러 키를 먼저 등록해 주세요.'), { code: 'NOKEY' });
    let res;
    try {
      res = await fetch(`${API_URL}/messages`, {
        method: 'POST',
        headers: this.headers(apiKey),
        body: JSON.stringify({ model, ...body }),
        signal
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error('인터넷 연결을 확인해 주세요.');
    }
    if (!res.ok) {
      let msg = '';
      try { msg = (await res.json()).error?.message || ''; } catch {}
      console.warn('[흑서방] API 오류', res.status, msg);
      if (res.status === 401) throw Object.assign(new Error(window.HS_APP ? 'API 키가 올바르지 않아요. 처음 화면의 톱니바퀴(설정)에서 다시 등록해 주세요.' : 'API 키가 올바르지 않아요. 확장 아이콘 → 설정에서 다시 등록해 주세요.'), { code: 'NOKEY' });
      if (res.status === 429) throw new Error('요청이 많아 잠시 쉬어가요. 1분 뒤 다시 시도해 주세요.');
      if (res.status === 529 || res.status >= 500) throw new Error('Claude 서버가 바빠요. 잠시 뒤 다시 시도해 주세요.');
      if (res.status === 400 && /credit/i.test(msg)) throw new Error('API 크레딧이 부족해요. Anthropic 콘솔에서 충전 상태를 확인해 주세요.');
      if (res.status === 404) throw new Error(`선택한 모델(${model})을 쓸 수 없어요. 설정에서 모델을 바꿔 주세요.`);
      throw new Error(`요청 실패 (${res.status}) ${msg}`);
    }
    return res;
  },

  // 스트리밍 응답(SSE)을 읽으며 이벤트마다 onEvent 호출. 멈춤·시간 초과 감시 포함
  async streamEvents(body, onEvent) {
    const ctrl = new AbortController();
    let stallTimer, totalTimer, reason = '';
    const arm = () => {
      clearTimeout(stallTimer);
      stallTimer = setTimeout(() => { reason = 'stall'; ctrl.abort(); }, STALL_TIMEOUT_MS);
    };
    totalTimer = setTimeout(() => { reason = 'total'; ctrl.abort(); }, TOTAL_TIMEOUT_MS);
    arm();
    try {
      const res = await this.request({ ...body, stream: true }, ctrl.signal);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        arm();
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
          for (const line of chunk.split('\n')) {
            if (!line.startsWith('data:')) continue;
            let ev;
            try { ev = JSON.parse(line.slice(5).trim()); } catch { continue; }
            if (ev.type === 'error') throw new Error(ev.error?.message || '응답 중 오류가 생겼어요.');
            onEvent(ev);
          }
        }
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        throw new Error(reason === 'stall'
          ? 'Claude가 한동안 응답하지 않았어요. 잠시 뒤 다시 시도해 주세요.'
          : '풀이가 너무 오래 걸려 멈췄어요. 설정에서 더 빠른 모델(Sonnet)로 바꾸거나 다시 시도해 주세요.');
      }
      throw e;
    } finally {
      clearTimeout(stallTimer); clearTimeout(totalTimer);
    }
  },

  // 모델이 객체·배열을 문자열로 보내는 경우가 있어 다시 풀어 줌
  normalize(v) {
    if (typeof v === 'string') {
      const t = v.trim();
      if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
        try { return this.normalize(JSON.parse(t)); } catch { return v; }
      }
      return v;
    }
    if (Array.isArray(v)) return v.map(x => this.normalize(x));
    if (v && typeof v === 'object') {
      const o = {};
      for (const [k, x] of Object.entries(v)) o[k] = this.normalize(x);
      return o;
    }
    return v;
  },

  /**
   * 정해진 JSON 구조로 받기 (스트리밍)
   * - 도구 강제 호출을 지원하지 않는 모델이면 자동 모드로 바꿔 다시 요청하고, 그 모델은 기억해 둠
   * - onProgress(받은 글자 수) 로 진행 상황 알림
   */
  async structured({ system, prompt, tool, maxTokens = 6000, onProgress }) {
    const { model } = await this.getSettings();
    const { noForceModels = [] } = await chrome.storage.local.get('noForceModels');
    let force = !noForceModels.includes(model);

    const call = async (forced) => {
      let json = '', text = '', toolName = null, stop = null, inTool = false;
      await this.streamEvents({
        max_tokens: maxTokens,
        system,
        messages: [{
          role: 'user',
          content: forced ? prompt
            : `${prompt}\n\n중요: 앞뒤 설명 글 없이, 반드시 ${tool.name} 도구를 한 번 호출해서 모든 항목을 채워 제출하세요.`
        }],
        tools: [tool],
        tool_choice: forced ? { type: 'tool', name: tool.name } : { type: 'auto' }
      }, ev => {
        if (ev.type === 'content_block_start') {
          inTool = ev.content_block?.type === 'tool_use';
          if (inTool && !toolName) toolName = ev.content_block.name;
        } else if (ev.type === 'content_block_delta') {
          if (ev.delta?.type === 'input_json_delta' && inTool) json += ev.delta.partial_json || '';
          else if (ev.delta?.type === 'text_delta') text += ev.delta.text || '';
          onProgress?.(json.length + text.length);
        } else if (ev.type === 'message_delta') {
          stop = ev.delta?.stop_reason || stop;
        }
      });
      return { json, text, toolName, stop };
    };

    let out;
    try {
      out = await call(force);
    } catch (e) {
      if (force && /tool_choice/i.test(e.message)) {
        const { noForceModels: cur = [] } = await chrome.storage.local.get('noForceModels');
        if (!cur.includes(model)) await chrome.storage.local.set({ noForceModels: [...cur, model] });
        out = await call(false);
      } else throw e;
    }

    console.log(`[흑서방] ${tool.name} 응답: 도구=${out.toolName}, 종료=${out.stop}, JSON ${out.json.length}자, 글 ${out.text.length}자`);
    if (out.stop === 'max_tokens') throw new Error('풀이가 너무 길어 중간에 잘렸어요. 다시 시도해 주세요.');

    const tryParse = s => { try { return JSON.parse(s); } catch { return null; } };
    let result = out.json ? tryParse(out.json) : null;
    if (!result && out.text) {
      const s = out.text.indexOf('{'), e = out.text.lastIndexOf('}');
      if (s >= 0 && e > s) result = tryParse(out.text.slice(s, e + 1));
    }
    if (!result) {
      console.warn('[흑서방] 해석 실패한 응답', out);
      throw new Error('풀이 결과를 읽지 못했어요. 다시 시도해 주세요.');
    }
    // 도구가 한 겹 더 감싸서 보낸 경우 (예: { input: {...} } 또는 { submit_reading: {...} })
    const props = Object.keys(tool.input_schema.properties);
    if (!props.some(k => k in result)) {
      const inner = Object.values(result).find(v => v && typeof v === 'object' && props.some(k => k in v));
      if (inner) result = inner;
    }
    const fixed = this.coerce(this.normalize(result), tool.input_schema);
    console.log(`[흑서방] ${tool.name} 정리된 결과`, fixed);
    return fixed;
  },

  // 받은 값을 약속한 구조(스키마)에 맞게 바로잡기
  ALIASES: {
    key: ['name', 'domain', 'area', 'title', 'category', '영역', '이름'],
    score: ['point', 'points', 'value', 'rating', '점수'],
    summary: ['desc', 'description', 'text', 'comment', '요약'],
    trend: ['trends', 'history', 'yearly', 'scores'],
    bullets: ['items', 'points', 'list'],
    paragraphs: ['body', 'content', 'texts'],
    desc: ['description', 'text', 'detail'],
    label: ['title', 'name'],
    when: ['time', 'period', 'date'],
    note: ['comment', 'desc', 'text']
  },
  coerce(v, schema) {
    if (!schema) return v;
    const t = schema.type;
    if (t === 'object') {
      if (typeof v === 'string') { try { v = JSON.parse(v); } catch { v = {}; } }
      if (!v || typeof v !== 'object' || Array.isArray(v)) v = {};
      const out = { ...v };
      for (const [k, ps] of Object.entries(schema.properties || {})) {
        let val = v[k];
        if (val === undefined) {
          for (const a of (this.ALIASES[k] || [])) if (v[a] !== undefined) { val = v[a]; break; }
        }
        if (val !== undefined) out[k] = this.coerce(val, ps);
      }
      return out;
    }
    if (t === 'array') {
      if (typeof v === 'string') {
        let parsed = null;
        try { parsed = JSON.parse(v); } catch {}
        v = Array.isArray(parsed) ? parsed
          : v.split(/\n+|(?:^|\s)[-•·]\s+/).map(s => s.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
      } else if (v && typeof v === 'object' && !Array.isArray(v)) {
        // { "재물운": {...}, ... } 처럼 이름표로 묶여 온 경우
        const itemProps = schema.items?.properties || {};
        v = Object.entries(v).map(([k, x]) => {
          if (x && typeof x === 'object' && 'key' in itemProps && x.key === undefined) return { key: k, ...x };
          if (typeof x !== 'object' && 'key' in itemProps && 'score' in itemProps) return { key: k, score: x };
          return x;
        });
      } else if (!Array.isArray(v)) v = v === undefined || v === null ? [] : [v];
      return v.map(x => this.coerce(x, schema.items));
    }
    if (t === 'integer' || t === 'number') {
      if (typeof v === 'number') return t === 'integer' ? Math.round(v) : v;
      const m = String(v ?? '').match(/-?\d+(\.\d+)?/);
      return m ? (t === 'integer' ? Math.round(+m[0]) : +m[0]) : v;
    }
    if (t === 'string') {
      if (Array.isArray(v)) v = v.join(' ');
      else if (v && typeof v === 'object') v = Object.values(v).join(' ');
      else if (v !== undefined && v !== null) v = String(v);
      if (schema.enum && typeof v === 'string' && !schema.enum.includes(v)) {
        const n = s => s.replace(/[\s()·]/g, '');
        const nv = n(v);
        if (nv) v = schema.enum.find(e => n(e) === nv || n(e) === nv + '운' || nv.includes(n(e)) || n(e).includes(nv)) ?? v;
      }
      return v;
    }
    return v;
  },

  // 채팅: 스트리밍으로 한 글자씩 받기
  async stream({ system, messages, maxTokens = 1500, onText }) {
    let full = '';
    await this.streamEvents({ max_tokens: maxTokens, system, messages }, ev => {
      if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
        full += ev.delta.text; onText?.(full);
      }
    });
    return full;
  }
};
