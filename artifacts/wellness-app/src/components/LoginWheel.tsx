import { useRef, useEffect } from "react";
import wheelSrc from "@assets/8-Dimensions-of-Wellness-01-scaled_1775547678880.png";

const CSS_SIZE = 400;

// Petal geometry (image coords) — 8 equal sectors, first petal (Environmental)
// centred at -45° (top-right, 1 o'clock) in the un-rotated image.
const N = 8;
const PETAL_OFFSET = (-Math.PI * 0.25); // Environmental centre angle

export default function LoginWheel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width  = CSS_SIZE * dpr;
    canvas.height = CSS_SIZE * dpr;
    canvas.style.width  = `${CSS_SIZE}px`;
    canvas.style.height = `${CSS_SIZE}px`;

    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);

    const CX = CSS_SIZE / 2;
    const CY = CSS_SIZE / 2;
    const innerR  = CSS_SIZE * 0.148;   // centre circle radius
    const outerR  = CSS_SIZE * 0.465;   // petal tip reach
    const halfW   = CSS_SIZE * 0.163;   // half-petal arc width

    // ── Load wheel image ────────────────────────────────────────────────
    const img = new Image();
    img.src = wheelSrc;
    let imgReady = false;
    img.onload = () => { imgReady = true; };

    // ── Physics ─────────────────────────────────────────────────────────
    const phys = {
      rotation: 0,
      velocity: 0,
      friction: 0.98,
      minVelocity: 0.0001,
      mass: 2.2,
    };

    let isDragging   = false;
    let lastAngle    = 0;
    let lastTime     = 0;
    let dragHistory: { delta: number; dt: number; time: number }[] = [];
    let hoveredPetal = -1;
    let mouseX = CX;
    let mouseY = CY;
    let isSnapping  = false;
    let snapFrames  = 0;
    let rafId       = 0;

    // ── Helpers ──────────────────────────────────────────────────────────
    function getAngle(e: MouseEvent | Touch): number {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width  / rect.width)  / dpr - CX;
      const y = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr - CY;
      return Math.atan2(y, x);
    }

    function getDist(e: MouseEvent | Touch): number {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width  / rect.width)  / dpr - CX;
      const y = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr - CY;
      return Math.sqrt(x * x + y * y);
    }

    function angleDiff(a: number, b: number): number {
      let d = a - b;
      while (d >  Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    function getHoveredPetal(): number {
      const dx = mouseX - CX;
      const dy = mouseY - CY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < innerR * 0.95 || dist > outerR + 20) return -1;
      let a = Math.atan2(dy, dx) - phys.rotation - PETAL_OFFSET;
      a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      return Math.floor((a / (2 * Math.PI)) * N) % N;
    }

    // ── Render ───────────────────────────────────────────────────────────
    function render() {
      ctx.clearRect(0, 0, CSS_SIZE, CSS_SIZE);

      if (!imgReady) return;

      // Rotate the whole image around its centre
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(phys.rotation);
      ctx.drawImage(img, -CX, -CY, CSS_SIZE, CSS_SIZE);
      ctx.restore();

      // Petal hover glow — radial sector overlay
      hoveredPetal = isDragging ? -1 : getHoveredPetal();
      if (hoveredPetal >= 0) {
        const centreAngle = phys.rotation + PETAL_OFFSET + (hoveredPetal / N) * 2 * Math.PI;
        const halfSector  = Math.PI / N;        // 22.5°

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.arc(CX, CY, outerR + 12, centreAngle - halfSector, centreAngle + halfSector);
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fill();
        ctx.restore();
      }

      // Speed-based centre pulse: white overlay on centre circle at high velocity
      const speed = Math.abs(phys.velocity);
      if (speed > 0.04) {
        const alpha = Math.min((speed - 0.04) * 3, 0.35);
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, innerR * 0.95, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fill();
        ctx.restore();
      }
    }

    // ── Physics loop ─────────────────────────────────────────────────────
    function loop() {
      if (!isDragging) {
        if (isSnapping) {
          phys.rotation += (0 - phys.rotation) * 0.12;
          snapFrames++;
          if (snapFrames > 40 || Math.abs(phys.rotation) < 0.001) {
            phys.rotation = 0;
            isSnapping = false;
          }
        } else {
          phys.velocity *= phys.friction;
          if (Math.abs(phys.velocity) < phys.minVelocity) phys.velocity = 0;
          phys.rotation += phys.velocity;

          if (Math.abs(phys.velocity) < 0.002) {
            const t = Date.now() / 1000;
            phys.rotation += Math.sin(t * 0.6) * 0.003;
          }
        }
      }

      render();
      rafId = requestAnimationFrame(loop);
    }

    // Wait for image then start loop
    const startLoop = () => { rafId = requestAnimationFrame(loop); };
    if (img.complete) { imgReady = true; startLoop(); }
    else img.addEventListener("load", startLoop);

    // ── Mouse ────────────────────────────────────────────────────────────
    const onMouseDown = (e: MouseEvent) => {
      isDragging = true; isSnapping = false;
      phys.velocity = 0;
      lastAngle = getAngle(e); lastTime = performance.now();
      dragHistory = [];
      canvas.style.cursor = "grabbing";
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = (e.clientX - rect.left) * (canvas.width  / rect.width)  / dpr;
      mouseY = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr;

      if (isDragging) {
        canvas.style.cursor = "grabbing";
        const angle = getAngle(e);
        const delta = angleDiff(angle, lastAngle);
        const now   = performance.now();
        const dt    = now - lastTime;
        dragHistory.push({ delta, dt, time: now });
        if (dragHistory.length > 5) dragHistory.shift();
        phys.rotation += delta / phys.mass;
        lastAngle = angle; lastTime = now;
      } else {
        const dist = getDist(e);
        canvas.style.cursor = (dist > innerR && dist < outerR + 20) ? "grab" : "default";
      }
    };

    const releaseVelocity = () => {
      const recent = dragHistory.filter(h => performance.now() - h.time < 80);
      if (recent.length > 0) {
        const td = recent.reduce((s, h) => s + h.delta, 0);
        const tt = recent.reduce((s, h) => s + h.dt, 0) || 1;
        let v = (td / tt) * 16 / phys.mass;
        if (Math.abs(v) > 0.08) v *= 1.3;
        phys.velocity = Math.max(-0.25, Math.min(0.25, v));
        if (navigator.vibrate && Math.abs(phys.velocity) > 0.08) navigator.vibrate(8);
      }
    };

    const onMouseUp = () => { isDragging = false; releaseVelocity(); canvas.style.cursor = "grab"; };
    const onMouseLeave = () => {
      if (isDragging) { isDragging = false; releaseVelocity(); }
      mouseX = CX; mouseY = CY; canvas.style.cursor = "default";
    };

    // ── Touch ────────────────────────────────────────────────────────────
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      isDragging = true; isSnapping = false;
      phys.velocity = 0;
      lastAngle = getAngle(t); lastTime = performance.now();
      dragHistory = [];
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      mouseX = (t.clientX - rect.left) * (canvas.width  / rect.width)  / dpr;
      mouseY = (t.clientY - rect.top)  * (canvas.height / rect.height) / dpr;
      const angle = getAngle(t);
      const delta = angleDiff(angle, lastAngle);
      const now   = performance.now();
      const dt    = now - lastTime;
      dragHistory.push({ delta, dt, time: now });
      if (dragHistory.length > 5) dragHistory.shift();
      phys.rotation += delta / phys.mass;
      lastAngle = angle; lastTime = now;
    };

    const onTouchEnd = (e: TouchEvent) => { e.preventDefault(); isDragging = false; releaseVelocity(); };

    // ── Double-click / double-tap centre → snap reset ────────────────────
    let lastClick = 0;
    const onDblClick = (e: MouseEvent) => { if (getDist(e) < innerR) { isSnapping = true; snapFrames = 0; phys.velocity = 0; } };
    const onClick    = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastClick < 350 && getDist(e) < innerR) { isSnapping = true; snapFrames = 0; phys.velocity = 0; }
      lastClick = now;
    };

    canvas.addEventListener("mousedown",  onMouseDown);
    canvas.addEventListener("mousemove",  onMouseMove);
    canvas.addEventListener("mouseup",    onMouseUp);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("dblclick",   onDblClick);
    canvas.addEventListener("click",      onClick);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove",  onTouchMove,  { passive: false });
    canvas.addEventListener("touchend",   onTouchEnd,   { passive: false });

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("mousedown",  onMouseDown);
      canvas.removeEventListener("mousemove",  onMouseMove);
      canvas.removeEventListener("mouseup",    onMouseUp);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("dblclick",   onDblClick);
      canvas.removeEventListener("click",      onClick);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove",  onTouchMove);
      canvas.removeEventListener("touchend",   onTouchEnd);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        display: "block",
        cursor: "default",
        filter: "drop-shadow(0 8px 48px rgba(0,0,0,0.65))",
      }}
    />
  );
}
