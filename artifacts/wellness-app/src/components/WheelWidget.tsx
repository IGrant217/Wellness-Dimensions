import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { DIMENSIONS } from "./WellnessWheel";

/* ─── Petal routes ───────────────────────────────────────────────────── */
const PETAL_ROUTES: Record<string, string> = {
  Environmental: "/environmental",
  Emotional:     "/emotional",
  Financial:     "/financial",
  Social:        "/community",
  Belonging:     "/belonging",
  Purpose:       "/purpose",
  Physical:      "/physical",
  Academic:      "/academic",
};

/* ─── Mini static SVG pinwheel for the FAB (unchanged) ──────────────── */
function MiniPinwheel() {
  const cx = 20;
  const cy = 20;
  const innerR = 5;
  const outerR = 16;

  const petals = DIMENSIONS.map((dim, i) => {
    const angle = (i / DIMENSIONS.length) * 2 * Math.PI - Math.PI / 2;

    const cos0 = Math.cos(angle);
    const sin0 = Math.sin(angle);
    const hw = 5;
    const or = outerR;
    const ir = innerR;
    const px = -sin0;
    const py = cos0;

    const x0 = cx + ir * cos0 - hw * px;
    const y0 = cy + ir * sin0 - hw * py;
    const tipX = cx + or * cos0;
    const tipY = cy + or * sin0;
    const xEnd = cx + ir * cos0 + hw * px;
    const yEnd = cy + ir * sin0 + hw * py;

    const cp1x = cx + (ir + (or - ir) * 0.45) * cos0 - hw * 0.9 * px;
    const cp1y = cy + (ir + (or - ir) * 0.45) * sin0 - hw * 0.9 * py;
    const cp2x = cx + or * 0.87 * cos0 - hw * 0.3 * px;
    const cp2y = cy + or * 0.87 * sin0 - hw * 0.3 * py;
    const cp3x = cx + or * 0.87 * cos0 + hw * 0.3 * px;
    const cp3y = cy + or * 0.87 * sin0 + hw * 0.3 * py;
    const cp4x = cx + (ir + (or - ir) * 0.45) * cos0 + hw * 0.9 * px;
    const cp4y = cy + (ir + (or - ir) * 0.45) * sin0 + hw * 0.9 * py;

    const arcStartAngle = Math.atan2(yEnd - cy, xEnd - cx);
    const arcEndAngle   = Math.atan2(y0 - cy, x0 - cx);

    let dAngle = arcEndAngle - arcStartAngle;
    while (dAngle > Math.PI)  dAngle -= 2 * Math.PI;
    while (dAngle < -Math.PI) dAngle += 2 * Math.PI;
    const sweep = dAngle > 0 ? 0 : 1;

    const ax2 = cx + ir * Math.cos(arcEndAngle);
    const ay2 = cy + ir * Math.sin(arcEndAngle);

    const d = [
      `M ${x0.toFixed(2)} ${y0.toFixed(2)}`,
      `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${tipX.toFixed(2)} ${tipY.toFixed(2)}`,
      `C ${cp3x.toFixed(2)} ${cp3y.toFixed(2)}, ${cp4x.toFixed(2)} ${cp4y.toFixed(2)}, ${xEnd.toFixed(2)} ${yEnd.toFixed(2)}`,
      `A ${ir} ${ir} 0 ${Math.abs(dAngle) > Math.PI ? 1 : 0} ${sweep} ${ax2.toFixed(2)} ${ay2.toFixed(2)}`,
      "Z",
    ].join(" ");

    return <path key={i} d={d} fill={dim.color} />;
  });

  return (
    <svg width="40" height="40" viewBox="0 0 40 40" style={{ display: "block" }}>
      {petals}
      <circle cx={cx} cy={cy} r={5} fill="white" />
    </svg>
  );
}

/* ─── Canvas drawing — overlay wheel ─────────────────────────────────── */

const CX = 230;
const CY = 230;
const INNER_R = 65;
const PETAL_LENGTH = 195;
const PETAL_HALF_WIDTH = 80;

