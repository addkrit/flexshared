/* หน้าแชร์การ์ด Develop Marketing (LIFF 2012947634-tsoLs8bU)
 * รวมของ 2 โปรเจค: ล็อกอิน + เก็บโปรไฟล์/สายชวน (Krit Login ID use) และแชร์ Flex ด้วย shareTargetPicker (Krit Flex Shared Line Life)
 * พารามิเตอร์: q=คีย์เวิร์ด | g=ชื่ออัลบั้ม&s=รูปที่เริ่ม , m=ข้อความที่ , i=การ์ดที่ (-1 = ทั้งชุด) , r=รหัสผู้ชวน
 */
(function (root) {
  'use strict';
  const CFG = root.SHARE_CONFIG || {};
  const KEYS = ['q', 'g', 's', 'm', 'i'];

  function params(search) {
    const u = new URLSearchParams(search || '');
    // LIFF ส่งพารามิเตอร์มาใน liff.state ตอนเปิดครั้งแรก
    const st = u.get('liff.state');
    if (st) { const inner = new URLSearchParams(st.replace(/^[^?]*\?/, '')); inner.forEach((v, k) => { if (!u.has(k)) u.set(k, v); }); }
    const p = {};
    KEYS.concat(['r']).forEach(k => { if (u.get(k) !== null && u.get(k) !== '') p[k] = u.get(k); });
    return p;
  }

  function qs(p) {
    return Object.keys(p).filter(k => p[k] !== undefined && p[k] !== null && p[k] !== '').map(k => k + '=' + encodeURIComponent(p[k])).join('&');
  }

  function liffUrl(p) {
    const s = qs(p);
    return 'https://liff.line.me/' + CFG.LIFF_ID + (s ? '?' + s : '');
  }

  function chatUrl(p) {
    if (p.q && p.q.charAt(0) !== '#') return 'https://line.me/R/oaMessage/' + encodeURIComponent(CFG.OA_ID) + '/?' + encodeURIComponent(p.q);
    return 'https://line.me/R/ti/p/' + encodeURIComponent(CFG.OA_ID);
  }

  /** ใส่ปุ่ม "แชร์ต่อ" (ฝังรหัสชวนของคนแชร์) + "คุยกับ Develop Marketing" ใต้ทุกการ์ด */
  function decorate(msg, p, myRef) {
    const m = JSON.parse(JSON.stringify(msg));
    const target = {};
    KEYS.forEach(k => { if (p[k] !== undefined) target[k] = p[k]; });
    if (myRef) target.r = myRef;
    const share = liffUrl(target);
    const chat = chatUrl(p);
    const bubbles = m.contents.type === 'carousel' ? m.contents.contents : [m.contents];
    bubbles.forEach(b => {
      const btns = [
        { type: 'button', style: 'link', height: 'sm', color: '#0B7A55', action: { type: 'uri', label: '🔗 แชร์ต่อ', uri: share } },
        { type: 'button', style: 'link', height: 'sm', color: '#0B7A55', action: { type: 'uri', label: '💬 คุยกับ Develop', uri: chat } },
      ];
      if (!b.footer) b.footer = { type: 'box', layout: 'vertical', contents: [] };
      else if (b.footer.layout !== 'vertical') b.footer = { type: 'box', layout: 'vertical', contents: [b.footer] };
      b.footer.contents = (b.footer.contents || []).filter(x => x && x.type !== 'filler');
      b.footer.contents.push(...btns);
    });
    m.altText = String(m.altText || 'Develop Marketing').slice(0, 360) + ' — แชร์โดยเพื่อนของคุณ';
    return m;
  }

  /** ภาพตัวอย่างการ์ดแบบง่าย (รูป + ข้อความแรก ๆ) */
  function preview(msg) {
    const c = msg.contents;
    const b = c.type === 'carousel' ? c.contents[0] : c;
    const texts = [];
    (function walk(o) {
      if (!o || typeof o !== 'object' || texts.length >= 3) return;
      if (o.type === 'text' && o.text) texts.push(o.text);
      Object.keys(o).forEach(k => { if (k !== 'action') walk(o[k]); });
    })(b.body || b);
    return { image: b.hero && b.hero.url ? b.hero.url : '', ratio: b.hero && b.hero.aspectRatio || '', texts: texts,
      count: c.type === 'carousel' ? c.contents.length : 1 };
  }

  async function api(path, opt) {
    const res = await fetch(CFG.BOT_API + path, opt);
    const txt = await res.text();
    try { return JSON.parse(txt); } catch (e) { return { ok: false, error: 'ระบบตอบไม่ถูกต้อง' }; }
  }

  function getCard(p) {
    const q = {};
    KEYS.forEach(k => { if (p[k] !== undefined) q[k] = p[k]; });
    return api('?api=card&' + qs(q), { method: 'GET' });
  }

  function record(action, p, extra) {
    const body = Object.assign({ liff: 'share', action: action, ref: p.r || '' }, extra || {});
    KEYS.forEach(k => { if (p[k] !== undefined) body[k] = p[k]; });
    return api('', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  }

  root.ShareCore = { params, qs, liffUrl, chatUrl, decorate, preview, getCard, record };
})(typeof window !== 'undefined' ? window : globalThis);
