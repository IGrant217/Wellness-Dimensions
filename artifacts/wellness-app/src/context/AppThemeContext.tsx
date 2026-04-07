import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { THEMES, AppTheme } from "../lib/themes";

const THEME_KEY = "app_theme";

interface AppThemeContextValue {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  themes: AppTheme[];
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) {
      try {
        return JSON.parse(saved) as AppTheme;
      } catch {}
    }
    return THEMES[0];
  });

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    localStorage.setItem(THEME_KEY, JSON.stringify(newTheme));
    applyThemeToDOM(newTheme);
  };

  useEffect(() => {
    applyThemeToDOM(theme);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AppThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(AppThemeContext);
  if (!ctx) throw new Error("useAppTheme must be inside AppThemeProvider");
  return ctx;
}

// Convert hex color to Tailwind-compatible "H S% L%" string
function hexToHSL(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function applyThemeToDOM(theme: AppTheme) {
  const root = document.documentElement;

  // Custom --app-* vars (for inline style usage)
  root.style.setProperty("--app-bg", theme.background);
  root.style.setProperty("--app-surface", theme.surface);
  root.style.setProperty("--app-card", theme.card);
  root.style.setProperty("--app-accent", theme.accent);
  root.style.setProperty("--app-accent-hover", theme.accentHover);
  root.style.setProperty("--app-text", theme.textPrimary);
  root.style.setProperty("--app-text2", theme.textSecondary);
  root.style.setProperty("--app-text3", theme.textMuted);
  root.style.setProperty("--app-border", theme.border);
  root.style.setProperty("--app-border-strong", theme.borderStrong);
  root.style.setProperty("--app-tag-bg", theme.tagBg);
  root.style.setProperty("--app-tag-text", theme.tagText);
  root.style.setProperty("--app-sidebar", theme.sidebar);
  root.style.setProperty("--app-sidebar-text", theme.sidebarText);
  root.style.setProperty("--app-sidebar-active", theme.sidebarActive);
  root.style.setProperty("--app-nav", theme.navBg);
  root.style.setProperty("--app-input", theme.inputBg);
  root.style.setProperty("--app-btn", theme.buttonBg);
  root.style.setProperty("--app-btn-text", theme.buttonText);

  // Also update Tailwind's HSL vars so bg-background, bg-card, text-foreground,
  // bg-primary, bg-sidebar etc. all update automatically without touching any components
  root.style.setProperty("--background", hexToHSL(theme.background));
  root.style.setProperty("--foreground", hexToHSL(theme.textPrimary));
  root.style.setProperty("--card", hexToHSL(theme.card));
  root.style.setProperty("--card-foreground", hexToHSL(theme.textPrimary));
  root.style.setProperty("--popover", hexToHSL(theme.card));
  root.style.setProperty("--popover-foreground", hexToHSL(theme.textPrimary));
  root.style.setProperty("--primary", hexToHSL(theme.accent));
  root.style.setProperty("--primary-foreground", hexToHSL(theme.buttonText));
  root.style.setProperty("--secondary", hexToHSL(theme.surface));
  root.style.setProperty("--secondary-foreground", hexToHSL(theme.textPrimary));
  root.style.setProperty("--muted", hexToHSL(theme.surface));
  root.style.setProperty("--muted-foreground", hexToHSL(theme.textMuted));
  root.style.setProperty("--accent", hexToHSL(theme.sidebarActive));
  root.style.setProperty("--accent-foreground", hexToHSL(theme.accent));
  root.style.setProperty("--border", hexToHSL(theme.border));
  root.style.setProperty("--input", hexToHSL(theme.inputBg));
  root.style.setProperty("--ring", hexToHSL(theme.accent));
  root.style.setProperty("--sidebar", hexToHSL(theme.sidebar));
  root.style.setProperty("--sidebar-foreground", hexToHSL(theme.sidebarText));
  root.style.setProperty("--sidebar-border", hexToHSL(theme.border));
  root.style.setProperty("--sidebar-primary", hexToHSL(theme.accent));
  root.style.setProperty("--sidebar-primary-foreground", hexToHSL(theme.buttonText));
  root.style.setProperty("--sidebar-accent", hexToHSL(theme.sidebarActive));
  root.style.setProperty("--sidebar-accent-foreground", hexToHSL(theme.accent));
  root.style.setProperty("--sidebar-ring", hexToHSL(theme.accent));
}

export function showThemeToast(message: string) {
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--app-text);
    color: var(--app-bg);
    padding: 10px 22px;
    border-radius: 24px;
    font-size: 13px;
    font-weight: 500;
    z-index: 99999;
    opacity: 0;
    transition: opacity 0.3s ease;
    white-space: nowrap;
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = "1"; });
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => { if (document.body.contains(toast)) document.body.removeChild(toast); }, 300);
  }, 2500);
}
