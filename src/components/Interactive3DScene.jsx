import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ══════════════════════════════════════════════════════════════
   SOLAR SYSTEM EARTH SCENE

   Scroll drives camera from deep space → surface:
     0%   → dist 120  (full globe, full solar system visible)
     33%  → dist  65  (hemisphere approach)
     67%  → dist  21  (continent detail)
    100%  → dist 6.5  (surface)

   Solar system fades out as camera approaches Earth (dist < 45).

   Objects:
   1.  Stars           — 9 000 coloured points
   2.  Sun             — glowing sphere + 4 corona halos
   3.  Venus           — tiny yellow dot
   4.  Earth           — domain-warped GLSL shader (beaches, aurora,
                         sun-glint, deep ocean, city lights)
   5.  Clouds          — layered FBM, transparent sphere
   6.  Atmosphere      — Fresnel inner + outer
   7.  Moon            — orbits Earth, simple crater shader
   8.  Moon orbit ring — thin dashed circle
   9.  Mars            — dim reddish sphere
  10.  Jupiter         — orange-tan sphere
  11.  Orbital dashes  — Earth-orbit circle in the ecliptic plane
══════════════════════════════════════════════════════════════ */

/* ─── Shared noise / FBM ──────────────────────────────────── */
const NOISE_GLSL = /* glsl */`
float hash(vec3 p){
  p=fract(p*vec3(0.31831,0.36788,0.34595));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float vnoise(vec3 x){
  vec3 p=floor(x),f=fract(x);
  f=f*f*(3.0-2.0*f);
  return mix(
    mix(mix(hash(p),         hash(p+vec3(1,0,0)),f.x),
        mix(hash(p+vec3(0,1,0)),hash(p+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(p+vec3(0,0,1)),hash(p+vec3(1,0,1)),f.x),
        mix(hash(p+vec3(0,1,1)),hash(p+vec3(1,1,1)),f.x),f.y),
  f.z);
}
float fbm(vec3 p){
  float v=0.0,a=0.5;
  mat3 m=mat3(0.0,0.8,0.6,-0.8,0.36,-0.48,-0.6,-0.48,0.64);
  for(int i=0;i<8;i++){v+=a*vnoise(p);p=m*p*2.02;a*=0.47;}
  return v;
}
`;

/* ─── Earth vert ──────────────────────────────────────────── */
const EARTH_VERT = /* glsl */`
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main(){
    vUv=uv;
    vNormal=normalize(normalMatrix*normal);
    vWorldPos=(modelMatrix*vec4(position,1.0)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`;