function drawPetal(
  ctx: CanvasRenderingContext2D,
  direction: number,
  color: string,
  isHovered: boolean,
) {
  const extra = isHovered ? 10 : 0;
  const len = PETAL_LENGTH + extra;
  const hw  = PETAL_HALF_WIDTH + extra * 0.3;

  const tipX = CX + (len + 24) * Math.cos(direction);
  const tipY = CY + (len + 24) * Math.sin(direction);

  const perpCW  = direction + Math.PI / 2;
  const perpCCW = direction - Math.PI / 2;

  const base1X = CX + hw * Math.cos(perpCW);
  const base1Y = CY + hw * Math.sin(perpCW);
  const base2X = CX + hw * Math.cos(perpCCW);
  const base2Y = CY + hw * Math.sin(perpCCW);

  const bulge = 0.55;
  const cp1X = CX + len * bulge * Math.cos(direction) + hw * 1.2 * Math.cos(perpCW);
  const cp1Y = CY + len * bulge * Math.sin(direction) + hw * 1.2 * Math.sin(perpCW);
  const cp2X = CX + len * bulge * Math.cos(direction) + hw * 1.2 * Math.cos(perpCCW);
  const cp2Y = CY + len * bulge * Math.sin(direction) + hw * 1.2 * Math.sin(perpCCW);

  const tipCP1X = tipX + Math.cos(perpCW)  * 18;
  const tipCP1Y = tipY + Math.sin(perpCW)  * 18;
  const tipCP2X = tipX + Math.cos(perpCCW) * 18;
  const tipCP2Y = tipY + Math.sin(perpCCW) * 18;

  ctx.beginPath();
  ctx.moveTo(base1X, base1Y);
  ctx.bezierCurveTo(cp1X, cp1Y, tipCP1X, tipCP1Y, tipX, tipY);
  ctx.bezierCurveTo(tipCP2X, tipCP2Y, cp2X, cp2Y, base2X, base2Y);
  ctx.arc(CX, CY, INNER_R, perpCCW, perpCW);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  if (isHovered) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();
  }
}

