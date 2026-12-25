{
const $ = id => document.getElementById(id), V3 = THREE.Vector3, C = c => new THREE.Color(c);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('beast-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('beast-' + k, JSON.stringify(v)); } catch {} } };
const J = (n, a, b) => { const c = (n.charCodeAt(n.length - 1) - 44032) % 28; return n + (c && !(b === '로' && c === 8) ? a : b); }, SH = a => a.n.replace('아프리카', '');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let pick = store.get('pick', ['hare', 'elephant']); if (!pick.every?.(i => BY[i])) pick = ['hare', 'elephant'];
let slot = 0, lv = store.get('lv', 0), sound = store.get('snd', true), mode = 'menu', duo = false, ladder = null, sim = null, brain = null, time = 0, slow = 0, shake = 0, count = 0, endT = 0, paused = false, net = null, me = 0, names = [];
const PC = ['#ffd400', '#18b7d6', '#ff6fa8', '#58c45a'], col = i => PC[i === me ? 0 : i < me ? i + 1 : me < 0 ? i : i];

// ---------- 무대 ----------
const cv = $('cv'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference:'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const S = new THREE.Scene(); S.background = C(0xf2cf95); S.fog = new THREE.Fog(0xf2cf95, 34, 78);
const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x9a7440, 1.5), sun = new THREE.DirectionalLight(0xffecc8, 3.3);
sun.position.set(-9, 17, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left:-17, right:17, top:19, bottom:-19, near:1, far:50 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
S.add(hemi, sun, sun.target);
const cam = new THREE.PerspectiveCamera(38, 1, .1, 160), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77);
const shader = (mat, body) => { mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;' + NOISE).replace('#include <color_fragment>', '{vec3 p=wp,c=vec3(.5);' + body + 'diffuseColor.rgb=c*c;}'); }; mat.customProgramCacheKey = () => body; return mat; };
const el = (e, g) => `length(vec2((p.x-(${e.x.toFixed(2)}))/${e.rx.toFixed(2)},(p.z-(${e.z.toFixed(2)}))/${e.rz.toFixed(2)}))+.16*(nz(vec3(p.x,0.,p.z)*1.3)-.5)`;
const ground = new THREE.Mesh(new THREE.CircleGeometry(95, 64).rotateX(-Math.PI / 2), shader(new THREE.MeshStandardMaterial({ roughness:1 }),
  `float a=nz(vec3(p.x,0.,p.z)*.35),b=nz(vec3(p.x,3.,p.z)*2.3),d=nz(vec3(p.x,7.,p.z)*13.);c=mix(vec3(.75,.58,.34),vec3(.83,.69,.43),a);c=mix(c,vec3(.66,.6,.31),smoothstep(.5,.75,b)*.7);c*=.88+.2*d;float m=${el(MAP.mud)};c=mix(c,vec3(.36,.24,.15)*(.8+.4*b),smoothstep(1.12,.94,m));float w=${el(MAP.pool)};c=mix(c,vec3(.5,.38,.23),smoothstep(1.35,1.02,w));`));
ground.receiveShadow = true; S.add(ground);
const flat = (e, mat, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), mat); m.scale.set(e.rx, 1, e.rz); m.position.set(e.x, y, e.z); m.receiveShadow = true; S.add(m); return m; };
flat(MAP.pool, new THREE.MeshStandardMaterial({ color:0x3f8f98, roughness:.08, metalness:.35, transparent:true, opacity:.88 }), .03);
flat({ ...MAP.mud, rx:MAP.mud.rx * .86, rz:MAP.mud.rz * .84 }, new THREE.MeshStandardMaterial({ color:0x4a3019, roughness:.28, transparent:true, opacity:.75 }), .02);
const rockMat = shader(new THREE.MeshStandardMaterial({ roughness:.95, flatShading:true }), 'float a=nz(p*1.6),b=nz(p*vec3(3.,14.,3.));c=mix(vec3(.55,.42,.34),vec3(.74,.62,.5),a*.7+.3*b);');
const rockG = s => { const g = new THREE.IcosahedronGeometry(1, 3), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = new V3().fromBufferAttribute(a, i), n = 1 + .16 * Math.sin(v.x * 3.1 + s) * Math.cos(v.z * 2.7 + s) + .09 * Math.sin(v.y * 7 + s * 2) + .05 * Math.sin(v.x * 11 + v.z * 9); a.setXYZ(i, v.x * n, Math.max(-.2, v.y * n * 1.05), v.z * n); } g.computeVertexNormals(); return g; };
const add = (g, m, x, y, z, s = 1, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; S.add(o); return o; };
MAP.rocks.forEach((k, i) => { add(rockG(i * 2 + 1), rockMat, k.x, .1, k.z, [k.r * 1.04, k.r * 1.15, k.r * 1.04], i); add(rockG(i + 9), rockMat, k.x + k.r * .8, 0, k.z + k.r * .55, k.r * .36); });
const bark = new THREE.MeshStandardMaterial({ color:0x6b4a30, roughness:1 }), leaf = new THREE.MeshStandardMaterial({ color:0x6f7f32, transparent:true, roughness:.95, flatShading:true }), hiveM = new THREE.MeshStandardMaterial({ color:0xd79a2b, roughness:.7 });
const hives = MAP.trees.map((k, i) => { // 벌집이 달린 아카시아
  const t = add(new THREE.CylinderGeometry(.2, .42, 3.4, 9), bark, k.x, 1.6, k.z); t.rotation.z = .06;
  for (const s of [-1, 1]) { const b = add(new THREE.CylinderGeometry(.09, .16, 2, 7), bark, k.x + s * .6, 3.5, k.z); b.rotation.z = -s * .8; }
  const out = Math.sign(k.x || 1) * 1.1; for (let j = 0; j < 5; j++) add(rockG(j * 3 + i), leaf, k.x + out * .5 + (rnd() - .5) * 2.4, 4.25 + rnd() * .3, k.z + (rnd() - .8) * 1.9, [1.15, .3, .95]);
  const h = new THREE.Group(); [.3, .37, .33, .2].forEach((r, j) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8), hiveM); m.scale.y = .55; m.position.y = -j * .2; m.castShadow = true; h.add(m); }); h.position.set(k.x + .2, 2.75, k.z + .75); S.add(h); return h;
});
{ // 가시덤불 울타리와 풀
  const bush = new THREE.InstancedMesh(rockG(4), new THREE.MeshStandardMaterial({ color:0x7a6a35, roughness:1, flatShading:true }), 92), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), U = new V3(0, 1, 0); let n = 0;
  for (let i = 0; i < 92; i++) { const t = i / 92, per = 4 * (W + H) * t, w2 = 2 * W, h2 = 2 * H; let x, z; if (per < w2) [x, z] = [-W + per, -H]; else if (per < w2 + h2) [x, z] = [W, -H + per - w2]; else if (per < 2 * w2 + h2) [x, z] = [W - (per - w2 - h2), H]; else [x, z] = [-W, H - (per - 2 * w2 - h2)]; const s = .5 + rnd() * .3; m4.compose(new V3(x * 1.045, .1, z * 1.035), q.setFromAxisAngle(U, rnd() * 6), new V3(s, s * (z > H - 1 ? .5 : .85), s)); bush.setMatrixAt(n, m4); bush.setColorAt(n++, C(0xffffff).multiplyScalar(.75 + rnd() * .5)); }
  bush.castShadow = true; S.add(bush);
  const gg = new THREE.BufferGeometry(), v = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1, h = .35 + (i % 3) * .14, x = Math.cos(a) * r, z = Math.sin(a) * r; v.push(x - .025 * Math.sin(a), 0, z + .025 * Math.cos(a), x + .025 * Math.sin(a), 0, z - .025 * Math.cos(a), x * 3.4, h, z * 3.4); } gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.computeVertexNormals();
  const N = 1500, grass = new THREE.InstancedMesh(gg, new THREE.MeshStandardMaterial({ color:0xc9a652, roughness:1, side:THREE.DoubleSide }), N); let c = 0;
  while (c < N) { const far = rnd() > .42, a = rnd() * 6.283, r = far ? 13 + rnd() * 40 : 0, x = far ? Math.cos(a) * r : (rnd() - .5) * 2 * W, z = far ? Math.sin(a) * r : (rnd() - .5) * 2 * H; if (((x - MAP.mud.x) / MAP.mud.rx) ** 2 + ((z - MAP.mud.z) / MAP.mud.rz) ** 2 < 1.3 || ((x - MAP.pool.x) / MAP.pool.rx) ** 2 + ((z - MAP.pool.z) / MAP.pool.rz) ** 2 < 1.4 || (Math.abs(x) < 4.5 && z > 33 && z < 50)) continue; const s = .6 + rnd() * (far ? 1.3 : .5); m4.compose(new V3(x, 0, z), q.setFromAxisAngle(U, rnd() * 6), new V3(s, s, s)); grass.setMatrixAt(c, m4); grass.setColorAt(c++, C(rnd() > .4 ? 0xffffff : 0xb9c07a).multiplyScalar(.75 + rnd() * .4)); }
  grass.receiveShadow = true; S.add(grass);
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 27 + rnd() * 34, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 14 && Math.abs(x) < 24) continue; add(new THREE.CylinderGeometry(.14, .3, 3.6, 6), bark, x, 1.8, z); for (let j = 0; j < 3; j++) add(rockG(j + i), leaf, x + (rnd() - .5) * 3, 3.9 + rnd() * .5, z + (rnd() - .5) * 2, [2, .42, 1.7]); }
  for (let i = 0; i < 5; i++) add(rockG(i + 20), new THREE.MeshStandardMaterial({ color:0xc99a68, roughness:1 }), -60 + i * 30, -2, -72 - (i % 2) * 8, [20, 9 + i % 3 * 4, 9]);
}

