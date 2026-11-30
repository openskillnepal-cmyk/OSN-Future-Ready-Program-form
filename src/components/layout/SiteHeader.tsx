"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Globe, Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

export function SiteHeader() {
  const { locale, dict, toggleLocale } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: dict.nav.home },
    { href: "/apply", label: dict.nav.apply },
    { href: "/application-status", label: dict.nav.checkStatus },
    { href: "/privacy", label: dict.nav.privacy },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white shadow-sm">
            OSN
          </div>
          <div className="leading-tight">
            <span className="block text-sm font-bold text-navy-950 sm:text-base">
              {dict.brand.programmeName}
            </span>
            <span className="block text-xs text-slate-600">
              {dict.brand.orgName}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-700 transition-colors hover:text-navy-900"
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={
              locale === "en" ? "Switch to Nepali" : "Switch to English"
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-100 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-accent-600" />
            <span>{dict.nav.languageLabel}</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={
              locale === "en" ? "Switch to Nepali" : "Switch to English"
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-navy-900 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-accent-600" />
            <span>{dict.nav.languageLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-navy-900"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
