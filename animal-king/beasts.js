// 동물 3D 모델. 뼈대(관절 좌표와 굵기)를 적으면 살을 매끈하게 붙여 하나의 피부로 만들고, 털·가죽 무늬는 셰이더로 그린다.
// 좌표: x 앞, y 위, z 옆. 단위는 실제 미터.
// torso/neck: [x,y,굵기, z눌림], legs: [[x,y,굵기]×4] (위, 무릎·팔꿈치, 발목, 발끝), zf/zh: 앞·뒷다리 좌우 간격
const RIGS = {
  hare: { torso:[[-.17,.2,.112],[-.03,.215,.088],[.12,.2,.08]], neck:[[.18,.24,.055],[.25,.31,.052]], head:[.275,.325,.06], nose:[.345,.298,.033], tail:[[-.27,.24,.035],[-.3,.27,.03]],
    f:[[.13,.17,.045],[.1,.1,.026],[.15,.045,.018],[.18,.014,.017]], h:[[-.18,.18,.085],[-.07,.11,.045],[-.24,.055,.022],[-.1,.016,.021]], zf:.045, zh:.075, k:.035, n:78 },
  badger: { torso:[[-.27,.21,.1],[-.03,.215,.115],[.2,.2,.1]], neck:[[.29,.21,.078],[.35,.21,.07]], head:[.37,.2,.066], nose:[.455,.175,.034], tail:[[-.38,.24,.035],[-.5,.27,.03]],
    f:[[.2,.17,.06],[.17,.11,.043],[.2,.05,.034],[.235,.022,.032]], h:[[-.26,.17,.07],[-.2,.11,.045],[-.29,.055,.032],[-.24,.022,.03]], zf:.07, zh:.07, k:.04, n:74 },
  cheetah: { torso:[[-.5,.66,.125],[-.05,.66,.125],[.38,.65,.165]], neck:[[.6,.77,.1],[.73,.86,.088]], head:[.78,.885,.093], nose:[.89,.85,.05], tail:[[-.64,.66,.045],[-.92,.46,.035],[-1.16,.42,.034],[-1.35,.52,.035]],
    f:[[.4,.6,.09],[.34,.4,.05],[.4,.17,.031],[.45,.03,.036]], h:[[-.5,.62,.115],[-.36,.4,.06],[-.61,.2,.031],[-.53,.03,.036]], zf:.09, zh:.09, k:.06, n:96 },
  tiger: { torso:[[-.68,.75,.2],[-.02,.73,.215],[.54,.77,.235]], neck:[[.82,.88,.185],[.96,.95,.165]], head:[1.05,.97,.165], nose:[1.23,.905,.09], tail:[[-.9,.72,.06],[-1.2,.45,.045],[-1.5,.38,.043],[-1.78,.5,.043]],
    f:[[.58,.68,.14],[.5,.45,.09],[.58,.19,.065],[.65,.055,.07]], h:[[-.68,.7,.17],[-.5,.44,.095],[-.82,.23,.056],[-.72,.055,.066]], zf:.14, zh:.13, k:.1, n:96 },
  bear: { torso:[[-.62,.78,.33],[-.02,.79,.35],[.48,.84,.33]], hump:[.5,1.04,.2], neck:[[.8,.92,.25],[1.0,.94,.21]], head:[1.12,.93,.195], nose:[1.4,.83,.085], tail:[[-.94,.84,.05],[-1.0,.8,.045]],
    f:[[.54,.7,.2],[.47,.46,.14],[.52,.2,.11],[.6,.07,.105]], h:[[-.62,.68,.22],[-.48,.43,.15],[-.68,.2,.1],[-.6,.07,.1]], zf:.2, zh:.19, k:.14, n:88 },
  giraffe: { torso:[[-.72,2.42,.38],[-.05,2.5,.45],[.62,2.68,.43]], neck:[[.98,3.15,.27],[1.35,4.0,.17],[1.6,4.62,.13]], head:[1.72,4.78,.155], nose:[2.12,4.55,.085], tail:[[-1.08,2.45,.05],[-1.15,1.9,.03],[-1.15,1.45,.06]],
    f:[[.66,2.4,.22],[.6,1.78,.13],[.66,.95,.08],[.68,.07,.1]], h:[[-.76,2.25,.25],[-.52,1.66,.14],[-.86,.98,.08],[-.76,.07,.1]], zf:.2, zh:.2, k:.17, n:132 },
  rhino: { torso:[[-1.05,1.12,.55],[-.1,1.05,.64],[.82,1.17,.56]], hump:[.86,1.42,.36], neck:[[1.3,1.12,.42],[1.62,1.0,.35]], head:[1.78,.94,.3], nose:[2.32,.62,.215], tail:[[-1.55,1.15,.06],[-1.66,.75,.04]],
    f:[[.88,.95,.3],[.82,.62,.21],[.86,.28,.16],[.89,.1,.18]], h:[[-1.05,.95,.36],[-.9,.6,.23],[-1.12,.3,.16],[-1.06,.1,.18]], zf:.33, zh:.33, k:.2, n:92 },
  elephant: { torso:[[-1.3,2.15,.88],[-.1,2.05,1.0],[1.0,2.25,.88]], neck:[[1.65,2.6,.66],[1.95,2.78,.58]], head:[2.12,2.9,.56], nose:[2.45,2.4,.34], tail:[[-2.05,2.3,.08],[-2.25,1.5,.05],[-2.27,1.05,.07]],
    trunk:[[2.72,1.95,.25],[2.83,1.4,.19],[2.85,.85,.145],[2.98,.4,.105]],
    f:[[1.12,1.85,.45],[1.02,1.25,.32],[1.08,.6,.26],[1.1,.18,.3]], h:[[-1.3,1.85,.5],[-1.1,1.15,.33],[-1.36,.55,.25],[-1.3,.18,.29]], zf:.52, zh:.52, k:.28, n:92 }
};
const GLSL = {
  hare: 'float g=nz(p*vec3(60.,90.,60.));c=mix(vec3(.36,.25,.14),vec3(.62,.47,.3),g);c=mix(c,vec3(.93,.88,.8),smoothstep(-.35,-.8,n.y)*step(-.26,p.x));c=mix(c,vec3(.95),step(p.x,-.275));',
  badger: 'float t=p.y+.012*nz(p*40.);float m=smoothstep(.225,.245,t+.0*p.x);c=mix(vec3(.045,.04,.04),vec3(.78,.76,.71)*(.75+.35*nz(p*vec3(25.,120.,90.))),m);',
  cheetah: 'c=mix(vec3(.8,.56,.27),vec3(.88,.68,.4),nz(p*30.));c=mix(c,vec3(.95,.9,.8),smoothstep(-.3,-.85,n.y));float v=vor(p*19.).x;c=mix(c,vec3(.07,.05,.04),smoothstep(.36,.28,v)*smoothstep(-.95,-.5,n.y));',
  tiger: 'c=mix(vec3(.78,.36,.07),vec3(.88,.47,.13),nz(p*22.));float w=smoothstep(-.35,-.8,n.y)+smoothstep(.98,1.12,p.x)*smoothstep(.95,.86,p.y)+smoothstep(.13,.02,abs(p.z))*0.;c=mix(c,vec3(.95,.92,.86),clamp(w,0.,1.));float q=p.x*(p.x<-.95?15.:11.)+1.7*nz(p*vec3(3.,5.,4.))+p.y*1.4;float s=abs(fract(q)-.5);float th=.12+.09*nz(p*vec3(9.,3.,9.))-.13*smoothstep(-.2,-.9,n.y);if(p.y<.42&&p.x>-.95){s=abs(fract(p.y*9.+nz(p*7.)*.8)-.5);th=.1*step(p.x,0.)+.03;}c=mix(vec3(.05,.035,.03),c,smoothstep(th-.03,th+.03,s));',
  bear: 'float g=nz(p*vec3(14.,30.,14.));c=mix(vec3(.17,.095,.05),vec3(.42,.27,.15),g*.6+.35*smoothstep(-.2,.9,n.y));c=mix(c,vec3(.5,.36,.23),smoothstep(1.2,1.38,p.x));c*=mix(.6,1.,smoothstep(.1,.6,p.y));',
  giraffe: 'vec2 v=vor(p*vec3(3.6,3.2,3.6)*(p.y>2.95?1.5:1.)+nz(p*4.)*.25);float e=v.y-v.x;vec3 cr=vec3(.9,.79,.58);c=mix(cr,mix(vec3(.42,.2,.08),vec3(.58,.31,.13),nz(p*7.)),smoothstep(.07,.13,e));c=mix(cr,c,smoothstep(.7,1.25,p.y));c=mix(c,vec3(.72,.52,.33),smoothstep(4.5,4.62,p.y)*step(1.62,p.x));c=mix(vec3(.18,.12,.08),c,smoothstep(.1,.13,p.y));',
  rhino: 'float v=vor(p*vec3(9.,12.,9.)).y-vor(p*vec3(9.,12.,9.)).x;c=vec3(.43,.41,.385)*(.82+.3*nz(p*3.5));c*=mix(.8,1.,smoothstep(0.,.1,v));c=mix(c,vec3(.45,.35,.24),.55*smoothstep(.9,.2,p.y+.3*nz(p*4.)));',
  elephant: 'float r=nz(vec3(p.x*2.,p.y*11.,p.z*2.)+nz(p*4.)*2.);float v=vor(p*7.).y-vor(p*7.).x;c=vec3(.4,.375,.355)*(.82+.32*nz(p*2.));c*=mix(.84,1.,smoothstep(.0,.1,v))*(.85+.25*r);c=mix(c,vec3(.47,.35,.24),.4*smoothstep(1.4,.2,p.y+.6*nz(p*2.)));'
};
const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 vor(vec3 x){vec3 i=floor(x),f=fract(x);float a=9.,b=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int w=-1;w<=1;w++){vec3 g=vec3(w,y,z),q=i+g;vec3 o=vec3(h3(q),h3(q+7.1),h3(q+3.7));vec3 r=g+o-f;float d=length(r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}`;

function buildBeast(id) {
  const g = RIGS[id], P = [], J = [];
  // 뼈: 이름, 부모, 위치
  const bone = (name, par, x, y, z = 0) => { J.push({ name, par, p:[x, y, z] }); return J.length - 1; };
  const cone = (b, a, c, ra, rc, k, az = 0, cz = az, sz = 1) => P.push({ b, a:[a[0], a[1], az], c:[c[0], c[1], cz], ra, rc, k: k ?? g.k, sz });
  const T = g.torso, N = g.neck, hd = g.head, ns = g.nose, k = g.k;
  const root = bone('root', -1, T[1][0], T[1][1]);
  const pel = bone('pelvis', root, (T[0][0] + T[1][0]) / 2, T[1][1]);
  const che = bone('chest', root, (T[1][0] + T[2][0]) / 2, T[1][1]);
  cone(pel, T[0], T[1], T[0][2], T[1][2]); cone(che, T[1], T[2], T[1][2], T[2][2]);
  if (g.hump) cone(che, g.hump, [g.hump[0] - .1 * T[2][2] * 3, g.hump[1] - .05, 0], g.hump[2], g.hump[2] * .8);
  let par = che, prev = T[2]; const nb = [];
  N.forEach((n, i) => { const b = bone('neck' + i, par, prev[0], prev[1]); cone(b, prev, n, prev[2] * (i ? 1 : .8), n[2]); par = b; prev = n; nb.push(b); });
  const head = bone('head', par, prev[0], prev[1]);
  cone(head, prev, hd, prev[2], hd[2]); cone(head, hd, ns, hd[2] * .82, ns[2], k * .6);
  if (g.trunk) { let p = ns, b = head; g.trunk.forEach((t, i) => { b = bone('trunk' + i, b, p[0], p[1]); cone(b, p, t, p[2] * (i ? 1 : .85), t[2], k * .5); p = t; }); }
  { let p = [T[0][0] - T[0][2] * .7, T[0][1] + T[0][2] * .35, g.tail[0][2]], b = pel; g.tail.forEach((t, i) => { b = bone('tail' + i, b, p[0], p[1]); cone(b, p, t, p[2], t[2], k * .3); p = t; }); }
  for (const [leg, L, z0, up] of [['f', g.f, g.zf, che], ['h', g.h, g.zh, pel]]) for (const s of [1, -1]) {
    let b = up, z = z0 * s; const nm = leg + (s > 0 ? 'L' : 'R');
    for (let i = 0; i < 3; i++) { b = bone(nm + i, b, L[i][0], L[i][1], z); cone(b, L[i], L[i + 1], L[i][2], L[i + 1][2], i ? k * .35 : k * .8, z, z); }
    const f = L[3], fw = f[2]; b = bone(nm + 3, b, f[0], f[1], z);
    const toe = ['giraffe', 'elephant', 'rhino'].includes(id) ? .25 : 1.5;
    cone(b, f, [f[0] + fw * toe, f[1] - fw * .1], fw, fw * .92, k * .25, z, z);
  }
  // 거리장: 둥근 원뿔들을 부드럽게 합침
  const sd = (q, x, y, z) => {
    const bx = q.c[0] - q.a[0], by = q.c[1] - q.a[1], bz = q.c[2] - q.a[2], px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2];
    let h = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9); h = h < 0 ? 0 : h > 1 ? 1 : h;
    const ex = px - bx * h, ey = py - by * h, ez = pz - bz * h; return Math.sqrt(ex * ex + ey * ey + ez * ez) - (q.ra + (q.rc - q.ra) * h);
  };
  const field = (x, y, z) => { let d = 1e3; for (const q of P) { const e = sd(q, x, y, z), kk = q.k, h = Math.max(kk - Math.abs(d - e), 0) / kk; d = Math.min(d, e) - h * h * kk * .25; } return d; };
  // 표면 뽑기(surface nets)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of P) for (const e of [[q.a, q.ra], [q.c, q.rc]]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], e[0][i] - e[1]); hi[i] = Math.max(hi[i], e[0][i] + e[1]); }
  const cs = Math.max(hi[0] - lo[0], hi[1] - lo[1]) / g.n; for (let i = 0; i < 3; i++) { lo[i] -= cs * 2.5; hi[i] += cs * 2.5; }
  const D = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cs) + 1), F = new Float32Array(D[0] * D[1] * D[2]), at = (i, j, l) => i + D[0] * (j + D[1] * l);
  for (let l = 0; l < D[2]; l++) for (let j = 0; j < D[1]; j++) for (let i = 0; i < D[0]; i++) {
    F[at(i, j, l)] = field(lo[0] + i * cs, lo[1] + j * cs, lo[2] + l * cs);
  }
  const pos = [], idx = [], id3 = new Int32Array(F.length).fill(-1);
  for (let l = 0; l < D[2] - 1; l++) for (let j = 0; j < D[1] - 1; j++) for (let i = 0; i < D[0] - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const v = [];
    for (let c = 0; c < 8; c++) v.push(F[at(i + (c & 1), j + (c >> 1 & 1), l + (c >> 2))]);
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b) && (v[c] < 0) !== (v[c | b] < 0)) {
      const t = v[c] / (v[c] - v[c | b]); sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n++;
    }
    if (n) { id3[at(i, j, l)] = pos.length / 3; pos.push(lo[0] + (i + sx / n) * cs, lo[1] + (j + sy / n) * cs, lo[2] + (l + sz / n) * cs); }
  }
  const quad = (a, b, c, d, f) => f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c);
  for (let l = 1; l < D[2] - 1; l++) for (let j = 1; j < D[1] - 1; j++) for (let i = 1; i < D[0] - 1; i++) {
    const a = F[at(i, j, l)] < 0;
    if (a !== F[at(i + 1, j, l)] < 0) quad(id3[at(i, j - 1, l - 1)], id3[at(i, j, l - 1)], id3[at(i, j, l)], id3[at(i, j - 1, l)], a);
    if (a !== F[at(i, j + 1, l)] < 0) quad(id3[at(i - 1, j, l - 1)], id3[at(i - 1, j, l)], id3[at(i, j, l)], id3[at(i, j, l - 1)], a);
    if (a !== F[at(i, j, l + 1)] < 0) quad(id3[at(i - 1, j - 1, l)], id3[at(i, j - 1, l)], id3[at(i, j, l)], id3[at(i - 1, j, l)], a);
  }
  // 법선은 거리장 기울기, 뼈 가중치는 각 살덩이까지의 거리
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), e = cs * .6;
  for (let v = 0; v < nv; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    let a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e); const m = Math.hypot(a, b, c) || 1;
    nor[v * 3] = a / m; nor[v * 3 + 1] = b / m; nor[v * 3 + 2] = c / m;
    const w = {}; for (const q of P) { const d = Math.max(0, sd(q, x, y, z)); const s = Math.exp(-d / (k * .28)); w[q.b] = Math.max(w[q.b] || 0, s); }
    const top = Object.entries(w).sort((p, q) => q[1] - p[1]).slice(0, 4), S = top.reduce((s, t) => s + t[1], 0) || 1;
    top.forEach((t, i) => { si[v * 4 + i] = +t[0]; sw[v * 4 + i] = t[1] / S; });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setIndex(idx);
  const hide = id === 'elephant' || id === 'rhino', size = hi[0] - lo[0];
  const mat = new THREE.MeshStandardMaterial({ roughness: hide ? .92 : .8 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bp;varying vec3 bn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nbp=position;bn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bp;varying vec3 bn;' + NOISE)
      .replace('#include <color_fragment>', `vec3 p=bp,n=normalize(bn),c=vec3(.5);${GLSL[id]}diffuseColor.rgb*=c*c*1.15;`)
      .replace('#include <normal_fragment_maps>', `{float s=${(hide ? 22 : 95) / size * 2 | 0}.;vec3 q=bp*s*${hide ? 'vec3(1.,1.6,1.)' : 'vec3(.45,1.2,1.2)'};float h=nz(q)+.5*nz(q*2.1);vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);float fd=clamp(1.-length(fwidth(q))*.8,0.,1.);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal+gr*fd*vViewPosition.z*0.+gr*fd*${(size * (hide ? .0011 : .003)).toFixed(5)});}`)
      // 가장자리로 빛이 스미는 털 느낌
      .replace('#include <opaque_fragment>', `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=diffuseColor.rgb*rim*${hide ? '.25' : '.7'};\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => id;
  const bones = J.map(() => new THREE.Bone());
  J.forEach((j, i) => { bones[i].name = j.name; const q = j.par < 0 ? [0, 0, 0] : J[j.par].p; bones[i].position.set(j.p[0] - q[0], j.p[1] - q[1], j.p[2] - q[2]); if (j.par >= 0) bones[j.par].add(bones[i]); });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const B = Object.fromEntries(J.map((j, i) => [j.name, bones[i]]));
  dress(id, g, B, J);
  const grp = new THREE.Group(), tilt = new THREE.Group(); tilt.add(mesh); grp.add(tilt);
  return { id, grp, tilt, mesh, B, rootY: J[0].p[1], g, phase: 0, legLen: g.f[0][1], mat };
}
// 눈·귀·코·뿔·엄니는 머리뼈에 따로 붙인다
function dress(id, g, B, J) {
  const hp = J.find(j => j.name === 'head').p, H = B.head, M = (c, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color:c, roughness:r, ...o });
  const put = (geo, mat, x, y, z, par = H, at = hp) => { const m = new THREE.Mesh(geo, mat); m.position.set(x - at[0], y - at[1], z - at[2]); m.castShadow = true; par.add(m); return m; };
  const ball = (r, mat, x, y, z, s = [1, 1, 1]) => { const m = put(new THREE.SphereGeometry(r, 18, 12), mat, x, y, z); m.scale.set(...s); return m; };
  const [hx, hy, hr] = g.head, [nx, ny, nr] = g.nose, eyeC = { tiger:0xc98a1c, cheetah:0xb9761a, badger:0x120c08, bear:0x2a1709 }[id] || 0x140d08;
  const E = { hare:[.55,.28,.86,.2], badger:[.75,.32,.72,.13], cheetah:[.72,.28,.62,.16], tiger:[.72,.32,.6,.13], bear:[.78,.3,.6,.09], giraffe:[.6,.25,.85,.19], rhino:[.75,-.05,.98,.09], elephant:[.62,-.12,.86,.075] }[id];
  const black = M(0x070504, .12), dark = M(0x15100d, .45);
  for (const s of [1, -1]) {
    const ex = hx + hr * E[0], ey = hy + hr * E[1], ez = hr * E[2] * s, er = hr * E[3] * 1.15;
    ball(er * 1.35, M(id === 'cheetah' || id === 'tiger' ? 0x120a06 : 0x1c130d, .8), ex - er * .3, ey, ez * .97, [1, .9, .8]);
    ball(er, M(eyeC, .1), ex, ey, ez); ball(er * .55, black, ex + er * .58, ey, ez + er * .52 * s); ball(er * .2, M(0xffffff, .1, { emissive:0xffffff, emissiveIntensity:.8 }), ex + er * .75, ey + er * .55, ez + er * .6 * s);
  }
  if (!['elephant', 'rhino', 'giraffe'].includes(id)) ball(nr * .5, dark, nx + nr * .72, ny + nr * .35, 0, [.8, .7, 1.15]);
  if (id === 'giraffe' || id === 'rhino') for (const s of [1, -1]) ball(nr * .16, dark, nx + nr * .62, ny + nr * .5, nr * .55 * s, [1, .6, .6]);
  const col = { hare:0x7d5f3f, badger:0x1b1918, cheetah:0xb98a4c, tiger:0x1a100a, bear:0x4b301c, giraffe:0xb08a5a, rhino:0x6b665f, elephant:0x6d655f }[id], fur = M(col, .9, { side:THREE.DoubleSide });
  // 귓바퀴: 반구를 눌러 오목하게
  const ear = (len, wid, dep, x, y, z, rx, rz, ry = 0) => {
    const piv = new THREE.Group(); piv.position.set(x - hp[0], y - hp[1], z - hp[2]); piv.rotation.set(rx, ry, rz); piv.name = 'ear'; H.add(piv);
    const a = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), fur); a.scale.set(dep, len / 2, wid / 2); a.position.y = len * .42; a.castShadow = true;
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), M({ hare:0xc99a82, tiger:0xe9dccb, bear:0x6b4a30, badger:0x2a2725, cheetah:0xe8d7b8 }[id] || 0x9a7f6a, .95)); b.scale.set(dep * .75, len * .4, wid * .34); b.position.set(dep * .5, len * .42, 0); piv.add(a, b); return piv;
  };
  const horn = (pts, r, c, z = 0) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0))), n = 16, q = new THREE.TubeGeometry(cv, n, r, 12), a = q.attributes.position; for (let i = 0; i <= n; i++) { const o = cv.getPoint(i / n), s = Math.max(.04, 1 - (i / n) ** 1.25); for (let j = 0; j <= 12; j++) { const v = i * 13 + j; a.setXYZ(v, o.x + (a.getX(v) - o.x) * s, o.y + (a.getY(v) - o.y) * s, o.z + (a.getZ(v) - o.z) * s); } } q.computeVertexNormals(); return put(q, M(c, .45), 0, 0, 0).translateX(0); };
  for (const s of [1, -1]) {
    if (id === 'hare') ear(.17, .05, .012, hx - .012, hy + .045, .025 * s, .14 * s, .35, -.5 * s);
    if (id === 'badger') ear(.035, .04, .012, hx - .01, hy + .02, .062 * s, .9 * s, 0);
    if (id === 'cheetah') ear(.085, .085, .02, hx - .02, hy + .06, .06 * s, .55 * s, .1, -.3 * s);
    if (id === 'tiger') ear(.13, .135, .03, hx - .04, hy + .11, .105 * s, .55 * s, .1, -.3 * s);
    if (id === 'bear') ear(.13, .14, .045, hx - .06, hy + .13, .135 * s, .5 * s, .1, -.2 * s);
    if (id === 'giraffe') { ear(.24, .1, .025, hx - .06, hy + .06, .12 * s, 1.15 * s, .1, -.4 * s); const o = put(new THREE.CylinderGeometry(.026, .036, .2, 10), fur, hx + .01, hy + .2, .065 * s); o.rotation.z = .25; ball(.042, dark, hx - .02, hy + .3, .065 * s); }
    if (id === 'rhino') ear(.27, .13, .035, hx - .16, hy + .25, .17 * s, .4 * s, .1, -.5 * s);
    if (id === 'elephant') {
      // 귀 윤곽을 안쪽부터 고리로 채운 부드러운 막
      const cv = new THREE.CatmullRomCurve3([[0, .45], [-.45, .78], [-1.05, .74], [-1.42, .3], [-1.36, -.25], [-1.02, -.75], [-.7, -1.22], [-.42, -1.0], [-.12, -.55], [0, -.2]].map(p => new THREE.Vector3(p[0], p[1], 0)), true), nA = 48, nR = 10, v = [], ix = [];
      for (let r = 0; r <= nR; r++) for (let i = 0; i <= nA; i++) { const o = cv.getPoint(i / nA), k = r / nR, x = -.55 + (o.x + .55) * k, y = -.05 + (o.y + .05) * k; v.push(x, y, .2 * Math.sin(-x * 2) + .045 * k * Math.sin(y * 6 - x * 4)); }
      for (let r = 0; r < nR; r++) for (let i = 0; i < nA; i++) { const q = r * (nA + 1) + i, w = q + nA + 1; ix.push(q, w, q + 1, q + 1, w, w + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setIndex(ix); q.computeVertexNormals();
      const piv = new THREE.Group(); piv.name = 'ear'; piv.position.set(hx - .22 - hp[0], hy - .02 - hp[1], .5 * s); piv.userData = { base:-.55 * s, s }; piv.rotation.y = -.55 * -s; piv.scale.z = s; const m = new THREE.Mesh(q, fur); m.castShadow = true; piv.add(m); H.add(piv);
      horn([[2.4 - hp[0], 2.32 - hp[1], .24 * s], [2.72 - hp[0], 1.92 - hp[1], .33 * s], [3.1 - hp[0], 1.8 - hp[1], .33 * s], [3.42 - hp[0], 1.98 - hp[1], .26 * s]].map(p => p), .085, 0xeee3c8).position.set(0, 0, 0);
    }
  }
  if (id === 'rhino') { horn([[2.33, .76], [2.46, 1.0], [2.5, 1.3], [2.42, 1.56]].map(p => [p[0] - hp[0], p[1] - hp[1]]), .13, 0x4d463d).position.set(0, 0, 0); horn([[2.02, .98], [2.07, 1.14], [2.05, 1.32]].map(p => [p[0] - hp[0], p[1] - hp[1]]), .11, 0x4d463d).position.set(0, 0, 0); }
  if (id === 'giraffe') { const mane = M(0x6a3a1c, .95); [['neck0', g.torso[2], g.neck[0], .32], ['neck1', g.neck[0], g.neck[1], .2], ['neck2', g.neck[1], g.neck[2], .14]].forEach(([b, p, q, r]) => { const at = J.find(j => j.name === b).p, dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), m = put(new THREE.BoxGeometry(.07, L * .98, .035), mane, (p[0] + q[0]) / 2 - dy / L * r, (p[1] + q[1]) / 2 + dx / L * r, 0, B[b], at); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; }); }
  if (['tiger', 'bear', 'badger', 'cheetah'].includes(id)) for (const L of ['fL3', 'fR3']) { const f = g.f[3], c = M(id === 'bear' ? 0x3a2c1e : 0xd8cbb0, .4); for (let i = -1; i <= 1; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(f[2] * .13, f[2] * (id === 'bear' || id === 'badger' ? 1.1 : .5), 6), c); m.position.set(f[2] * 2.35, -f[2] * .35, f[2] * .5 * i); m.rotation.z = -1.9; B[L].add(m); } }
}

