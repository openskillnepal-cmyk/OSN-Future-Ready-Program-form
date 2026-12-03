"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { withBasePath } from "@/lib/config/paths";

export function SiteFooter() {
  const { locale, dict } = useI18n();
  const isNe = locale === "ne";

  return (
    <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2.5">
          <div className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5">
            <Image
              src={withBasePath(isNe ? "/images/urlabari-ne.png" : "/images/urlabari-en.png")}
              alt={dict.brand.municipality}
              width={240}
              height={54}
              className="h-10 w-auto object-contain"
            />
          </div>
          <p className="text-sm font-semibold text-white">
            {dict.brand.programmeName}
          </p>
          <p className="text-xs text-slate-300">{dict.footer.organizedBy}</p>
          <p className="text-xs text-slate-400">{dict.footer.partner}</p>
        </div>
        <div className="flex flex-col items-start gap-2 text-xs md:items-end">
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-white underline-offset-4 hover:underline">
              {dict.footer.privacyLink}
            </Link>
            <Link href="/application-status" className="hover:text-white underline-offset-4 hover:underline">
              {dict.nav.checkStatus}
            </Link>
          </div>
          <p className="text-slate-400">{dict.footer.rights}</p>
        </div>
      </div>
    </footer>
  );
}