/* ─── Earth frag (domain warping, beach, aurora, sun-glint) ─ */
const EARTH_FRAG = /* glsl */`
${NOISE_GLSL}
uniform vec3  uSunDir;
uniform float uTime;
varying vec2  vUv;
varying vec3  vNormal;
varying vec3  vWorldPos;

void main(){
  vec3 spos = normalize(vWorldPos)*2.6;
  float lat    = normalize(vWorldPos).y;
  float absLat = abs(lat);

  // ── Domain-warp the land mask for organic continent shapes ──
  vec3 q = vec3(
    fbm(spos*0.75 + vec3(0.00,0.00,0.00)),
    fbm(spos*0.75 + vec3(5.20,1.30,0.00)),
    fbm(spos*0.75 + vec3(3.10,8.20,0.00))
  );
  vec3 ws   = spos + 1.9*q;
  float landN = fbm(ws*0.88 + vec3(4.7,1.3,2.5));
  float land  = smoothstep(0.415,0.525,landN);

  // ── Ocean ───────────────────────────────────────────────────
  float depthN = fbm(spos*1.5 + vec3(8.2,3.1,6.4));
  vec3 abyssal  = vec3(0.008,0.028,0.11);
  vec3 deepSea  = vec3(0.014,0.052,0.17);
  vec3 midSea   = vec3(0.022,0.11, 0.35);
  vec3 shallowS = vec3(0.035,0.21, 0.52);
  vec3 tropSea  = vec3(0.018,0.34, 0.54);

  vec3 ocean = mix(abyssal, deepSea, depthN*0.7);
  ocean = mix(ocean, midSea, depthN*0.55);

  // Coastal shallow water (near shore)
  float coastF = smoothstep(0.36,0.50,landN)*(1.0-land);
  ocean = mix(ocean, shallowS, clamp(coastF*3.5,0.0,1.0));
  // Tropical shallow (warm latitude coast)
  float tropCoast = coastF * smoothstep(0.22,0.05,absLat);
  ocean = mix(ocean, tropSea, tropCoast*2.5);

  // ── Land biomes ─────────────────────────────────────────────
  float elevN    = fbm(spos*2.5 + vec3(1.1,7.3,4.6));
  float moisture = fbm(spos*1.1 + vec3(3.3,5.5,0.9));
  float detailN  = fbm(spos*7.0 + vec3(9.1,2.8,4.2)); // fine terrain

  vec3 jungleC  = vec3(0.030,0.27,0.035);
  vec3 forestC  = vec3(0.050,0.22,0.060);
  vec3 grassC   = vec3(0.23, 0.40,0.068);
  vec3 savannaC = vec3(0.58, 0.50,0.14);
  vec3 desertC  = vec3(0.74, 0.62,0.27);
  vec3 barockC  = vec3(0.85, 0.72,0.42);
  vec3 tundraC  = vec3(0.35, 0.40,0.28);
  vec3 rockyC   = vec3(0.40, 0.34,0.25);
  vec3 snowC    = vec3(0.93, 0.96,1.00);
  vec3 iceC     = vec3(0.76, 0.87,1.00);
  vec3 beachC   = vec3(0.82, 0.74,0.50);

  vec3 biome;
  if(absLat>0.80)      biome = iceC;
  else if(absLat>0.63) biome = mix(tundraC, snowC, smoothstep(0.63,0.80,absLat));
  else if(absLat>0.45){
    biome = mix(forestC, tundraC, (absLat-0.45)/0.18);
    biome = mix(biome, grassC, moisture*0.55);
  } else if(absLat>0.28){
    biome = mix(grassC, forestC, moisture);
    biome = mix(biome, desertC, (1.0-moisture)*0.48);
  } else {
    biome = mix(barockC, jungleC, moisture*1.3);
    biome = mix(biome, savannaC, (1.0-moisture)*0.5);
  }

  // Beach / coastal sand zone
  float beachW = smoothstep(0.40,0.47,landN)*(1.0-smoothstep(0.47,0.56,landN));
  biome = mix(biome, beachC, beachW*0.85);

  // High-frequency terrain detail (visible at close range)
  biome += (detailN-0.5)*0.05;
  biome = max(biome, vec3(0.0));

  // Elevation → rock then snow
  float totalElev = landN*0.5+elevN*0.5;
  biome = mix(biome, rockyC, smoothstep(0.60,0.74,totalElev));
  if(absLat>0.08) biome = mix(biome, snowC, smoothstep(0.71,0.86,totalElev));

  // Polar ice cap
  float polarT = smoothstep(0.70,0.90,absLat);
  biome  = mix(biome, iceC, polarT);
  ocean  = mix(ocean, iceC, polarT*0.92);

  vec3 surface = mix(ocean, biome, land);

  // ── Lighting ────────────────────────────────────────────────
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uSunDir);
  vec3 V = normalize(cameraPosition-vWorldPos);

  float diff    = max(dot(N,L),0.0);
  float ambient = 0.045;

  // Blinn-Phong specular on ocean (sharp + glint)
  vec3 H   = normalize(L+V);
  float sp = pow(max(dot(N,H),0.0),72.0)*0.85*(1.0-land);
  vec3 spec = vec3(0.55,0.66,0.95)*sp;
  // Sun glint (retro-reflection, very bright sharp point)
  float glint = pow(max(dot(reflect(-L,N),V),0.0),300.0)*2.2*(1.0-land);
  spec += vec3(1.0,0.96,0.82)*glint;

  // Terminator twilight band
  float twi    = smoothstep(-0.09,0.20,diff);
  vec3 twColor = vec3(0.92,0.52,0.18)*(1.0-twi)*0.28;

  // Night city lights
  float nightF = 1.0-smoothstep(-0.06,0.16,diff);
  float cityN  = step(0.758, fbm(spos*4.2+vec3(11.0)));
  vec3 cityLit = vec3(0.92,0.84,0.44)*cityN*0.60;

  // Aurora borealis / australis
  vec3 aurora = vec3(0.0);
  float auroraZone = smoothstep(0.67,0.82,absLat);
  if(auroraZone>0.0){
    float aw  = fbm(spos*11.0+vec3(uTime*0.14,0.0,uTime*0.08));
    float ai  = aw*auroraZone*nightF*0.72*(1.0-land*0.4);
    vec3 acol = mix(vec3(0.0,0.95,0.40), vec3(0.25,0.50,1.0), aw);
    aurora    = acol*ai;
  }

  // Compose
  vec3 color = surface*(diff*0.88+ambient);
  color += spec;
  color += twColor;
  color += cityLit*nightF*land;
  color += aurora;

  // Atmosphere rim (scattering)
  float rim    = pow(1.0-max(dot(N,V),0.0),4.2);
  vec3 rimCol  = mix(vec3(0.12,0.36,0.92), vec3(0.68,0.40,0.14), (1.0-twi)*0.55);
  color += rimCol*rim*clamp(dot(N,L)+0.55,0.0,1.0)*0.58;

  gl_FragColor = vec4(color,1.0);
}
`;