// 자세: 걸음(phase)과 상태에 따라 관절을 돌린다. 동물마다 관절 가동 폭이 다르다.
const ROM = { // 어깨·엉덩이 흔들림(rad), 무릎 접힘, 등뼈 휘기, 목 좌우
  hare:[.75,1.0,.42,.9], badger:[.55,.7,.16,1.0], cheetah:[.85,1.05,.4,.9], tiger:[.68,.9,.24,.9], bear:[.5,.7,.1,.7], giraffe:[.5,.6,.04,1.1], rhino:[.45,.65,.04,.35], elephant:[.34,.35,.02,.5]
};
function pose(m, o) { // o: speed(m/s 화면), st, t, dur, dt, look, time, dead
  const B = m.B, R = ROM[m.id], [sw, kn, sp, nk] = R, S = Math.sin, el = m.id === 'elephant', set = (n, z, x, y) => { const b = B[n]; if (!b) return; b.rotation.set(x || 0, y || 0, z || 0); };
  const run = Math.min(1, o.speed / o.ref), gallop = !el && run > .62 ? 1 : 0; m.gal = (m.gal || 0) + (gallop - (m.gal || 0)) * Math.min(1, o.dt * 8);
  m.amp = (m.amp || 0) + (Math.min(1, o.speed / (o.ref * .45)) - (m.amp || 0)) * Math.min(1, o.dt * 10);
  m.phase += o.speed / (m.legLen * o.scale * (2.6 + 1.6 * m.gal) * sw * 1.35) * o.dt * Math.PI * 2 * .5;
  const ph = m.phase, G = m.gal, A = m.amp, off = { hL:0, fL:.25 + .3 * G, hR:.5 - .42 * G, fR:.75 - .12 * G };
  let ry = 0, pitch = 0, dy = 0, roll = 0, headZ = 0, neckZ = 0, spine = 0, lookY = o.look * nk, tr = 0, trX = 0, fold = 0, paw = 0, kick = 0, tailUp = 0, curl = 0;
  if (G > .1) { spine = S(ph) * sp * G * A; dy = Math.max(0, S(ph + 1.2)) * m.legLen * .16 * G * A * (m.id === 'hare' ? 1.8 : 1); pitch = S(ph + .5) * .09 * G * A; }
  else dy = Math.abs(S(ph)) * m.legLen * .012 * A;
  const u = o.dur ? Math.min(1, o.t / o.dur) : 0, br = S(o.time * 2.2) * .02;
  neckZ += br; headZ -= br;
  if (o.st === 'wind') { const w = Math.min(1, o.t * 3); pitch -= .1 * w; neckZ -= .3 * w * (m.id === 'giraffe' ? .6 : 1); fold = .35 * w; dy -= m.legLen * .1 * w; tr = .5 * w; paw = o.t > .2 ? S(o.time * 14) * .35 * w : 0; }
  if (o.st === 'charge') { neckZ -= .22; headZ += .1; tr = .9; }
  if (o.st === 'brace') { const w = Math.min(1, o.t * 9); fold = .3 * w; dy -= m.legLen * .1 * w; neckZ -= .35 * w; tr = .7 * w; }
  if (o.st === 'stun') { roll = S(o.time * 9) * .06; neckZ -= .25; lookY = S(o.time * 7) * .5; fold = .15; dy -= m.legLen * .05; }
  if (o.st === 'dodge') { const h = S(u * Math.PI); dy += h * m.legLen * 1.1; pitch = (.5 - u) * .7; spine = -sp * h; m.air = h; } else m.air = 0;
  // 기술 동작: q는 준비(-1→0), z는 실행(0→1), hitp는 때리는 순간의 세기
  let nx = 0, pawL = 0, hindK = 0, aP = 0, legsUp = 0;
  if (o.st === 'skill' && o.sk) {
    const k = o.sk, w = k.w, pre = Math.min(1, o.t / w), z = Math.max(0, Math.min(1, (o.t - w) / (o.dur - w))), hitp = o.t < w ? 0 : S(Math.min(1, z * 1.25 + .28) * Math.PI), en = Math.min(1, o.t * 9) * Math.min(1, (o.dur - o.t) * 7);
    if (k.id === 'box') { aP = .95 * en; const b = S(o.t * 21); paw = Math.max(0, b) * 1.3 * en + .4 * en; pawL = Math.max(0, -b) * 1.3 * en + .4 * en; headZ -= .45 * en; }
    else if (k.id === 'hind') { aP = -.5 * hitp - .12 * pre * en; hindK = -1.75 * hitp; neckZ += .3 * en; if (m.id === 'hare') dy += S(z * Math.PI) * m.legLen * .8; }
    else if (k.id === 'stink') { aP = -.2 * en; tailUp = 1.5 * en; neckZ -= .2 * en; }
    else if (k.id === 'trip') { paw = 1.25 * hitp; aP = -.12 * hitp; neckZ -= .25 * en; }
    else if (k.t === 'latch') { neckZ += hitp * .3 - (1 - hitp) * .2 * en; headZ -= hitp * .25; aP = k.id === 'hug' ? .55 * hitp : .15 * hitp; paw = pawL = k.id === 'grip' ? .2 * hitp : .8 * hitp; }
    else if (k.id === 'pounce') { if (o.t < w) { fold = .75 * pre; dy -= m.legLen * .24 * pre; neckZ -= .2 * pre; } else { const h = Math.max(0, 1 - z * 1.25), a = S(Math.min(1, z * 1.35) * Math.PI); dy += a * m.legLen * 1.25; pitch += (h - .45) * .7 * (z < .75 ? 1 : 0); legsUp = 1.1 * a; m.air = a * .8; } }
    else if (k.id === 'slam') { const up = o.t < w ? S(pre * Math.PI / 2) : Math.max(0, 1 - z * 2.6); aP = 1.12 * up; paw = pawL = o.t < w ? 1.15 * pre : 1.5 * up; neckZ -= .35 * up; }
    else if (k.id === 'neck') { nx = o.t < w ? -.85 * S(pre * Math.PI / 2) : -.85 + 1.95 * Math.min(1, z * 3) - 1.1 * Math.max(0, z * 1.7 - .7); neckZ -= .75 * en; fold = .12 * en; }
    else if (k.id === 'toss') { neckZ += o.t < w ? -.55 * pre : -.55 + 1.35 * Math.min(1, z * 3.2) - .8 * Math.max(0, z * 1.8 - .8); headZ += .45 * hitp; aP = .1 * hitp; }
    else if (k.id === 'sweep') { lookY = (o.t < w ? -1.1 * pre : -1.1 + 2.3 * Math.min(1, z * 2)) * en * 1.6; neckZ -= .25 * en; roll += lookY * .06; }
    else if (k.id === 'tusk') { neckZ += o.t < w ? -.5 * pre : -.5 + .85 * Math.min(1, z * 2.6) - .35 * z; aP = -.08 * pre * en; curl = en; }
    else if (k.id === 'stomp') { const up = o.t < w ? S(pre * Math.PI / 2) : Math.max(0, 1 - z * 4); aP = .3 * up; legsUp = .75 * up; curl = .8 * en; }
  }
  if (o.st === 'latch') { const big = o.heavy; aP = big ? .55 : .12; neckZ += .15; headZ -= .2; lookY = S(o.time * 19) * .55; paw = pawL = o.sk?.id === 'grip' ? .15 : .95; roll += S(o.time * 19) * .05; }
  if (o.st === 'held') { fold = .55; dy -= m.legLen * .28; roll += .22 + S(o.time * 16) * .07; neckZ -= .4; }
  pitch += aP; if (aP) dy += S(Math.abs(aP)) * Math.abs((aP > 0 ? m.g.h : m.g.f)[0][0] - m.g.torso[1][0]) * .92;
  let strike = 0; if (o.st === 'tap') { const w = o.tapw / o.dur; strike = u < w ? -u / w * .5 : S(Math.min(1, (u - w) / (1 - w)) * Math.PI) * 1.2; }
  if (strike) {
    if (o.atk === 'bite') { neckZ += strike * .35; headZ -= strike * .3; dy += Math.max(0, strike) * .02; }
    if (o.atk === 'gore') { neckZ += strike * .55; headZ += strike * .3; }
    if (o.atk === 'swipe' || o.atk === 'box') { pitch += Math.max(0, strike) * (o.atk === 'box' ? .75 : .35); paw = strike * 1.7; }
    if (o.atk === 'kick') { pitch += Math.max(0, strike) * .16; kick = strike * 1.25; neckZ += strike * .12; }
    if (o.atk === 'trunk') { trX = strike * 1.1; tr = .8; lookY = strike * .45; }
  }
  for (const k of ['hL', 'fL', 'hR', 'fR']) {
    const hind = k[0] === 'h', a = ph + off[k] * Math.PI * 2, c = S(a), lift = Math.max(0, Math.cos(a)), amp = sw * A, air = m.air * (hind ? -.9 : .9);
    let up = c * amp + air + (hind ? fold * .6 : -fold * .5), lo = hind ? -lift * kn * A * .75 - fold * 1.1 : -lift * kn * A - (hind ? 0 : -fold * .9) * 1, ft = hind ? lift * kn * A * .7 + fold * .5 : -lift * kn * A * .8 - fold * .4;
    if (!hind && paw && (k === 'fR' || o.atk === 'box' && strike)) { up += Math.abs(paw) * .85; lo += paw * .3; }
    if (k === 'fL' && pawL) { up += pawL * .85; lo += pawL * .3; }
    if (!hind && legsUp) { up += legsUp; lo -= m.id === 'elephant' ? legsUp * 1.1 : 0; }
    if (hindK && hind) { up += hindK; lo *= .3; ft *= .3; }
    if (k === 'fR' && kick) { up += kick; lo -= Math.max(0, .5 - kick) * .6; }
    if (pitch > .2 && hind) up -= pitch * .95; if (aP < -.1 && !hind) up -= pitch * .95;
    set(k + '0', up); set(k + '1', lo); set(k + '2', ft); set(k + '3', -(up + lo + ft) * .55);
  }
  const nn = m.g.neck.length; for (let i = 0; i < nn; i++) set('neck' + i, neckZ / nn - (G * A * S(ph + 2) * .06) + (m.id === 'giraffe' ? -.22 * run : 0) / nn, nx / nn, -lookY / nn * .7);
  set('head', headZ - neckZ * .3, 0, -lookY * .3); set('pelvis', spine); set('chest', -spine * .8);
  for (let i = 0; i < 4; i++) { set('tail' + i, (i ? .1 : -1) * tailUp - .12 * run * (i ? 1 : 3) + S(o.time * 1.7 - i) * .08, 0, S(o.time * 2.3 - i * .8) * .22); set('trunk' + i, curl * (i ? -.75 : -.35) + tr * (1 - curl) * (i ? .42 : .3) + S(o.time * 1.3 - i * .7) * .07, 0, trX * -.55 + S(o.time * .9 - i) * .08); }
  B.head.children.forEach(c => { if (c.name === 'ear' && c.userData.s) c.rotation.y = c.userData.s * (.55 + (o.st === 'wind' || o.st === 'brace' || o.st === 'charge' ? .75 : .14 * S(o.time * 2.4))); });
  // 쓰러짐
  let fall = 0; if (o.st === 'down') fall = Math.min(1, o.t * 3.2) * (o.dead ? 1 : 1 - Math.max(0, (o.t - o.dur + .45) / .45)); fall = fall * fall * (3 - 2 * fall);
  B.root.position.y = m.rootY + dy; B.root.rotation.z = pitch; m.tilt.rotation.x = fall * 1.5 + roll; m.tilt.position.y = fall * m.g.torso[1][2] * .85;
}
