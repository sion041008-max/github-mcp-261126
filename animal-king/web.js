// 웹 버전의 접속: 주소 끝 #r=코드 가 같은 사람들을 PeerJS(WebRTC)로 잇는다.
// 방장이 가운데에 서고, 나머지는 방장과만 연결해 서로의 상태를 방장이 전달한다. 게임 데이터는 서버에 남지 않는다.
{
const VER = 'fb8a54c5', PRE = 'jisang-animal-v1-', OK = /^[a-z0-9]{6,12}$/, AB = 'abcdefghjkmnpqrstuvwxyz23456789';
const pick = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => AB[v % AB.length]).join(''), inHash = () => (/^#r=([a-z0-9]{6,12})$/.exec(location.hash) || [])[1] || null;
const ses = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
const fail = text => Object.assign(new Error(text), { text });
const MSG = { none:'방을 찾지 못했어요. 친구가 게임 화면을 켜 두었는지 확인해 주세요.', net:'친구와 연결하지 못했어요. 둘 다 같은 와이파이에서 다시 해보거나, 크롬이나 사파리로 열어 보세요.', old:'이 브라우저에서는 연결할 수 없어요. 크롬이나 사파리로 열어 주세요.', full:'이 방은 가득 찼어요.', ver:'게임 버전이 서로 달라요. 둘 다 새로고침한 뒤 다시 들어와 주세요.', srv:'연결 서버에 닿지 못했어요. 인터넷을 확인하고 다시 시도해 주세요.' };

function join(name, asHost) {
  const code = name.replace(/^beast-/, ''), id = 'p' + pick(10), P = new Map(), heard = new Set(), shares = new Set(), conns = new Map();
  let mine = {}, seq = 0, peer = null, alive = true, timer = 0, last = 0, hostId = null, link = null, stock = [], lock = null, boot = 0;
  const wrap = (pid, d, me) => Object.freeze({ peer:pid, by:null, isMe:me, sameTab:me, kind:'viewer', guest:false, presence:Object.freeze(d) });
  let queued = false; const fire = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (alive) for (const h of heard) h({ peers:room.peers() }); }); };
  const put = (c, m) => { if (c?.open) try { c.send(m); } catch {} };
  const out = m => asHost ? conns.forEach((x, c) => x.id && put(c, m)) : put(link, m);
  const send = () => { clearTimeout(timer); timer = 0; last = Date.now(); if (alive) out({ t:'p', id, q:++seq, d:mine, v:VER }); };
  const later = () => { if (!timer) timer = setTimeout(send, Math.max(0, 33 - (Date.now() - last))); };
  const take = m => { // 상태는 늘 통째로 오므로 늦게 온 옛것만 버리면 된다
    if (typeof m.id !== 'string' || !/^p[a-z0-9]{10}$/.test(m.id) || m.id === id || !m.d || typeof m.d !== 'object' || !(m.q > 0)) return false;
    const o = P.get(m.id); if (o && m.q <= o.q) return false; P.set(m.id, { q:m.q, seen:Date.now(), v:wrap(m.id, m.d, false) }); fire(); return true; };
  const drop = pid => { if (P.delete(pid)) fire(); };
  const share = L => { for (let i = 0; i < L.length; i += 12) out({ t:'h', L:L.slice(i, i + 12) }); };
  let early = []; const gotShare = m => { if (!Array.isArray(m.L)) return; if (!shares.size) { if (early.length < 20) early.push(m); return; } for (const h of shares) h(m.L.slice(0, 12)); };
  const room = { name, peers: () => [wrap(id, { ...mine }, true), ...[...P.values()].map(x => x.v)], connected: () => asHost ? !!peer?.open : !!link?.open,
    presence(p) { for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; mine = JSON.parse(JSON.stringify(mine)); fire(); later(); return Promise.resolve(); },
    onPeers(h) { heard.add(h); fire(); return () => heard.delete(h); }, onConnection(h) { h(true); return () => {}; },
    share(L) { stock = L; share(L); }, onShare(h) { shares.add(h); early.splice(0).forEach(gotShare); }, keep(L) { stock = L; },
    leave() { out({ t:'x', id }); alive = false; clearInterval(beat); clearTimeout(timer); lock?.release?.().catch(() => {}); setTimeout(() => peer?.destroy(), 300); return Promise.resolve(); } };
  const wake = () => { if (alive && !document.hidden) navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => {}); }; wake();
  const beat = setInterval(() => { // 바뀐 게 없어도 가끔 다시 보내서 놓친 상태를 메우고, 조용한 상대를 정리한다
    if (!alive) return; const t = Date.now(); if (t - last > 280) send();
    if (asHost) { conns.forEach((x, c) => { if (t - x.seen > 7000) { conns.delete(c); try { c.close(); } catch {} if (x.id) { drop(x.id); out({ t:'x', id:x.id }); } } }); }
    else if (link && t - link.seen > 5000) redo();
  }, 300);
  addEventListener('visibilitychange', () => { if (!alive || document.hidden) return; wake(); if (peer?.disconnected && !peer.destroyed) try { peer.reconnect(); } catch {} });
  let redo = () => {};
  return new Promise((ok, no) => {
    let settled = false; const done = () => { if (!settled) { settled = true; clearTimeout(boot); ok(room); } }, bad = k => { if (settled) return; settled = true; clearTimeout(boot); alive = false; clearInterval(beat); lock?.release?.().catch(() => {}); peer?.destroy(); no(fail(MSG[k])); };
    if (!window.Peer || !window.RTCPeerConnection) return bad('old'); let why = 'srv'; boot = setTimeout(() => bad(why), 22000);
    const opt = window.BEAST_PEER || {};
    if (asHost) {
      const open = () => { if (!alive) return; const p = peer = new Peer(PRE + code, opt);
        p.on('open', () => { ses.set('beast-mine', code); done(); });
        p.on('connection', c => { const x = { id:null, seen:Date.now() };
          c.on('open', () => { if (conns.size >= 8) { put(c, { t:'full' }); setTimeout(() => c.close(), 500); return; } conns.set(c, x); put(c, { t:'p', id, q:++seq, d:mine, v:VER }); });
          c.on('data', m => { if (!alive || !m || typeof m !== 'object' || !conns.has(c)) return; x.seen = Date.now();
            if (m.t === 'p') { if (!x.id) { if (m.id === id) return; conns.forEach((y, k) => { if (y.id === m.id && k !== c) { conns.delete(k); try { k.close(); } catch {} } }); x.id = m.id; for (const [pid, o] of P) if (pid !== m.id) put(c, { t:'p', id:pid, q:o.q, d:o.v.presence }); for (let i = 0; i < stock.length; i += 12) put(c, { t:'h', L:stock.slice(i, i + 12) }); }
              if (m.id === x.id && take(m)) conns.forEach((y, k) => k !== c && y.id && put(k, { t:'p', id:m.id, q:m.q, d:m.d })); }
            else if (m.t === 'h') { gotShare(m); conns.forEach((y, k) => k !== c && y.id && put(k, m)); }
            else if (m.t === 'x' && x.id) { conns.delete(c); drop(x.id); out({ t:'x', id:x.id }); } });
          const end = () => { if (conns.delete(c) && x.id) setTimeout(() => { if ([...conns.values()].some(y => y.id === x.id)) return; drop(x.id); out({ t:'x', id:x.id }); }, 3500); }; c.on('close', end); c.on('error', end); });
        p.on('disconnected', () => setTimeout(() => { if (alive && peer === p && !p.destroyed && p.disconnected) try { p.reconnect(); } catch {} }, 1500));
        p.on('error', e => { if (peer !== p) return; if (e.type === 'browser-incompatible') return bad('old'); if (settled) return; p.destroy(); setTimeout(open, e.type === 'unavailable-id' ? 2500 : 1500); }); }; open();
    } else {
      let gen = 0, wait = 0, miss = 0; const start = () => { if (!alive) return; const g = ++gen; clearTimeout(wait); if (peer) { const o = peer; peer = null; o.destroy(); } link = null; const p = peer = new Peer(undefined, opt);
        wait = setTimeout(() => { if (g === gen && !hostId) start(); else if (g === gen && !link?.open) start(); }, 11000);
        p.on('open', () => { if (g !== gen) return; if (!miss) why = 'net'; const c = p.connect(PRE + code, { reliable:false, serialization:'json' });
          c.on('open', () => { if (g !== gen) return; clearTimeout(wait); link = c; c.seen = Date.now(); send(); });
          c.on('data', m => { if (g !== gen || !alive || !m || typeof m !== 'object') return; c.seen = Date.now();
            if (m.t === 'full') return bad('full'); if (m.t === 'h') return gotShare(m);
            if (m.t === 'x') return drop(m.id); if (m.t !== 'p') return; if (m.v) { if (m.v !== VER) return bad('ver'); if (hostId && hostId !== m.id) drop(hostId); hostId = m.id; }
            take(m); if (m.v && m.d?.h) done(); });
          const end = () => { if (g === gen && alive) { link = null; setTimeout(() => g === gen && start(), 700); } }; c.on('close', end); c.on('error', end); });
        p.on('error', e => { if (g !== gen || !alive) return; if (e.type === 'browser-incompatible') return bad('old'); if (e.type === 'peer-unavailable') { why = 'none'; if (++miss > 4) return bad('none'); } clearTimeout(wait); wait = setTimeout(() => g === gen && start(), 1800); }); };
      redo = start; start();
    }
  });
}
const lobby = { peers: () => [], connected: () => true, onPeers: () => () => {}, onConnection: () => () => {}, presence: () => Promise.resolve(), join };
const W = window.BEAST_WEB = { room:lobby, invite:inHash(), onInvite:null, code: () => pick(8), mine: c => ses.get('beast-mine') === c, link: c => location.href.split('#')[0] + '#r=' + c, setHash(c) { try { history.replaceState(null, '', c ? '#r=' + c : location.pathname + location.search); } catch {} } };
addEventListener('hashchange', () => { const c = inHash(); if (c) { W.invite = c; W.onInvite?.(); } });
}