function drawLabels(ctx: CanvasRenderingContext2D, rotation: number) {
  for (let i = 0; i < 8; i++) {
    const direction = rotation + (i / 8) * Math.PI * 2;
    const labelDist = PETAL_LENGTH * 0.60;
    const lx = CX + labelDist * Math.cos(direction);
    const ly = CY + labelDist * Math.sin(direction);

    ctx.save();
    ctx.translate(lx, ly);

    let textAngle = direction;
    if (Math.cos(direction) < -0.05) textAngle += Math.PI;
    ctx.rotate(textAngle);

    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur  = 5;
    ctx.fillStyle   = "#ffffff";
    ctx.font        = "700 11.5px system-ui, sans-serif";
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";

    const words = DIMENSIONS[i].name.toUpperCase().split(" ");
    if (words.length === 1) {
      ctx.fillText(words[0], 0, 0);
    } else {
      ctx.fillText(words[0], 0, -7);
      ctx.fillText(words[1], 0,  7);
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

function drawCenter(ctx: CanvasRenderingContext2D, speed: number) {
  // White circle
  ctx.beginPath();
  ctx.arc(CX, CY, 66, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Subtle inner ring
  ctx.beginPath();
  ctx.arc(CX, CY, 60, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(192,57,43,0.2)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // "DIMENSIONS" text — fades when spinning fast
  const mOpacity = Math.max(0.5, 1 - Math.abs(speed) * 10);
  ctx.globalAlpha = mOpacity;
  ctx.fillStyle   = "#c0392b";
  ctx.font        = "800 11px system-ui, sans-serif";
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor  = "transparent";
  ctx.shadowBlur   = 0;
  ctx.fillText("DIMENSIONS", CX, CY - 14);

  // M chevron mark
  ctx.beginPath();
  ctx.moveTo(CX - 16, CY + 20);
  ctx.lineTo(CX - 16, CY + 4);
  ctx.lineTo(CX,      CY + 16);
  ctx.lineTo(CX + 16, CY + 4);
  ctx.lineTo(CX + 16, CY + 20);
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth   = 3.5;
  ctx.lineJoin    = "round";
  ctx.lineCap     = "round";
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function renderWheel(
  ctx: CanvasRenderingContext2D,
  rotation: number,
  hoveredPetal: number,
  speed: number,
) {
  ctx.clearRect(0, 0, 460, 460);

  // Back-to-front layering
  for (let i = 7; i >= 0; i--) {
    const direction = rotation + (i / 8) * Math.PI * 2;
    drawPetal(ctx, direction, DIMENSIONS[i].color, hoveredPetal === i);
  }

  drawLabels(ctx, rotation);
  drawCenter(ctx, speed);
}

/* ─── Hit test ────────────────────────────────────────────────────────── */
function hitTestPetal(
  mx: number, my: number,
  rotation: number,
): number {
  const dx = mx - CX;
  const dy = my - CY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < INNER_R || dist > 230) return -1;

  const clickAngle = Math.atan2(dy, dx);

  for (let i = 0; i < 8; i++) {
    const petalCenter = rotation + (i / 8) * Math.PI * 2;

    let diff = clickAngle - petalCenter;
    while (diff >  Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const angularTolerance = (Math.PI / 8) * 1.2;
    const along = dx * Math.cos(petalCenter) + dy * Math.sin(petalCenter);
    const perp  = Math.abs(-dx * Math.sin(petalCenter) + dy * Math.cos(petalCenter));
    const widthAtDist = PETAL_HALF_WIDTH * (1 - (along / 220) * 0.7);

    if (along > INNER_R && perp < widthAtDist && Math.abs(diff) < angularTolerance) {
      return i;
    }
  }
  return -1;
}

/* ─── Overlay canvas component ────────────────────────────────────────── */
interface OverlayWheelProps {
  size: number;
  onNavigate: (route: string) => void;
}

function OverlayWheel({ size, onNavigate }: OverlayWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const state = useRef({
    rotation:     -Math.PI / 2,
    velocity:     0,
    hoveredPetal: -1,
    isDragging:   false,
    dragMoved:    false,
    lastAngle:    0,
    lastTime:     0,
    rafId:        0,
    introRunning: true,
    idleTime:     0,
  });

  const getAngle = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 460 / rect.width;
    const scaleY = 460 / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top)  * scaleY;
    return Math.atan2(y - CY, x - CX);
  }, []);

  const getCanvasPos = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: CX, y: CY };
    const rect = canvas.getBoundingClientRect();
    const scaleX = 460 / rect.width;
    const scaleY = 460 / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top)  * scaleY,
    };
  }, []);

  // Main animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = state.current;

    // Intro spin: 1.5 rotations over 2s (120 frames at 60fps)
    const introFrames = 120;
    let frame = 0;
    const startRotation = -Math.PI / 2;
    const targetDelta   = 1.5 * 2 * Math.PI;

    const loop = () => {
      if (s.introRunning) {
        frame++;
        const t    = frame / introFrames;
        const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out
        s.rotation = startRotation + targetDelta * ease;
        s.velocity = targetDelta / introFrames * (1 - t); // approximate speed for fade
        if (frame >= introFrames) {
          s.introRunning = false;
          s.velocity     = 0;
        }
      } else {
        if (!s.isDragging) {
          if (Math.abs(s.velocity) > 0.0002) {
            s.rotation += s.velocity;
            s.velocity *= 0.985;
            s.idleTime  = 0;
          } else {
            s.velocity  = 0;
            s.idleTime++;
            // Idle wobble after 60 frames of stillness
            s.rotation += Math.sin(s.idleTime * 0.6 * (1 / 60)) * 0.003;
          }
        }
      }

      renderWheel(ctx, s.rotation, s.hoveredPetal, s.velocity);
      s.rafId = requestAnimationFrame(loop);
    };

    s.rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(s.rafId);
  }, []);

  // Mouse & touch interaction
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const s = state.current;
    const ctx = canvas.getContext("2d");

    const onMouseDown = (e: MouseEvent) => {
      s.isDragging = true;
      s.dragMoved  = false;
      s.lastAngle  = getAngle(e.clientX, e.clientY);
      s.lastTime   = performance.now();
      s.velocity   = 0;
    };

    const onMouseMove = (e: MouseEvent) => {
      const { x, y } = getCanvasPos(e.clientX, e.clientY);
      s.hoveredPetal = s.introRunning ? -1 : hitTestPetal(x, y, s.rotation);
      canvas.style.cursor = s.hoveredPetal >= 0 ? "pointer" : "default";

      if (!s.isDragging) return;
      s.dragMoved = true;
      const newAngle = getAngle(e.clientX, e.clientY);
      const delta    = newAngle - s.lastAngle;
      const dt       = Math.max(1, performance.now() - s.lastTime);
      s.velocity  = delta / dt * 16;
      s.rotation += delta;
      s.lastAngle = newAngle;
      s.lastTime  = performance.now();
    };

    const onMouseUp = (e: MouseEvent) => {
      if (!s.dragMoved && !s.introRunning) {
        const { x, y } = getCanvasPos(e.clientX, e.clientY);
        // Double-click center: snap to upright
        const dxC = x - CX;
        const dyC = y - CY;
        if (Math.sqrt(dxC * dxC + dyC * dyC) < INNER_R) {
          // handled by dblclick
        } else {
          const idx = hitTestPetal(x, y, s.rotation);
          if (idx >= 0 && Math.abs(s.velocity) < 0.015) {
            // flash highlight
            s.hoveredPetal = idx;
            setTimeout(() => { s.hoveredPetal = -1; }, 200);
            const route = PETAL_ROUTES[DIMENSIONS[idx].name];
            if (route) onNavigate(route);
          }
        }
      }
      // Haptic feedback on fast flick
      if (Math.abs(s.velocity) > 0.05 && navigator.vibrate) {
        navigator.vibrate(8);
      }
      s.isDragging = false;
    };

    const onMouseLeave = () => {
      s.hoveredPetal = -1;
      s.isDragging   = false;
    };

    const onDblClick = (e: MouseEvent) => {
      const { x, y } = getCanvasPos(e.clientX, e.clientY);
      const dxC = x - CX;
      const dyC = y - CY;
      if (Math.sqrt(dxC * dxC + dyC * dyC) < INNER_R + 10) {
        // Snap rotation to nearest clean multiple of (PI*2/8) = PI/4
        s.velocity = 0;
        s.rotation = -Math.PI / 2;
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      s.isDragging = true;
      s.dragMoved  = false;
      s.lastAngle  = getAngle(t.clientX, t.clientY);
      s.lastTime   = performance.now();
      s.velocity   = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const t     = e.touches[0];
      s.dragMoved = true;
      const newAngle = getAngle(t.clientX, t.clientY);
      const delta    = newAngle - s.lastAngle;
      const dt       = Math.max(1, performance.now() - s.lastTime);
      s.velocity  = delta / dt * 16;
      s.rotation += delta;
      s.lastAngle = newAngle;
      s.lastTime  = performance.now();
    };

    const onTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      if (!s.dragMoved && !s.introRunning && e.changedTouches[0]) {
        const t     = e.changedTouches[0];
        const { x, y } = getCanvasPos(t.clientX, t.clientY);
        const idx = hitTestPetal(x, y, s.rotation);
        if (idx >= 0 && Math.abs(s.velocity) < 0.015) {
          const route = PETAL_ROUTES[DIMENSIONS[idx].name];
          if (route) onNavigate(route);
        }
      }
      if (Math.abs(s.velocity) > 0.05 && navigator.vibrate) {
        navigator.vibrate(8);
      }
      s.isDragging = false;
    };

    canvas.addEventListener("mousedown",  onMouseDown);
    canvas.addEventListener("mousemove",  onMouseMove);
    canvas.addEventListener("mouseup",    onMouseUp);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("dblclick",   onDblClick);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove",  onTouchMove,  { passive: false });
    canvas.addEventListener("touchend",   onTouchEnd,   { passive: false });

    return () => {
      canvas.removeEventListener("mousedown",  onMouseDown);
      canvas.removeEventListener("mousemove",  onMouseMove);
      canvas.removeEventListener("mouseup",    onMouseUp);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("dblclick",   onDblClick);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove",  onTouchMove);
      canvas.removeEventListener("touchend",   onTouchEnd);
    };
  }, [getAngle, getCanvasPos, onNavigate]);

  // Scale canvas to fit smaller screens while keeping 460×460 drawing coords
  const displaySize = size;

  return (
    <canvas
      ref={canvasRef}
      width={460}
      height={460}
      style={{
        display: "block",
        width:   displaySize,
        height:  displaySize,
        maxWidth:  "calc(100vw - 32px)",
        maxHeight: "calc(100vw - 32px)",
      }}
    />
  );
}

