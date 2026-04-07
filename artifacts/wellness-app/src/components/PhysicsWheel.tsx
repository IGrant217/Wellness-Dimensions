import { useRef, useEffect, useState } from "react";
import wheelSrc from "@assets/8-Dimensions-of-Wellness-01-scaled_1775547678880.png";

export type WheelVariant = "login" | "feed";

export interface PhysicsWheelProps {
  variant?: WheelVariant;
  autoWobble?: boolean;
  showLabels?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

// 8 equal sectors; Environmental centred at -45° (top-right, 1 o'clock)
const PETAL_OFFSET = -Math.PI * 0.25;
const N = 8;

function getWheelSize(variant: WheelVariant = "feed"): number {
  const vw = window.innerWidth;
  if (variant === "login") {
    if (vw >= 1440) return 560;
    if (vw >= 1200) return 500;
    if (vw >= 1024) return 460;
    if (vw >= 768)  return 400;
    if (vw >= 480)  return Math.min(vw - 32, 340);
    return Math.min(vw - 32, 300);
  }
  // feed
  if (vw >= 1200) return 480;
  if (vw >= 1024) return 440;
  if (vw >= 768)  return 380;
  if (vw >= 480)  return Math.min(vw - 48, 320);
  return Math.min(vw - 48, 280);
}

export default function PhysicsWheel({
  variant = "feed",
  autoWobble = true,
  className,
  style,
}: PhysicsWheelProps) {
  const [wheelSize, setWheelSize] = useState(() => getWheelSize(variant));

  // ── Resize listener with 150ms debounce ──────────────────────────────
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setWheelSize(getWheelSize(variant)), 150);
    };
    window.addEventListener("resize", onResize);
    return () => { clearTimeout(timer); window.removeEventListener("resize", onResize); };
  }, [variant]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Stable refs — shared between the canvas-init and physics-loop effects
  const ctxRef   = useRef<CanvasRenderingContext2D | null>(null);
  const sizeRef  = useRef(wheelSize);
  const imgRef   = useRef<HTMLImageElement | null>(null);
  const imgReady = useRef(false);

  const phys  = useRef({ rotation: 0, velocity: 0, friction: 0.98, minVelocity: 0.0001, mass: 2.2 });
  const drag  = useRef({
    isDragging: false, isSnapping: false, snapFrames: 0,
    lastAngle: 0, lastTime: 0,
    history: [] as { delta: number; dt: number; time: number }[],
    mouseX: wheelSize / 2, mouseY: wheelSize / 2,
    lastClick: 0,
  });
  const autoWobbleRef = useRef(autoWobble);
  useEffect(() => { autoWobbleRef.current = autoWobble; }, [autoWobble]);

  // ── Canvas (re)init when wheelSize changes ────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = wheelSize * dpr;
    canvas.height = wheelSize * dpr;
    canvas.style.width  = `${wheelSize}px`;
    canvas.style.height = `${wheelSize}px`;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctxRef.current  = ctx;
    sizeRef.current = wheelSize;
    drag.current.mouseX = wheelSize / 2;
    drag.current.mouseY = wheelSize / 2;
  }, [wheelSize]);

  // ── Physics loop + event listeners (runs once) ────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Load image
    const img = new Image();
    img.src = wheelSrc;
    imgRef.current = img;
    img.onload = () => { imgReady.current = true; };
    if (img.complete) imgReady.current = true;

    // ── Helpers (read from refs) ─────────────────────────────────────────
    function getAngle(e: MouseEvent | Touch): number {
      const size = sizeRef.current;
      const rect = canvas.getBoundingClientRect();
      const dpr  = window.devicePixelRatio || 1;
      const x = (e.clientX - rect.left) * (canvas.width / rect.width)  / dpr - size / 2;
      const y = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr - size / 2;
      return Math.atan2(y, x);
    }

    function getDist(e: MouseEvent | Touch): number {
      const size = sizeRef.current;
      const rect = canvas.getBoundingClientRect();
      const dpr  = window.devicePixelRatio || 1;
      const x = (e.clientX - rect.left) * (canvas.width / rect.width)  / dpr - size / 2;
      const y = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr - size / 2;
      return Math.sqrt(x * x + y * y);
    }

    function angleDiff(a: number, b: number): number {
      let d = a - b;
      while (d >  Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    function getHoveredPetal(): number {
      const size    = sizeRef.current;
      const CX = size / 2; const CY = size / 2;
      const innerR  = size * 0.148;
      const outerR  = size * 0.465;
      const { mouseX, mouseY } = drag.current;
      const dx = mouseX - CX; const dy = mouseY - CY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < innerR * 0.95 || dist > outerR + 20) return -1;
      let a = Math.atan2(dy, dx) - phys.current.rotation - PETAL_OFFSET;
      a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      return Math.floor((a / (2 * Math.PI)) * N) % N;
    }

    // ── Render ───────────────────────────────────────────────────────────
    function render() {
      const ctx  = ctxRef.current;
      const size = sizeRef.current;
      if (!ctx || !imgReady.current || !imgRef.current) return;

      const CX     = size / 2; const CY = size / 2;
      const innerR = size * 0.148;
      const outerR = size * 0.465;

      ctx.clearRect(0, 0, size, size);

      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(phys.current.rotation);
      ctx.drawImage(imgRef.current, -CX, -CY, size, size);
      ctx.restore();

      // Petal hover glow
      const hp = drag.current.isDragging ? -1 : getHoveredPetal();
      if (hp >= 0) {
        const ca = phys.current.rotation + PETAL_OFFSET + (hp / N) * 2 * Math.PI;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(CX, CY);
        ctx.arc(CX, CY, outerR + 12, ca - Math.PI / N, ca + Math.PI / N);
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fill();
        ctx.restore();
      }

      // Speed pulse on centre
      const speed = Math.abs(phys.current.velocity);
      if (speed > 0.04) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, innerR * 0.95, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(255,255,255,${Math.min((speed - 0.04) * 3, 0.35)})`;
        ctx.fill();
        ctx.restore();
      }
    }

    // ── Physics loop ─────────────────────────────────────────────────────
    let rafId = 0;
    function loop() {
      const p = phys.current; const d = drag.current;
      if (!d.isDragging) {
        if (d.isSnapping) {
          p.rotation += (0 - p.rotation) * 0.12;
          d.snapFrames++;
          if (d.snapFrames > 40 || Math.abs(p.rotation) < 0.001) { p.rotation = 0; d.isSnapping = false; }
        } else {
          p.velocity *= p.friction;
          if (Math.abs(p.velocity) < p.minVelocity) p.velocity = 0;
          p.rotation += p.velocity;
          if (autoWobbleRef.current && Math.abs(p.velocity) < 0.002) {
            p.rotation += Math.sin(Date.now() / 1000 * 0.6) * 0.003;
          }
        }
      }
      render();
      rafId = requestAnimationFrame(loop);
    }

    if (imgReady.current) rafId = requestAnimationFrame(loop);
    else img.addEventListener("load", () => { rafId = requestAnimationFrame(loop); }, { once: true });

    // ── Release velocity ─────────────────────────────────────────────────
    function applyRelease() {
      const recent = drag.current.history.filter(h => performance.now() - h.time < 80);
      if (!recent.length) return;
      const td = recent.reduce((s, h) => s + h.delta, 0);
      const tt = recent.reduce((s, h) => s + h.dt, 0) || 1;
      let v = (td / tt) * 16 / phys.current.mass;
      if (Math.abs(v) > 0.08) v *= 1.3;
      phys.current.velocity = Math.max(-0.25, Math.min(0.25, v));
      if (navigator.vibrate && Math.abs(phys.current.velocity) > 0.08) navigator.vibrate(8);
    }

    // ── Mouse handlers ────────────────────────────────────────────────────
    const onMouseDown = (e: MouseEvent) => {
      drag.current.isDragging = true; drag.current.isSnapping = false;
      phys.current.velocity = 0;
      drag.current.lastAngle = getAngle(e); drag.current.lastTime = performance.now();
      drag.current.history = [];
      canvas.style.cursor = "grabbing";
    };

    const onMouseMove = (e: MouseEvent) => {
      const size = sizeRef.current;
      const rect = canvas.getBoundingClientRect();
      const dpr  = window.devicePixelRatio || 1;
      drag.current.mouseX = (e.clientX - rect.left) * (canvas.width  / rect.width)  / dpr;
      drag.current.mouseY = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr;

      if (drag.current.isDragging) {
        canvas.style.cursor = "grabbing";
        const angle = getAngle(e);
        const delta = angleDiff(angle, drag.current.lastAngle);
        const now   = performance.now(); const dt = now - drag.current.lastTime;
        drag.current.history.push({ delta, dt, time: now });
        if (drag.current.history.length > 5) drag.current.history.shift();
        phys.current.rotation += delta / phys.current.mass;
        drag.current.lastAngle = angle; drag.current.lastTime = now;
      } else {
        const innerR = size * 0.148; const outerR = size * 0.465;
        const dist = getDist(e);
        canvas.style.cursor = (dist > innerR && dist < outerR + 20) ? "grab" : "default";
      }
    };

    const onMouseUp = () => {
      drag.current.isDragging = false;
      applyRelease();
      canvas.style.cursor = "grab";
    };

    const onMouseLeave = () => {
      if (drag.current.isDragging) { drag.current.isDragging = false; applyRelease(); }
      const s = sizeRef.current;
      drag.current.mouseX = s / 2; drag.current.mouseY = s / 2;
      canvas.style.cursor = "default";
    };

    // ── Touch handlers ────────────────────────────────────────────────────
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      drag.current.isDragging = true; drag.current.isSnapping = false;
      phys.current.velocity = 0;
      drag.current.lastAngle = getAngle(t); drag.current.lastTime = performance.now();
      drag.current.history = [];
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      const dpr  = window.devicePixelRatio || 1;
      drag.current.mouseX = (t.clientX - rect.left) * (canvas.width  / rect.width)  / dpr;
      drag.current.mouseY = (t.clientY - rect.top)  * (canvas.height / rect.height) / dpr;
      const angle = getAngle(t);
      const delta = angleDiff(angle, drag.current.lastAngle);
      const now   = performance.now(); const dt = now - drag.current.lastTime;
      drag.current.history.push({ delta, dt, time: now });
      if (drag.current.history.length > 5) drag.current.history.shift();
      phys.current.rotation += delta / phys.current.mass;
      drag.current.lastAngle = angle; drag.current.lastTime = now;
    };

    const onTouchEnd = (e: TouchEvent) => {
      e.preventDefault(); drag.current.isDragging = false; applyRelease();
    };

    // ── Double-click / tap centre → spring reset ─────────────────────────
    const onDblClick = (e: MouseEvent) => {
      if (getDist(e) < sizeRef.current * 0.148) { drag.current.isSnapping = true; drag.current.snapFrames = 0; phys.current.velocity = 0; }
    };
    const onClick = (e: MouseEvent) => {
      const now = Date.now();
      if (now - drag.current.lastClick < 350 && getDist(e) < sizeRef.current * 0.148) {
        drag.current.isSnapping = true; drag.current.snapFrames = 0; phys.current.velocity = 0;
      }
      drag.current.lastClick = now;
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={className}
      style={{
        width: wheelSize,
        height: wheelSize,
        maxWidth: "100%",
        margin: "0 auto",
        flexShrink: 0,
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          cursor: "grab",
          filter: "drop-shadow(0 6px 32px rgba(0,0,0,0.18))",
        }}
      />
    </div>
  );
}
