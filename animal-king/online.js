// 온라인 대결: 방을 만든 사람(방장)의 화면이 경기를 계산하고, 나머지는 조작을 보내고 상태를 받는다.
// 모든 실시간 값은 presence로 주고받는다. 보기 권한만 있는 친구도 참가할 수 있기 때문이다.
{
const W = window.BEAST_WEB || null; // 웹 버전(web.js)에서는 링크로 방에 들어온다
const $ = id => document.getElementById(id), G = window.G, store = G.store, MAXP = 4;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), clean = s => String(s ?? '').replace(/[^\p{L}\p{N} _.\-!?~]/gu, '').trim().slice(0, 10) || '이름 없음';
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), v => v.toString(36).padStart(2, '0')).join('').slice(0, 12), num = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
let room = null, ch = null, db = null, uid = store.get('uid', null) || rid(), code = null, host = false, joined = 0, view = null, back = null, linked = null, unCh = null, shared = false;
store.set('uid', uid); let animal = null; // 방에 들어와서 직접 고른다
const pages = ['lob', 'rm', 'res', 'tot'], show = p => { view = p; for (const q of pages) $(q).hidden = q !== p; if (p) $(p).scrollTop = 0; };
const nick = () => clean($('nk').value || store.get('nick', ''));
$('nk').value = store.get('nick', ''); $('nk').oninput = () => store.set('nick', $('nk').value.trim().slice(0, 10)); $('nk').onchange = () => { lobbyMe(); };

// ---------- 연결 ----------
const connect = (async () => {
  if (W) { room = W.room; linked = true; lobby(); return; }
  const c = window.claude; if (!c?.use) return linked = false;
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]).catch(() => null);
  const us = c.use('user').catch(() => null), dbp = c.use('db').catch(() => null), rp = c.use('room').catch(() => null);
  dbp.then(d => { db = d; if (d) listen(); });
  const u = await wait(us, 6000), id = u?.id ? await wait(u.id(), 4000) : null; if (id) uid = String(id);
  room = await wait(rp, 20000); linked = !!room; if (!room) { lobby(); return; }
  room.onPeers(() => { lobby(); rescue(); }, () => { linked = false; lobby(); }); room.onConnection?.(() => lobby(), () => {}); lobbyMe(); lobby();
})();
const lobbyMe = () => room?.presence({ nk: nick(), rm: host && code ? { c: code, n: cur().length, s: G0?.s === 'play' ? 1 : 0 } : null }).catch(() => {});
function lobby() {
  if (view !== 'lob') return; if (W) { $('lh').hidden = $('rl').hidden = true; $('ls').textContent = Date.now() < noteT ? note : W.invite ? '친구가 보낸 방이에요. 이름을 적고 들어가세요.' : '방을 만들고 링크를 보내면 친구가 바로 들어와요.'; $('mk').textContent = busyIn ? '연결하는 중' : W.invite ? '방에 들어가기' : '방 만들기'; $('mk').disabled = busyIn; $('ln').textContent = '2명부터 4명까지 한 경기장에서 싸워요. 로그인이나 설치는 필요 없어요.'; $('own').hidden = !W.invite || busyIn; return; }
  const on = room?.connected?.(), rows = room ? room.peers().filter(p => p.presence?.rm?.c && !p.sameTab) : [];
  $('ls').textContent = Date.now() < noteT ? note : linked === false ? '지금은 온라인에 연결할 수 없어요. 로그인했는지, 게임을 공유받았는지 확인해 주세요.' : !on ? '연결하는 중이에요.' : `지금 ${new Set(room.peers().map(p => p.peer)).size}명이 접속해 있어요.`;
  $('mk').disabled = !on;
  $('rl').innerHTML = rows.map(p => { const r = p.presence.rm, full = r.n >= MAXP; return `<li><span class="dot" style="background:${r.s ? '#e5341d' : '#58c45a'}"></span><div><b>${esc(clean(p.presence.nk))}의 방</b><small>${num(r.n, 1, 9)}명${r.s ? ' · 대결 중' : full ? ' · 가득 참' : ' · 기다리는 중'}</small></div><button data-c="${esc(r.c)}">${r.s || full ? '구경하기' : '들어가기'}</button></li>`; }).join('') || '<li><span></span><div><small>아직 열린 방이 없어요. 방을 만들면 친구 화면에 바로 나타나요.</small></div></li>';
}