// ---------- 입자·표시 ----------
const NP = 260, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), ps = new Float32Array(NP), PT = Array.from({ length:NP }, () => ({ l:0 })); let pi = 0;
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); pg.setAttribute('sz', new THREE.BufferAttribute(ps, 1));
const pm = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ k:{ value:500 } }, vertexShader:'attribute float sz;attribute vec3 color;varying vec3 c;varying float o;uniform float k;void main(){c=color;o=min(1.,sz*2.);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*k/-m.z;gl_Position=projectionMatrix*m;}', fragmentShader:'varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c,(1.-d*d)*.75*o);}' });
const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; S.add(pts);
const puff = (x, y, z, n, col, sp = 2, sz = .5, up = 1.5, life = .8) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = Math.random() * sp; Object.assign(PT[pi = (pi + 1) % NP], { l:life * (.6 + Math.random() * .5), m:life, x, y, z, vx:Math.cos(a) * s, vy:Math.random() * up, vz:Math.sin(a) * s, s:sz * (.6 + Math.random() * .7), c:C(col) }); } };
const beeG = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 6, 5), new THREE.MeshBasicMaterial({ color:0x2b1a02 }), 44); beeG.frustumCulled = false; S.add(beeG);
const mark = (c) => { const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:.85, depthWrite:false }));
  const cone = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color:0x1b0f05, transparent:true, opacity:.28, depthWrite:false, side:THREE.DoubleSide }));
  const sh = new THREE.Shape(); sh.moveTo(0, -.5); sh.lineTo(9.4, -.5); sh.lineTo(9.4, -1.05); sh.lineTo(11, 0); sh.lineTo(9.4, 1.05); sh.lineTo(9.4, .5); sh.lineTo(0, .5); const arr = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color:0xe5341d, transparent:true, opacity:.5, depthWrite:false }));
  ring.position.y = .05; cone.position.y = .045; arr.position.y = .06; g.add(ring, cone, arr); g.renderOrder = 2; S.add(g); return { g, ring, cone, arr }; };
const marks = [mark(0xffd400), mark(0x18b7d6), mark(0xff6fa8), mark(0x58c45a)];

// ---------- 소리 ----------
let demo = null; let ac; const tone = (f0, f1, d, v = .2, type = 'sine') => { if (!sound || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); };
const hiss = (d, v, f, q = 1) => { if (!sound || !ac) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), w = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; g.gain.value = v; s.connect(w).connect(g).connect(ac.destination); s.start(); };
const wake = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); } catch {} };

// ---------- 모델 ----------
const pool = {}; const model = (id, i) => { const k = id + i; if (!pool[k]) { const src = pool[id + (1 - i)]; pool[k] = src && 0 ? src : buildBeast(id); } return pool[k]; };
let M = [null, null];
const seat = (i, id = pick[i]) => { const m = model(id, i); if (M[i] && M[i] !== m) S.remove(M[i].grp); M[i] = m; S.add(m.grp); };

