import { useState, useEffect, useCallback } from "react";
import { WellnessWheel, DIMENSIONS } from "./WellnessWheel";

/* ─── Mini static SVG pinwheel for the FAB ───────────────────────────── */
function MiniPinwheel() {
  const cx = 20;
  const cy = 20;
  const innerR = 5;
  const outerR = 16;

  const petals = DIMENSIONS.map((dim, i) => {
    const angle = (i / DIMENSIONS.length) * 2 * Math.PI - Math.PI / 2;
    const nextAngle = ((i + 1) / DIMENSIONS.length) * 2 * Math.PI - Math.PI / 2;

    // Simple teardrop path using SVG bezier
    const cos0 = Math.cos(angle);
    const sin0 = Math.sin(angle);
    const hw = 5;
    const or = outerR;
    const ir = innerR;

    // Perpendicular direction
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
    const arcEndAngle = Math.atan2(y0 - cy, x0 - cx);

    // SVG arc from end back to start (counterclockwise)
    const ax1 = cx + ir * Math.cos(arcStartAngle);
    const ay1 = cy + ir * Math.sin(arcStartAngle);
    const ax2 = cx + ir * Math.cos(arcEndAngle);
    const ay2 = cy + ir * Math.sin(arcEndAngle);

    // Determine large arc flag
    let dAngle = arcEndAngle - arcStartAngle;
    while (dAngle > Math.PI) dAngle -= 2 * Math.PI;
    while (dAngle < -Math.PI) dAngle += 2 * Math.PI;
    const sweep = dAngle > 0 ? 0 : 1;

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

/* ─── Main WheelWidget ───────────────────────────────────────────────── */
export function WheelWidget() {
  const [open, setOpen] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [wheelScale, setWheelScale] = useState(0.3);
  const [hintVisible, setHintVisible] = useState(false);

  // Compute wheel size (fits screen on mobile)
  const wheelSize = typeof window !== "undefined"
    ? Math.min(460, window.innerWidth - 32)
    : 460;

  const openWidget = () => {
    setOpen(true);
    requestAnimationFrame(() => {
      setOverlayVisible(true);
      setWheelScale(0.3);
      requestAnimationFrame(() => {
        setWheelScale(1.0);
      });
    });
    // Show hint after intro animation (2s)
    setTimeout(() => setHintVisible(true), 2000);
  };

  const closeWidget = useCallback(() => {
    setOverlayVisible(false);
    setHintVisible(false);
    setTimeout(() => setOpen(false), 200);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") closeWidget(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, closeWidget]);

  // Prevent body scroll when overlay is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={openWidget}
        aria-label="Open wellness wheel"
        style={{
          position: "fixed",
          bottom: 88,
          right: 20,
          zIndex: 9999,
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "#fff",
          border: "2.5px solid #c0392b",
          boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          padding: 0,
          animation: "wheelPulse 2.5s ease-in-out infinite",
          transition: "box-shadow 0.2s, transform 0.2s",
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

      {/* Full-screen overlay */}
      {open && (
        <div
          onClick={closeWidget}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(0,0,0,0.82)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            opacity: overlayVisible ? 1 : 0,
            transition: "opacity 0.2s ease",
          }}
        >
          {/* Close button */}
          <button
            onClick={e => { e.stopPropagation(); closeWidget(); }}
            style={{
              position: "absolute",
              top: 20,
              right: 24,
              color: "#fff",
              background: "none",
              border: "none",
              fontSize: 28,
              cursor: "pointer",
              lineHeight: 1,
              zIndex: 1,
            }}
          >
            ×
          </button>

          {/* Wheel container */}
          <div
            onClick={e => e.stopPropagation()}
            style={{
              transform: `scale(${wheelScale})`,
              transition: "transform 0.35s cubic-bezier(0.34,1.56,0.64,1)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
            }}
          >
            <WellnessWheel
              size={wheelSize}
              interactive={true}
              autoRotate={false}
              onPetalClick={(name) => {
                console.log("Clicked:", name);
              }}
            />

            <p
              style={{
                color: "#fff",
                opacity: hintVisible ? 0.6 : 0,
                fontSize: 13,
                transition: "opacity 0.6s ease",
                textAlign: "center",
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
