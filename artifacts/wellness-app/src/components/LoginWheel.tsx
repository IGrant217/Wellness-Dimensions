import { useRef, useEffect } from "react";
import { DIMENSIONS } from "./WellnessWheel";

const CSS_SIZE = 360;

/* ─── Drawing primitives ─────────────────────────────────────────────── */

function drawPetal(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  angle: number,
  innerR: number, outerR: number, halfW: number,
  color: string,
  highlight: boolean,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const or = highlight ? outerR + 8 : outerR;

  ctx.beginPath();
  ctx.moveTo(innerR, -halfW);
  ctx.bezierCurveTo(
    innerR + (or - innerR) * 0.45, -halfW * 0.95,
    or * 0.88, -halfW * 0.32,
    or, 0,
  );
  ctx.bezierCurveTo(
    or * 0.88, halfW * 0.32,
    innerR + (or - innerR) * 0.45, halfW * 0.95,
    innerR, halfW,
  );
  ctx.arc(0, 0, innerR, Math.atan2(halfW, innerR), Math.atan2(-halfW, innerR), true);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  if (highlight) {
    ctx.fillStyle = "rgba(255,255,255,0.15)";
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
  let rot = angle;
  if (Math.cos(angle) < 0) rot += Math.PI;
  ctx.rotate(rot);

  const fontSize = Math.max(7, outerR * 0.052);
  ctx.font = `700 ${fontSize}px system-ui,sans-serif`;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 4;
  ctx.fillText(name.toUpperCase(), 0, 0);
  ctx.restore();
}

function drawCenter(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  centerR: number,
  mOpacity: number,
  ringOpacity: number,
) {
  ctx.beginPath();
  ctx.arc(cx, cy, centerR, 0, 2 * Math.PI);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = `rgba(192,57,43,${ringOpacity})`;
  ctx.lineWidth = 3;
  ctx.stroke();

  const fs = Math.max(6, centerR * 0.13);
  ctx.globalAlpha = mOpacity;
  ctx.font = `700 ${fs}px system-ui,sans-serif`;
  ctx.fillStyle = "#c0392b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.fillText("8 DIMENSIONS", cx, cy - centerR * 0.28);
  ctx.fillText("OF WELLNESS",  cx, cy - centerR * 0.06);

  const ms = centerR * 0.32;
  const my = cy + centerR * 0.32;
  ctx.beginPath();
  ctx.moveTo(cx - ms, my - ms * 0.6);
  ctx.lineTo(cx, my + ms * 0.6);
  ctx.lineTo(cx + ms, my - ms * 0.6);
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = centerR * 0.08;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.globalAlpha = 1;
}

/* ─── Main component ─────────────────────────────────────────────────── */

export default function LoginWheel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // DPR-aware canvas
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = CSS_SIZE * dpr;
    canvas.height = CSS_SIZE * dpr;
    canvas.style.width  = `${CSS_SIZE}px`;
    canvas.style.height = `${CSS_SIZE}px`;

    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);

    const CX = CSS_SIZE / 2;
    const CY = CSS_SIZE / 2;
    const innerR  = CSS_SIZE * 0.148;
    const outerR  = CSS_SIZE * 0.435;
    const halfW   = CSS_SIZE * 0.163;
    const centerR = CSS_SIZE * 0.148;

    // Physics state
    const phys = {
      rotation: -Math.PI / 2,
      velocity: 0,
      friction: 0.98,
      minVelocity: 0.0001,
      mass: 2.2,
    };

    let isDragging    = false;
    let lastAngle     = 0;
    let lastTime      = 0;
    let dragHistory: { delta: number; dt: number; time: number }[] = [];
    let hoveredPetal  = -1;
    let mouseX        = CX;
    let mouseY        = CY;
    let isSnapping    = false;
    let snapFrames    = 0;
    let rafId         = 0;

    /* ── Helpers ── */
    function getAngle(e: MouseEvent | Touch): number {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width)  / dpr - CX;
      const y = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr - CY;
      return Math.atan2(y, x);
    }

    function getDistFromCenter(e: MouseEvent | Touch): number {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width)  / dpr - CX;
      const y = (e.clientY - rect.top)  * (canvas.height / rect.height) / dpr - CY;
      return Math.sqrt(x * x + y * y);
    }

    function angleDiff(a: number, b: number): number {
      let d = a - b;
      while (d >  Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    function getMousePetal(): number {
      const dx = mouseX - CX;
      const dy = mouseY - CY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < innerR || dist > outerR + 20) return -1;
      let angle = Math.atan2(dy, dx) - phys.rotation;
      angle = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      return Math.floor((angle / (2 * Math.PI)) * 8) % 8;
    }

    /* ── Draw ── */
    function render() {
      ctx.clearRect(0, 0, CSS_SIZE, CSS_SIZE);

      const speed = Math.abs(phys.velocity);
      hoveredPetal = isDragging ? -1 : getMousePetal();

      // Petals back-to-front
      for (let i = DIMENSIONS.length - 1; i >= 0; i--) {
        const angle = phys.rotation + (i / DIMENSIONS.length) * 2 * Math.PI;
        drawPetal(ctx, CX, CY, angle, innerR, outerR, halfW, DIMENSIONS[i].color, i === hoveredPetal);
      }

      // Labels
      for (let i = 0; i < DIMENSIONS.length; i++) {
        const angle = phys.rotation + (i / DIMENSIONS.length) * 2 * Math.PI;
        drawLabel(ctx, CX, CY, angle, outerR, DIMENSIONS[i].name);
      }

      // Center with speed-based opacity
      const mOpacity   = Math.max(0.55, 1 - speed * 8);
      const ringOpacity = Math.min(1, 0.3 + speed * 4 + 0.7);
      drawCenter(ctx, CX, CY, centerR, mOpacity, ringOpacity);
    }

    /* ── Physics loop ── */
    function physicsLoop() {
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

          // Breathing wobble when nearly stopped
          if (Math.abs(phys.velocity) < 0.002) {
            const t = Date.now() / 1000;
            phys.rotation += Math.sin(t * 0.6) * 0.003;
          }
        }
      }

      render();
      rafId = requestAnimationFrame(physicsLoop);
    }

    rafId = requestAnimationFrame(physicsLoop);

    /* ── Mouse events ── */
    const onMouseDown = (e: MouseEvent) => {
      isDragging   = true;
      isSnapping   = false;
      phys.velocity = 0;
      lastAngle    = getAngle(e);
      lastTime     = performance.now();
      dragHistory  = [];
      canvas.style.cursor = "grabbing";
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = (e.clientX - rect.left) * (canvas.width / rect.width)  / dpr;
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
        lastAngle = angle;
        lastTime  = now;
      } else {
        const dist = getDistFromCenter(e);
        canvas.style.cursor = (dist > innerR && dist < outerR + 20) ? "grab" : "default";
      }
    };

    const onMouseUp = () => {
      isDragging = false;
      canvas.style.cursor = "grab";

      const recent = dragHistory.filter(h => performance.now() - h.time < 80);
      if (recent.length > 0) {
        const totalDelta = recent.reduce((s, h) => s + h.delta, 0);
        const totalTime  = recent.reduce((s, h) => s + h.dt, 0) || 1;
        let releaseVel   = (totalDelta / totalTime) * 16 / phys.mass;

        const flickThreshold = 0.08;
        if (Math.abs(releaseVel) > flickThreshold) releaseVel *= 1.3;
        phys.velocity = Math.max(-0.25, Math.min(0.25, releaseVel));

        if (navigator.vibrate && Math.abs(phys.velocity) > 0.08) {
          navigator.vibrate(8);
        }
      }
    };

    const onMouseLeave = () => {
      if (isDragging) onMouseUp();
      mouseX = CX;
      mouseY = CY;
      canvas.style.cursor = "default";
    };

    /* ── Touch events ── */
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      isDragging   = true;
      isSnapping   = false;
      phys.velocity = 0;
      lastAngle    = getAngle(t);
      lastTime     = performance.now();
      dragHistory  = [];
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      mouseX = (t.clientX - rect.left) * (canvas.width / rect.width)  / dpr;
      mouseY = (t.clientY - rect.top)  * (canvas.height / rect.height) / dpr;

      const angle = getAngle(t);
      const delta = angleDiff(angle, lastAngle);
      const now   = performance.now();
      const dt    = now - lastTime;

      dragHistory.push({ delta, dt, time: now });
      if (dragHistory.length > 5) dragHistory.shift();

      phys.rotation += delta / phys.mass;
      lastAngle = angle;
      lastTime  = now;
    };

    const onTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      isDragging = false;

      const recent = dragHistory.filter(h => performance.now() - h.time < 80);
      if (recent.length > 0) {
        const totalDelta = recent.reduce((s, h) => s + h.delta, 0);
        const totalTime  = recent.reduce((s, h) => s + h.dt, 0) || 1;
        let releaseVel   = (totalDelta / totalTime) * 16 / phys.mass;

        const flickThreshold = 0.08;
        if (Math.abs(releaseVel) > flickThreshold) releaseVel *= 1.3;
        phys.velocity = Math.max(-0.25, Math.min(0.25, releaseVel));

        if (navigator.vibrate && Math.abs(phys.velocity) > 0.08) {
          navigator.vibrate(8);
        }
      }
    };

    /* ── Double-click center to snap reset ── */
    let lastClickTime = 0;
    const onDblClick = (e: MouseEvent) => {
      const dist = getDistFromCenter(e);
      if (dist < centerR) {
        isSnapping    = true;
        snapFrames    = 0;
        phys.velocity = 0;
      }
    };
    const onClick = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastClickTime < 350 && getDistFromCenter(e) < centerR) {
        isSnapping    = true;
        snapFrames    = 0;
        phys.velocity = 0;
      }
      lastClickTime = now;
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
      style={{ display: "block", cursor: "default", filter: "drop-shadow(0 8px 40px rgba(0,0,0,0.6))" }}
    />
  );
}