// ---------- 메뉴 ----------
const fmtKg = k => k >= 1000 ? (k / 1000).toLocaleString('ko') + '톤' : k + 'kg';
const ROWS = [['체중', a => a.kg, fmtKg, a => Math.log10(a.kg + 1)], ['최고 속도', a => a.kmh, v => v + 'km/h'], ['방향 전환', a => Math.round(a.turn * 57.3 / 10) * 10, v => '초당 ' + v + '°'], ['시야각', a => a.fov, v => v + '°'], ['공격 폭', a => a.arc, v => v + '°'], ['점프', a => a.jump, v => v ? v + 'm' : '못 뜀'], ['열 식히기', a => a.cool / a.hot, (v, a) => a.hot > 5 ? '아주 느림' : a.hot > 3.4 ? '느림' : a.hot > 2 ? '보통' : '빠름', a => Math.log(1 + 3 * a.cool / a.hot)]];
function menu() {
  net = null; me = 0; names = []; marks.forEach((m, i) => m.ring.material.color.set(PC[i])); while (M.length > 2) S.remove(M.pop().grp); $('tags').replaceChildren(); go('home'); mode = 'menu'; menuSnap = true; sim = null; ladder = null; document.body.className = 'menu'; $('end').hidden = true; $('hint').hidden = true; $('pause').hidden = true;
  for (const h of hives) h.visible = true; for (const m of marks) m.g.visible = false; for (const o of PT) o.l = 0;
}
// 한 화면에 한 가지만: home → 혼자(me → foe → ready) / 친구(pal → p1 → p2 → ready) / 도감(dex)
let scr = 'home', dexI = 0, tab = 'move', yaw = 0, chain = false;
const FLOW = { me:['home', '1/3', '내 동물 고르기'], foe:['me', '2/3', '상대 고르기'], ready:['foe', '3/3', '대결 준비'], pal:['home', '', '친구와 함께'], both:['pal', '', ''], dex:['home', '', '동물도감'] };
const single = () => ['me', 'foe', 'dex'].includes(scr); let sel = [null, null]; // 둘이 고르기: 미리 골라 둔 동물 없이 시작
function go(to) { scr = to; yaw = 0; demo = null; slot = to === 'foe' ? 1 : 0; if (to === 'both') sel = [null, null]; if (to === 'dex') { dexI = Math.max(0, BEASTS.findIndex(b => b.id === pick[0])); tab = 'move'; } document.body.dataset.scr = to; draw(); $('sheet').scrollTop = 0; }
const ids2 = () => scr === 'home' ? ['hare', 'elephant'] : scr === 'dex' ? (slot = 0, [BEASTS[dexI].id, pick[1]]) : pick;
const bars = L => ROWS.map(([n, f, t, g = f]) => { const mx = Math.max(...BEASTS.map(g)), u = (a, c) => `<i class="${c}"><u style="width:${Math.max(2, g(a) / mx * 100)}%"></u></i>`; return L.length > 1 ? `<li><b>${t(f(L[0]), L[0])}</b>${u(L[0], 'l')}<span>${n}</span>${u(L[1], '')}<b>${t(f(L[1]), L[1])}</b></li>` : `<li><span>${n}</span>${u(L[0], '')}<b>${t(f(L[0]), L[0])}</b></li>`; }).join('');
const MOVES = [['walk', '걷기'], ['run', '달리기'], ['tap', '기본 공격'], ['sk0', ''], ['sk1', ''], ['down', '쓰러지기']];
function draw() {
  const two = ids2(); two.forEach((id, i) => seat(i, id)); store.set('pick', pick);
  for (const id of ['home', 'choose', 'ready', 'pal', 'dex']) $('v-' + id).hidden = !(id === scr || id === 'choose' && ['me', 'foe'].includes(scr)); $('two').hidden = scr !== 'both'; $('sheet').hidden = $('top').hidden = scr === 'both';
  if (scr === 'both') { [0, 1].forEach(i => { $('q' + i).innerHTML = BEASTS.map(b => `<button data-id="${b.id}" aria-pressed="${sel[i] === b.id}">${SH(b)}</button>`).join(''); $('w' + i).textContent = sel[i] ? `${i + 1}P ${SH(BY[sel[i]])}` : `${i + 1}P 동물을 고르세요`; }); $('tg').disabled = !(sel[0] && sel[1]); $('tg').textContent = $('tg').disabled ? '둘 다 고르면 시작' : '싸우기'; }
  const F = FLOW[scr]; $('bk').hidden = !F; $('hd').textContent = F ? F[2] : '지상최강전'; $('stp').textContent = F ? F[1] : ''; $('arr').hidden = scr !== 'dex';
  if (single() && scr !== 'dex') {
    const a = BY[pick[slot]]; $('cn').textContent = a.n; $('ct').textContent = a.trait; $('grid').innerHTML = BEASTS.map(b => `<button data-id="${b.id}" aria-pressed="${b === a}">${SH(b)}${store.get('champ', {})[b.id] ? ' ★' : ''}</button>`).join('');
    $('nx').textContent = scr === 'me' ? '다음' : `${SH(a)}${J(SH(a), '과', '와').slice(SH(a).length)} 붙기`; $('all').hidden = scr !== 'foe';
  }
  if (scr === 'ready') {
    const [p, q] = pick.map(i => BY[i]), k = Math.max(p.kg / q.kg, q.kg / p.kg), big = p.kg > q.kg ? p : q; $('vs').textContent = `${SH(p)} 대 ${SH(q)}`;
    $('vw').textContent = chain ? '일곱 마리를 차례로 모두 이기면 지상 최강이에요.' : k < 1.15 ? '몸무게가 비슷해요. 실력으로 승부하세요.' : `${J(SH(big), '이', '가')} ${k >= 10 ? Math.round(k).toLocaleString('ko') : k.toFixed(1)}배 무거워요.`;
    [...$('lvs').children].forEach((b, i) => b.setAttribute('aria-pressed', i === lv)); $('hb').textContent = '작전 힌트와 능력 비교';
  }
  if (scr === 'dex') {
    const a = BEASTS[dexI]; $('dn').textContent = a.n; $('di').textContent = `${dexI + 1} / ${BEASTS.length}`; for (const b of $('dt').children) b.setAttribute('aria-pressed', b.dataset.t === tab);
    $('mv').hidden = tab !== 'move'; $('ds').hidden = tab !== 'stat'; $('dk').hidden = tab !== 'skill';
    $('mv').innerHTML = MOVES.map(([m, n], i) => `<button data-m="${m}" aria-pressed="${demo?.m === m}">${n || a.sk[+m[2]].n}</button>`).join(''); $('ds').innerHTML = bars([a]);
    $('dk').innerHTML = a.sk.map((k, i) => `<li><b>${k.n}</b><button data-m="sk${i}" aria-pressed="${demo?.m === 'sk' + i}">동작 보기</button><p>${k.eff}</p><p class="real">실제로는: ${k.real}</p></li>`).join('') + `<li><b>특징</b><p>${a.trait}</p></li>`;
  }
}
let local = false;
const play = (m, once) => { const a = BY[M[slot].id]; demo = { i:slot, m, k: m[0] === 's' && m[1] === 'k' ? a.sk[+m[2]] : null, t:0, once }; };
const tips = (a, b) => {
  const k = b.kg / a.kg, L = [];
  if (k > 2.5) L.push(`<b>정면 승부는 손해예요.</b> ${J(b.n, '은', '는')} ${k >= 10 ? Math.round(k) : k.toFixed(1)}배 무거워요. 때리기보다 상대가 스스로 무너지게 만드세요.`);
  if (b.crash > 40) L.push(`<b>바위를 등지고 서서 돌진을 기다리세요.</b> 빨간 화살표가 뜬 뒤 닿기 직전에 옆으로 피하면, ${J(b.n, '은', '는')} 자기 무게 때문에 크게 다쳐요.`);
  if (b.hot > 2.6) L.push(`<b>쉬지 못하게 하세요.</b> ${J(b.n, '은', '는')} 열을 잘 못 식혀요. 체온이 꽉 차면 저절로 쓰러져요. 물웅덩이 앞을 막는 것도 방법이에요.`);
  if (b.id === 'elephant') L.push('<b>벌집 나무로 끌어들이세요.</b> 코끼리는 벌에 두 배로 약해요.');
  if (b.fov < 300 && a.turn > b.turn * .9) L.push(`<b>뒤로 돌아가세요.</b> ${b.n}의 시야는 약 ${b.fov}°예요. 바닥의 어두운 부채꼴이 사각이고, 거기서 때리면 훨씬 아파요.`);
  if (k < .4) L.push(`<b>힘은 앞서지만 서두르면 져요.</b> 돌진은 체온을 많이 올려요. 상대 뒤에 바위가 있으면 참고, 가까이서 짧게 때리세요.`);
  if (!a.leap) L.push('<b>막기로 받아치세요.</b> 비슷한 체급이 정면으로 달려들 때 막으면 상대가 휘청여요.');
  else if (L.length < 3) L.push('<b>빈틈을 기다리세요.</b> 상대가 헛돌진해서 멈춘 순간의 공격이 가장 크게 들어가요.');
  if (COMBO[a.id]) L.splice(L.length > 1 ? 1 : 0, 0, COMBO[a.id]);
  return L.slice(0, 4);
};
const COMBO = { hare:'<b>때리고 빠지세요.</b> 상대가 멈췄을 때 앞발 복싱으로 체온을 올리고, 돌아보면 뒷발 차기로 튀어 나가세요.', badger:'<b>냄새부터 뿜으세요.</b> 상대가 느려지고 돌진을 못 하는 3초 동안 물고 늘어지세요.', cheetah:'<b>발 걸기 다음에 목 조르기.</b> 움직이는 상대를 넘어뜨려야 목을 물 수 있어요. 실제 치타의 사냥 순서예요.', tiger:'<b>사각에서 덮치세요.</b> 옆으로 돌다가 상대 등이 보이면 뛰어드세요.', bear:'<b>내리치기는 아껴 두세요.</b> 느려서 피하기 쉬워요. 상대가 헛돌진한 직후에 쓰세요.', giraffe:'<b>뒤를 내줘도 괜찮아요.</b> 뒤로 돌아온 상대는 뒷발 차기로 받아치세요.', rhino:'<b>올려치고 이어 때리세요.</b> 가벼운 상대는 공중에 뜬 동안 피하지 못해요.', elephant:'<b>발밑을 조심하게 만드세요.</b> 작은 상대가 붙으면 짓밟기, 멀리 있으면 기다리세요.' };
function start(d, o) { demo = null; // o: 온라인 { ids, me, names, net }
  duo = d; net = o?.net || null; me = o ? o.me : 0; names = o?.names || []; wake(); const ids = o ? o.ids : pick; sim = new Sim(ids.slice()); brain = duo || net ? null : new Brain(sim, 1, lv);
  while (M.length > ids.length) S.remove(M.pop().grp); ids.forEach((id, i) => seat(i, id)); marks.forEach((k, i) => { k.g.visible = false; k.ring.material.color.set(col(i)); });
  M.forEach(m => { m.phase = 0; m.shown = null; }); mode = 'fight'; paused = false; fightSnap = true; $('kb').textContent = d ? '1P WASD · 공격 F · 회피 G · 기술 R, T　　2P 방향키 · 공격 K · 회피 L · 기술 I, O' : '이동 WASD나 방향키 · 공격 F나 스페이스(길게 누르면 돌진) · 회피 G나 왼쪽 시프트 · 기술 Q, E'; count = 2.4; endT = 0; slow = 0; coach.t = 0; coach.seen = {};
  document.body.className = 'fight' + (duo ? ' duo' : net ? ' net' : '') + (net && me < 0 ? ' watch' : ''); foes(); $('ps').textContent = net ? '메뉴' : '멈춤'; $('end').hidden = true; $('hint').hidden = true;
  (net ? [sim.f[me]] : sim.f).forEach((f, i) => { if (!f) return; $('n' + i).textContent = SH(f.a); $('g' + i).textContent = f.a.leap ? '회피' : '막기'; f.a.sk.forEach((k, j) => { const e = $('k' + i + j); e.innerHTML = `<span>${k.bt}</span>`; e.setAttribute('aria-label', k.n); }); }); for (const c of ctl) c.reset(); hud(true); say('준비');
}
const coach = { t:0, seen:{} };
let sayT = 0; const say = (s, t = 1.6) => { $('say').textContent = s; $('say').classList.add('on'); sayT = t; };
const pop = (i, txt, cls = '') => { const f = sim.f[i], v = new V3(f.x, f.a.size * .75 + .6, f.z).project(cam), b = document.createElement('div'); b.className = 'pop ' + cls; b.textContent = txt; b.style.left = Math.max(40, Math.min(innerWidth - 40, (v.x + 1) / 2 * innerWidth)) + 'px'; b.style.top = Math.max(110, (1 - v.y) / 2 * innerHeight) + 'px'; $('pops').append(b); setTimeout(() => b.remove(), 950); };
const hudWas = [], foeEl = [], tagEl = [];
function foes() { // 온라인: 상대 줄과 머리 위 이름표
  foeEl.length = tagEl.length = 0; $('foes').replaceChildren(); $('tags').replaceChildren(); if (!net) return;
  sim.f.forEach((f, i) => { const t = document.createElement('div'); t.className = 'tag'; t.textContent = i === me ? '나' : names[i]; t.style.background = col(i); $('tags').append(t); tagEl[i] = t; if (i === me) return;
    const d = document.createElement('div'); d.className = 'foe'; d.style.borderColor = col(i); d.innerHTML = '<p><span></span><em><i></i><i></i><i></i></em></p><s><u></u></s><s><u class="h"></u></s>'; d.querySelector('span').textContent = names[i]; $('foes').append(d); foeEl[i] = d; });
}
function hud(force) {
  const mine = sim.f[me]; (duo ? sim.f : mine ? [mine] : []).forEach((f, i) => { f.a.sk.forEach((k, j) => { const e = $('k' + i + j), v = f.sick > 0 ? 1 : f.scd[j] / k.cd, q = Math.ceil(v * 40); if (e._q === q && !force) return; e._q = q; e.style.setProperty('--c', q * 9 + 'deg'); e.classList.toggle('wait', q > 0); }); });
  if (net) sim.f.forEach((f, i) => { const d = foeEl[i]; if (!d) return; const key = [f.pips, Math.ceil(f.poise), Math.round(f.heat)].join(); if (d._k === key && !force) return; d._k = key; const u = d.querySelectorAll('u'); u[0].style.width = (f.pips > 0 ? Math.max(0, f.poise) : 0) + '%'; u[1].style.width = (f.pips > 0 ? f.heat : 0) + '%'; d.classList.toggle('out', f.pips <= 0); [...d.querySelectorAll('i')].forEach((e, j) => e.classList.toggle('off', j >= f.pips)); });
  (net ? (mine ? [mine] : []) : sim.f).forEach((f, i) => { const key = [f.pips, Math.ceil(f.poise), Math.round(f.heat), f.bees > 0].join(); if (!force && hudWas[i] === key) return; hudWas[i] = key; $('p' + i).style.width = Math.max(0, f.poise) + '%'; $('t' + i).style.width = f.heat + '%'; $('h' + i).classList.toggle('hot', f.heat > 72); [...$('d' + i).children].forEach((e, j) => e.classList.toggle('off', j >= f.pips)); $('h' + i).setAttribute('aria-label', `${f.a.n} 남은 기회 ${f.pips}, 버팀 ${Math.ceil(f.poise)}, 체온 ${Math.round(f.heat)}`); });
}
function finish() {
  if (net) { mode = 'end'; document.body.classList.add('done'); const n = net; n.finish(); return; }
  const o = sim.over, w = sim.f[o.win], l = sim.f[1 - o.win], won = o.win === 0; mode = 'end'; document.body.classList.add('done');
  $('et').textContent = duo ? `${o.win + 1}P ${w.a.n} 승리` : won ? `${w.a.n} 승리` : `${w.a.n}에게 졌어요`;
  const cnt = {}; l.log.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
  $('ew').innerHTML = o.why === '시간 종료' ? '시간이 끝나 남은 기회와 버팀으로 판정했어요.' : `${J(l.a.n, '이', '가')} 쓰러진 이유: ` + Object.entries(cnt).map(([k, n]) => `<b>${k}${n > 1 ? ' ×' + n : ''}</b>`).join(', ');
  const up = l.a.kg / w.a.kg; $('ex').textContent = up > 2.5 ? `${up >= 10 ? Math.round(up) : up.toFixed(1)}배 무거운 상대를 이겼어요.` : !duo && !won ? '작전 힌트를 보고 다른 방법으로 다시 붙어 보세요.' : '';
  let nx = '게임 끝내기'; if (ladder) { if (won) { ladder.i++; if (ladder.i >= ladder.L.length) { $('et').textContent = `${w.a.n}, 지상 최강!`; $('ex').textContent = '일곱 상대를 모두 쓰러뜨렸어요.'; ladder.done = true; const c = store.get('champ', {}); c[pick[0]] = Math.max(c[pick[0]] ?? 0, lv + 1); store.set('champ', c); } } }
  $('bn').hidden = !(ladder && won && !ladder.done); if (!$('bn').hidden) $('bn').textContent = `다음 상대: ${BY[ladder.L[ladder.i]].n} (${ladder.i + 1}/7)`;
  $('br').hidden = !!(ladder && won); $('bh').hidden = duo || won; $('bm').textContent = nx; $('end').hidden = false; (won || duo ? [523, 659, 784, 1046] : [330, 262, 196]).forEach((f, i) => setTimeout(() => tone(f, f, .35, .12, 'triangle'), i * 130));
}
const showHint = () => { const [a, b] = pick.map(i => BY[i]), t = false; $('hl').innerHTML = tips(a, b).map(t => `<li>${t}</li>`).join(''); $('stats').innerHTML = bars([a, b]); $('sn').innerHTML = `<b>${SH(a)}</b><b>${SH(b)}</b>`; $('ht').textContent = t ? '능력 비교' : `${J(SH(a), '으로', '로')} ${J(SH(b), '을', '를')} 이기려면`; $('cmp').open = t; $('how').open = false; $('hint').hidden = false; };
$('grid').onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); pick[slot] = b.dataset.id; draw(); play('sk0', 1); };
$('b1').onclick = () => { local = false; go('me'); }; $('b2').onclick = () => go('pal'); $('b3').onclick = () => { go('dex'); play('walk'); draw(); }; $('go2').onclick = () => { local = true; go('both'); };
for (const i of [0, 1]) $('q' + i).onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); sel[i] = pick[i] = b.dataset.id; draw(); demo = { i, m:'sk0', k:BY[sel[i]].sk[0], t:0, once:1 }; };
$('tb2').onclick = () => go('pal'); $('tg').onclick = () => { ladder = null; start(true); };
$('bk').onclick = () => { chain = false; go(FLOW[scr][0]); };
$('nx').onclick = () => { chain = false; go({ me:'foe', foe:'ready' }[scr]); };
$('all').onclick = () => { chain = true; pick[1] = BEASTS.find(b => b.id !== pick[0]).id; go('ready'); };
$('lvs').onclick = e => { const b = e.target.closest('button'); if (!b) return; lv = [...$('lvs').children].indexOf(b); store.set('lv', lv); draw(); };
$('go').onclick = () => { ladder = chain ? { L: BEASTS.map(b => b.id).filter(i => i !== pick[0]), i:0 } : null; if (chain) pick[1] = ladder.L[0]; start(local); };
const turn = d => { dexI = (dexI + d + BEASTS.length) % BEASTS.length; const m = demo?.m; demo = null; yaw = 0; seat(0, BEASTS[dexI].id); if (m) play(m); draw(); };
$('pv').onclick = () => turn(-1); $('nt').onclick = () => turn(1);
$('dt').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; draw(); } };
$('mv').onclick = $('dk').onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); play(b.dataset.m); draw(); };
let drag = null; cv.onpointerdown = e => { if (mode === 'menu' && single()) drag = [e.clientX, yaw]; }; addEventListener('pointermove', e => { if (drag) yaw = drag[1] + (e.clientX - drag[0]) * .011; }); addEventListener('pointerup', () => drag = null); addEventListener('pointercancel', () => drag = null);
$('hb').onclick = $('bh').onclick = showHint; $('hx').onclick = () => $('hint').hidden = true;
$('br').onclick = () => start(duo); $('bm').onclick = menu; $('pm').onclick = () => { if (net) { $('pause').hidden = true; net.leave(); } else menu(); }; $('bn').onclick = () => { pick[1] = ladder.L[ladder.i]; start(false); };
$('ps').onclick = () => { if (mode === 'fight') { paused = !net; $('pt').textContent = net ? '대결은 계속되고 있어요' : '잠깐 멈춤'; $('pause').hidden = false; } }; $('pr').onclick = () => { paused = false; $('pause').hidden = true; };
const snd = () => { for (const b of document.querySelectorAll('.snd')) { b.textContent = sound ? '소리 켜짐' : '소리 꺼짐'; b.setAttribute('aria-pressed', sound); } }; document.querySelectorAll('.snd').forEach(b => b.onclick = () => { sound = !sound; store.set('snd', sound); wake(); snd(); }); snd();
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'fight') { if (net) { ctl[0].reset(); for (const k in keys) delete keys[k]; } else $('ps').onclick(); } });