// ---------- 방 ----------
let busyIn = false, note = '', noteT = 0; const tell = s => { note = s; noteT = Date.now() + 8000; lobby(); };
let G0 = null, inbox = {}, seenAt = {}, lastOut = '', outT = 0, noticed = '';
const cur = () => { // 방 사람들: 방장 먼저, 들어온 순서
  if (!ch) return []; return ch.peers().filter(p => p.presence?.c === code && p.presence.t).map(p => ({ peer: p.peer, me: p.sameTab, h: !!p.presence.h, u: String(p.by || p.presence.u || p.peer).slice(0, 80), n: clean(p.presence.n), a: BY[p.presence.a] ? p.presence.a : null, t: +p.presence.t || 0, p: p.presence }))
    .sort((a, b) => b.h - a.h || a.t - b.t || (a.peer < b.peer ? -1 : 1)); };
const hostPeer = () => cur().find(p => p.h);
async function enter(c, asHost) {
  if (!room) return; code = c; host = asHost; joined = Date.now(); G0 = null; ran = null; G.wake(); $('mk').disabled = true;
  if (W) { busyIn = true; lobby(); }
  try { ch = await room.join('beast-' + c, asHost); shared = false; } catch (e) { if (W) { busyIn = false; code = null; host = false; tell(e?.text || '연결하지 못했어요. 다시 시도해 주세요.'); return; } ch = room; shared = true; }
  if (W) { busyIn = false; W.setHash(c); W.invite = null; ch.onShare(L => { let n = 0; for (const m of L) if (!hist.has(m?.id) && add(m)) n++; if (n) keep(); }); ch.share([...hist.values()].sort((a, b) => b.at - a.at).slice(0, 90)); }
  await ch.presence({ c, u: uid, n: nick(), a: animal, t: joined, h: asHost ? 1 : 0, ld: null, p: null, g: null }).catch(() => {});
  if (asHost) { G0 = { s: 'wait' }; push(); } unCh = ch.onPeers(changed, lost); lobbyMe(); show('rm'); roomView();
}
function exit(to = 'lob') {
  unCh?.(); unCh = null; const o = ch; ch = null; const was = code; code = null; host = false; G0 = null; ran = null;
  if (o) { o.presence({ c: null, u: null, n: null, a: null, t: null, h: null, ld: null, p: null, g: null }).catch(() => {}); if (o !== room) o.leave?.().catch(() => {}); }
  if (W) W.setHash(null); lobbyMe(); if (G.mode !== 'menu') G.menu(); show(to); if (to === 'lob') lobby();
}
const lost = () => { if (!ch) return; exit('lob'); tell('방과 연결이 끊어졌어요. 다시 들어가 주세요.'); };
const push = () => ch?.presence({ g: G0 }).catch(() => {});
let absent = 0;
function changed() {
  if (!ch) return; const h = hostPeer();
  if (!host) {
    if (!h) { absent ||= Date.now(); } else { absent = 0; const g = h.p.g; if (g) guestSee(g); }
  }
  if (view === 'rm') roomView(); if (view === 'res') again(); if (host) { const n = cur().length; if (n !== changed.n) { changed.n = n; lobbyMe(); } }
}
setInterval(() => { // 방장이 사라졌는지, 기록이 남았는지 확인
  if (ch && !host && absent && Date.now() - absent > 6000) { absent = 0; const mid = ran && !ran.done; exit('lob'); tell(mid ? '방장이 나가서 이번 대결은 무효가 됐어요.' : '방장이 방을 닫았어요.'); }
  flush();
}, 1500);
function roomView() {
  const L = cur(), h = L[0]; $('rt').textContent = h?.h ? h.n + '의 방' : '대기실';
  $('pl').innerHTML = L.map((p, i) => `<li class="${p.me ? 'me' : ''}"><span class="dot" style="background:${G.PC[i] || '#cbbf9a'}"></span><div><b>${esc(p.n)}</b><small>${i >= MAXP ? '이번 판은 구경' : p.a ? BY[p.a].n : '고르는 중'}</small></div><span>${p.h ? '방장' : p.me ? '나' : ''}</span></li>`).join('');
  $('iv').hidden = !W; $('an').innerHTML = BEASTS.map(a => `<button data-a="${a.id}" aria-pressed="${a.id === animal}">${G.SH(a)}</button>`).join('');
  $('ai').textContent = !animal ? '' : `${BY[animal].trait} 기술은 ${BY[animal].sk.map(k => k.n).join(', ')}.`;
  const n = L.length, playing = h?.p.g?.s === 'play'; $('st').hidden = !host; $('st').disabled = n < 2 || L.slice(0, MAXP).some(p => !p.a);
  $('rs').textContent = playing && !host ? '대결이 진행 중이에요. 곧 화면이 열려요.' : n < 2 ? (W ? '링크를 보내고 이 화면을 켜 두세요.' : '친구가 들어오기를 기다리고 있어요.') : !animal ? '동물을 고르세요.' : L.slice(0, MAXP).some(p => !p.a) ? '친구가 동물을 고르고 있어요.' : host ? `${Math.min(n, MAXP)}명 모두 골랐어요. 시작하세요.` : '방장이 시작하기를 기다리고 있어요.';
}
$('an').onclick = e => { const b = e.target.closest('button'); if (!b) return; animal = b.dataset.a; ch?.presence({ a: animal }).catch(() => {}); roomView(); };