/* ─── Main WheelWidget ───────────────────────────────────────────────── */
export function WheelWidget() {
  const [open,           setOpen]           = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [wheelScale,     setWheelScale]     = useState(0.3);
  const [hintVisible,    setHintVisible]    = useState(false);
  const [, navigate]                        = useLocation();

  const wheelSize = typeof window !== "undefined"
    ? Math.min(460, window.innerWidth - 32)
    : 460;

  const openWidget = () => {
    setOpen(true);
    requestAnimationFrame(() => {
      setOverlayVisible(true);
      setWheelScale(0.3);
      requestAnimationFrame(() => setWheelScale(1.0));
    });
    setTimeout(() => setHintVisible(true), 2200);
  };

  const closeWidget = useCallback(() => {
    setOverlayVisible(false);
    setHintVisible(false);
    setTimeout(() => setOpen(false), 200);
  }, []);

  const handleNavigate = useCallback((route: string) => {
    closeWidget();
    setTimeout(() => navigate(route), 220);
  }, [closeWidget, navigate]);

  // Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") closeWidget(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, closeWidget]);

  // Lock scroll
  useEffect(() => {
    if (open) { document.body.style.overflow = "hidden"; }
    else      { document.body.style.overflow = "";       }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      {/* ── Floating Button (unchanged) ─── */}
      <button
        onClick={openWidget}
        aria-label="Open wellness wheel"
        style={{
          position:      "fixed",
          bottom:        88,
          right:         20,
          zIndex:        9999,
          width:         56,
          height:        56,
          borderRadius:  "50%",
          background:    "#fff",
          border:        "2.5px solid #c0392b",
          boxShadow:     "0 4px 16px rgba(0,0,0,0.15)",
          display:       "flex",
          alignItems:    "center",
          justifyContent:"center",
          cursor:        "pointer",
          padding:       0,
          animation:     "wheelPulse 2.5s ease-in-out infinite",
          transition:    "box-shadow 0.2s, transform 0.2s",
        }}
        onMouseEnter={e => {
          e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.25)";
          e.currentTarget.style.transform = "scale(1.05)";
        }}
        onMouseLeave={e => {
          e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.15)";
          e.currentTarget.style.transform = "scale(1)";
        }}
      >
        <MiniPinwheel />
      </button>

      <style>{`
        @keyframes wheelPulse {
          0%, 100% { transform: scale(1.0); }
          50%       { transform: scale(1.06); }
        }
      `}</style>

      {/* ── Full-screen overlay ─── */}
      {open && (
        <div
          onClick={closeWidget}
          style={{
            position:       "fixed",
            inset:          0,
            zIndex:         10000,
            background:     "rgba(0,0,0,0.82)",
            display:        "flex",
            alignItems:     "center",
            justifyContent: "center",
            flexDirection:  "column",
            opacity:        overlayVisible ? 1 : 0,
            transition:     "opacity 0.2s ease",
          }}
        >
          {/* Close button */}
          <button
            onClick={e => { e.stopPropagation(); closeWidget(); }}
            style={{
              position:   "absolute",
              top:        20,
              right:      24,
              color:      "#fff",
              background: "none",
              border:     "none",
              fontSize:   28,
              cursor:     "pointer",
              lineHeight: 1,
              zIndex:     1,
            }}
          >
            ×
          </button>

          {/* Wheel + hint */}
          <div
            onClick={e => e.stopPropagation()}
            style={{
              transform:  `scale(${wheelScale})`,
              transition: "transform 0.35s cubic-bezier(0.34,1.56,0.64,1)",
              display:        "flex",
              flexDirection:  "column",
              alignItems:     "center",
              gap:            20,
            }}
          >
            <OverlayWheel size={wheelSize} onNavigate={handleNavigate} />

            <p
              style={{
                color:      "#fff",
                opacity:    hintVisible ? 0.55 : 0,
                fontSize:   13,
                transition: "opacity 0.6s ease",
                textAlign:  "center",
                margin:     0,
              }}
            >
              Drag to spin · Tap a petal to explore
            </p>
          </div>
        </div>
      )}
    </>
  );
}

export default WheelWidget;