/* ─── Atmosphere ─────────────────────────────────────────── */
const ATM_VERT = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main(){
    vNormal=(normalMatrix*normal);
    vWorldPos=(modelMatrix*vec4(position,1.0)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`;
const ATM_FRAG = /* glsl */`
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main(){
    vec3 N=normalize(vNormal);
    vec3 V=normalize(cameraPosition-vWorldPos);
    float rim  =pow(1.0-abs(dot(N,V)),2.8);
    float day  =max(dot(N,normalize(uSunDir)),0.0);
    float dawn =smoothstep(-0.12,0.30,day);
    vec3 col   =mix(vec3(0.72,0.38,0.12),vec3(0.18,0.50,0.97),dawn);
    float alpha=rim*(0.28+day*0.54);
    gl_FragColor=vec4(col,clamp(alpha,0.0,1.0));
  }
`;

/* ─── Clouds ─────────────────────────────────────────────── */
const CLOUD_VERT = /* glsl */`
  varying vec3 vWorldPos;
  void main(){
    vWorldPos=normalize((modelMatrix*vec4(position,1.0)).xyz);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`;
const CLOUD_FRAG = /* glsl */`
${NOISE_GLSL}
uniform float uTime;
uniform vec3  uSunDir;
varying vec3  vWorldPos;
void main(){
  vec3 p=vWorldPos*2.5;
  float c = fbm(p*1.3+vec3(uTime*0.004,0.0,0.0))*0.6
          + fbm(p*2.8+vec3(0.0,uTime*0.003,0.0))*0.4;
  float alpha=smoothstep(0.45,0.58,c)*0.88;
  float diff =max(dot(vWorldPos,normalize(uSunDir)),0.0)*0.70+0.30;
  vec3 col   =vec3(0.94,0.96,1.00)*diff;
  gl_FragColor=vec4(col,alpha);
}
`;

/* ─── Moon ───────────────────────────────────────────────── */
const MOON_VERT = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main(){
    vNormal=normalize(normalMatrix*normal);
    vWorldPos=(modelMatrix*vec4(position,1.0)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`;
const MOON_FRAG = /* glsl */`
${NOISE_GLSL}
uniform vec3 uSunDir;
varying vec3 vNormal;
varying vec3 vWorldPos;
void main(){
  vec3 pos=normalize(vWorldPos)*2.2;
  float cNoise   =fbm(pos*3.5);
  float mariaF   =smoothstep(0.38,0.52,fbm(pos*1.1+vec3(3.3)));
  vec3  highland =vec3(0.52,0.50,0.46);
  vec3  maria    =vec3(0.28,0.26,0.24);
  vec3  surf     =mix(highland,maria,mariaF);
  // Crater detail
  float craterD  =abs(sin(cNoise*18.0));
  surf           =mix(surf,surf*0.72,pow(craterD,6.0)*0.55);
  surf          +=vec3(0.06)*fbm(pos*11.0);

  vec3  N=normalize(vNormal);
  float diff=max(dot(N,normalize(uSunDir)),0.0)*0.92+0.06;
  gl_FragColor=vec4(surf*diff,1.0);
}
`;

/* ─── Helpers ─────────────────────────────────────────────── */
// Build a thin orbit-line from an array of vec3 points
function makeLine(pts, color=0xffffff, opacity=0.07) {
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color, transparent: true, opacity, depthWrite: false,
  });
  return { line: new THREE.Line(geo, mat), geo, mat };
}

// Build an orbit circle in the XZ plane, optionally tilted
function makeOrbitRing(radius, segments, color, opacity, tiltX=0) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a)*radius, 0, Math.sin(a)*radius));
  }
  const { line, geo, mat } = makeLine(pts, color, opacity);
  line.rotation.x = tiltX;
  return { line, geo, mat };
}

