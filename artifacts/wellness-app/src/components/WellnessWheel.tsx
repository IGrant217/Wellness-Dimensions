import { useRef, useEffect, useCallback } from "react";

export const DIMENSIONS = [
  { name: "Environmental", color: "#8B0000" },
  { name: "Emotional",     color: "#C0392B" },
  { name: "Financial",     color: "#D4820A" },
  { name: "Social",        color: "#27825A" },
  { name: "Belonging",     color: "#1A7A6E" },
  { name: "Purpose",       color: "#2C3E80" },
  { name: "Physical",      color: "#6B3080" },
  { name: "Academic",      color: "#8E1A72" },
];

export interface WellnessWheelProps {
  size?: number;
  interactive?: boolean;
  autoRotate?: boolean;
  rotationSpeed?: number;
  onPetalClick?: (name: string) => void;
}

/* ─── Drawing helpers ─────────────────────────────────────────────────── */

function drawPetal(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  angle: number,
  innerR: number, outerR: number, halfW: number,
  color: string,
  highlight = false,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const or = highlight ? outerR + 10 : outerR;

  ctx.beginPath();
  ctx.moveTo(innerR, -halfW);

  // left edge → tip
  ctx.bezierCurveTo(
    innerR + (or - innerR) * 0.45, -halfW * 0.95,
    or * 0.88, -halfW * 0.32,
    or, 0,
  );
  // right edge → base
  ctx.bezierCurveTo(
    or * 0.88, halfW * 0.32,
    innerR + (or - innerR) * 0.45, halfW * 0.95,
    innerR, halfW,
  );
  // inner arc back to start
  ctx.arc(0, 0, innerR, Math.atan2(halfW, innerR), Math.atan2(-halfW, innerR), true);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  if (highlight) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();
  }

  ctx.restore();
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  angle: number,
  outerR: number,
  name: string,
) {
  const labelR = outerR * 0.68;
  const lx = cx + labelR * Math.cos(angle);
  const ly = cy + labelR * Math.sin(angle);

  ctx.save();
  ctx.translate(lx, ly);

  // Always readable: flip if facing left
  let rot = angle;
  if (Math.cos(angle) < 0) rot += Math.PI;
  ctx.rotate(rot);

  const fontSize = Math.max(8, outerR * 0.052);
  ctx.font = `700 ${fontSize}px system-ui,sans-serif`;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 4;
  ctx.fillText(name.toUpperCase(), 0, 0);
  ctx.restore();
}

function drawCenter(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, r: number,
) {
  // White circle
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 3;
  ctx.stroke();

  // "8 DIMENSIONS / OF WELLNESS" text
  const fs = Math.max(6, r * 0.13);
  ctx.font = `700 ${fs}px system-ui,sans-serif`;
  ctx.fillStyle = "#c0392b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.fillText("8 DIMENSIONS", cx, cy - r * 0.28);
  ctx.fillText("OF WELLNESS",  cx, cy - r * 0.06);

  // M logo mark (chevron/M shape)
  const ms = r * 0.32;
  const mx = cx;
  const my = cy + r * 0.32;
  ctx.beginPath();
  ctx.moveTo(mx - ms, my - ms * 0.6);
  ctx.lineTo(mx, my + ms * 0.6);
  ctx.lineTo(mx + ms, my - ms * 0.6);
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = r * 0.08;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function drawWheel(
  ctx: CanvasRenderingContext2D,
  size: number,
  rotation: number,
  hoveredIdx: number,
) {
  const cx = size / 2;
  const cy = size / 2;
  const innerR = size * 0.148;
  const outerR = size * 0.435;
  const halfW  = size * 0.163;
  const centerR = size * 0.148;

  ctx.clearRect(0, 0, size, size);

  // Draw back-to-front (index 7 down to 0) for correct layering
  for (let i = DIMENSIONS.length - 1; i >= 0; i--) {
    const angle = rotation + (i / DIMENSIONS.length) * 2 * Math.PI;
    drawPetal(ctx, cx, cy, angle, innerR, outerR, halfW, DIMENSIONS[i].color, i === hoveredIdx);
  }

  // Labels (drawn after petals so they're on top)
  for (let i = 0; i < DIMENSIONS.length; i++) {
    const angle = rotation + (i / DIMENSIONS.length) * 2 * Math.PI;
    drawLabel(ctx, cx, cy, angle, outerR, DIMENSIONS[i].name);
  }

  drawCenter(ctx, cx, cy, centerR);
}

/* ─── Hit test ────────────────────────────────────────────────────────── */

export function hitTest(
  px: number, py: number,
  cx: number, cy: number,
  rotation: number,
  innerR: number, outerR: number,
): number {
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < innerR || dist > outerR) return -1;

  let angle = Math.atan2(dy, dx) - rotation;
  angle = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return Math.floor((angle / (2 * Math.PI)) * DIMENSIONS.length) % DIMENSIONS.length;
}

/* ─── Component ───────────────────────────────────────────────────────── */

