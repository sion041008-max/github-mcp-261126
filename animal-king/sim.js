// 지상최강전 — 동물 수치와 전투 규칙. 화면과 무관해서 node에서도 돌아간다.
// kg, kmh, jump(m), fov(도), arc(머리·앞발이 닿는 좌우 폭, 도)는 실제 동물의 대략값이다.
// arc와 fov는 근사치, w(무기 계수)와 len(몸집 표시)은 게임용으로 조정한 값이다.
const BEASTS = [
  { id:'hare', n:'멧토끼', kg:4.5, kmh:70, jump:2, fov:360, arc:120, w:.55, len:.62, atk:'box', trait:'사방을 봐서 사각이 없어요. 회피가 가장 자주 돌아와요.' },
  { id:'badger', n:'벌꿀오소리', kg:11, kmh:30, jump:.5, fov:240, arc:160, w:1.5, len:.8, atk:'bite', trait:'헐렁하고 두꺼운 가죽. 사각 공격과 벌이 잘 안 통해요.' },
  { id:'cheetah', n:'치타', kg:50, kmh:93, jump:2.5, fov:210, arc:130, w:.9, len:1.35, atk:'swipe', trait:'가장 빠르지만 달리면 금방 뜨거워져요.' },
  { id:'tiger', n:'호랑이', kg:200, kmh:65, jump:3, fov:200, arc:140, w:1.35, len:1.95, atk:'swipe', trait:'사각에서 덮치면 피해가 더 커요.' },
  { id:'bear', n:'회색곰', kg:270, kmh:56, jump:1, fov:210, arc:150, w:1.35, len:2.0, atk:'swipe', trait:'두꺼운 지방 덕분에 잘 안 쓰러져요.' },
  { id:'giraffe', n:'기린', kg:1100, kmh:55, jump:0, fov:330, arc:200, w:1.25, len:3.0, atk:'kick', trait:'긴 다리 발차기. 가장 멀리 닿아요.' },
  { id:'rhino', n:'흰코뿔소', kg:2200, kmh:50, jump:0, fov:290, arc:90, w:1.4, len:3.7, atk:'gore', trait:'돌진이 가장 세지만, 달리는 중엔 거의 못 꺾어요.' },
  { id:'elephant', n:'아프리카코끼리', kg:6000, kmh:24, jump:0, fov:310, arc:170, w:1.2, len:6.0, atk:'trunk', trait:'코로 넓게 휩쓸어요. 벌을 아주 무서워해요.' }
];
// 체중에서 계산해 내는 값. 큰 동물일수록 느리게 돌고, 열이 잘 쌓이고, 부딪히면 크게 다친다.
for (const a of BEASTS) {
  const m = a.kg, lg = Math.log10(m);
  a.size = 2.05 * Math.sqrt(a.len);           // 화면 몸길이(격차를 제곱근으로 줄임)
  a.scale = a.size / a.len;
  a.r = a.size * .25;
  a.spd = 2.6 + a.kmh * .045;
  a.cspd = 6.5 + a.kmh * .085;
  a.turn = 9 * Math.pow(m, -.18);
  a.steer = a.turn * (a.id === 'rhino' ? .1 : .2);
  a.wind = .34 + .1 * lg;                     // 돌진 준비 시간
  a.recov = .22 + .13 * lg;                   // 헛돌진 뒤 멈추는 시간
  a.tapw = .1 + .045 * lg; a.tapr = .16 + .07 * lg;
  a.reach = a.size * (a.id === 'giraffe' ? .72 : a.id === 'elephant' ? .66 : .56) + .35;
  a.hot = Math.pow(m, .2) * (a.id === 'cheetah' ? 1.9 : 1);
  a.cool = 9 * Math.pow(m, -.06);
  a.crash = 21 * Math.pow(m, .135);
  a.mud = Math.max(.3, Math.min(1, 1.12 - .22 * lg));
  a.tough = a.id === 'bear' ? 1.3 : a.id === 'badger' ? 1.35 : 1;
  a.leap = a.jump > 0;
  a.dcd = a.id === 'hare' ? .75 : 1.15;
}
// 기술: 모두 그 동물이 실제로 쓰는 공격·방어 행동. b 기본 피해, w 준비, hits 판정 시점, cd 재사용 대기, back 뒤쪽 공격
const SK = {
  hare: [
    { id:'box', n:'앞발 복싱', bt:'앞발<br>복싱', t:'strike', w:.16, hits:[.16, .31, .46], dur:.66, b:6, cap:20, arc:130, far:.1, ht:.45, cd:5, cost:1, real:'암컷 멧토끼는 뒷발로 일어서 앞발로 상대를 때려 쫓아내요.', eff:'빠르게 세 번 때려요. 피해는 작지만 상대 체온을 올려요.' },
    { id:'hind', n:'뒷발 차기', bt:'뒷발<br>차기', t:'strike', back:1, w:.1, hits:[.1, .16], dur:.44, b:18, cap:34, arc:170, far:.35, hop:1, kb:1.3, cd:4, cost:1.2, real:'싸울 때 뛰어오르며 힘센 뒷다리로 차요.', eff:'뒤에 있는 상대를 차고 그 힘으로 앞으로 튀어 나가요. 쫓길 때 쓰세요.' }],
  badger: [
    { id:'grip', n:'물고 늘어지기', bt:'물고<br>늘어지기', t:'latch', w:.18, dur:.5, b:6.5, tick:.42, max:2.3, cd:7, cost:1.4, real:'한번 물면 좀처럼 놓지 않는 것으로 알려져 있어요.', eff:'달라붙어 계속 물어요. 큰 상대는 끌고 다니며 움직이니 바위에 박히기 전에 끝내세요.' },
    { id:'stink', n:'악취 뿜기', bt:'악취<br>뿜기', t:'stink', w:.26, dur:.6, R:3.3, cd:10, cost:1, real:'항문 주머니를 뒤집어 숨 막히는 냄새를 뿜어요.', eff:'가까운 상대를 3초 동안 느리게 하고 돌진과 기술을 막아요.' }],
  cheetah: [
    { id:'trip', n:'발 걸기', bt:'발<br>걸기', t:'trip', w:.1, dur:.46, b:9, cap:22, arc:140, far:.45, lunge:1.5, cd:5, cost:1, real:'앞발의 며느리발톱을 걸어 달아나는 먹이를 넘어뜨려요.', eff:'움직이는 상대만 넘어져요. 넘어지면 바로 목 조르기로 이어 가세요.' },
    { id:'throat', n:'목 조르기', bt:'목<br>조르기', t:'latch', open:1, choke:1, w:.12, dur:.45, b:4.5, tick:.42, max:2.2, cd:6, cost:1, real:'목을 물고 눌러 숨을 막아요.', eff:'넘어지거나 휘청이는 상대에게만 돼요. 체온을 빠르게 올려 탈진시켜요.' }],
  tiger: [
    { id:'pounce', n:'덮치기', bt:'덮치기', t:'pounce', w:.3, dur:.85, b:23, cap:58, arc:150, cd:6, cost:2, real:'숨어서 다가간 뒤 한 번에 뛰어 덮쳐요.', eff:'떨어진 상대에게 단숨에 뛰어들어요. 사각에서 덮치면 훨씬 세요.' },
    { id:'nape', n:'목덜미 물기', bt:'목덜미<br>물기', t:'latch', w:.2, dur:.5, b:8, tick:.42, max:1.8, cd:8, cost:1.4, real:'목이나 목덜미를 물어 끝내요.', eff:'가벼운 상대는 꼼짝 못 하게 누르고, 큰 상대에게는 매달려요.' }],
  bear: [
    { id:'slam', n:'일어서 내리치기', bt:'일어서<br>내리치기', t:'strike', w:.48, hits:[.48, .54], dur:.95, b:29, cap:58, arc:120, far:.55, kb:1.3, cd:6, cost:2, real:'뒷다리로 서서 앞발로 상대의 가슴과 어깨를 쳐요.', eff:'느리지만 세고 멀리 닿아요. 상대가 멈춘 틈에 쓰세요.' },
    { id:'hug', n:'붙잡고 물기', bt:'붙잡고<br>물기', t:'latch', w:.24, dur:.55, b:7.5, tick:.42, max:1.8, cd:8, cost:1.4, real:'앞발로 붙들고 몸싸움을 하며 머리와 목을 물어요.', eff:'상대를 붙잡아 못 움직이게 하고 물어요.' }],
  giraffe: [
    { id:'neck', n:'목 휘두르기', bt:'목<br>휘두르기', t:'strike', w:.55, hits:[.55, .62], dur:1.05, b:27, cap:60, arc:230, far:.35, kb:1.8, cd:6, cost:2, real:'수컷끼리 목을 크게 휘둘러 머리의 뿔로 때려요.', eff:'앞과 옆을 넓게 쓸어 멀리 날려요. 준비 동작이 커요.' },
    { id:'hind', n:'뒷발 차기', bt:'뒷발<br>차기', t:'strike', back:1, w:.2, hits:[.2, .27], dur:.6, b:22, cap:52, arc:150, far:.4, kb:1.4, cd:4, cost:1, real:'뒷발은 뒤로도 옆으로도 차요. 사자도 피하는 공격이에요.', eff:'뒤로 돌아온 상대를 받아쳐요.' }],
  rhino: [
    { id:'toss', n:'뿔 올려치기', bt:'뿔<br>올려치기', t:'strike', w:.3, hits:[.3, .37], dur:.8, b:22, cap:55, arc:85, far:.1, lift:1, cd:6, cost:1.6, real:'머리를 낮췄다가 뿔을 홱 치켜올려요.', eff:'코뿔소보다 가벼운 상대는 공중에 떠서 빈틈이 생겨요.' },
    { id:'sweep', n:'뿔 휘두르기', bt:'뿔<br>휘두르기', t:'strike', w:.24, hits:[.24, .34], dur:.7, b:15, cap:42, arc:210, far:.05, kb:1.7, cd:5, cost:1.2, real:'앞뿔을 옆으로 휘둘러 상대 뿔과 맞부딪쳐요.', eff:'옆에 붙은 상대까지 쳐서 밀어내요. 좁은 공격 폭을 메워 줘요.' }],
  elephant: [
    { id:'tusk', n:'엄니로 들이받기', bt:'엄니<br>들이받기', t:'strike', w:.42, hits:[.42, .5, .58], one:1, dur:1, b:27, cap:60, arc:75, far:.05, lunge:2.4, kb:1.4, cd:7, cost:1.1, real:'머리를 낮추고 코를 말아 엄니를 드러낸 채 들이받아요.', eff:'앞으로 짧게 밀고 들어가요. 큰 상대에게 세요.' },
    { id:'stomp', n:'앞발로 짓밟기', bt:'앞발로<br>짓밟기', t:'strike', w:.55, hits:[.55, .6], dur:1.05, b:30, cap:62, arc:160, far:-.7, quake:1, cd:6, cost:1.1, real:'상대를 앞발로 밟거나 무릎으로 눌러요.', eff:'발밑에 붙은 작은 상대를 노려요. 스쳐도 땅이 울려 잠깐 휘청여요.' }]
};
for (const a of BEASTS) a.sk = SK[a.id];
const BY = Object.fromEntries(BEASTS.map(a => [a.id, a]));
const PI = Math.PI, W = 10.5, H = 13.5, TIME = 120, NOON = 60;
const wrap = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const MAP = {
  rocks: [{ x:-4.6, z:-4.4, r:1.35 }, { x:5, z:3.6, r:1.5 }, { x:-4.4, z:7.4, r:1.1 }],
  trees: [{ x:6.8, z:-7.6, r:.5 }, { x:-.6, z:-10.4, r:.5 }],
  mud: { x:4.6, z:-1.9, rx:2.9, rz:2 },
  pool: { x:-6.2, z:1.2, rx:2.5, rz:2.1 }
};
const inE = (e, x, z) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2 < 1;

