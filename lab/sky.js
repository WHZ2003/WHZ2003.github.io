/* The void around the room. Two parts, both slow and low in contrast so the text stays easy to read:
   - a faceted sky far away: loose points gather into wires, wires close into faces, and patches later fall apart again
   - pieces that drift in from behind the walls and settle on their unfinished edges */
window.Sky = (room, U) => {
  const T = window.THREE, { R, H, scene } = room, PI = Math.PI, small = innerWidth < 860, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const root = new T.Group(); root.userData.nocloud = true; scene.add(root);
  let s = 5; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, two = () => rnd() * 2 - 1;
  const rgb = h => new T.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  /* cool on the left, warm on the right, like the two walls. face and edge are opacities */
  const LOOK = { night: { cool: rgb("#6ea6ff"), warm: rgb("#ff8a78"), face: .17, edge: .36, dot: .8 }, day: { cool: rgb("#5b7fc4"), warm: rgb("#d9563f"), face: .17, edge: .34, dot: .55 } };
  const u = { uT: { value: 40 }, uG: { value: still ? 1 : 0 }, uDim: { value: 1 }, uQuiet: { value: 1 }, uWide: { value: 1 }, uText: { value: .36 }, uRes: { value: new T.Vector2(1, 1) }, uPx: { value: 1 }, uCool: { value: LOOK.night.cool.clone() }, uWarm: { value: LOOK.night.warm.clone() }, uFace: { value: .15 }, uEdge: { value: .34 }, uDot: { value: .8 } };

  /* how complete the sky is in a direction d: broad patches that wander, one full change in about a minute */
  const GROW = `uniform float uT,uG;
    float grow(vec3 d){return sin(d.x*8.3+uT*.15+1.5*sin(d.z*5.1-uT*.1))+sin(d.y*9.1-uT*.12+d.x*4.3)+sin(d.z*7.7+uT*.08+d.y*5.9)+.1+(uG-1.)*4.6;}
    vec3 turn(vec3 p,vec3 a,float r){return p*cos(r)+cross(a,p)*sin(r)+a*dot(a,p)*(1.-cos(r));}`;
  const TINT = `uniform vec3 uCool,uWarm;vec3 tint(vec3 d){return mix(uCool,uWarm,smoothstep(-.35,.5,dot(d,vec3(.707,0.,-.707))));}`;
  /* quieter behind the introduction: the left side on wide screens, the top on phones. uText is where the words end */
  const QUIET = `uniform float uDim,uQuiet,uWide,uText;uniform vec2 uRes;
    float quiet(){vec2 p=gl_FragCoord.xy/uRes;float q=uWide>.5?smoothstep(uText-.12,uText+.14,p.x):1.-smoothstep(uText-.12,uText,p.y);return uDim*mix(1.,mix(.3,1.,q),uQuiet);}`;
  const mat = (vertexShader, fragmentShader) => new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true });
  const geo = o => { const g = new T.BufferGeometry(); for (const k in o) g.setAttribute(k, new T.Float32BufferAttribute(o[k][0], o[k][1])); return g; };
  const add = (o, n) => { o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = n; root.add(o); return o; };

  /* ---------- the far sky ---------- */
  {
    const g = new T.IcosahedronGeometry(1, small ? 13 : 19), p = g.attributes.position, far = 62, jig = new Map(), P = [], C = [], S = [], B = [], D = [], DS = [];
    const at = i => { const k = [0, 1, 2].map(n => p.array[i * 3 + n].toFixed(3)).join(); if (!jig.has(k)) jig.set(k, new T.Vector3().fromBufferAttribute(p, i).multiplyScalar(far).add(new T.Vector3(two(), two(), two()).multiplyScalar(small ? 1.6 : 1.15))); return jig.get(k); };
    for (let i = 0; i < p.count; i += 3) { const t = [at(i), at(i + 1), at(i + 2)], c = new T.Vector3().add(t[0]).add(t[1]).add(t[2]).divideScalar(3), q = [rnd(), rnd(), rnd(), rnd()]; t.forEach((v, n) => { P.push(v.x, v.y, v.z); C.push(c.x, c.y, c.z); S.push(...q); B.push(+(n === 0), +(n === 1), +(n === 2)); D.push(v.x, v.y, v.z); DS.push(two(), two(), two(), rnd()); }); }
    add(new T.Mesh(geo({ position: [P, 3], aC: [C, 3], aS: [S, 4], aB: [B, 3] }), mat(`attribute vec3 aC,aB;attribute vec4 aS;varying vec3 vB,vC;varying vec2 vA;${GROW}${TINT}
      void main(){vec3 d=normalize(aC);float a=smoothstep(-.25,.95,grow(d)+(aS.x-.5)*1.7),k=1.-a;vec3 ax=normalize(aS.yzw-.5);
        vec3 p=aC+turn(position-aC,ax,k*k*2.6)*mix(.35,1.,a)+d*k*k*(8.+26.*aS.y)+cross(d,ax)*k*k*9.;
        vB=aB;vC=tint(d);vA=vec2(smoothstep(.03,.45,a),smoothstep(.4,1.,a)*(.25+.75*aS.z));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      `varying vec3 vB,vC;varying vec2 vA;uniform float uFace,uEdge;${QUIET}
      void main(){vec3 w=fwidth(vB),e=smoothstep(vec3(0.),w*1.15,vB);float l=1.-min(e.x,min(e.y,e.z)),a=max(vA.y*uFace,l*vA.x*uEdge)*quiet();if(a<.004)discard;gl_FragColor=vec4(vC,a);}`)), -10);
    add(new T.Points(geo({ position: [D, 3], aS: [DS, 4] }), mat(`attribute vec4 aS;varying vec3 vC;varying float vA;uniform float uPx;${GROW}${TINT}
      void main(){vec3 d=normalize(position);float f=grow(d)+(aS.w-.5)*1.1,a=smoothstep(-1.5,.1,f),k=1.-a;vec3 p=position+aS.xyz*k*k*17.+d*k*k*22.;
        vC=tint(d);vA=smoothstep(0.,.5,a)*(1.-.8*smoothstep(.2,1.1,f));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=uPx*(1.3+1.5*aS.w);}`,
      `varying vec3 vC;varying float vA;uniform float uDot;${QUIET}
      void main(){vec2 q=gl_PointCoord-.5;float a=vA*uDot*smoothstep(.5,.2,length(q))*quiet();if(a<.01)discard;gl_FragColor=vec4(vC,a);}`)), -9);
  }

  /* ---------- pieces settling on the walls ---------- */
  {
    const top = x => H - .03 - Math.max(0, x - 4.2) * .245, L = 2 * R;
    /* a spot on the broken edge: x along the wall from the corner. wall 0 runs along +x, wall 1 along +z. The sign on wall 0 stays clear */
    const spot = () => { const w = rnd() < .5 ? 0 : 1, end = rnd() < .3, x = end ? L + rnd() * .55 : 1 + rnd() * (L - 1), y = end ? .4 + rnd() * (top(L) - .3) : top(x) + rnd() * .75, z = -R + two() * .05; if (!w && Math.abs(x - R - 2.85) < 1.55 && y > 3.2) return spot(); return { w, p: w ? [z, y, x - R] : [x - R, y, z] }; };
    /* where it comes from: far behind its wall and to all sides */
    const away = w => { const back = -(9 + rnd() * 17), side = two() * 11, up = two() * 6 + 3.5; return w ? [back, up, side] : [side, up, back]; };
    const P = [], A = [], F = [], S = [], B = [], C = [], DP = [], DF = [], DS = [], DC = [], n = small ? 90 : 170, m = small ? 240 : 560;
    for (let i = 0; i < n; i++) { const { w, p } = spot(), f = away(w), q = [rnd(), rnd(), rnd(), rnd()], r = .1 + rnd() * .11, a0 = rnd() * 6.3; for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094 + two() * .35, x = Math.cos(a) * r, y = Math.sin(a) * r; P.push(...(w ? [0, y, x] : [x, y, 0])); A.push(...p); F.push(...f); S.push(...q); B.push(+(k === 0), +(k === 1), +(k === 2)); C.push(w); } }
    for (let i = 0; i < m; i++) { const { w, p } = spot(); DP.push(...p); DF.push(...away(w)); DS.push(rnd(), rnd(), rnd(), rnd()); DC.push(w); }
    /* 0 to 1 along the way: fast at first, slowing down as it arrives, then it fades into the wall */
    const WAY = `uniform float uT,uG;float life(vec4 s){return fract(uT/(17.+11.*s.x)+s.y);}float go(float t){float k=1.-clamp(t/.82,0.,1.);return 1.-k*k*k;}
      vec3 turn(vec3 p,vec3 a,float r){return p*cos(r)+cross(a,p)*sin(r)+a*dot(a,p)*(1.-cos(r));}`;
    add(new T.Mesh(geo({ position: [P, 3], aP: [A, 3], aF: [F, 3], aS: [S, 4], aB: [B, 3], aW: [C, 1] }), mat(`attribute vec3 aP,aF,aB;attribute vec4 aS;attribute float aW;varying vec3 vB,vC;varying float vA;uniform vec3 uCool,uWarm;${WAY}
      void main(){float t=life(aS),e=go(t),k=1.-e;vec3 ax=normalize(aS.zwx-.5);vec3 p=aP+aF*k+cross(ax,aF)*k*e*.35+turn(position,ax,k*7.)*(1.+k*1.6);
        vB=aB;vC=mix(mix(uWarm,uCool,aW),vec3(.93,.93,.97),.25+.35*aS.z);vA=smoothstep(0.,.2,t)*(1.-smoothstep(.86,1.,t))*uG;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      `varying vec3 vB,vC;varying float vA;${QUIET}
      void main(){vec3 w=fwidth(vB),e=smoothstep(vec3(0.),w*1.2,vB);float a=vA*mix(.42,.95,1.-min(e.x,min(e.y,e.z)))*quiet();if(a<.01)discard;gl_FragColor=vec4(vC,a);}`)), -8);
    add(new T.Points(geo({ position: [DP, 3], aF: [DF, 3], aS: [DS, 4], aW: [DC, 1] }), mat(`attribute vec3 aF;attribute vec4 aS;attribute float aW;varying vec3 vC;varying float vA;uniform vec3 uCool,uWarm;uniform float uPx;${WAY}
      void main(){float t=life(aS),e=go(t),k=1.-e;vec3 p=position+aF*k+cross(normalize(aS.zwx-.5),aF)*k*e*.5;vC=mix(uWarm,uCool,aW);vA=smoothstep(0.,.25,t)*(1.-smoothstep(.84,1.,t))*uG;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=uPx*(1.2+1.3*aS.z);}`,
      `varying vec3 vC;varying float vA;uniform float uDot;${QUIET}
      void main(){float a=vA*uDot*smoothstep(.5,.2,length(gl_PointCoord-.5))*quiet();if(a<.01)discard;gl_FragColor=vec4(vC,a);}`)), -7);
  }

  let down = false, side = -1;
  const paint = n => { const a = LOOK.day, b = LOOK.night; u.uCool.value.lerpVectors(a.cool, b.cool, n); u.uWarm.value.lerpVectors(a.warm, b.warm, n); for (const [k, q] of [["uFace", "face"], ["uEdge", "edge"], ["uDot", "dot"]]) u[k].value = a[q] + (b[q] - a[q]) * n; };
  return {
    root, u,
    size(w, h, px, wide, text) { u.uRes.value.set(w * px, h * px); u.uPx.value = px; u.uWide.value = wide ? 1 : 0; u.uText.value = text; },
    /* st: { hero, scan, close, night (0 to 1), to (where night is heading) }. Switching day and night lets the sky fall apart and build itself again */
    tick(dt, st) {
      const go = (k, v, r) => { const x = u[k]; x.value += (v - x.value) * Math.min(1, dt * r); }; go("uQuiet", st.hero ? 1 : 0, 2.5); go("uDim", st.scan ? .4 : st.close ? .7 : 1, 2.5);
      if (still) { paint(st.to); return; }
      if (side !== st.to) { if (side >= 0) down = true; side = st.to; } u.uT.value += dt;
      const G = u.uG; if (down) { G.value = Math.max(0, G.value - dt * 1.5); if (!G.value) down = false; } else G.value = Math.min(1, G.value + dt * (.12 + .32 * (1 - G.value))); paint(st.night);
    }
  };
};
