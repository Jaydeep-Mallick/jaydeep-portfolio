import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Hero3D — Section-level 3D canvas for the Hero section
 * Features:
 *  - Glowing central sphere with iridescent material
 *  - Three orbiting halo rings at different angles
 *  - DNA-helix arrangement of floating tech-label sprites
 *  - Mouse-reactive camera parallax
 *  - Additive blending particle aura
 */
export default function Hero3D() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // ── Scene ──
    const scene = new THREE.Scene();

    // ── Camera ──
    const W = canvas.parentElement?.offsetWidth || window.innerWidth;
    const H = canvas.parentElement?.offsetHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 200);
    camera.position.set(0, 0, 22);

    // ── Renderer ──
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    // ════════════════════════════
    // 1. CENTRAL GLOWING SPHERE
    // ════════════════════════════
    const sphereGeo = new THREE.SphereGeometry(3.2, 64, 64);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0x1a0a2e,
      roughness: 0.1,
      metalness: 0.95,
      emissive: 0x3b0764,
      emissiveIntensity: 0.6,
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphere);

    // Inner glow sphere (additive)
    const glowGeo = new THREE.SphereGeometry(3.4, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.06,
      side: THREE.BackSide,
    });
    scene.add(new THREE.Mesh(glowGeo, glowMat));

    // Outer corona
    const coronaGeo = new THREE.SphereGeometry(4.2, 32, 32);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.025,
      side: THREE.BackSide,
    });
    scene.add(new THREE.Mesh(coronaGeo, coronaMat));

    // ════════════════════════════
    // 2. ORBITING HALO RINGS
    // ════════════════════════════
    const ringConfigs = [
      { radius: 4.8, tube: 0.025, color: 0xa855f7, tilt: [Math.PI / 2.4, 0.3, 0], speed: 0.45 },
      { radius: 5.8, tube: 0.018, color: 0xec4899, tilt: [Math.PI / 3, -0.5, 0.2], speed: -0.3 },
      { radius: 6.8, tube: 0.012, color: 0x6366f1, tilt: [0.4, Math.PI / 4, 0.6], speed: 0.2 },
    ];

    const rings = ringConfigs.map(({ radius, tube, color, tilt, speed }) => {
      const geo = new THREE.TorusGeometry(radius, tube, 8, 80);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.set(...tilt);
      ring.userData.speed = speed;
      ring.userData.baseTilt = [...tilt];
      scene.add(ring);
      return ring;
    });

    // ════════════════════════════
    // 3. PARTICLE AURA AROUND SPHERE
    // ════════════════════════════
    const AURA_COUNT = prefersReducedMotion ? 150 : 600;
    const auraGeo = new THREE.BufferGeometry();
    const auraPos = new Float32Array(AURA_COUNT * 3);
    const auraColors = new Float32Array(AURA_COUNT * 3);
    const auraRadii = new Float32Array(AURA_COUNT); // for animation

    const pc1 = new THREE.Color(0xa855f7);
    const pc2 = new THREE.Color(0xec4899);
    const pc3 = new THREE.Color(0x6366f1);
    const pal = [pc1, pc2, pc3];

    for (let i = 0; i < AURA_COUNT; i++) {
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.acos(2 * Math.random() - 1);
      const r = 3.8 + Math.random() * 4.5;
      auraRadii[i] = r;
      auraPos[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      auraPos[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      auraPos[i * 3 + 2] = r * Math.cos(theta);

      const c = pal[i % pal.length];
      auraColors[i * 3] = c.r;
      auraColors[i * 3 + 1] = c.g;
      auraColors[i * 3 + 2] = c.b;
    }

    auraGeo.setAttribute("position", new THREE.BufferAttribute(auraPos, 3));
    auraGeo.setAttribute("color", new THREE.BufferAttribute(auraColors, 3));

    const auraMat = new THREE.PointsMaterial({
      size: 0.07,
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const aura = new THREE.Points(auraGeo, auraMat);
    scene.add(aura);

    // ════════════════════════════
    // 4. DNA HELIX TECH LABELS
    // ════════════════════════════
    const techLabels = [
      { text: "React", color: "#61dafb" },
      { text: "Python", color: "#fbbf24" },
      { text: "GenAI", color: "#a855f7" },
      { text: "SQL", color: "#34d399" },
      { text: "Tailwind", color: "#06b6d4" },
      { text: "Node.js", color: "#86efac" },
      { text: "Figma", color: "#ec4899" },
      { text: "JavaScript", color: "#f7df1e" },
    ];

    const makeLabelSprite = (text, color) => {
      const tc = document.createElement("canvas");
      tc.width = 256;
      tc.height = 80;
      const ctx = tc.getContext("2d");

      // Pill background
      const rr = 16;
      ctx.fillStyle = "rgba(10,8,22,0.85)";
      ctx.beginPath();
      ctx.roundRect(2, 2, 252, 76, rr);
      ctx.fill();

      // Border
      ctx.strokeStyle = color + "99";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(2, 2, 252, 76, rr);
      ctx.stroke();

      // Dot
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(26, 40, 6, 0, Math.PI * 2);
      ctx.fill();

      // Text
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px Inter, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 44, 40);

      const tex = new THREE.CanvasTexture(tc);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(4.5, 1.4, 1);
      return sprite;
    };

    const helixSprites = [];
    const HELIX_RADIUS = 9.5;
    const HELIX_HEIGHT = 14;

    techLabels.forEach((label, i) => {
      const t = i / techLabels.length;
      const angle = t * Math.PI * 2.5 + Math.PI * 0.3; // spiral
      const y = (t - 0.5) * HELIX_HEIGHT;
      const x = Math.cos(angle) * HELIX_RADIUS;
      const z = Math.sin(angle) * HELIX_RADIUS * 0.55;

      const sprite = makeLabelSprite(label.text, label.color);
      sprite.position.set(x, y, z);
      sprite.userData.baseX = x;
      sprite.userData.baseZ = z;
      sprite.userData.angle = angle;
      sprite.userData.y = y;
      sprite.userData.t = t;
      scene.add(sprite);
      helixSprites.push(sprite);
    });

    // ════════════════════════════
    // 5. LIGHTING
    // ════════════════════════════
    const ambient = new THREE.AmbientLight(0xffffff, 0.12);
    scene.add(ambient);

    const purpleLight = new THREE.PointLight(0xa855f7, 20, 40);
    purpleLight.position.set(6, 4, 10);
    scene.add(purpleLight);

    const pinkLight = new THREE.PointLight(0xec4899, 14, 35);
    pinkLight.position.set(-6, -4, 8);
    scene.add(pinkLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, 8, 30);
    cyanLight.position.set(0, 8, 6);
    scene.add(cyanLight);

    // ════════════════════════════
    // 6. MOUSE REACTIVITY
    // ════════════════════════════
    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMouse = (e) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", onMouse);

    // ════════════════════════════
    // 7. RESIZE
    // ════════════════════════════
    const onResize = () => {
      const W2 = canvas.parentElement?.offsetWidth || window.innerWidth;
      const H2 = canvas.parentElement?.offsetHeight || window.innerHeight;
      camera.aspect = W2 / H2;
      camera.updateProjectionMatrix();
      renderer.setSize(W2, H2);
    };
    window.addEventListener("resize", onResize);

    // ════════════════════════════
    // 8. ANIMATION LOOP
    // ════════════════════════════
    const clock = new THREE.Clock();
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        tx += (mx - tx) * 0.05;
        ty += (my - ty) * 0.05;
      }

      // Sphere rotation + subtle pulse
      sphere.rotation.y = t * 0.18;
      sphere.rotation.x = t * 0.07;
      sphereMat.emissiveIntensity = 0.5 + Math.sin(t * 1.5) * 0.15;

      // Aura slow spin
      aura.rotation.y = t * 0.06;
      aura.rotation.x = t * 0.03;

      // Rings orbit
      rings.forEach((ring, i) => {
        ring.rotation.z += ring.userData.speed * 0.012;
        ring.rotation.x = ring.userData.baseTilt[0] + Math.sin(t * 0.4 + i) * 0.08;
      });

      // Helix sprites orbit slowly
      if (!prefersReducedMotion) {
        helixSprites.forEach((sprite, i) => {
          const speed = 0.08;
          const newAngle = sprite.userData.angle + t * speed;
          sprite.position.x = Math.cos(newAngle) * HELIX_RADIUS;
          sprite.position.z = Math.sin(newAngle) * HELIX_RADIUS * 0.55;
          // Slight vertical wave
          sprite.position.y = sprite.userData.y + Math.sin(t * 0.5 + i * 0.8) * 0.4;
          // Always face camera (sprite does this automatically)
        });
      }

      // Lights track mouse
      if (!prefersReducedMotion) {
        purpleLight.position.x = 6 + tx * 8;
        purpleLight.position.y = 4 + ty * 6;
        pinkLight.position.x = -6 - tx * 6;
        pinkLight.position.y = -4 - ty * 4;
      }

      // Camera parallax
      if (!prefersReducedMotion) {
        camera.position.x += (tx * 2.5 - camera.position.x) * 0.04;
        camera.position.y += (ty * 1.5 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      [sphereGeo, glowGeo, coronaGeo, auraGeo].forEach(g => g.dispose());
      [sphereMat, glowMat, coronaMat, auraMat].forEach(m => m.dispose());
      rings.forEach(r => { r.geometry.dispose(); r.material.dispose(); });
      helixSprites.forEach(s => { s.material.map?.dispose(); s.material.dispose(); });
      ringConfigs.forEach(({ geo }) => geo?.dispose());
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
