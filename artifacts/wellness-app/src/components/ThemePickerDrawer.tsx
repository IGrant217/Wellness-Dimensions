import { useState } from "react";
import { AppTheme } from "@/lib/themes";
import { useAppTheme } from "@/context/AppThemeContext";
import { showThemeToast } from "@/context/AppThemeContext";
import { X } from "lucide-react";

interface ThemePickerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onApply?: (theme: AppTheme) => void;
}

export default function ThemePickerDrawer({ isOpen, onClose, onApply }: ThemePickerDrawerProps) {
  const { theme: currentTheme, themes, setTheme } = useAppTheme();
  const [selected, setSelected] = useState<AppTheme>(currentTheme);

  const handleApply = () => {
    setTheme(selected);
    showThemeToast(`✓ ${selected.name} theme applied`);
    onApply?.(selected);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 1000,
          animation: "fadeIn 0.2s ease",
        }}
      />

      {/* Drawer */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: "60vh",
          background: "var(--app-card)",
          borderRadius: "20px 20px 0 0",
          zIndex: 1001,
          display: "flex",
          flexDirection: "column",
          animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)",
          boxShadow: "0 -8px 40px rgba(0,0,0,0.25)",
        }}
      >
        {/* Handle bar */}
        <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 4px" }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: "var(--app-border-strong)", opacity: 0.5 }} />
        </div>

        {/* Header */}
        <div style={{ padding: "8px 20px 12px", display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 16, fontWeight: 700, color: "var(--app-text)", margin: 0 }}>Choose App Theme</p>
            <p style={{ fontSize: 12, color: "var(--app-text3)", margin: "2px 0 0" }}>Changes apply to the entire app</p>
          </div>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Grid — scrollable */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 16px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, paddingBottom: 16 }}>
            {themes.map(t => {
              const isActive = currentTheme.id === t.id;
              const isSelected = selected.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelected(t)}
                  style={{
                    position: "relative",
                    height: 88,
                    borderRadius: 14,
                    background: t.background,
                    border: `2px solid ${isSelected ? t.accent : "transparent"}`,
                    cursor: "pointer",
                    overflow: "hidden",
                    transition: "transform 0.15s ease, border-color 0.15s ease",
                    transform: isSelected ? "scale(1.02)" : "scale(1)",
                    padding: 0,
                    textAlign: "left",
                  }}
                >
                  {/* Theme name row */}
                  <div style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    padding: "10px 10px 0",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}>
                    <span style={{ fontSize: 18, lineHeight: 1 }}>{t.icon}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: t.textPrimary }}>{t.name}</span>
                  </div>

                  {/* Accent strip at bottom */}
                  <div style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: 8,
                    background: t.accent,
                  }} />

                  {/* Active checkmark */}
                  {isActive && (
                    <div style={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: t.accent,
                      color: "#fff",
                      fontSize: 12,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                    }}>
                      ✓
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Apply button */}
        <div style={{ padding: "12px 16px 24px" }}>
          <button
            onClick={handleApply}
            style={{
              width: "100%",
              background: "var(--app-btn)",
              color: "var(--app-btn-text)",
              border: "none",
              borderRadius: 12,
              padding: "14px 0",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              transition: "opacity 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.88")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            Apply Theme
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }
      `}</style>
    </>
  );
}
