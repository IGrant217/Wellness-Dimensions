import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { DIMENSIONS } from "./WellnessWheel";

/* ─── Page navigation wheel config ──────────────────────────────────── */
const WHEEL_PAGES = [
  { name: "Journal",   color: "#8B0000", route: "/journal"   },
  { name: "Academic",  color: "#C0392B", route: "/academic"  },
  { name: "Community", color: "#D4820A", route: "/community" },
  { name: "Rewards",   color: "#27825A", route: "/rewards"   },
  { name: "Room",      color: "#1A7A6E", route: "/room"      },
  { name: "Events",    color: "#2C3E80", route: "/events"    },
  { name: "Insights",  color: "#6B3080", route: "/insights"  },
  { name: "Profile",   color: "#8E1A72", route: "/profile"   },
];

const CX = 230;
const CY = 230;
const INNER_R = 62;
const PETAL_LEN = 195;
const PETAL_HW = 82;

/* ─── Drawing helpers ────────────────────────────────────────────────── */

function drawPetal(
  ctx: CanvasRenderingContext2D,
  direction: number,
  color: string,
  hovered: boolean,
) {
  const ex  = hovered ? 10 : 0;
  const len = PETAL_LEN + ex;
  const hw  = PETAL_HW + ex * 0.3;

  const tipX = CX + (len + 22) * Math.cos(direction);
  const tipY = CY + (len + 22) * Math.sin(direction);
  const cw   = direction + Math.PI / 2;
  const ccw  = direction - Math.PI / 2;

  const b1x = CX + hw * Math.cos(cw);
  const b1y = CY + hw * Math.sin(cw);
  const b2x = CX + hw * Math.cos(ccw);
  const b2y = CY + hw * Math.sin(ccw);

  const mid  = len * 0.52;
  const cp1x = CX + mid * Math.cos(direction) + hw * 1.25 * Math.cos(cw);
  const cp1y = CY + mid * Math.sin(direction) + hw * 1.25 * Math.sin(cw);
  const cp2x = CX + mid * Math.cos(direction) + hw * 1.25 * Math.cos(ccw);
  const cp2y = CY + mid * Math.sin(direction) + hw * 1.25 * Math.sin(ccw);

  const pinch = 22;
  const t1x = tipX + Math.cos(cw)  * pinch;
  const t1y = tipY + Math.sin(cw)  * pinch;
  const t2x = tipX + Math.cos(ccw) * pinch;
  const t2y = tipY + Math.sin(ccw) * pinch;

  ctx.beginPath();
  ctx.moveTo(b1x, b1y);
  ctx.bezierCurveTo(cp1x, cp1y, t1x, t1y, tipX, tipY);
  ctx.bezierCurveTo(t2x, t2y, cp2x, cp2y, b2x, b2y);
  ctx.arc(CX, CY, INNER_R, ccw, cw);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  if (hovered) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();
  }
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  direction: number,
  name: string,
  wheelSize: number,
) {
  const dist = PETAL_LEN * 0.62;
  const lx = CX + dist * Math.cos(direction);
  const ly = CY + dist * Math.sin(direction);

  ctx.save();
  ctx.translate(lx, ly);

  let angle = direction % (Math.PI * 2);
  if (angle < 0) angle += Math.PI * 2;

  let rot = angle;
  if (angle > Math.PI / 2 && angle < Math.PI * 1.5) {
    rot = angle + Math.PI;
  }
  ctx.rotate(rot);

  ctx.shadowColor   = "rgba(0,0,0,0.65)";
  ctx.shadowBlur    = 5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle     = "#ffffff";

  const fontSize = Math.max(10, Math.round(12 * (wheelSize / 460)));
  ctx.font        = `700 ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";

  ctx.fillText(name.toUpperCase(), 0, 0);

  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawCenter(ctx: CanvasRenderingContext2D, speed: number) {
  ctx.beginPath();
  ctx.arc(CX, CY, 64, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth   = 3.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(CX, CY, 58, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(192,57,43,0.15)";
  ctx.lineWidth   = 1;
  ctx.stroke();

  const op = Math.max(0.5, 1 - speed * 8);
  ctx.globalAlpha = op;

  ctx.fillStyle    = "#c0392b";
  ctx.font         = "800 10px system-ui, sans-serif";
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor  = "transparent";
  ctx.shadowBlur   = 0;
  ctx.fillText("DIMENSIONS", CX, CY - 13);

  ctx.beginPath();
  ctx.moveTo(CX - 14, CY + 18);
  ctx.lineTo(CX - 14, CY + 4);
  ctx.lineTo(CX,      CY + 14);
  ctx.lineTo(CX + 14, CY + 4);
  ctx.lineTo(CX + 14, CY + 18);
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth   = 3;
  ctx.lineJoin    = "round";
  ctx.lineCap     = "round";
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function drawWheel(
  ctx: CanvasRenderingContext2D,
  rotation: number,
  hoveredPetal: number,
  speed: number,
) {
  ctx.clearRect(0, 0, 460, 460);

  for (let i = 7; i >= 0; i--) {
    const dir = rotation + (i / 8) * Math.PI * 2;
    drawPetal(ctx, dir, WHEEL_PAGES[i].color, hoveredPetal === i);
  }

  for (let i = 0; i < 8; i++) {
    const dir = rotation + (i / 8) * Math.PI * 2;
    drawLabel(ctx, dir, WHEEL_PAGES[i].name, 460);
  }

  drawCenter(ctx, speed);
}

/* ─── Hit test ────────────────────────────────────────────────────────── */

function hitTest(mx: number, my: number, rotation: number): number {
  const dx   = mx - CX;
  const dy   = my - CY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 64 || dist > 225) return -1;

  for (let i = 0; i < 8; i++) {
    const petalDir = rotation + (i / 8) * Math.PI * 2;
    const along    = dx * Math.cos(petalDir) + dy * Math.sin(petalDir);
    const perp     = Math.abs(-dx * Math.sin(petalDir) + dy * Math.cos(petalDir));
    const widthAtDist = PETAL_HW * (1 - (along / (PETAL_LEN + 22)) * 0.65);

    if (along > 62 && along < PETAL_LEN + 30 && perp < widthAtDist * 1.1) {
      return i;
    }
  }
  return -1;
}

/* ─── Mini static SVG pinwheel for the FAB (unchanged) ──────────────── */
function MiniPinwheel() {
  const cx = 20, cy = 20, innerR = 5, outerR = 16;

  const petals = DIMENSIONS.map((dim, i) => {
    const angle = (i / DIMENSIONS.length) * 2 * Math.PI - Math.PI / 2;
    const cos0 = Math.cos(angle), sin0 = Math.sin(angle);
    const hw = 5, or = outerR, ir = innerR;
    const px = -sin0, py = cos0;

    const x0   = cx + ir * cos0 - hw * px;
    const y0   = cy + ir * sin0 - hw * py;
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
    const ax2   = cx + ir * Math.cos(arcEndAngle);
    const ay2   = cy + ir * Math.sin(arcEndAngle);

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

/* ─── Initial physics state ──────────────────────────────────────────── */
const initialPhysics = {
  rotation:    -Math.PI / 2,
  velocity:    0,
  friction:    0.985,
  minVelocity: 0.0002,
  mass:        2.2,
  dragging:    false,
  dragMoved:   false,
  lastAngle:   0,
  lastTime:    0,
  dragHistory: [] as { delta: number; time: number }[],
};

/* ─── WheelWidget ────────────────────────────────────────────────────── */
export function WheelWidget() {
  const [isOpen,      setIsOpen]      = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const canvasRef       = useRef<HTMLCanvasElement>(null);
  const ctxRef          = useRef<CanvasRenderingContext2D | null>(null);
  const rafRef          = useRef<number>(0);
  const hoveredPetalRef = useRef<number>(-1);
  const physicsRef      = useRef({ ...initialPhysics });
  const [, navigate]    = useLocation();

  const closeOverlay = useCallback(() => {
    setIsOpen(false);
    cancelAnimationFrame(rafRef.current);
  }, []);

  function openOverlay() {
    physicsRef.current = { ...initialPhysics, velocity: 0.06 };
    hoveredPetalRef.current = -1;
    setIsOpen(true);
    setHintVisible(false);
    setTimeout(() => setHintVisible(true), 2000);
  }

  function handlePetalClick(index: number) {
    const page = WHEEL_PAGES[index];
    closeOverlay();
    setTimeout(() => navigate(page.route), 220);
  }

  // Canvas init + animation + events — all inside one effect keyed on isOpen
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // HiDPI canvas setup
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = 460 * dpr;
    canvas.height = 460 * dpr;
    canvas.style.width  = "460px";
    canvas.style.height = "460px";
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctxRef.current = ctx;

    // ── Helpers ──
    function getAngle(clientX: number, clientY: number): number {
      const rect = canvas!.getBoundingClientRect();
      const sx   = canvas!.width / rect.width;
      const sy   = canvas!.height / rect.height;
      return Math.atan2(
        (clientY - rect.top)  * sy - CY,
        (clientX - rect.left) * sx - CX,
      );
    }

    function getXY(e: MouseEvent): [number, number] {
      const rect = canvas!.getBoundingClientRect();
      const sx   = canvas!.width / rect.width;
      const sy   = canvas!.height / rect.height;
      return [
        (e.clientX - rect.left) * sx,
        (e.clientY - rect.top)  * sy,
      ];
    }

    function angleDiff(a: number, b: number): number {
      let d = a - b;
      while (d >  Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

    // ── Animation loop ──
    function loop() {
      const p = physicsRef.current;
      if (!p.dragging) {
        p.velocity *= p.friction;
        if (Math.abs(p.velocity) < p.minVelocity) p.velocity = 0;
        p.rotation += p.velocity;

        if (Math.abs(p.velocity) < 0.002) {
          p.rotation += Math.sin((Date.now() / 1000) * 0.6) * 0.003;
        }
      }
      drawWheel(ctxRef.current!, p.rotation, hoveredPetalRef.current, Math.abs(p.velocity));
      rafRef.current = requestAnimationFrame(loop);
    }
    rafRef.current = requestAnimationFrame(loop);

    // ── Mouse events ──
    const onMouseDown = (e: MouseEvent) => {
      const p     = physicsRef.current;
      p.dragging  = true;
      p.dragMoved = false;
      p.velocity  = 0;
      p.lastAngle = getAngle(e.clientX, e.clientY);
      p.lastTime  = performance.now();
      p.dragHistory = [];
      canvas.style.cursor = "grabbing";
    };

    const onMouseMove = (e: MouseEvent) => {
      const p        = physicsRef.current;
      const [mx, my] = getXY(e);

      if (!p.dragging) {
        hoveredPetalRef.current     = hitTest(mx, my, p.rotation);
        canvas.style.cursor = hoveredPetalRef.current >= 0 ? "pointer" : "grab";
        return;
      }

      const a  = getAngle(e.clientX, e.clientY);
      const da = angleDiff(a, p.lastAngle);
      if (Math.abs(da) > 0.002) p.dragMoved = true;
      const now = performance.now();
      p.dragHistory.push({ delta: da, time: now });
      if (p.dragHistory.length > 6) p.dragHistory.shift();
      p.rotation += da / p.mass;
      p.lastAngle = a;
      p.lastTime  = now;
    };

    const onMouseUp = (e: MouseEvent) => {
      const p        = physicsRef.current;
      const [mx, my] = getXY(e);

      if (!p.dragMoved) {
        const hit = hitTest(mx, my, p.rotation);
        if (hit >= 0) {
          handlePetalClick(hit);
          p.dragging = false;
          return;
        }
      }

      const recent = p.dragHistory.filter(h => performance.now() - h.time < 80);
      if (recent.length > 0) {
        const total = recent.reduce((s, h) => s + h.delta, 0);
        const time  = recent.reduce((s) => s + 16, 0);
        p.velocity = Math.max(-0.22, Math.min(0.22, (total / time) * 16 / p.mass));
      }

      p.dragging = false;
      canvas.style.cursor = "grab";
    };

    const onMouseLeave = () => {
      physicsRef.current.dragging = false;
      canvas.style.cursor = "grab";
    };

    // ── Touch events ──
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const p     = physicsRef.current;
      p.dragging  = true;
      p.dragMoved = false;
      p.velocity  = 0;
      p.lastAngle = getAngle(e.touches[0].clientX, e.touches[0].clientY);
      p.lastTime  = performance.now();
      p.dragHistory = [];
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const p  = physicsRef.current;
      const a  = getAngle(e.touches[0].clientX, e.touches[0].clientY);
      const da = angleDiff(a, p.lastAngle);
      if (Math.abs(da) > 0.002) p.dragMoved = true;
      const now = performance.now();
      p.dragHistory.push({ delta: da, time: now });
      if (p.dragHistory.length > 6) p.dragHistory.shift();
      p.rotation += da / p.mass;
      p.lastAngle = a;
    };

    const onTouchEnd = (e: TouchEvent) => {
      const p = physicsRef.current;
      if (!p.dragMoved && e.changedTouches.length > 0) {
        const t    = e.changedTouches[0];
        const rect = canvas!.getBoundingClientRect();
        const mx   = (t.clientX - rect.left) * (canvas!.width / rect.width);
        const my   = (t.clientY - rect.top)  * (canvas!.height / rect.height);
        const hit  = hitTest(mx, my, p.rotation);
        if (hit >= 0) {
          handlePetalClick(hit);
          p.dragging = false;
          return;
        }
      }
      const recent = p.dragHistory.filter(h => performance.now() - h.time < 80);
      if (recent.length > 0) {
        const total = recent.reduce((s, h) => s + h.delta, 0);
        p.velocity = Math.max(-0.22, Math.min(0.22, (total / 80) * 16 / p.mass));
      }
      p.dragging = false;
      if (navigator.vibrate) navigator.vibrate(8);
    };

    canvas.addEventListener("mousedown",  onMouseDown);
    canvas.addEventListener("mousemove",  onMouseMove);
    canvas.addEventListener("mouseup",    onMouseUp);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove",  onTouchMove,  { passive: false });
    canvas.addEventListener("touchend",   onTouchEnd,   { passive: false });

    return () => {
      cancelAnimationFrame(rafRef.current);
      canvas.removeEventListener("mousedown",  onMouseDown);
      canvas.removeEventListener("mousemove",  onMouseMove);
      canvas.removeEventListener("mouseup",    onMouseUp);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove",  onTouchMove);
      canvas.removeEventListener("touchend",   onTouchEnd);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") closeOverlay(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, closeOverlay]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  return (
    <>
      {/* ── Floating button — DO NOT CHANGE ── */}
      <button
        onClick={openOverlay}
        aria-label="Open wellness wheel"
        style={{
          position:       "fixed",
          bottom:         88,
          right:          20,
          zIndex:         9999,
          width:          56,
          height:         56,
          borderRadius:   "50%",
          background:     "#fff",
          border:         "2.5px solid #c0392b",
          boxShadow:      "0 4px 16px rgba(0,0,0,0.15)",
          display:        "flex",
          alignItems:     "center",
          justifyContent: "center",
          cursor:         "pointer",
          padding:        0,
          animation:      "wheelPulse 2.5s ease-in-out infinite",
          transition:     "box-shadow 0.2s, transform 0.2s",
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

      {/* ── Overlay ── */}
      {isOpen && (
        <div
          onClick={closeOverlay}
          style={{
            position:       "fixed",
            inset:          0,
            zIndex:         10000,
            background:     "rgba(0,0,0,0.85)",
            display:        "flex",
            flexDirection:  "column",
            alignItems:     "center",
            justifyContent: "center",
          }}
        >
          {/* Close button */}
          <button
            onClick={e => { e.stopPropagation(); closeOverlay(); }}
            style={{
              position:   "absolute",
              top:        20,
              right:      20,
              color:      "#ffffff",
              fontSize:   28,
              background: "none",
              border:     "none",
              cursor:     "pointer",
              lineHeight: 1,
            }}
          >
            ×
          </button>

          {/* Canvas — stopPropagation so clicks inside don't close overlay */}
          <div onClick={e => e.stopPropagation()}>
            <canvas
              ref={canvasRef}
              style={{
                cursor:       "grab",
                borderRadius: "50%",
                maxWidth:     "calc(100vw - 32px)",
                maxHeight:    "calc(100vw - 32px)",
                display:      "block",
              }}
            />
          </div>

          {/* Hint text */}
          <div
            style={{
              color:      "rgba(255,255,255,0.55)",
              fontSize:   13,
              marginTop:  16,
              textAlign:  "center",
              opacity:    hintVisible ? 1 : 0,
              transition: "opacity 0.5s ease",
            }}
          >
            Drag to spin · Tap a petal to navigate
          </div>
        </div>
      )}
    </>
  );
}

export default WheelWidget;