// Make a simple glow sphere (additive blending)
function makeGlowSphere(radius, color, opacity, segments=16) {
  const geo = new THREE.SphereGeometry(radius, segments, segments);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.FrontSide,
  });
  return { mesh: new THREE.Mesh(geo, mat), geo, mat };
}

/* ══════════════════════════════════════════════════════════════ */
export default function Interactive3DScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    /* ── Renderer ────────────────────────────────────────────── */
    const renderer = new THREE.WebGLRenderer({
      antialias: true, alpha: true, powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, mount.clientWidth/mount.clientHeight, 0.1, 900);
    camera.position.set(0, 0, 120);
    camera.lookAt(0, 0, 0);

    const disposables = [];

    // Sun is at (52, 17, 14) — upper-right from Earth when seen from z=120
    const SUN_POS = new THREE.Vector3(52, 17, 14);
    const sunDir  = SUN_POS.clone().normalize(); // direction FROM Earth TO Sun

    /* ─── solarObjects: group of items that fade out when camera zooms in ─ */
    const solarObjects = []; // { obj, baseMats: [{mat,baseOpacity}] }

    function registerSolar(obj, baseMats) {
      solarObjects.push({ obj, baseMats });
    }

    /* ════════════════════════════════════════════════════════════
       1. STAR FIELD (9 000 coloured points)
    ════════════════════════════════════════════════════════════ */
    {
      const N = 9000;
      const pos = new Float32Array(N * 3);
      const col = new Float32Array(N * 3);
      const STAR_COLS = [
        [0.85,0.88,1.00],[0.78,0.82,1.00],[0.90,0.92,1.00],
        [0.98,0.97,1.00],[1.00,0.96,0.86],[1.00,0.84,0.60],
      ];
      for (let i = 0; i < N; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi   = Math.acos(2 * Math.random() - 1);
        const r     = 380 + Math.random() * 80;
        pos[i*3]   = r*Math.sin(phi)*Math.cos(theta);
        pos[i*3+1] = r*Math.sin(phi)*Math.sin(theta);
        pos[i*3+2] = r*Math.cos(phi);
        const c = STAR_COLS[Math.floor(Math.random()*STAR_COLS.length)];
        const d = 0.35 + Math.random() * 0.65;
        col[i*3]=c[0]*d; col[i*3+1]=c[1]*d; col[i*3+2]=c[2]*d;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color",    new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        size: 1.1, vertexColors: true, transparent: true,
        opacity: 0.9, sizeAttenuation: true, fog: false,
      });
      const stars = new THREE.Points(geo, mat);
      scene.add(stars);
      disposables.push(geo, mat);
    }

    /* ════════════════════════════════════════════════════════════
       2. SUN — core + 4 halo corona layers
    ════════════════════════════════════════════════════════════ */
    {
      const sunGroup = new THREE.Group();
      sunGroup.position.copy(SUN_POS);

      // Bright core
      const coreGeo = new THREE.SphereGeometry(4.5, 20, 20);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
      sunGroup.add(new THREE.Mesh(coreGeo, coreMat));
      disposables.push(coreGeo, coreMat);

      // Corona halos (additive, getting larger + dimmer)
      const halos = [
        { r: 6.5,  c: 0xFFFDE7, op: 0.82 },
        { r: 10,   c: 0xFFF59D, op: 0.42 },
        { r: 16,   c: 0xFFCC80, op: 0.18 },
        { r: 26,   c: 0xFF9800, op: 0.07 },
        { r: 40,   c: 0xFF6D00, op: 0.025 },
      ];
      halos.forEach(h => {
        const g = new THREE.SphereGeometry(h.r, 16, 16);
        const m = new THREE.MeshBasicMaterial({
          color: h.c, transparent: true, opacity: h.op,
          blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.FrontSide,
        });
        m._baseOpacity = h.op;
        const mesh = new THREE.Mesh(g, m);
        sunGroup.add(mesh);
        disposables.push(g, m);
      });

      scene.add(sunGroup);
      // Register all child mats for solarFade
      sunGroup.traverse(child => {
        if (child.material) {
          child.material._baseOpacity = child.material._baseOpacity ?? 1.0;
          registerSolar(child, [{ mat: child.material, baseOpacity: child.material._baseOpacity }]);
        }
      });
    }

    /* ════════════════════════════════════════════════════════════
       3. EARTH ORBIT RING — dashed circle around the ecliptic
          Centered between Earth and Sun, large radius
    ════════════════════════════════════════════════════════════ */
    {
      const { line, geo, mat } = makeOrbitRing(70, 192, 0xffffff, 0.04, Math.PI*0.03);
      scene.add(line);
      disposables.push(geo, mat);
      mat._baseOpacity = 0.04;
      registerSolar(line, [{ mat, baseOpacity: 0.04 }]);
    }

    /* ════════════════════════════════════════════════════════════
       4. VENUS — small yellowish glow (between Earth + Sun)
    ════════════════════════════════════════════════════════════ */
    {
      const venusGroup = new THREE.Group();
      venusGroup.position.set(28, 8, 9);
      const { mesh: core, geo: g, mat: m } = makeGlowSphere(0.9, 0xFFF176, 1.0, 10);
      const { mesh: glow, geo: g2, mat: m2 } = makeGlowSphere(2.2, 0xFFCC80, 0.25, 8);
      m._baseOpacity = 1.0; m2._baseOpacity = 0.25;
      venusGroup.add(core, glow);
      scene.add(venusGroup);
      disposables.push(g, m, g2, m2);
      registerSolar(venusGroup, [{ mat: m, baseOpacity: 1.0 }, { mat: m2, baseOpacity: 0.25 }]);
    }

    /* ════════════════════════════════════════════════════════════
       5. EARTH — improved GLSL shader
    ════════════════════════════════════════════════════════════ */
    const earthGeo = new THREE.SphereGeometry(5, 200, 200);
    const earthMat = new THREE.ShaderMaterial({
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      uniforms: {
        uSunDir: { value: sunDir },
        uTime:   { value: 0 },
      },
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    earth.rotation.z = THREE.MathUtils.degToRad(23.4);
    scene.add(earth);
    disposables.push(earthGeo, earthMat);

    /* ════════════════════════════════════════════════════════════
       6. CLOUDS
    ════════════════════════════════════════════════════════════ */
    const cloudGeo = new THREE.SphereGeometry(5.18, 128, 128);
    const cloudMat = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG,
      uniforms: { uTime: { value: 0 }, uSunDir: { value: sunDir } },
      transparent: true, depthWrite: false,
    });
    const clouds = new THREE.Mesh(cloudGeo, cloudMat);
    clouds.rotation.z = THREE.MathUtils.degToRad(23.4);
    scene.add(clouds);
    disposables.push(cloudGeo, cloudMat);

    /* ════════════════════════════════════════════════════════════
       7. ATMOSPHERE — inner BackSide + outer FrontSide
    ════════════════════════════════════════════════════════════ */
    [[5.42, THREE.BackSide], [5.72, THREE.FrontSide]].forEach(([r, side]) => {
      const geo = new THREE.SphereGeometry(r, 64, 64);
      const mat = new THREE.ShaderMaterial({
        vertexShader: ATM_VERT, fragmentShader: ATM_FRAG,
        uniforms: { uSunDir: { value: sunDir } },
        transparent: true, side, depthWrite: false,
      });
      const m = new THREE.Mesh(geo, mat);
      m.rotation.z = THREE.MathUtils.degToRad(23.4);
      scene.add(m);
      disposables.push(geo, mat);
    });

    // Corona glow behind Earth
    {
      const geo = new THREE.SphereGeometry(6.8, 32, 32);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x1a5fc8, transparent: true, opacity: 0.06,
        side: THREE.BackSide, depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      scene.add(new THREE.Mesh(geo, mat));
      disposables.push(geo, mat);
    }

    /* ════════════════════════════════════════════════════════════
       8. MOON + ORBIT RING
    ════════════════════════════════════════════════════════════ */
    const MOON_ORBIT_R = 14;
    let moonAngle = 0.8; // starting angle

    // Moon orbit ring (around Earth)
    {
      const { line, geo, mat } = makeOrbitRing(MOON_ORBIT_R, 96, 0xffffff, 0.06,
        THREE.MathUtils.degToRad(5.1)); // 5.1° inclination
      scene.add(line);
      disposables.push(geo, mat);
      mat._baseOpacity = 0.06;
      registerSolar(line, [{ mat, baseOpacity: 0.06 }]);
    }

    // Moon mesh
    const moonGeo = new THREE.SphereGeometry(1.36, 48, 48);
    const moonMat = new THREE.ShaderMaterial({
      vertexShader: MOON_VERT, fragmentShader: MOON_FRAG,
      uniforms: { uSunDir: { value: sunDir } },
    });
    const moonMesh = new THREE.Mesh(moonGeo, moonMat);
    scene.add(moonMesh);
    disposables.push(moonGeo, moonMat);
    // Moon will be moved in animation loop

    /* ════════════════════════════════════════════════════════════
       9. MARS — small reddish sphere in background
    ════════════════════════════════════════════════════════════ */
    {
      const marsGroup = new THREE.Group();
      marsGroup.position.set(-42, -14, -65);
      const geoM = new THREE.SphereGeometry(1.8, 16, 16);
      const matM = new THREE.MeshBasicMaterial({ color: 0xC1440E });
      const { mesh: glowM, geo: gM2, mat: mM2 } = makeGlowSphere(3.5, 0xC1440E, 0.18, 12);
      mM2._baseOpacity = 0.18;
      matM._baseOpacity = 1.0;
      marsGroup.add(new THREE.Mesh(geoM, matM), glowM);
      scene.add(marsGroup);
      disposables.push(geoM, matM, gM2, mM2);
      registerSolar(marsGroup, [
        { mat: matM, baseOpacity: 1.0 },
        { mat: mM2, baseOpacity: 0.18 },
      ]);
    }

    /* ════════════════════════════════════════════════════════════
       10. JUPITER — larger orange-tan sphere in far background
    ════════════════════════════════════════════════════════════ */
    {
      const jupGroup = new THREE.Group();
      jupGroup.position.set(-62, 22, -105);
      const geoJ = new THREE.SphereGeometry(4.2, 16, 16);
      const matJ = new THREE.MeshBasicMaterial({ color: 0xC88B3A });
      const { mesh: glowJ, geo: gJ2, mat: mJ2 } = makeGlowSphere(7.0, 0xC88B3A, 0.14, 12);
      mJ2._baseOpacity = 0.14; matJ._baseOpacity = 0.75;
      jupGroup.add(new THREE.Mesh(geoJ, matJ), glowJ);
      scene.add(jupGroup);
      disposables.push(geoJ, matJ, gJ2, mJ2);
      registerSolar(jupGroup, [
        { mat: matJ, baseOpacity: 0.75 },
        { mat: mJ2, baseOpacity: 0.14 },
      ]);
    }

    /* ════════════════════════════════════════════════════════════
       ANIMATION
    ════════════════════════════════════════════════════════════ */
    const clock = new THREE.Clock();
    let mouseX = 0, mouseY = 0, tgtX = 0, tgtY = 0;
    let animId;

    const onMouse = (e) => {
      mouseX = (e.clientX / window.innerWidth  - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouse, { passive: true });

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      /* ── Scroll → camera zoom (power curve: fast initial zoom) ── */
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const scrollNorm = Math.min(window.scrollY / maxScroll, 1);
      const e = Math.pow(scrollNorm, 0.55);
      const dist = THREE.MathUtils.lerp(120, 6.5, e);

      /* ── Solar system fade (disappear as camera approaches Earth) ── */
      // solarFade: 1 when dist>45 (far), 0 when dist<22 (close)
      const solarFade = THREE.MathUtils.smoothstep(22, 45, dist);
      solarObjects.forEach(({ baseMats }) => {
        baseMats.forEach(({ mat, baseOpacity }) => {
          mat.opacity = baseOpacity * solarFade;
        });
      });

      /* ── Moon orbit ── */
      moonAngle = t * 0.28; // one orbit every ~22 seconds
      moonMesh.position.set(
        MOON_ORBIT_R * Math.cos(moonAngle),
        MOON_ORBIT_R * Math.sin(moonAngle) * 0.09, // slight inclination
        MOON_ORBIT_R * Math.sin(moonAngle)
      );
      // Tidally locked: always face Earth
      moonMesh.rotation.y = -moonAngle + Math.PI;
      // Moon also fades when camera zooms past it
      moonMat.opacity = solarFade;
      moonMat.transparent = true;

      /* ── Mouse parallax (reduced when zoomed in) ── */
      tgtX += (mouseX - tgtX) * 0.015;
      tgtY += (mouseY - tgtY) * 0.015;
      const paralaxScale = 1 - scrollNorm * 0.8;
      camera.position.set(
        tgtX * 0.40 * paralaxScale,
        tgtY * -0.25 * paralaxScale,
        dist
      );
      camera.lookAt(0, THREE.MathUtils.lerp(0, -0.5, e), 0);

      /* ── Earth + cloud rotation ── */
      earth.rotation.y  = t * 0.022;
      clouds.rotation.y = t * 0.028;

      /* ── Shader uniforms ── */
      earthMat.uniforms.uTime.value = t;
      cloudMat.uniforms.uTime.value = t;

      renderer.render(scene, camera);
    };
    animate();

    /* ── Resize ── */
    const onResize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    /* ── Cleanup ── */
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      disposables.forEach(d => d.dispose?.());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        position: "absolute", inset: 0, width: "100%", height: "100%",
        background: "radial-gradient(ellipse 90% 70% at 50% 50%, #06021c 0%, #020110 55%, #000004 100%)",
      }}
      aria-hidden="true"
    />
  );
}