export function WellnessWheel({
  size = 460,
  interactive = false,
  autoRotate = false,
  rotationSpeed,
  onPetalClick,
}: WellnessWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    rotation: -Math.PI / 2,
    velocity: 0,
    hoveredIdx: -1,
    isDragging: false,
    dragMoved: false,
    lastAngle: 0,
    lastTime: 0,
    rafId: 0,
  });

  const SPEED = rotationSpeed ?? (2 * Math.PI) / (20 * 60);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = stateRef.current;
    drawWheel(ctx, size, s.rotation, s.hoveredIdx);
  }, [size]);

  /* ── Animation loop ── */
  useEffect(() => {
    const s = stateRef.current;

    if (autoRotate) {
      const loop = () => {
        s.rotation += SPEED;
        render();
        s.rafId = requestAnimationFrame(loop);
      };
      s.rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(s.rafId);
    }

    if (interactive) {
      // Intro spin: 1.5 full rotations over 2s
      const introFrames = 120;
      let frame = 0;
      const targetDelta = 1.5 * 2 * Math.PI;
      const intro = () => {
        frame++;
        const t = frame / introFrames;
        const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out
        s.rotation = -Math.PI / 2 + targetDelta * ease;
        render();
        if (frame < introFrames) {
          s.rafId = requestAnimationFrame(intro);
        } else {
          // Switch to momentum loop
          const momentumLoop = () => {
            if (Math.abs(s.velocity) > 0.0001) {
              s.rotation += s.velocity;
              s.velocity *= 0.985;
            }
            render();
            s.rafId = requestAnimationFrame(momentumLoop);
          };
          s.rafId = requestAnimationFrame(momentumLoop);
        }
      };
      s.rafId = requestAnimationFrame(intro);
      return () => cancelAnimationFrame(s.rafId);
    }

    // Static render
    render();
  }, [autoRotate, interactive, SPEED, render]);

  /* ── Mouse interaction ── */
  useEffect(() => {
    if (!interactive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = stateRef.current;
    const cx = size / 2;
    const cy = size / 2;
    const innerR = size * 0.148;
    const outerR = size * 0.435;

    const getAngle = (e: MouseEvent | Touch) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return Math.atan2(y - cy, x - cx);
    };

    const getPos = (e: MouseEvent | Touch) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onMouseDown = (e: MouseEvent) => {
      s.isDragging = true;
      s.dragMoved = false;
      s.lastAngle = getAngle(e);
      s.lastTime = performance.now();
      s.velocity = 0;
    };

    const onMouseMove = (e: MouseEvent) => {
      const { x, y } = getPos(e);
      s.hoveredIdx = hitTest(x, y, cx, cy, s.rotation, innerR, outerR);
      canvas.style.cursor = s.hoveredIdx >= 0 ? "pointer" : "default";

      if (!s.isDragging) return;
      s.dragMoved = true;
      const newAngle = getAngle(e);
      const delta = newAngle - s.lastAngle;
      const dt = performance.now() - s.lastTime;
      s.velocity = delta / (dt || 1) * 16;
      s.rotation += delta;
      s.lastAngle = newAngle;
      s.lastTime = performance.now();
    };

    const onMouseUp = (e: MouseEvent) => {
      if (!s.dragMoved) {
        const { x, y } = getPos(e);
        const idx = hitTest(x, y, cx, cy, s.rotation, innerR, outerR);
        if (idx >= 0 && onPetalClick) {
          // Flash effect
          const prev = s.hoveredIdx;
          s.hoveredIdx = idx;
          setTimeout(() => { s.hoveredIdx = prev; }, 200);
          console.log("Clicked:", DIMENSIONS[idx].name);
          onPetalClick(DIMENSIONS[idx].name);
        }
      }
      s.isDragging = false;
    };

    const onMouseLeave = () => {
      s.hoveredIdx = -1;
      s.isDragging = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      s.isDragging = true;
      s.dragMoved = false;
      s.lastAngle = getAngle(t);
      s.lastTime = performance.now();
      s.velocity = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      s.dragMoved = true;
      const newAngle = getAngle(t);
      const delta = newAngle - s.lastAngle;
      const dt = performance.now() - s.lastTime;
      s.velocity = delta / (dt || 1) * 16;
      s.rotation += delta;
      s.lastAngle = newAngle;
      s.lastTime = performance.now();
    };

    const onTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      if (!s.dragMoved && e.changedTouches[0]) {
        const t = e.changedTouches[0];
        const { x, y } = getPos(t);
        const idx = hitTest(x, y, cx, cy, s.rotation, innerR, outerR);
        if (idx >= 0 && onPetalClick) {
          console.log("Clicked:", DIMENSIONS[idx].name);
          onPetalClick(DIMENSIONS[idx].name);
        }
      }
      s.isDragging = false;
    };

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
    };
  }, [interactive, size, onPetalClick]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ display: "block", maxWidth: "100%", maxHeight: "100%" }}
    />
  );
}
