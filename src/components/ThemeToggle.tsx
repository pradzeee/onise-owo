"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? theme === "dark" : true;
  const targetLabel = isDark ? "Light" : "Dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to Alabaster Light" : "Switch to Obsidian Dark"}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] shadow-xs transition hover:border-[var(--accent)]/50 hover:bg-[var(--surface-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] sm:w-auto sm:px-3"
    >
      {isDark ? (
        <Sun
          className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
          aria-hidden="true"
        />
      ) : (
        <Moon
          className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
          aria-hidden="true"
        />
      )}
      <span className="font-mono-tech hidden text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)] md:inline">
        {targetLabel}
      </span>
    </button>
  );
}
