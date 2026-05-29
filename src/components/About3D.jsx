import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * About3D — 3D Skill Sphere Network visualization
 * Features:
 *  - Skill nodes as glowing spheres (size = proficiency level)
 *  - Connecting beam lines between related skills
 *  - Slow orbital rotation of the whole network
 *  - Mouse parallax tilt
 *  - Label sprites for each skill
 */
export default function About3D() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const W = canvas.parentElement?.offsetWidth || window.innerWidth;
    const H = canvas.parentElement?.offsetHeight || 500;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 200);
    camera.position.set(0, 0, 26);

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
    // SKILL NODES
    // ════════════════════════════
    const skills = [
      // [name, color, size, x, y, z, group]
      ["React.js", "#61dafb", 1.0, 0, 0, 0, 0],
      ["JavaScript", "#f7df1e", 0.85, 4.5, 1, -1, 0],
      ["Tailwind CSS", "#06b6d4", 0.75, -4.2, 1.5, 0, 0],
      ["HTML5", "#e34f26", 0.7, 2.5, -3.5, 0.5, 0],
      ["CSS3", "#1572b6", 0.65, -2.8, -3.2, -0.5, 0],

      ["Python", "#fbbf24", 0.9, 6.5, 2, -2, 1],
      ["SQL", "#34d399", 0.8, -5.5, 2.5, 1, 1],
      ["Node.js", "#86efac", 0.7, 6.0, -2.5, 1, 1],
      ["Gen AI / LLMs", "#a855f7", 0.85, -6.5, -2, -1, 1],

      ["Figma", "#ec4899", 0.75, 1.5, 5.5, -1.5, 2],
      ["Git / GitHub", "#f05032", 0.7, -2, 5, 0.5, 2],
      ["Design Systems", "#818cf8", 0.65, 4, 4.5, -2, 2],
    ];

    const groupColors = [0x61dafb, 0xfbbf24, 0xec4899];

    const nodeGroup = new THREE.Group();
    scene.add(nodeGroup);

    const nodeMeshes = [];
    const nodeData = [];

    // Sprite maker for labels
    const makeLabel = (text, color) => {
      const tc = document.createElement("canvas");
      tc.width = 200;
      tc.height = 56;
      const ctx = tc.getContext("2d");

      ctx.fillStyle = "rgba(6,6,14,0.82)";
      ctx.beginPath();
      ctx.roundRect(2, 2, 196, 52, 10);
      ctx.fill();

      ctx.strokeStyle = color + "88";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(2, 2, 196, 52, 10);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = "bold 20px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 100, 28);

      const tex = new THREE.CanvasTexture(tc);
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.0, // fade in via animation
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(3.8, 1.05, 1);
      return sprite;
    };

    skills.forEach(([name, color, size, x, y, z, group]) => {
      const hexColor = parseInt(color.replace("#", ""), 16);

      // Main sphere
      const geo = new THREE.SphereGeometry(size * 0.65, 24, 24);
      const mat = new THREE.MeshStandardMaterial({
        color: hexColor,
        emissive: hexColor,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.7,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.userData = { basePos: [x, y, z], floatOffset: Math.random() * Math.PI * 2, color: hexColor };
      nodeGroup.add(mesh);
      nodeMeshes.push(mesh);

      // Outer glow shell
      const shellGeo = new THREE.SphereGeometry(size * 0.85, 16, 16);
      const shellMat = new THREE.MeshBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.06,
        side: THREE.BackSide,
      });
      const shell = new THREE.Mesh(shellGeo, shellMat);
      mesh.add(shell);

      // Label sprite
      const sprite = makeLabel(name, color);
      sprite.position.set(x, y + size * 0.65 + 1.1, z);
      sprite.userData.targetOpacity = 0.0;
      nodeGroup.add(sprite);

      nodeData.push({ mesh, sprite, x, y, z, group });
    });

    // ════════════════════════════
    // CONNECTION LINES (beam network)
    // ════════════════════════════
    const connections = [
      [0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [1, 6], [2, 4],
      [5, 6], [5, 7], [6, 8], [7, 8], [5, 8],
      [0, 9], [9, 10], [9, 11], [10, 11], [0, 11],
      [1, 5], [2, 8], [3, 10],
    ];

    const lineMeshes = [];
    connections.forEach(([a, b]) => {
      const from = new THREE.Vector3(nodeData[a].x, nodeData[a].y, nodeData[a].z);
      const to = new THREE.Vector3(nodeData[b].x, nodeData[b].y, nodeData[b].z);

      const points = [from, to];
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({
        color: 0x6366f1,
        transparent: true,
        opacity: 0.18,
      });
      const line = new THREE.Line(geo, mat);
      nodeGroup.add(line);
      lineMeshes.push({ line, from, to });
    });

    // ════════════════════════════
    // PARTICLE DUST INSIDE NETWORK
    // ════════════════════════════
    const dustCount = 250;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 18;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.05,
      color: 0xa855f7,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    nodeGroup.add(new THREE.Points(dustGeo, dustMat));

    // ════════════════════════════
    // LIGHTING
    // ════════════════════════════
    scene.add(new THREE.AmbientLight(0xffffff, 0.15));

    const light1 = new THREE.PointLight(0xa855f7, 16, 50);
    light1.position.set(0, 5, 12);
    scene.add(light1);

    const light2 = new THREE.PointLight(0x22d3ee, 10, 40);
    light2.position.set(-8, -3, 8);
    scene.add(light2);

    const light3 = new THREE.PointLight(0xec4899, 8, 35);
    light3.position.set(8, 3, 5);
    scene.add(light3);

    // ════════════════════════════
    // MOUSE + RESIZE
    // ════════════════════════════
    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMouse = (e) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", onMouse);

    const onResize = () => {
      const W2 = canvas.parentElement?.offsetWidth || window.innerWidth;
      const H2 = canvas.parentElement?.offsetHeight || 500;
      camera.aspect = W2 / H2;
      camera.updateProjectionMatrix();
      renderer.setSize(W2, H2);
    };
    window.addEventListener("resize", onResize);

    // ════════════════════════════
    // ANIMATION
    // ════════════════════════════
    const clock = new THREE.Clock();
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        tx += (mx - tx) * 0.04;
        ty += (my - ty) * 0.04;
        nodeGroup.rotation.y = t * 0.08 + tx * 0.3;
        nodeGroup.rotation.x = -ty * 0.2;
      } else {
        nodeGroup.rotation.y = t * 0.04;
      }

      // Node float + pulse emissive
      nodeMeshes.forEach((mesh, i) => {
        const bp = mesh.userData.basePos;
        mesh.position.y = bp[1] + Math.sin(t * 0.5 + mesh.userData.floatOffset) * 0.25;
        const glow = 0.3 + Math.sin(t * 1.2 + i * 0.8) * 0.12;
        mesh.material.emissiveIntensity = glow;
      });

      // Label sprites fade-in on hover (simplified: always visible at low opacity)
      nodeData.forEach(({ sprite }) => {
        if (sprite.material.opacity < 0.75) {
          sprite.material.opacity = Math.min(0.75, sprite.material.opacity + 0.008);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      [dustGeo].forEach(g => g.dispose());
      [dustMat].forEach(m => m.dispose());
      nodeMeshes.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
      lineMeshes.forEach(({ line }) => { line.geometry.dispose(); line.material.dispose(); });
      nodeData.forEach(({ sprite }) => { sprite.material.map?.dispose(); sprite.material.dispose(); });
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