// ---------- 경기 ----------
let ran = null;
$('st').onclick = () => {
  const L = cur().slice(0, MAXP); if (!host || L.length < 2 || L.some(p => !p.a)) return;
  G0 = { s: 'play', id: rid(), pl: L.map(p => p.peer), an: L.map(p => p.a), nm: L.map(p => p.n), un: L.map(p => p.u), f: null, ev: [], w: 0, cd: 4 };
  begin(G0, L.findIndex(p => p.me));
};
function begin(g, me) {
  ran = { id: g.id, g, me, done: false, seq: 0, evs: [], w: 0, sendT: 0, buf: [], rt: null, seen: 0, stale: 0, t0: Date.now(), gone: {}, holdMsg: 0 }; inbox = {}; show(null);
  const o = { guest: !host, cd: 4, tick: host ? hostTick : guestTick, inp, sent, ready, finish: () => { if (host && !G0.r) G0.r = 1; result(); }, leave: () => exit('lob') };
  G.start(false, { ids: g.an, me, names: g.nm, net: o }); ran.o = o; G.count = 4; G.sim.f.forEach((f, i) => { if (i !== me || !host) f.lag = host && i !== me ? .12 : 0; });
  ch.presence({ ld: g.id }).catch(() => {}); if (host) { push(); lobbyMe(); }
}
const byPeer = id => ch?.peers().find(p => p.peer === id && p.presence?.c === code);
const ready = () => Date.now() - ran.t0 > 12000 || ran.g.pl.every((id, i) => i === ran.me || !byPeer(id) || byPeer(id).presence.ld === ran.id);
const KS = ['atk', 'def', 's1', 's2'];
function inp(i) { // 원격 조작: 누른 횟수를 함께 받아서 짧게 눌러도 놓치지 않는다
  const q = byPeer(ran.g.pl[i])?.presence.p, b = inbox[i] ||= { n: [0, 0, 0, 0], q: [0, 0, 0, 0], on: [0, 0, 0, 0] }, r = { x: 0, z: 0 }; if (!Array.isArray(q)) return r;
  r.x = num(q[0], -1, 1); r.z = num(q[1], -1, 1);
  KS.forEach((k, j) => { const c = q[2 + j * 2] | 0, held = !!q[3 + j * 2]; if (c > b.n[j]) { b.q[j] = Math.min(3, b.q[j] + c - b.n[j]); b.n[j] = c; b.on[j] ||= 0; }
    if (b.on[j] > 0) { b.on[j]--; r[k] = true; } else if (b.on[j] < 0) { b.on[j]++; r[k] = false; } else if (b.q[j] > 0) { if (b.was?.[j]) { r[k] = false; b.on[j] = 0; } else { b.q[j]--; b.on[j] = 3; r[k] = true; } } else r[k] = held; });
  b.was = KS.map(k => r[k]); return r;
}
function sent(ev) { for (const e of ev) ran.evs.push([++ran.seq, ran.w, e]); }
function hostTick(dt) {
  const R = ran, s = G.sim; R.w += dt; R.sendT -= dt; R.g.pl.forEach((id, i) => { if (i === R.me || s.f[i].pips <= 0) return; if (byPeer(id)) R.gone[i] = 0; else if ((R.gone[i] = (R.gone[i] || 0) + dt) > 5) s.quit(i); });
  if (s.over && !G0.r) { G0.r = award(s).map(a => [a.i, a.r, a.k, a.s, a.up, a.q]); G0.dur = Math.round(s.time); G0.at = Date.now(); G0.why = s.over.why === '시간 종료' ? 1 : 0; }
  if (R.sendT > 0) return; R.sendT = .05; R.evs = R.evs.filter(e => R.w - e[1] < 1.2).slice(-16);
  Object.assign(G0, { f: pack(s), ev: R.evs.map(e => [e[0], Math.round(e[1] * 100) / 100, e[2]]), w: Math.round(R.w * 1000) / 1000, cd: Math.max(0, Math.round(G.count * 10) / 10), tm: Math.round(s.time * 10) / 10, hv: s.hives.map(h => h > 0 ? 1 : 0) }); push();
}
function guestSee(g) {
  if (g.s === 'play' && Array.isArray(g.an) && g.an.length >= 2 && g.an.length <= MAXP && g.an.every(a => BY[a]) && Array.isArray(g.pl)) {
    if (!ran || ran.id !== g.id) { if (g.r) return; const meI = g.pl.indexOf(cur().find(p => p.me)?.peer); begin({ ...g, nm: g.an.map((_, i) => clean(g.nm?.[i])) }, meI); }
    const R = ran; if (Array.isArray(g.f) && g.f.length === g.an.length && (!R.buf.length || g.w > R.buf.at(-1).w)) { R.buf.push({ w: g.w, f: g.f, cd: g.cd, tm: g.tm, hv: g.hv, ev: g.ev }); if (R.buf.length > 30) R.buf.shift(); R.stale = 0; }
    if (g.r) { R.g.r = g.r; R.g.dur = g.dur; R.g.at = g.at; R.g.why = g.why; }
  }
}
const cnt = [0, 0, 0, 0], prev = [0, 0, 0, 0];
function guestTick(dt) {
  const R = ran, s = G.sim; if (R.me >= 0) { const c = G.input(), p = [Math.round(c.x * 50) / 50, Math.round(c.z * 50) / 50]; KS.forEach((k, j) => { const on = c[k] ? 1 : 0; if (on && !prev[j]) cnt[j]++; prev[j] = on; p.push(cnt[j], on); }); const key = p.join(); if (key !== lastOut) { lastOut = key; ch?.presence({ p }).catch(() => {}); } }
  R.stale += dt; if (R.stale > 2.5 && (R.holdMsg -= dt) < 0) { R.holdMsg = 2; G.say('방장의 연결을 기다리는 중', 2); } if (R.stale > 15 && !R.done) { absent = Date.now() - 9000; }
  const B = R.buf; if (!B.length) return; const last = B.at(-1), target = last.w - .1 + R.stale; if (R.rt == null || Math.abs(target - R.rt) > .5) R.rt = target; else R.rt += dt + (target - R.rt) * Math.min(1, dt * 4);
  let i = B.length - 1; while (i > 0 && B[i - 1].w > R.rt) i--; const b = B[i], a = B[Math.max(0, i - 1)], span = b.w - a.w, k = span > 0 ? num((R.rt - a.w) / span, 0, 1) : 1;
  unpack(s, a.f, b.f, k, span); s.time = +b.tm || 0; s.hives = (b.hv || [0, 0]).map(Number); R.o.cd = b.cd;
  for (const e of last.ev || []) if (e[0] > R.seen && e[1] <= R.rt + .03) { R.seen = e[0]; const v = e[2]; if (v && typeof v.k === 'string' && (v.i == null || s.f[v.i]) && (v.o == null || s.f[v.o])) s.ev.push(v); }
  if (R.g.r && !s.over && (s.f.filter(f => f.pips > 0).length < 2 || R.stale > .5 || R.g.why)) { s.over = { win: R.g.r[0]?.[0] || 0, why: '' }; if (!s.ev.some(e => e.k === 'over')) s.ev.push({ k: 'over' }); R.seen = 1e9; }
}