function fighter(id, x, z, dir) {
  return { a: BY[id], x, z, dir, vx:0, vz:0, st:'free', t:0, dur:0, hold:0, poise:100, heat:0, pips:3, inv:0, dcd:0, bees:0, hit:false, cdir:0, dist:0, speed:0, log:[], sick:0, scd:[0, 0], sk:null, tgt:null, lift:0, prv:{}, atkPrev:false };
}
const SPAWN = [[0, 6.2, -PI / 2], [0, -6.2, PI / 2], [8, 9.2, -2.2], [-8, -9.2, .9]];
class Sim { // p에 배열을 주면 2~4마리 난투

  constructor(p, q, rnd = Math.random) {
    const ids = Array.isArray(p) ? p : [p, q];
    this.f = ids.map((id, i) => Object.assign(fighter(id, ...SPAWN[i]), { o: i ? 0 : 1, ko: 0, dmg: 0, last: -1, place: 0, eva: 0, lag: 0, hug: 0, speed: 0 }));
    this.limit = TIME + (ids.length > 2 ? 60 : 0);
    this.time = 0; this.ev = []; this.over = null; this.rnd = rnd;
    this.hives = MAP.trees.map(() => 0);
  }
  emit(k, d = {}) { this.ev.push({ k, ...d }); }
  get alive() { return this.f.filter(f => f.pips > 0); }
  foe(f) { // 지금 겨루는 상대: 가깝고 앞에 있는 쪽, 이미 겨루던 쪽을 조금 우선
    const cur = this.f[f.o]; if (this.f.length === 2) return cur;
    if (f.st === 'latch' && f.tgt) { f.o = this.f.indexOf(f.tgt); return f.tgt; }
    if (cur.pips > 0 && ['skill', 'tap', 'held'].includes(f.st)) return cur;
    let best = null, bs = 1e9; this.f.forEach((o, i) => { if (o === f || o.pips <= 0) return; const s = Math.hypot(o.x - f.x, o.z - f.z) + 1.3 * Math.abs(wrap(Math.atan2(o.z - f.z, o.x - f.x) - f.dir)) - (i === f.o ? 1.4 : 0) + (o.st === 'down' ? 4 : 0); if (s < bs) { bs = s; best = i; } });
    if (best != null) f.o = best; return this.f[f.o];
  }
  bitten(f) { return this.f.some(g => g.st === 'latch' && g.tgt === f); }
  out(d, why) { // 탈락과 순위 확정
    d.pips = 0; d.speed = 0; const left = this.alive; d.place = left.length + 1; this.emit('out', { i: this.f.indexOf(d), place: d.place });
    if (left.length <= 1 && !this.over) { if (left[0]) left[0].place = 1; this.over = { win: this.f.indexOf(left[0] || d), why }; this.emit('over', this.over); }
  }
  quit(i) { const d = this.f[i]; if (d.pips <= 0 || this.over) return; d.left = 1; this.set(d, 'down', 2.3); d.log.push('연결 끊김'); this.out(d, '연결 끊김'); }
  set(f, st, dur) { f.st = st; f.t = 0; f.dur = dur; f.hit = false; }
  blind(att, d) { // 공격자가 상대 시야 밖에 있는가
    const rel = Math.abs(wrap(Math.atan2(att.z - d.z, att.x - d.x) - d.dir));
    return rel > d.a.fov * PI / 360;
  }
  hurt(d, n, why, by) {
    if (d.inv > 0 || d.st === 'down' || this.over) return;
    d.poise -= n / d.a.tough; if (by) { by.dmg += n / d.a.tough; d.last = this.f.indexOf(by); }
    this.emit('hurt', { i: this.f.indexOf(d), n: Math.round(n / d.a.tough), why });
    if (d.poise <= 0) this.down(d, why);
  }
  down(d, why) {
    if (d.st === 'down' || this.over) return;
    d.pips--; d.log.push(why); this.set(d, 'down', 2.3); d.bees = 0;
    const by = this.f.length === 2 ? 1 - this.f.indexOf(d) : d.last; if (by >= 0) this.f[by].ko++;
    this.emit('down', { i: this.f.indexOf(d), why, by });
    if (d.pips <= 0) this.out(d, why);
  }
  addHeat(f, n) {
    if (f.st === 'down' || f.inv > 0) return;
    f.heat = clamp(f.heat + n, 0, 100);
    if (f.heat >= 100) this.down(f, '탈진');
  }
  strike(att, d, base, cap, kind, sk) {
    if (d.eva > 0) {
      if (!att.dodged) { att.dodged = true; this.emit('dodge', { i: this.f.indexOf(d) }); this.addHeat(att, 1.6 * att.a.hot); }
      return false;
    }
    if (d.inv > 0 || d.st === 'down') return false;
    let n = base * (att.pw || 1) * att.a.w * Math.pow(att.a.kg / d.a.kg, .22), why = kind;
    const front = Math.abs(wrap(Math.atan2(att.z - d.z, att.x - d.x) - d.dir)) < 1.1;
    if (d.st === 'brace' && front) {
      this.emit('brace', { i: this.f.indexOf(d) });
      n *= .25; if (att.a.kg < d.a.kg * 1.5) this.set(att, 'stun', 1);
    } else if (d.st === 'stun') { n *= sk ? 1.45 : 1.7; if (!sk) why = '빈틈 공격'; }
    else if (this.blind(att, d)) {
      const k = d.a.id === 'badger' ? 1.1 : att.a.id === 'tiger' ? 2.5 : 1.9;
      n *= k; why = sk ? '사각 ' + kind : '사각 기습'; this.addHeat(d, 1.1 * d.a.hot);
    }
    d.last = this.f.indexOf(att); this.addHeat(d, .75 * d.a.hot);
    if (d.st === 'down') return true;
    this.hurt(d, Math.min(n, cap), why, att);
    const ang = Math.atan2(d.z - att.z, d.x - att.x), push = (sk ? sk.kb || .5 : 1) * clamp(3.2 * Math.pow(att.a.kg / d.a.kg, .22), .3, 11);
    d.vx += Math.cos(ang) * push; d.vz += Math.sin(ang) * push;
    if ((d.st === 'wind' || d.st === 'skill') && n > 16) this.set(d, 'free', 0);
    if (d.st === 'latch' && n > 5) this.letGo(d);
    return true;
  }
  letGo(f, thrown) { // 물고 있던 쪽이 떨어진다
    const o = f.tgt; f.tgt = null; if (f.st === 'latch') this.set(f, thrown ? 'stun' : 'recov', thrown ? .7 : .35);
    if (o && o.st === 'held') this.set(o, 'free', 0);
    if (o) { const a = Math.atan2(f.z - o.z, f.x - o.x); f.vx = Math.cos(a) * (thrown ? 8 : 3); f.vz = Math.sin(a) * (thrown ? 8 : 3); o.hug = 0; }
    this.emit('letgo', { i: this.f.indexOf(f), thrown });
  }
  grab(f, o, k) {
    if (o.eva > 0) { this.emit('dodge', { i: this.f.indexOf(o) }); f.hit = true; return; }
    if (o.inv > 0 || o.st === 'down') return;
    if (o.st === 'brace' && Math.abs(wrap(Math.atan2(f.z - o.z, f.x - o.x) - o.dir)) < 1.1) { this.emit('brace', { i: this.f.indexOf(o) }); this.set(f, 'stun', .8); return; }
    if (o.st === 'latch') this.letGo(o);
    o.last = this.f.indexOf(f); this.set(f, 'latch', k.max); f.tgt = o; f.next = .1; f.ang = wrap(Math.atan2(f.z - o.z, f.x - o.x) - o.dir); f.hold = 0;
    o.hug = clamp(Math.round(6 + 1.6 * Math.log2(f.a.kg / o.a.kg)), 4, 9); // 뿌리치는 데 필요한 연타 수
    if (o.a.kg < f.a.kg * 2.5) this.set(o, 'held', k.max + .1);
    this.emit('grab', { i: this.f.indexOf(f), o: this.f.indexOf(o), n: k.n });
  }
  hang(f, o, dt) { // 물고 있는 동안
    const k = f.sk, a = f.a;
    if (o.st === 'down' || o.st === 'dodge' || f.t >= f.dur || this.over) return this.letGo(f);
    if (o.hug <= 0) return this.letGo(f, true);
    const g = o.dir + f.ang, R = (a.r + o.a.r) * 1.22; f.x = o.x + Math.cos(g) * R; f.z = o.z + Math.sin(g) * R; f.dir = wrap(g + PI);
    f.next -= dt; if (f.next > 0) return; f.next = k.tick;
    const n = Math.min(k.b * a.w * Math.pow(a.kg / o.a.kg, .22), 16);
    this.addHeat(o, (k.choke ? 3.2 : .8) * o.a.hot); if (o.st !== 'down') this.hurt(o, n, k.n, f);
    if (o.st === 'down') this.letGo(f);
  }
  skill(f, o, dt) { // 기술 진행. 앞으로 나가는 속도를 돌려준다
    const k = f.sk, a = f.a, d = Math.hypot(o.x - f.x, o.z - f.z), to = Math.atan2(o.z - f.z, o.x - f.x), gap = d - o.a.r * .8;
    const rel = Math.abs(wrap(to - f.dir - (k.back ? PI : 0))), i = this.f.indexOf(f);
    if (f.t < k.w && !k.back) f.dir = wrap(f.dir + clamp(wrap(to - f.dir), -a.turn * dt, a.turn * dt));
    if (f.t >= k.w && !f.sw) { f.sw = true; this.emit('skillgo', { i, id: k.id }); }
    let v = 0;
    if (k.lunge && f.t > k.w * .8 && f.t < k.w + .25) v = gap > .6 ? k.lunge / .3 : 0;
    if (k.t === 'strike') {
      if (k.hop && f.t > .12) v = a.spd * 1.7;
      if (f.nh < k.hits.length && f.t >= k.hits[f.nh]) {
        f.nh++; const near = gap < a.reach + (k.far || 0) * a.size * .5;
        if (!(f.hit && k.hits.length < 3 || f.hit && k.one)) {
          if (near && rel < k.arc * PI / 360 && this.strike(f, o, k.b, k.cap, k.n, k)) {
            f.hit = true; if (k.ht) this.addHeat(o, k.ht * o.a.hot);
            if (k.lift && o.a.kg < a.kg * .9 && o.st !== 'down' && o.st !== 'brace' && o.inv <= 0) { this.set(o, 'stun', 1.15); o.lift = .75; }
          } else if (k.quake && gap < a.reach + .9 && o.a.kg < 60 && ['free', 'wind', 'skill', 'tap'].includes(o.st) && o.inv <= 0) this.set(o, 'stun', .45);
        }
      }
    } else if (k.t === 'trip') {
      if (!f.hit && f.t >= k.w && f.t < k.w + .28 && gap < a.reach + k.far && rel < k.arc * PI / 360) {
        const run = o.speed > 1.9 && ['free', 'charge', 'wind', 'recov'].includes(o.st), fast = o.st === 'charge';
        if (this.strike(f, o, k.b, k.cap, k.n, k)) { f.hit = true; if (run && !['down', 'dodge', 'brace'].includes(o.st) && o.inv <= 0) { this.set(o, 'stun', (fast ? 1.6 : 1.15)); this.addHeat(o, o.a.hot); this.emit('tripped', { i: this.f.indexOf(o) }); } }
      }
    } else if (k.t === 'latch') {
      const okay = !k.open || o.st === 'stun' || o.st === 'recov';
      if (f.t > k.w * .5 && f.t < k.w + .2) v = gap > .5 ? 7 : 0;
      if (!f.hit && f.t >= k.w && f.t < k.w + .22 && gap < a.reach * .75 && rel < 1 && okay) this.grab(f, o, k);
    } else if (k.t === 'stink') {
      if (!f.hit && f.t >= k.w) { f.hit = true; if (gap < k.R && o.inv <= 0 && o.st !== 'down') { o.sick = 3; o.last = i; if (o.st === 'wind') this.set(o, 'free', 0); this.emit('sick', { i: this.f.indexOf(o) }); } }
    } else if (k.t === 'pounce') {
      const u = (f.t - k.w) / .42;
      if (u >= 0 && u < 1) { if (!f.lead) f.lead = clamp(d - (a.r + o.a.r) * .8, .8, 6.2) / .42; v = f.lead; }
      if (!f.hit && u > .55 && u < 1.25 && gap < a.reach * .85 && rel < k.arc * PI / 360 && this.strike(f, o, k.b, k.cap, k.n, k)) { f.hit = true; f.lead = .01; if (o.a.kg < a.kg * 1.6 && o.st === 'free' && o.inv <= 0) this.set(o, 'stun', .55); }
    }
    if (f.st === 'skill' && f.t >= k.dur) { this.set(f, 'free', 0); }
    return v;
  }
  crash(f, what, i) {
    this.set(f, 'stun', .9 + .22 * Math.log10(f.a.kg)); f.vx = -Math.cos(f.cdir) * 2; f.vz = -Math.sin(f.cdir) * 2;
    this.emit('crash', { i: this.f.indexOf(f), what });
    if (what === 'tree') {
      if (this.hives[i] <= 0) { this.hives[i] = 18; f.bees = 5; this.emit('bees', { i: this.f.indexOf(f) }); }
      this.hurt(f, f.a.crash * .45, '나무 충돌');
    } else this.hurt(f, f.a.crash * (what === 'edge' ? .3 : 1), what === 'edge' ? '울타리 충돌' : '바위 충돌');
  }
  step(dt, inp) {
    if (this.over) { for (const f of this.f) { f.t += dt; f.speed = 0; } return; }
    this.time += dt;
    this.hives = this.hives.map(h => Math.max(0, h - dt));
    this.f.forEach((f, i) => { if (f.pips > 0) this.one(f, this.foe(f), inp[i], dt); else f.t += dt; });
    // 몸끼리 밀기
    const air = f => f.st === 'dodge' && f.a.leap;
    for (let i = 0; i < this.f.length; i++) for (let j = i + 1; j < this.f.length; j++) {
    const p = this.f[i], q = this.f[j]; if (p.pips <= 0 || q.pips <= 0) continue;
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01, need = (p.a.r + q.a.r) * .92;
    if (d < need && !air(p) && !air(q) && p.st !== 'latch' && q.st !== 'latch') {
      const k = (need - d) / d, s = q.a.kg / (p.a.kg + q.a.kg);
      p.x -= dx * k * s; p.z -= dz * k * s; q.x += dx * k * (1 - s); q.z += dz * k * (1 - s);
    }
    }
    for (const f of this.f) if (f.st === 'latch') this.hang(f, f.tgt, dt);
    for (const f of this.f) if (f.st !== 'latch' && f.pips > 0) this.walls(f);
    if (this.time >= this.limit && !this.over) {
      const s = f => f.pips * 1000 + f.poise - f.heat;
      const L = this.alive.sort((a, b) => s(b) - s(a)); L.forEach((f, i) => f.place = i + 1);
      this.over = { win: this.f.indexOf(L[0]), why: '시간 종료' }; this.emit('over', this.over);
    }
  }
  walls(f) {
    const ch = f.st === 'charge';
    for (const [L, w] of [[MAP.rocks, 'rock'], [MAP.trees, 'tree']]) L.forEach((o, i) => {
      const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || .01, n = o.r + f.a.r * .85;
      if (d < n) {
        f.x = o.x + dx / d * n; f.z = o.z + dz / d * n;
        // 스치면 미끄러지고, 정면으로 박으면 충돌
        if (f.st === 'charge' && -(Math.cos(f.cdir) * dx + Math.sin(f.cdir) * dz) / d > .5) this.crash(f, w, i);
      }
    });
    const lx = W - f.a.r * .7, lz = H - f.a.r * .7;
    if (Math.abs(f.x) > lx || Math.abs(f.z) > lz) {
      f.x = clamp(f.x, -lx, lx); f.z = clamp(f.z, -lz, lz);
      if (ch && f.st === 'charge') this.crash(f, 'edge');
    }
  }
  one(f, o, c, dt) {
    const a = f.a, mx = c.x || 0, mz = c.z || 0, mag = Math.min(1, Math.hypot(mx, mz)), want = Math.atan2(mz, mx);
    f.t += dt; f.inv = Math.max(0, f.inv - dt); f.dcd = Math.max(0, f.dcd - dt);
    const mud = inE(MAP.mud, f.x, f.z) && f.st !== 'dodge', pool = inE(MAP.pool, f.x, f.z);
    f.wet = pool; f.inMud = mud;
    const terr = (mud ? a.mud : pool ? .75 : 1) * (f.sick > 0 ? .6 : 1) * (f.hug > 0 ? .75 : 1);
    let vx = 0, vz = 0, gain = 0, rest = 1;
    const turnTo = (t, k) => { const d = wrap(t - f.dir); f.dir = wrap(f.dir + clamp(d, -a.turn * k * dt, a.turn * k * dt)); };
    const toFoe = Math.atan2(o.z - f.z, o.x - f.x), press = c.atk && !f.atkPrev, defE = c.def && !f.prv.d, s1 = c.s1 && !f.prv.a, s2 = c.s2 && !f.prv.b;
    f.prv = { d:c.def, a:c.s1, b:c.s2 }; f.scd = f.scd.map(v => Math.max(0, v - dt)); f.sick = Math.max(0, f.sick - dt); f.lift = Math.max(0, f.lift - dt); f.eva = Math.max(0, f.eva - dt);
    if (!this.bitten(f)) f.hug = 0;
    if (f.hug > 0 && (defE || f.st === 'held' && (press || s1 || s2))) { f.hug--; this.emit('shake', { i: this.f.indexOf(f) }); }
    f.atkPrev = !!c.atk;
    if (f.st === 'free') {
      if (mag > .15) {
        turnTo(want, 1);
        const v = a.spd * mag * terr * (.45 + .55 * Math.max(0, Math.cos(wrap(want - f.dir))));
        vx = Math.cos(f.dir) * v; vz = Math.sin(f.dir) * v;
        if (mag > .7) { gain = .85 * a.hot * (mud ? 1.6 : 1); rest = .35; }
      } else turnTo(toFoe, .7);
      if (press) this.set(f, 'wind', 0);
      else if ((s1 || s2) && !(f.sick > 0)) this.cast(f, s1 ? 0 : 1);
      else if (c.def && f.dcd <= 0 && !(f.hug > 0)) this.guard(f, mag > .15 ? want : wrap(toFoe + PI / 2 * (this.rnd() < .5 ? 1 : -1)));
    } else if (f.st === 'wind') {
      turnTo(mag > .15 ? want : toFoe, f.t < .2 ? 1.6 : .8);
      const v = a.spd * .25 * mag * terr; vx = Math.cos(f.dir) * v; vz = Math.sin(f.dir) * v;
      if (c.def && f.dcd <= 0) this.guard(f, mag > .15 ? want : wrap(toFoe + PI / 2));
      else if (!c.atk) {
        f.dodged = false;
        if (f.t >= a.wind && f.sick <= 0) { this.set(f, 'charge', 0); f.cdir = f.dir; f.dist = 0; f.last = f.o; this.addHeat(f, 4 * a.hot); this.emit('charge', { i: this.f.indexOf(f) }); }
        else this.set(f, 'tap', a.tapw + a.tapr);
      }
    } else if (f.st === 'charge') {
      if (mag > .15) { const d = wrap(want - f.cdir); f.cdir = wrap(f.cdir + clamp(d, -a.steer * dt, a.steer * dt)); }
      f.dir = f.cdir; const v = a.cspd * Math.min(1, .45 + f.t * 4) * (mud ? a.mud : 1);
      vx = Math.cos(f.cdir) * v; vz = Math.sin(f.cdir) * v; f.dist += v * dt; rest = 0;
      const d = Math.hypot(o.x - f.x, o.z - f.z), rel = Math.abs(wrap(toFoe - f.cdir));
      if (!f.hit && d < (a.r + o.a.r) * 1.05 + .15 && rel < 1.1 && this.strike(f, o, 36, 70, '돌진')) { f.hit = true; if (f.st === 'charge') this.set(f, 'recov', a.recov * .7); }
      else if (mud && a.kg > 100) { this.set(f, 'stun', 1.3); this.addHeat(f, 2.2 * a.hot); this.emit('mud', { i: this.f.indexOf(f) }); }
      else if (f.dist > 11.5) { this.set(f, 'recov', a.recov); this.emit('skid', { i: this.f.indexOf(f) }); }
    } else if (f.st === 'tap') {
      if (f.t < a.tapw) turnTo(toFoe, 1.2);
      if (!f.hit && f.t >= a.tapw && f.t < a.tapw + .13) {
        const d = Math.hypot(o.x - f.x, o.z - f.z) - o.a.r * .8, rel = Math.abs(wrap(toFoe - f.dir));
        if (d < a.reach && rel < a.arc * PI / 360 && this.strike(f, o, 13, 32, '근접 공격')) f.hit = true;
      }
      if (!f.sw && f.t >= a.tapw) { f.sw = true; this.emit('swing', { i: this.f.indexOf(f) }); this.addHeat(f, .7 * a.hot); }
      if (f.t >= f.dur) { f.sw = false; if (f.st === 'tap') this.set(f, 'free', 0); }
    } else if (f.st === 'dodge') {
      const v = 3.4 * a.spd * .62 * (1 - f.t / f.dur * .5); vx = Math.cos(f.cdir) * v; vz = Math.sin(f.cdir) * v; rest = .3;
      if (f.t >= f.dur) this.set(f, 'free', 0);
    } else if (f.st === 'skill') {
      const v = this.skill(f, o, dt); if (f.st === 'skill' || f.st === 'free') { vx = Math.cos(f.dir) * v; vz = Math.sin(f.dir) * v; } rest = .3;
    } else if (f.st === 'latch') { rest = .3; } else if (f.st === 'held') { if (!this.bitten(f) || f.t >= f.dur) { this.set(f, 'free', 0); f.hug = 0; } }
    else if (f.st === 'brace') { turnTo(toFoe, .5); if (f.t >= f.dur) this.set(f, 'free', 0); }
    else if (f.st === 'recov' || f.st === 'stun') { if (f.t >= f.dur) this.set(f, 'free', 0); }
    else if (f.st === 'down') {
      if (f.t >= f.dur) { f.poise = 100; f.heat = 35; this.set(f, 'free', 0); f.inv = 1.4; this.emit('up', { i: this.f.indexOf(f) }); }
    }
    if (f.st !== 'tap' && f.st !== 'skill') f.sw = false;
    // 벌, 체온, 한낮
    if (f.bees > 0) {
      f.bees -= dt; if (pool) f.bees = 0;
      const k = a.id === 'badger' ? .15 : a.id === 'elephant' ? 2 : 1;
      this.addHeat(f, 1.1 * a.hot * k * dt); if (f.st !== 'down') { f.poise -= 3 * k * dt; if (f.poise <= 0) this.down(f, '벌떼'); }
    }
    if (f.st !== 'down') {
      const noon = clamp((this.time - NOON) / 20, 0, 1);
      if (gain) this.addHeat(f, gain * dt);
      if (f.st !== 'down') { f.heat = Math.max(0, f.heat - a.cool * rest * (1 - noon * .6) * dt - (pool ? 14 * dt : 0)); if (!pool && noon) this.addHeat(f, noon * .55 * a.hot * dt); }
      f.poise = Math.min(100, f.poise + 1.2 * dt);
    }
    const kx = f.vx, kz = f.vz, dec = Math.exp(-5 * dt); f.vx *= dec; f.vz *= dec;
    f.x += (vx + kx) * dt; f.z += (vz + kz) * dt; f.speed = Math.hypot(vx, vz);
  }
  cast(f, n) {
    const k = f.a.sk[n]; if (f.scd[n] > 0) return;
    f.scd[n] = k.cd; f.sk = k; f.nh = 0; f.lead = 0; f.sw = false; this.set(f, 'skill', k.dur); this.addHeat(f, k.cost * f.a.hot); this.emit('cast', { i: this.f.indexOf(f), id: k.id });
  }
  guard(f, dir) {
    f.dcd = f.a.dcd + (f.a.leap ? 0 : .5);
    if (f.a.leap) { this.set(f, 'dodge', .36); f.eva = .34 + f.lag; f.cdir = dir; this.addHeat(f, 1.1 * f.a.hot); this.emit('hop', { i: this.f.indexOf(f) }); }
    else { this.set(f, 'brace', .75 + f.lag); this.emit('braceup', { i: this.f.indexOf(f) }); }
  }
}