// ---------- 조작 ----------
const keys = {}; addEventListener('keydown', e => { if (mode !== 'fight') return; keys[e.code] = 1; if (e.code === 'Escape') paused ? $('pr').onclick() : $('ps').onclick(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => delete keys[e.code]); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
const ctl = [0, 1].map(i => {
  const c = { x:0, z:0, atk:false, def:false, reset() { c.x = c.z = 0; c.atk = c.def = c.s1 = c.s2 = false; knob.style.transform = ''; } }, st = $('j' + i), knob = st.firstElementChild; let id = null, ox, oy;
  const mv = e => { let x = e.clientX - ox, y = e.clientY - oy; const r = 46, d = Math.hypot(x, y); if (d > r) { ox += x * (1 - r / d); oy += y * (1 - r / d); x *= r / d; y *= r / d; } c.x = x / r; c.z = y / r; const s = i ? -1 : 1; knob.style.transform = `translate(${x * s}px,${y * s}px)`; };
  st.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { st.setPointerCapture(id); } catch {} const b = st.getBoundingClientRect(); ox = b.x + b.width / 2; oy = b.y + b.height / 2; mv(e); }; st.onpointermove = e => { if (e.pointerId === id) mv(e); }; st.onpointerup = st.onpointercancel = st.onlostpointercapture = e => { if (e.pointerId === id) { id = null; c.x = c.z = 0; knob.style.transform = ''; } };
  for (const [b, k] of [['a' + i, 'atk'], ['g' + i, 'def'], ['k' + i + 0, 's1'], ['k' + i + 1, 's2']]) { const n = $(b); n.onpointerdown = e => { e.preventDefault(); try { n.setPointerCapture(e.pointerId); } catch {} c[k] = true; n.classList.add('on'); }; n.onpointerup = n.onpointercancel = n.onlostpointercapture = () => { c[k] = false; n.classList.remove('on'); }; n.oncontextmenu = e => e.preventDefault(); }
  return c;
});
const KEY = [['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyR', 'KeyT'], ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL', 'KeyI', 'KeyO']];
const input = i => { const c = ctl[i], r = { x:c.x, z:c.z, atk:c.atk, def:c.def, s1:c.s1, s2:c.s2 }, sets = duo ? [KEY[i]] : [KEY[0], ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft', 'KeyQ', 'KeyE'], ['', '', '', '', 'KeyK', 'KeyL', 'KeyI', 'KeyO']]; let kx = 0, kz = 0; for (const k of sets) { kx += (keys[k[1]] | 0) - (keys[k[0]] | 0); kz += (keys[k[3]] | 0) - (keys[k[2]] | 0); if (keys[k[4]]) r.atk = true; if (keys[k[5]]) r.def = true; if (keys[k[6]]) r.s1 = true; if (keys[k[7]]) r.s2 = true; } if (kx || kz) { const d = Math.hypot(kx, kz); r.x = kx / d; r.z = kz / d; } return r; };

// ---------- 사건 → 연출 ----------
function events() {
  for (const e of sim.ev) { const f = e.i != null && sim.f[e.i], big = f ? Math.min(1, Math.log10(f.a.kg) / 3.8) : 0;
    if (e.k === 'hurt') { pop(e.i, `${e.why} −${e.n}`, e.n > 24 ? 'big' : ''); puff(f.x, f.a.size * .3, f.z, 6, 0xf0dcae, 3, .35); shake = Math.max(shake, Math.min(.35, e.n / 160)); tone(150 - 70 * big, 45, .16, .3); hiss(.12, .3, 700); }
    if (e.k === 'down') { pop(e.i, '쓰러짐! ' + e.why, 'down'); if (net && e.by === me && e.i !== me && sayT <= 0) say(names[e.i] + ' 쓰러뜨림!', 1.2); puff(f.x, .3, f.z, 24, 0xd9b77c, 5, 1.1, 2, 1.2); shake = .5; if (!net) slow = .45; tone(95, 28, .5, .5); }
    if (e.k === 'crash') { puff(f.x + Math.cos(f.dir) * f.a.r, .6, f.z + Math.sin(f.dir) * f.a.r, 18, e.what === 'rock' ? 0xb79a80 : 0xa89a55, 5, .7, 4); shake = .45; if (!net) slow = .2; hiss(.35, .5, 300); tone(110, 35, .35, .45); }
    if (e.k === 'bees') { pop(e.i, '벌떼 습격!', 'down'); tone(220, 235, 1.2, .07, 'sawtooth'); }
    if (e.k === 'dodge') { pop(e.i, '완벽한 회피', 'good'); if (!net) slow = .35; tone(700, 1300, .16, .12, 'triangle'); }
    if (e.k === 'brace') { pop(e.i, '막았다', 'good'); tone(320, 120, .14, .3, 'square'); }
    if (e.k === 'mud') { pop(e.i, '진흙에 빠짐', 'big'); puff(f.x, .2, f.z, 14, 0x4a3019, 3, .5, 3); hiss(.3, .4, 240); }
    if (e.k === 'charge') { puff(f.x, .2, f.z, 10, 0xd9b77c, 3, .7); hiss(.3, .2, 420); }
    if (e.k === 'cast') { const k = f.a.sk.find(x => x.id === e.id); if (e.i !== me || duo) pop(e.i, k.n, 'name'); if (k.id === 'pounce') hiss(.25, .2, 900); }
    if (e.k === 'skillgo') { if (e.id === 'stink') { puff(f.x - Math.cos(f.dir) * f.a.r, .4, f.z - Math.sin(f.dir) * f.a.r, 34, 0xa9a83a, 4.5, 1.1, 1.4, 1.8); hiss(.5, .25, 500); } else if (e.id === 'stomp') { puff(f.x + Math.cos(f.dir) * f.a.r * 1.3, .15, f.z + Math.sin(f.dir) * f.a.r * 1.3, 22, 0xd9b77c, 6, .8, 1.5); shake = .4; tone(80, 26, .4, .5); } else { hiss(.14, .22, 1300 - 800 * big); tone(260 - 150 * big, 90 - 40 * big, .18, .16, 'sawtooth'); } }
    if (e.k === 'grab') { pop(e.o, '물렸다!', 'big'); tone(130, 70, .3, .25, 'sawtooth'); if (e.o === me || duo) say(duo ? '물린 쪽은 연타해서 뿌리치기!' : '연타해서 뿌리치기!', 1.5); }
    if (e.k === 'letgo' && e.thrown) pop(e.i, '떨어졌다', 'good'); if (e.k === 'shake') { shake = Math.max(shake, .08); puff(f.x, .3, f.z, 2, 0xd9b77c, 2, .35); }
    if (e.k === 'sick') pop(e.i, '숨이 막힌다', 'big'); if (e.k === 'tripped') { pop(e.i, '넘어짐!', 'big'); puff(f.x, .2, f.z, 14, 0xd9b77c, 4, .7); }
    if (e.k === 'swing') hiss(.1, .16, 1500 - 900 * big); if (e.k === 'hop') { puff(f.x, .1, f.z, 6, 0xd9b77c, 2, .4); hiss(.1, .12, 1900); }
    if (e.k === 'out' && net) { pop(e.i, '탈락', 'down'); if (e.i === me) { document.body.classList.add('watch'); if (sim.f.length > 2 && e.place > 2) say('탈락했어요. 남은 대결을 구경하세요', 2.6); } }
    if (e.k === 'over') endT = 2.1; }
  sim.ev.length = 0;
}
function guide(dt) { // 처음 몇 초만 상황에 맞춰 한 줄 안내
  if (duo || count > 0) return; coach.t += dt; const f = sim.f[me]; if (!f || f.pips <= 0) return; const o = sim.f[f.o], K = (k, t, d = 2.6) => { if (!coach.seen[k] && sayT <= 0) { coach.seen[k] = 1; say(t, d); return true; } };
  if (o.st === 'wind' && o.t > .22 && K('w', f.a.leap ? '돌진이 와요! 닿기 직전에 회피' : '돌진이 와요! 막기로 받아치기')) return;
  if (o.st === 'latch' && o.o === me && K('g', '회피·공격 버튼을 연타해서 뿌리치세요')) return; if (coach.t > 9 && f.scd[0] <= 0 && Math.hypot(o.x - f.x, o.z - f.z) < 5 && K('k', '작은 버튼 두 개가 ' + SH(f.a) + '의 기술이에요')) return;
  if (o.st === 'stun' && K('s', '지금이 빈틈! 다가가서 공격')) return; if (f.heat > 72 && K('h', '체온이 높아요. 멈추거나 물웅덩이로')) return;
  if (o.heat > 75 && K('oh', '상대가 뜨거워요. 쉬지 못하게 하세요')) return; if (sim.time > NOON && K('n', '한낮! 큰 동물일수록 빨리 달아올라요')) return;
  if (coach.t > 4 && !coach.seen.c && f.st === 'free') K('c', '공격을 길게 누르면 돌진');
}

// ---------- 그리기 ----------
let vw = 0, vh = 0; const size = () => { const w = innerWidth, h = innerHeight; if (w === vw && h === vh) return; vw = w; vh = h; R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.setSize(w, h, false); cam.aspect = w / h; pm.uniforms.k.value = h * 1.4; };
const cp = new V3(0, 14, 20), ct = new V3(), tp = new V3(), tt = new V3();
function camera(dt, snap) {
  const th = Math.tan(cam.fov * Math.PI / 360), tw = th * cam.aspect;
  if (mode === 'menu') {
    const one = single(), [a, b] = one ? [BY[M[slot].id], BY[M[slot].id]] : M.map(m => BY[m.id]), both = scr === 'both', sheet = $(both ? 'mid2' : 'sheet').getBoundingClientRect(), wide = vw > 860 && !both, top = both ? $('u1').getBoundingClientRect().bottom / vh + .01 : wide ? .06 : (scr === 'home' ? 122 : 62) / vh, bot = wide ? 1 : sheet.top / vh, l = wide ? sheet.right / vw : 0;
    const hgt = x => ({ giraffe:5.2, elephant:3.6, rhino:1.9, bear:1.35, tiger:1.2 }[x.id] || x.len * .9), tot = menuW, tall = Math.max(hgt(a), hgt(b)), d = Math.max(tot / 2 / (tw * (1 - l)), tall / 2 / (th * (bot - top))) * 1.16 + (one ? Math.min(1.2, menuW * .8) : 1.2);
    cam.near = Math.min(.1, d * .1); S.fog.near = d + 9; S.fog.far = d + 52; const cy = tall * .47; tp.set(0, cy + d * .12, d); tt.set(0, cy, 0); { const X = -l * vw / 2, Y = (.5 - (top + bot) / 2) * vh, k = snap || menuSnap ? 1 : 1 - Math.exp(-dt * 6); vo[0] += (X - vo[0]) * k; vo[1] += (Y - vo[1]) * k; cam.setViewOffset(vw, vh, vo[0], vo[1], vw, vh); }
    tp.z += 0; tp.add(stage); tt.add(stage); if (snap || menuSnap) { cp.copy(tp); ct.copy(tt); menuSnap = false; }
  } else {
    S.fog.near = 34; S.fog.far = 78; let p = sim.f[0], q = sim.f[1]; if (net) { p = sim.f[me]; if (!p || p.pips <= 0) p = sim.f.find(f => f.pips > 0) || sim.f[0]; q = sim.f[p.o] && sim.f[p.o].pips > 0 ? sim.f[p.o] : p; } const pad = 1.6 + Math.max(p.a.size, q.a.size) * .42, mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, wx = Math.abs(p.x - q.x) / 2 + pad, wz = Math.abs(p.z - q.z) / 2 + pad, tl = duo ? 1.36 : .98, use = duo ? .58 : vw < vh ? .66 : .82;
    let d = Math.max(12.5, wx / tw, wz * Math.sin(tl) / (th * use) + wz * Math.cos(tl) * .6); if (net && sim.f.length > 2) d = Math.min(d, 40); tt.set(mx, .6, mz); tp.set(mx, .6 + Math.sin(tl) * d, mz + Math.cos(tl) * d);
    cam.setViewOffset(vw, vh, 0, duo ? 0 : vw < vh ? vh * .06 : 0, vw, vh);
  }
  if (fightSnap) { snap = true; fightSnap = false; } const k = snap ? 1 : 1 - Math.exp(-dt * 4.5); cp.lerp(tp, k); ct.lerp(tt, k); cam.position.copy(cp); if (shake > 0 && !calm) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; } cam.lookAt(ct); cam.updateProjectionMatrix();
}
const stage = new V3(0, 0, 36); let vo = [0, 0], menuSnap = true, fightSnap = false, menuW = 5;
function paintMenu(dt) { // 메뉴에서는 실제 크기 그대로 세운다
  const one = single(), W0 = M.map(m => m.id === 'giraffe' ? 2.9 : BY[m.id].len * 1.02), [wa, wb] = W0; menuW = one ? W0[slot] * ({ tiger:1.42, cheetah:1.42 }[M[slot].id] || 1.12) * (scr === 'dex' ? 1.22 : 1) : wa + wb + .12 * Math.max(wa, wb) + .1;
  M.forEach((m, i) => { const a = BY[m.id]; m.mat.emissiveIntensity = 0; m.grp.visible = scr === 'both' ? !!sel[i] : !one || i === slot; m.grp.scale.setScalar(1); m.grp.position.set(stage.x + (one ? 0 : i ? menuW / 2 - wb / 2 : -menuW / 2 + wa / 2), 0, stage.z); m.grp.rotation.set(0, one ? (slot ? Math.PI + .45 : -.45) + yaw : i ? Math.PI + .3 : -.3, 0);
    const D = demo && demo.i === i ? demo : null, ref = m.legLen * (m.id === 'elephant' ? 7 : 13), base = { speed:0, ref, st:'free', t:0, dur:1, dt, look:0, time:time + i * 2, scale:1, atk:a.atk, tapw:a.tapw };
    if (D) { const t = D.t += dt, k = D.k, u = Math.max(0, t - .15); let end = 1e9;
      if (D.m === 'walk') base.speed = ref * .36; else if (D.m === 'run') { base.speed = ref * (m.id === 'elephant' ? .62 : 1); if (Math.random() < dt * 14) puff(m.grp.position.x - Math.cos(m.grp.rotation.y) * a.len * .3, .02, stage.z, 1, 0xdcbc84, a.len * .3, a.len * .16, a.len * .3); }
      else if (D.m === 'tap') { const d = Math.max(.42, a.tapw + a.tapr); end = d + .85; if (u < d) Object.assign(base, { st:'tap', t:u, dur:d, tapw:d * .38 }); }
      else if (D.m === 'down') { end = 3.4; if (u < 2.3) Object.assign(base, { st:'down', t:u, dur:2.3 }); }
      else { const L = k.t === 'latch', hold = L && u >= k.dur * .6 && t < k.dur + 1.1; end = L ? k.dur + 1.6 : k.dur + .75; if (hold) Object.assign(base, { st:'latch', sk:k }); else if (u < k.dur && (!L || t < k.dur)) Object.assign(base, { st:'skill', sk:k, t:u, dur:k.dur }); if (k.t === 'stink' && u > k.w && u < k.w + .25) puff(m.grp.position.x - .4, .2, stage.z, 1, 0xa9a83a, .8, .3, .5, 1.4); }
      if (t > end) { if (D.once) demo = null; else D.t = 0; } }
    pose(m, base); });
}
const tv = new V3(); function paintFight(dt) {
  sim.f.forEach((f, i) => { const m = M[i], o = sim.f[f.o], a = f.a, k = marks[i]; m.grp.scale.setScalar(a.scale); const fly = f.lift > 0 ? 5 * (f.lift / .75) * (1 - f.lift / .75) * 1.6 : 0; m.grp.position.set(f.x, (f.inMud ? -.1 * a.size * .25 : 0) + fly, f.z);
    const d = m.shown == null ? 0 : wrap(f.dir - m.shown); m.shown = m.shown == null ? f.dir : wrap(m.shown + d * Math.min(1, dt * 16)); m.grp.rotation.y = -m.shown;
    pose(m, { speed: f.speed, ref: a.spd, st: f.st, t: f.t, dur: f.dur, dt, look: Math.max(-1, Math.min(1, wrap(Math.atan2(o.z - f.z, o.x - f.x) - f.dir))), time: time + i, scale: a.scale, atk: a.atk, tapw: a.tapw, sk: f.sk, heavy: o.a.size > a.size * 1.2, dead: f.pips <= 0 });
    if (tagEl[i]) { const v = tv.set(f.x, a.size * .62 + .7, f.z).project(cam), X = (v.x + 1) / 2 * vw, Y = (1 - v.y) / 2 * vh, cx = Math.max(34, Math.min(vw - 34, X)), cy = Math.max(118, Math.min(vh - (vw < 861 ? 250 : 60), Y)); tagEl[i].style.transform = `translate(${cx | 0}px,${cy | 0}px) translate(-50%,-50%)`; tagEl[i].hidden = f.pips <= 0; tagEl[i].classList.toggle('far', cx !== X || cy !== Y); }
    m.mat.emissive.setHex(f.heat > 72 ? 0xff2a00 : 0); m.mat.emissiveIntensity = f.heat > 72 ? (f.heat - 72) / 28 * (.07 + .035 * Math.sin(time * 9)) : 0; m.grp.visible = !(f.inv > 0 && f.st !== 'down' && (time * 12 | 0) % 2);
    k.g.visible = f.pips > 0; k.g.position.set(f.x, 0, f.z); k.ring.scale.setScalar(a.r * 1.5 + .25);
    const bl = Math.PI * 2 - a.fov * Math.PI / 180; if (k.for !== a.id) { k.for = a.id; k.cone.geometry.dispose(); k.cone.geometry = new THREE.RingGeometry(.2, a.r + 2.1, 24, 1, Math.PI - bl / 2, Math.max(.001, bl)).rotateX(-Math.PI / 2); }
    k.cone.visible = bl > .1 && f.st !== 'down'; k.cone.rotation.y = -f.dir; const w = f.st === 'wind' && f.t > .18; k.arr.visible = w; if (w) { const p = Math.min(1, f.t / a.wind); k.arr.rotation.y = -f.dir; k.arr.scale.set(.25 + .75 * p, 1, a.r * 1.1); k.arr.material.opacity = p >= 1 ? .5 + .2 * Math.sin(time * 25) : .3; }
    if (f.speed > 3 && Math.random() < dt * (f.st === 'charge' ? 40 : 9)) puff(f.x - Math.cos(f.dir) * a.r, .15, f.z - Math.sin(f.dir) * a.r, 1, f.wet ? 0xbfe4e6 : f.inMud ? 0x4a3019 : 0xdcbc84, .8, .35 + a.size * .1, 1);
    if (f.sick > 0 && Math.random() < dt * 16) puff(f.x, a.size * .35, f.z, 1, 0xa9a83a, .8, .6, 1.2, 1);
    if (f.heat > 80 && Math.random() < dt * 14) puff(f.x, a.size * .5, f.z, 1, 0xffffff, .5, .4, 2.2); });
  hives.forEach((h, i) => h.visible = sim.hives[i] <= 0); const m4 = new THREE.Matrix4(); let n = 0; sim.f.forEach((f, i) => { if (f.bees > 0) for (let j = 0; j < 22; j++) { const a = time * (4 + j % 5) + j * 1.9, r = f.a.r + .3 + .5 * Math.sin(j * 3 + time * 3); beeG.setMatrixAt(n++, m4.makeTranslation(f.x + Math.cos(a) * r, f.a.size * .3 + .5 * Math.sin(a * 1.7 + j), f.z + Math.sin(a) * r)); } }); beeG.count = n; beeG.instanceMatrix.needsUpdate = true;
  const noon = Math.max(0, Math.min(1, (sim.time - NOON) / 20)); sun.intensity = 3.3 + noon * 1.3; sun.position.set(-9 + 7 * noon, 17, 7 - 4 * noon); sun.target.position.set(0, 0, 0); leaf.opacity = .62; sun.color.set(0xffecc8).lerp(C(0xfff6e6), noon);
}
function particles(dt) { PT.forEach((o, i) => { if (o.l > 0) { o.l -= dt; o.x += o.vx * dt; o.y = Math.max(.05, o.y + o.vy * dt); o.z += o.vz * dt; o.vy -= 2.2 * dt; o.vx *= 1 - 2 * dt; o.vz *= 1 - 2 * dt; pp.set([o.x, o.y, o.z], i * 3); pc.set([o.c.r, o.c.g, o.c.b], i * 3); ps[i] = o.s * Math.max(0, o.l / o.m); } else ps[i] = 0; }); for (const k of ['position', 'color', 'sz']) pg.attributes[k].needsUpdate = true; }
let last = 0, acc = 0;
function tick(dt) {
  size(); time += dt; const go = mode === 'menu' || !paused;
  if (mode === 'menu') { beeG.count = 0; sun.position.set(-9, 17, stage.z + 9); sun.target.position.copy(stage); sun.intensity = 3.3; leaf.opacity = 1; paintMenu(dt); }
  else if (go) {
    slow = Math.max(0, slow - dt); shake = Math.max(0, shake - dt * 1.4); const sd = slow > 0 ? dt * .3 : dt;
    if (net) net.tick(dt); if (net?.guest) { if (count > 0) { const c0 = count; count = net.cd; if (count <= 0) { say('시작!', .9); tone(660, 990, .25, .15, 'triangle'); } else if (sayT <= 0 && c0 > 0) say('준비'); } events(); guide(dt); }
    else if (count > 0) { const c0 = count; count -= dt; if (net && count < 2 && !net.ready()) count = 2; if (count <= 0) { say('시작!', .9); tone(660, 990, .25, .15, 'triangle'); } else if (net) { if (sayT <= 0) say('준비'); } else if (c0 > 1.2 && count <= 1.2 && !duo) say(ladder ? `${ladder.i + 1}번째 상대: ${sim.f[1].a.n}` : sim.f[0].a.n + ' 대 ' + sim.f[1].a.n, 1.1); }
    else { acc += sd; while (acc >= 1 / 90) { acc -= 1 / 90; sim.step(1 / 90, net ? sim.f.map((f, i) => i === me ? input(0) : net.inp(i)) : [input(0), duo ? input(1) : brain.think(1 / 90)]); } if (net) net.sent(sim.ev); events(); guide(dt); }
    if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
    hud(); const left = Math.max(0, Math.ceil(sim.limit - sim.time)); if ($('tm').textContent !== '' + left) { $('tm').textContent = left; $('tm').classList.toggle('noon', sim.time > NOON); }
    if (endT > 0 && (endT -= dt) <= 0) finish(); paintFight(sd);
  }
  particles(dt); camera(dt); if (!window.__dry) R.render(S, cam);
}
const frame = t => { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!window.__hold) tick(dt); };
window.__t = { cam, tick, start, menu, get sim() { return sim; }, ctl, go, get scr() { return scr; }, set pick(p) { pick = p; draw(); }, set lv(v) { lv = v; } };
window.G = { start, menu, input: () => input(0), get sim() { return sim; }, get mode() { return mode; }, set count(v) { count = v; }, get count() { return count; }, get names() { return names; }, set endT(v) { endT = v; }, go, get pick() { return pick; }, set pick(v) { pick = v; }, say, store, SH, PC, col, tone, wake, coast: () => window.__hold };
menu(); size(); paintMenu(.016); camera(0, true); $('load').remove(); requestAnimationFrame(frame);
}