// ---------- 대결 순위 ----------
function result() {
  const R = ran; if (!R) return; R.done = true; const g = host ? G0 : R.g, L = (Array.isArray(g.r) ? g.r : []).map(r => ({ i: num(r[0], 0, 3) | 0, r: num(r[1], 1, 4) | 0, k: num(r[2], 0, 99) | 0, s: num(r[3], 0, 200) | 0, up: num(r[4], 0, 90) | 0, q: r[5] ? 1 : 0 })).filter(r => g.an[r.i]);
  const w = L[0], m = L.find(r => r.i === R.me);
  $('rw').textContent = !w ? '결과를 받지 못했어요.' : m?.r === 1 ? '이번 대결의 지상 최강은 나!' : `${clean(g.nm[w.i])}, ${BY[g.an[w.i]].n}의 승리예요.${g.why ? ' 시간이 끝나 남은 기회와 버팀으로 정했어요.' : ''}`;
  $('ro').innerHTML = L.map(r => `<li class="${r.r === 1 ? 'win' : ''} ${r.i === R.me ? 'me' : ''}"><span class="rk">${r.r}</span><div><b>${esc(clean(g.nm[r.i]))}</b><small>${BY[g.an[r.i]].n} · 쓰러뜨림 ${r.k}회${r.q ? ' · 연결 끊김' : ''}${r.up ? ` · 체급 뒤집기 +${r.up}` : ''}</small></div><span class="pt">+${r.s}<small>점</small></span></li>`).join('');
  if (L.length) save({ id: R.id, at: num(g.at, 1.7e12, Date.now() + 6e5) || Date.now(), dur: num(g.dur, 0, 400), p: L.map(r => ({ u: String(g.un?.[r.i] || '').slice(0, 80), n: clean(g.nm[r.i]), a: g.an[r.i], r: r.r, k: r.k, s: r.s, q: r.q })) });
  (m?.r === 1 ? [523, 659, 784, 1046] : [392, 440, 523]).forEach((f, i) => setTimeout(() => G.tone(f, f, .35, .12, 'triangle'), i * 130)); show('res'); again(); mine();
}
const again = () => { const w = host || hostPeer(); $('ag').disabled = !w; $('ag').textContent = w ? '한 판 더' : '방장이 나갔어요'; };
$('ag').onclick = () => { if (host) { G0 = { s: 'wait' }; push(); lobbyMe(); } G.menu(); ran = host ? null : ran; show('rm'); roomView(); };
function mine() { const T = tally(), i = T.p.findIndex(p => p.u === uid || p.u === myBy()); $('rv').textContent = i < 0 ? '' : `내 종합 순위 ${i + 1}위 · 누적 ${T.p[i].s}점`; }
const myBy = () => ch?.peers().find(p => p.sameTab)?.by || room?.peers().find(p => p.sameTab)?.by || uid;

