/* หน้าแชร์: ขั้นตอนหลัก (โหลดหลัง LIFF SDK, config.js, share.js) */
(async function () {
  const C = window.ShareCore;
  const $ = id => document.getElementById(id);
  const show = (id, on) => $(id).classList.toggle('hide', !on);
  const fail = t => { show('loading', false); $('error').textContent = t; show('error', true); };
  const L = window.liff;
  let p = C.params(location.search);
  let me = { ref: '', shares: 0, invites: 0 };
  let card = null;
  let ctx = '';
  try {
    await L.init({ liffId: window.SHARE_CONFIG.LIFF_ID });
    p = Object.assign(C.params(location.search), p);
    if (!L.isLoggedIn()) { L.login({ redirectUri: location.href }); return; }
    const c = L.getContext() || {};
    ctx = c.type || '';
  } catch (e) {
    return fail('เปิดหน้าแชร์ไม่ได้: ' + (e.message || e) + ' — ลองเปิดลิงก์นี้ในแอป LINE');
  }
  if (!p.q && !p.g) return fail('ลิงก์ไม่ครบ ไม่รู้ว่าจะแชร์การ์ดไหน — กดปุ่ม "🔗 แชร์ต่อ" ในแชตบอทอีกครั้ง');
  const res = await C.getCard(p).catch(e => ({ ok: false, error: String(e) }));
  if (!res.ok) return fail('ดึงการ์ดไม่ได้: ' + (res.error || ''));
  card = res.message;
  const pv = C.preview(card);
  if (pv.image) { $('img').src = pv.image; show('img', true); }
  if (pv.count > 1) { $('count').textContent = 'ทั้งชุด ' + pv.count + ' การ์ด'; show('count', true); }
  $('tx').innerHTML = '';
  pv.texts.forEach(t => { const el = document.createElement('p'); el.textContent = t; $('tx').appendChild(el); });
  show('loading', false); show('view', true);
  $('chat').href = C.chatUrl(p);

  const token = (() => { try { return L.getIDToken(); } catch (e) { return null; } })();
  C.record('open', p, { idToken: token, title: res.title, ctx: ctx }).then(r => {
    if (r && r.ok) { me = r; $('who').textContent = r.name ? 'สวัสดีคุณ ' + r.name + ' 🙏 กดปุ่มด้านบนแล้วเลือกเพื่อนได้เลย' : ''; }
  }).catch(() => {});

  if (!L.isApiAvailable('shareTargetPicker')) {
    $('share').disabled = true;
    $('who').textContent = 'เครื่องนี้ยังแชร์ไม่ได้ — อัปเดตแอป LINE แล้วลองใหม่';
  }

  async function doShare() {
    $('share').disabled = true;
    try {
      const msg = C.decorate(card, p, me.ref);
      const r = await L.shareTargetPicker([msg], { isMultiple: true });
      if (r && r.status === 'success') {
        const rec = await C.record('share', p, { idToken: token, title: res.title, ctx: ctx }).catch(() => null);
        if (rec && rec.ok) me = rec;
        $('nShare').textContent = me.shares || 1; $('nInvite').textContent = me.invites || 0;
        show('view', false); show('done', true);
      }
    } catch (e) {
      $('who').textContent = 'แชร์ไม่สำเร็จ: ' + (e.message || e);
    }
    $('share').disabled = false;
  }
  $('share').onclick = doShare;
  $('again').onclick = () => { show('done', false); show('view', true); doShare(); };
  $('copy').onclick = async () => {
    const t = {}; ['q', 'g', 's', 'm', 'i'].forEach(k => { if (p[k] !== undefined) t[k] = p[k]; }); if (me.ref) t.r = me.ref;
    const url = C.liffUrl(t);
    try { await navigator.clipboard.writeText(url); $('copy').textContent = '✅ คัดลอกแล้ว'; } catch (e) { prompt('คัดลอกลิงก์นี้', url); }
  };
  $('close').onclick = () => { try { L.closeWindow(); } catch (e) { history.back(); } };
})();
