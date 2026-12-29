"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { ReminderBadge } from "@/components/layout/ReminderBadge";
import { PRIMARY_NAV, isNavActive } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

/** Bilah bawah selebar layar (HP): BASE · DOMPET · LOG · QUEST · MENU. Halaman lain termasuk tab MENU. */
export function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  // Rekap memenuhi layar dan punya tombolnya sendiri
  if (pathname === "/statistics/recap") return null;
  const items = [...PRIMARY_NAV, { key: "menu", href: "/menu" }];
  const activeHref = PRIMARY_NAV.find((item) => isNavActive(pathname, item.href))?.href ?? "/menu";

  return (
    <nav className="flex shrink-0 justify-between bg-ink px-5 pb-[18px] pt-2.5 lg:hidden" aria-label={t("main")}>
      {items.map((item) => {
        const active = item.href === activeHref;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex min-h-[44px] items-center px-1.5 font-pixel text-[8px] leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cartoon-yellow",
              active ? "bg-[#2a2d5c] text-cartoon-yellow" : "text-[#b9b5e0]"
            )}
          >
            {t(item.key)}
            {item.key === "menu" && <ReminderBadge className="absolute -right-1.5 top-1" />}
          </Link>
        );
      })}
    </nav>
  );
}