// ---------- 기록과 종합 랭킹 ----------
let hist = new Map(), remote = null, wrote = new Set(), noWrite = false; const local = store.get('hist', []); for (const m of Array.isArray(local) ? local : []) add(m);
function add(m) { // 받은 기록은 모양을 확인하고 쓴다
  if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.id) || !Array.isArray(m.p) || m.p.length < 2 || m.p.length > 4 || !m.p.every(p => p && BY[p.a] && p.u)) return;
  hist.set(m.id, { id: m.id, at: num(m.at, 0, 9e12), dur: num(m.dur, 0, 400), p: m.p.map(p => ({ u: String(p.u).slice(0, 80), n: clean(p.n), a: p.a, r: num(p.r, 1, 4) | 0, k: num(p.k, 0, 99) | 0, s: num(p.s, 0, 200) | 0, q: p.q ? 1 : 0 })).sort((a, b) => a.r - b.r) }); return true;
}
const keep = () => { const L = [...hist.values()].sort((a, b) => b.at - a.at); store.set('hist', L.slice(0, 400)); if (W) ch?.keep(L.slice(0, 90)); };
let pend = store.get('pend', []); if (!Array.isArray(pend)) pend = [];
function save(m) { if (!add(m)) return; keep(); if (W || remote?.has(m.id)) return; m.w = host ? 0 : Date.now() + 4000; pend = pend.filter(x => x.id !== m.id).concat(m).slice(-12); store.set('pend', pend); flush(); }
let busy = false; async function flush() { // 저장 권한이 있는 화면이 공용 기록에 남긴다. 같은 대결은 같은 이름이라 중복되지 않는다
  if (remote) { const n = pend.length; pend = pend.filter(m => !remote.has(m.id)); if (n !== pend.length) { store.set('pend', pend); tellPend(); } }
  if (busy || !db || !remote || noWrite || !pend.length) return; const m = pend.find(x => (x.w || 0) < Date.now() && !wrote.has(x.id)); if (!m) return; busy = true;
  try { await db.doc('matches/' + m.id).set({ id: m.id, at: m.at, dur: m.dur, p: m.p }); wrote.add(m.id); } catch (e) { if (e?.code === 'invalid_argument') { noWrite = true; tellPend(); } else m.w = Date.now() + 8000; } busy = false;
}
const tellPend = () => room?.presence({ pd: noWrite && pend.length ? pend.slice(-3).map(({ id, at, dur, p }) => ({ id, at, dur, p })) : null }).catch(() => {});
function rescue() { // 저장 권한이 없는 친구의 기록을 대신 남긴다
  if (!remote || noWrite) return; for (const p of room.peers()) if (!p.sameTab && Array.isArray(p.presence?.pd)) for (const m of p.presence.pd.slice(0, 3)) if (m?.id && !remote.has(m.id) && !wrote.has(m.id) && !pend.some(x => x.id === m.id) && add(m)) pend.push({ ...hist.get(m.id), w: 0 });
}
function listen() { db.collection('matches').orderBy('at', 'desc').limit(1000).onSnapshot(s => { if (!s.metadata?.fromCache) remote = new Set(s.docs.map(d => d.id)); for (const d of s.docs) add({ ...d.data(), id: d.id }); flush(); if (view === 'tot') total(); if (view === 'res') mine(); }, () => { db = null; if (view === 'tot') total(); }); }
let tab = 'p', sort = 's';
function tally() {
  const P = new Map(), A = new Map(); let up = null; const L = [...hist.values()].sort((a, b) => a.at - b.at);
  for (const m of L) for (const p of m.p) { const g = (M, k, o) => { const x = M.get(k) || { ...o, g: 0, w: 0, s: 0, k: 0, r: 0, an: {} }; x.g++; x.w += p.r === 1; x.s += p.s; x.k += p.k; x.r += p.r; x.an[p.a] = (x.an[p.a] || 0) + 1; M.set(k, x); return x; }; g(P, p.u, { u: p.u }).n = p.n; g(A, p.a, { a: p.a }); for (const o of m.p) if (o.r > p.r && !o.q) { const x = BY[o.a].kg / BY[p.a].kg; if (x > 2.5 && (!up || x > up.x)) up = { x, n: p.n, a: p.a, o: o.a }; } }
  const key = { s: x => x.s, w: x => x.g < 3 ? -1 + x.w / x.g / 10 : x.w / x.g, k: x => x.k }[sort]; return { L: L.reverse(), up, all: [...P.values()].sort((a, b) => key(b) - key(a) || b.s - a.s), p: [...P.values()].sort((a, b) => b.s - a.s || b.w - a.w), a: [...A.values()].sort((a, b) => b.w / b.g - a.w / a.g || b.g - a.g) };
}
const pct = (a, b) => Math.round(a / b * 100) + '%';
function total() {
  const T = tally(), my = myBy(), i = T.p.findIndex(p => p.u === uid || p.u === my), me = T.p[i];
  $('kp').innerHTML = [[me ? i + 1 + '위' : '–', '내 순위'], [me ? me.s + '점' : '–', '내 점수'], [me ? pct(me.w, me.g) : '–', '내 승률']].map(([v, n]) => `<div><b>${v}</b><span>${n}</span></div>`).join('');
  for (const b of $('tb').children) b.setAttribute('aria-pressed', b.dataset.t === tab); for (const b of $('so').children) b.setAttribute('aria-pressed', b.dataset.s === sort); $('so').hidden = tab !== 'p';
  $('tn').textContent = (!T.L.length ? '' : tab === 'p' ? (sort === 'w' ? '3전 이상부터 승률 순위에 올라요. ' : '') : tab === 'a' ? (T.up ? `최대 이변: ${T.up.n}의 ${G.SH(BY[T.up.a])}, ${T.up.x >= 10 ? Math.round(T.up.x) : T.up.x.toFixed(1)}배 무거운 ${G.SH(BY[T.up.o])} 격파. ` : '') : '') + (W ? `이 기기와 함께 논 친구의 기록 ${T.L.length}판 기준` : remote ? `온라인 대결 ${T.L.length}판 기준` : db ? '전체 기록을 불러오는 중이에요. 지금은 이 기기의 기록만 보여요.' : '전체 기록에 연결되지 않아 이 기기에 남은 기록만 보여요.');
  const fav = x => BY[Object.entries(x.an).sort((a, b) => b[1] - a[1])[0][0]];
  $('tl').innerHTML = !T.L.length ? '<li><span></span><div><b>아직 기록이 없어요</b><small>온라인 대결을 한 판 하면 여기에 순위가 생겨요.</small></div></li>'
    : tab === 'p' ? T.all.slice(0, 100).map((x, j) => `<li class="${j === 0 ? 'win' : ''} ${x === me || x.u === me?.u ? 'me' : ''}"><span class="rk">${j + 1}</span><div><b>${esc(x.n)}</b><small>${x.g}전 ${x.w}승 · 승률 ${pct(x.w, x.g)} · 평균 ${(x.r / x.g).toFixed(1)}위</small><small>쓰러뜨림 ${x.k}회 · 주로 ${G.SH(fav(x))}</small></div><span class="pt">${sort === 'w' ? pct(x.w, x.g) : sort === 'k' ? x.k + '<small>회</small>' : x.s + '<small>점</small>'}</span></li>`).join('')
    : tab === 'a' ? T.a.map((x, j) => `<li><span class="rk">${j + 1}</span><div><b>${BY[x.a].n}</b><small>${x.g}번 출전 · ${x.w}승 · 쓰러뜨림 ${x.k}회</small></div><span class="pt">${pct(x.w, x.g)}</span><div class="meter"><u style="width:${x.w / x.g * 100}%"></u></div></li>`).join('')
    : T.L.slice(0, 30).map(m => { const d = new Date(m.at); return `<li><span></span><div><b>${esc(m.p[0].n)} 승리</b>${m.p.map(p => `<small>${p.r}위 ${esc(p.n)} · ${G.SH(BY[p.a])} · +${p.s}점</small>`).join('')}</div><small>${d.getMonth() + 1}월 ${d.getDate()}일</small></li>`; }).join('');
}
const openTotal = () => { back = view; show('tot'); total(); };
$('tb').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; total(); } }; $('so').onclick = e => { const b = e.target.closest('button'); if (b) { sort = b.dataset.s; total(); } };
$('rk').onclick = $('rr').onclick = openTotal; $('tx').onclick = () => { show(back); if (back === 'res') { again(); mine(); } };
$('gn').onclick = () => { animal = null; show('lob'); lobbyMe(); lobby(); };
const inviteLink = async () => { const u = W.link(code), b = $('iv'), say = t => { b.textContent = t; setTimeout(() => b.textContent = '친구에게 링크 보내기', 2500); };
  if (navigator.share) try { await navigator.share({ title:'지상최강전', text:'동물 하나 골라서 붙자!', url:u }); return; } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(u); say('링크를 복사했어요'); } catch { $('il').hidden = false; $('il').value = u; $('il').select(); say('아래 링크를 복사하세요'); } };
$('iv').onclick = inviteLink;
const named = () => { if (store.get('nick', '')) return true; $('nk').focus(); $('ls').textContent = '먼저 이름을 적어 주세요.'; return false; };
$('mk').onclick = () => named() && (W?.invite ? enter(W.invite, W.mine(W.invite)) : enter(W ? W.code() : rid(), true)); $('own').onclick = () => { W.invite = null; W.setHash(null); lobby(); }; $('rl').onclick = e => { const b = e.target.closest('button'); if (b && named() && /^[a-z0-9]{4,20}$/.test(b.dataset.c)) enter(b.dataset.c, false); };
for (const b of document.querySelectorAll('[data-x]')) b.onclick = () => { if (b.dataset.x === 'room') { const done = view === 'res'; exit(done ? null : 'lob'); } else { show(null); G.go("pal"); } };
addEventListener('pagehide', () => { if (host) ch?.presence({ h: null, t: null }).catch(() => {}); });
const invited = () => { if (W?.invite && !ch && !busyIn) { animal = null; G.go('pal'); show('lob'); lobby(); } }; if (W) { W.onInvite = invited; invited(); }
window.__o = { get ran() { return ran; }, get hist() { return hist; }, cur, tally };
}
