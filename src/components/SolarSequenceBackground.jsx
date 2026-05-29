import { useEffect, useRef } from "react";

const NUM_FRAMES = 160;
// Generate the asset URLs dynamically. Vite resolves this glob structure at compile time.
const frameUrls = Array.from({ length: NUM_FRAMES }, (_, i) => {
  const num = String(i + 1).padStart(3, "0");
  return new URL(`../solar/ffout${num}.gif`, import.meta.url).href;
});

export default function SolarSequenceBackground({ onProgress, onLoaded }) {
  const canvasRef = useRef(null);
  const imagesRef = useRef([]);
  const targetFrameRef = useRef(1);
  const currentFrameRef = useRef(1);

  const onProgressRef = useRef(onProgress);
  const onLoadedRef = useRef(onLoaded);

  // Keep callback refs up to date to prevent re-running preloading on re-renders
  useEffect(() => {
    onProgressRef.current = onProgress;
    onLoadedRef.current = onLoaded;
  }, [onProgress, onLoaded]);

  // 1. Preload all images exactly once on mount
  useEffect(() => {
    let loadedCount = 0;
    const loadedImages = [];

    const handleLoadOrError = () => {
      loadedCount++;
      if (onProgressRef.current) {
        onProgressRef.current(Math.floor((loadedCount / NUM_FRAMES) * 100));
      }
      if (loadedCount === NUM_FRAMES) {
        imagesRef.current = loadedImages;
        if (onLoadedRef.current) {
          onLoadedRef.current();
        }
      }
    };

    for (let i = 0; i < NUM_FRAMES; i++) {
      const img = new Image();
      // Attach handlers before setting src to prevent missing cached load events
      img.onload = handleLoadOrError;
      img.onerror = handleLoadOrError;
      img.src = frameUrls[i];
      loadedImages.push(img);
    }
  }, []);

  // 2. Animate and draw canvas on scroll
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId;

    // Helper: draw image with aspect ratio preservation (cover scaling)
    const drawImageCover = (img) => {
      const w = canvas.width;
      const h = canvas.height;
      const iw = img.naturalWidth || img.width || 800;
      const ih = img.naturalHeight || img.height || 450;
      
      // Calculate cover scale factor with 15% zoom
      const zoom = 1.15;
      const r = Math.max(w / iw, h / ih) * zoom;
      
      const nw = iw * r;
      const nh = ih * r;

      // Center the image (crops overflow)
      const cx = (w - nw) * 0.5;
      const cy = (h - nh) * 0.5;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, iw, ih, cx, cy, nw, nh);
    };

    // Handle canvas resizing for crisp high-DPI scaling
    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      
      // Immediately redraw current frame on resize if images are loaded
      const currentIdx = Math.round(currentFrameRef.current) - 1;
      const currentImg = imagesRef.current[currentIdx];
      if (currentImg && currentImg.complete && currentImg.naturalWidth > 0) {
        drawImageCover(currentImg);
      }
    };

    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    // Scroll tracking and animation tick
    const tick = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const scrollProgress = window.scrollY / maxScroll;
      
      // Map scroll progress (0 to 1) to frame index (1 to NUM_FRAMES)
      const targetFrame = Math.min(
        NUM_FRAMES,
        Math.max(1, Math.round(scrollProgress * (NUM_FRAMES - 1)) + 1)
      );
      targetFrameRef.current = targetFrame;

      // Eased frame interpolation (lerp factor: 0.15)
      const diff = targetFrameRef.current - currentFrameRef.current;
      if (Math.abs(diff) > 0.01) {
        currentFrameRef.current += diff * 0.15;
      } else {
        currentFrameRef.current = targetFrameRef.current;
      }

      // Draw the interpolated frame
      const frameIndex = Math.min(
        NUM_FRAMES,
        Math.max(1, Math.round(currentFrameRef.current))
      );
      const img = imagesRef.current[frameIndex - 1];

      if (img && img.complete && img.naturalWidth > 0) {
        drawImageCover(img);
      }

      animId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        background: "#000008",
      }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
        }}
      />
    </div>
  );
}