// 점수: 이긴 상대마다 10점, 무거운 상대일수록 가산(열 배마다 5점), 1위 10점, 쓰러뜨릴 때마다 3점
function award(sim) {
  return sim.f.map((f, i) => { let p = f.place === 1 ? 10 : 0, up = 0; for (const o of sim.f) if (o.place > f.place) up += o.left ? 0 : Math.max(0, Math.floor(Math.log10(o.a.kg / f.a.kg) + .2)) * 5, p += 10; return { i, r: f.place, k: f.ko, s: p + up + f.ko * 3, up, q: f.left ? 1 : 0, d: Math.round(f.dmg) }; }).sort((a, b) => a.r - b.r);
}
// 온라인: 진행자 화면의 상태를 짧은 숫자 배열로 보내고 되살린다
const STS = ['free', 'wind', 'charge', 'tap', 'dodge', 'brace', 'skill', 'latch', 'held', 'recov', 'stun', 'down'], r2 = v => Math.round(v * 100) / 100;
const pack = sim => sim.f.map(f => [r2(f.x), r2(f.z), r2(f.dir), STS.indexOf(f.st), r2(f.t), r2(f.dur), Math.ceil(f.poise), Math.round(f.heat), f.pips, (f.inv > 0) | (f.sick > 0) << 1 | (f.bees > 0) << 2 | f.inMud << 3 | f.wet << 4, f.sk ? f.a.sk.indexOf(f.sk) : -1, r2(f.scd[0]), r2(f.scd[1]), r2(f.lift), r2(f.speed), f.o, f.hug, f.ko]);
const lerpDir = (a, b, k) => wrap(a + wrap(b - a) * k);
function unpack(sim, A, B, k, ahead) { // A→B 사이 k 지점
  sim.f.forEach((f, i) => { const p = A[i], q = B[i]; if (!p || !q) return; const jump = Math.hypot(q[0] - p[0], q[1] - p[1]) > 4;
    f.x = jump ? q[0] : p[0] + (q[0] - p[0]) * k; f.z = jump ? q[1] : p[1] + (q[1] - p[1]) * k; f.dir = lerpDir(p[2], q[2], k); const n = k > .5 ? q : p;
    f.st = STS[n[3]] || 'free'; f.t = n === p ? p[4] + k * ahead : Math.max(0, q[4] - (1 - k) * ahead); f.dur = n[5]; f.poise = n[6]; f.heat = n[7]; f.pips = n[8]; f.inv = n[9] & 1; f.sick = n[9] & 2 ? 1 : 0; f.bees = n[9] & 4 ? 1 : 0; f.inMud = !!(n[9] & 8); f.wet = !!(n[9] & 16);
    f.sk = f.a.sk[n[10]] || null; f.scd = [n[11], n[12]]; f.lift = n[13]; f.speed = p[14] + (q[14] - p[14]) * k; f.o = sim.f[n[15]] ? n[15] : 0; f.hug = n[16]; f.ko = n[17]; });
}
// 상대 조종. lv 0 쉬움, 1 보통, 2 어려움
class Brain {
  constructor(sim, i, lv) { sim.f[i].pw = lv ? 1 : .65; Object.assign(this, { s: sim, i, lv, plan:'', t:0, side:1, react:0, hold:false, saw:false }); }
  think(dt) {
    const s = this.s, f = s.f[this.i], o = s.f[f.o], a = f.a, R = s.rnd, lv = this.lv;
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz), to = Math.atan2(dz, dx), c = { x:0, z:0, atk:false, def:false };
    const go = (ang, m = 1) => { c.x = Math.cos(ang) * m; c.z = Math.sin(ang) * m; };
    const goto = (x, z, m = 1) => { if (Math.hypot(x - f.x, z - f.z) > .5) go(Math.atan2(z - f.z, x - f.x), m); };
    const weak = Math.pow(a.kg / o.a.kg, .22) < .62;
    this.t -= dt;
    if (f.hug > 0) { this.mash = (this.mash || 0) + dt * [2.6, 4.2, 6][lv]; c.def = (this.mash * 2 | 0) % 2 === 1; if (f.st === 'held') return c; }
    // 상대 돌진에 반응
    if (o.st === 'charge') {
      if (!this.saw) { this.saw = true; this.react = [.42, .24, .12][lv] * (.7 + R() * .6); this.will = R() < [.4, .7, .9][lv]; }
      this.react -= dt;
      const eta = (d - a.r - o.a.r) / o.a.cspd;
      if (this.will && this.react <= 0 && eta < .24 && Math.abs(wrap(to + PI - o.cdir)) < .7) { const p = o.cdir + PI / 2 * this.side; go(p); c.def = true; return c; }
    } else this.saw = false;
    if (f.st === 'wind') {
      if (this.plan === 'tap') return c;
      go(to + (lv ? clamp(wrap(Math.atan2(o.z + Math.sin(o.dir) * o.speed * .25 - f.z, o.x + Math.cos(o.dir) * o.speed * .25 - f.x) - to), -.3, .3) : 0));
      c.atk = f.t < a.wind + [.45, .22, .08][lv]; return c;
    }
    if (f.st === 'charge') { if (lv && Math.abs(wrap(to - f.cdir)) < 1.2) go(to); return c; }
    if (f.st !== 'free') return c;
    // 기술: 쓸 만한 상황인지 보고 쓴다
    this.sT = (this.sT ?? 2) - dt;
    if (this.sT <= 0 && f.sick <= 0 && f.heat < 90 && o.inv <= 0 && o.st !== 'down') {
      const gap = d - o.a.r * .8, rel = Math.abs(wrap(to - f.dir)), busy = o.st === 'stun' || o.st === 'recov' || o.st === 'tap' || o.st === 'skill';
      const want = k => { const R0 = a.reach + (k.far || 0) * a.size * .5;
        if (k.t === 'stink') return gap < k.R * .8; if (k.t === 'pounce') return d > 2.4 && d < 6 && rel < .4 && (busy || o.speed < 2 || lv === 0);
        if (k.t === 'trip') return gap < R0 && rel < .8 && o.speed > 1.9; if (k.t === 'latch') return gap < a.reach && rel < .7 && (k.open ? o.st === 'stun' || o.st === 'recov' : !weak || busy || s.blind(f, o));
        if (k.back) return gap < R0 && PI - rel < k.arc * PI / 360 * .85; return gap < R0 * .92 && rel < k.arc * PI / 360 * .8 && (k.w < .4 || busy || o.speed < 3 || lv === 0) && (!weak || busy); };
      for (const n of [1, 0]) if (f.scd[n] <= 0 && want(a.sk[n])) { this.sT = [2.6, 1.3, .5][lv] * (.6 + R() * .8); if (R() < [.55, .8, .95][lv]) { c[n ? 's2' : 's1'] = true; return c; } }
    }
    // 뜨거우면 식힌다
    if (f.bees > 1 && lv) { goto(MAP.pool.x, MAP.pool.z); return this.avoid(c, f); }
    if (f.heat > [101, 78, 62][lv]) this.cool = true; if (f.heat < 30) this.cool = false;
    if (this.cool) {
      if (d > a.reach + o.a.r + 1.5) { goto(MAP.pool.x, MAP.pool.z, inE(MAP.pool, f.x, f.z) ? 0 : .65); return this.avoid(c, f); }
    }
    if (d - o.a.r * .8 < a.reach * .92 && Math.abs(wrap(to - f.dir)) < a.arc * PI / 400 && !(weak && !s.blind(f, o) && o.st === 'free' && R() < .5)) {
      if (this.t <= 0) { this.plan = 'tap'; this.t = [.75, .4, .18][lv] * (.6 + R()); c.atk = true; return c; }
      if (weak) go(to + PI, .9); return this.avoid(c, f);
    }
    if (weak) {
      // 약한 쪽: 바위를 등지고 기다리다 빈틈에 파고든다
      if (o.st === 'stun' || o.st === 'recov' || o.st === 'tap') { goto(o.x - Math.cos(o.dir) * o.a.r * 1.1, o.z - Math.sin(o.dir) * o.a.r * 1.1); return this.avoid(c, f); }
      if (this.t <= 0) { this.t = 2.5 + R() * 2; this.side = R() < .5 ? 1 : -1; this.spot = [...MAP.rocks, ...MAP.trees][R() * 5 | 0]; }
      const k = this.spot || MAP.rocks[0], ang = Math.atan2(o.z - k.z, o.x - k.x), rr = k.r + a.r + .9;
      if (d < 3 + o.a.r) go(to + PI + .7 * this.side); else goto(k.x + Math.cos(ang) * rr, k.z + Math.sin(ang) * rr);
      return this.avoid(c, f);
    }
    if (this.t <= 0 && d > 2.8 + o.a.r && d < 10.5 && f.heat + 4 * a.hot < 97) {
      // 돌진해도 되는가: 상대 뒤 바위를 볼 줄 아는지는 난이도에 달렸다
      const bad = this.risk(f, to, a, o, d);
      this.t = [2.4, 1.5, a.hot > 3 ? 1.7 : 1][lv] * (.6 + R() * .8);
      if (Math.abs(wrap(to - f.dir)) < .6 && !(bad && R() < [0, .4, .93][lv])) { this.plan = 'charge'; c.atk = true; return c; }
      this.side = -this.side;
    }
    if (d > 5.5) go(to + .35 * this.side, .75); else if (!s.blind(f, o) && lv && o.a.fov < 340 && a.turn > o.a.turn) go(to + .8 * this.side, 1); else go(to, .9);
    return this.avoid(c, f);
  }
  risk(f, to, a, o, d) {
    for (const k of [...MAP.rocks, ...MAP.trees]) {
      const x = k.x - f.x, z = k.z - f.z, along = x * Math.cos(to) + z * Math.sin(to), off = Math.abs(-x * Math.sin(to) + z * Math.cos(to));
      if (along > 0 && along < 12 && off < k.r + a.r) return true;
    }
    // 상대 바로 뒤가 울타리여도 위험
    const ex = f.x + Math.cos(to) * (d + 2.5), ez = f.z + Math.sin(to) * (d + 2.5); if (this.lv === 2 && (Math.abs(ex) > W || Math.abs(ez) > H)) return true;
    return false;
  }
  avoid(c, f) { // 걸을 때 장애물 비껴가기
    const m = Math.hypot(c.x, c.z); if (m < .1) return c;
    let g = Math.atan2(c.z, c.x);
    for (const k of [...MAP.rocks, ...MAP.trees]) {
      const dx = k.x - f.x, dz = k.z - f.z, d = Math.hypot(dx, dz), n = k.r + f.a.r + .8, r = wrap(Math.atan2(dz, dx) - g);
      if (d < n + .6 && Math.abs(r) < 1.2) g -= (r >= 0 ? 1 : -1) * (1.35 - Math.abs(r));
    }
    c.x = Math.cos(g) * m; c.z = Math.sin(g) * m; return c;
  }
}
if (typeof module !== 'undefined') module.exports = { award, pack, unpack, BEASTS, BY, Sim, Brain, MAP, W, H, wrap, TIME };
