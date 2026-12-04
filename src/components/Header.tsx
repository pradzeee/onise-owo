"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { LogoutButton } from "./LogoutButton";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  isAuthenticated?: boolean;
  roleLabel?: string | null;
}

export function Header({ isAuthenticated = false, roleLabel }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: true },
    {
      href: "/find",
      label: "Find",
      icon: Search,
      show: roleLabel !== "artisan",
    },
    { href: "/jobs", label: "Jobs", icon: Briefcase, show: true },
  ].filter((item) => item.show);

  function isActiveRoute(href: string): boolean {
    if (!pathname) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <Link
          href={isAuthenticated ? "/dashboard" : "/"}
          className="flex min-w-0 shrink-0 items-center gap-2.5 transition hover:opacity-90"
          onClick={() => setMobileMenuOpen(false)}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand)]/25 bg-gradient-to-br from-[var(--brand)] to-[var(--brand-dark)] text-[var(--brand-fg)] shadow-xs">
            <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="font-serif-display truncate text-lg font-semibold leading-none tracking-tight text-[var(--ink)] sm:text-xl">
              {APP_NAME}
            </span>
            <span className="font-mono-tech mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
              NIGERIA • CRAFT
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2.5">
          {isAuthenticated ? (
            <>
              <div className="hidden items-center gap-1 sm:flex">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActiveRoute(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition ${
                        active
                          ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                          : "text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {roleLabel ? (
                <span className="font-mono-tech hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand)] md:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
                  {roleLabel}
                </span>
              ) : null}

              <Link
                href="/settings"
                aria-label="Account settings"
                title="Settings"
                className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border transition sm:inline-flex ${
                  isActiveRoute("/settings")
                    ? "border-[var(--brand)]/40 bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)]"
                }`}
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              <ThemeToggle />

              <LogoutButton />

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] transition hover:bg-[var(--surface-elevated)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] sm:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <ThemeToggle />
              <Link
                href="/login"
                className="inline-flex h-9 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--ink)] sm:px-3.5 sm:text-sm"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-[var(--brand)] px-3 text-xs font-semibold text-[var(--brand-fg)] shadow-xs transition hover:bg-[var(--brand-dark)] active:scale-[0.98] sm:px-4 sm:text-sm"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>
      </div>

      {isAuthenticated && mobileMenuOpen ? (
        <div className="border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur-xl sm:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1.5">
            {roleLabel ? (
              <div className="mb-1 flex items-center justify-between px-1">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  Signed in role
                </span>
                <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--brand)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
                  {roleLabel}
                </span>
              </div>
            ) : null}

            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActiveRoute(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                      : "text-[var(--ink)] hover:bg-[var(--surface-elevated)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <Link
              href="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActiveRoute("/settings")
                  ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                  : "text-[var(--ink)] hover:bg-[var(--surface-elevated)]"
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
