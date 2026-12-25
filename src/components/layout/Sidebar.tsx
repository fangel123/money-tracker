"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Mascot } from "@/components/common/Mascot";
import { Button } from "@/components/ui/button";
import { ReminderBadge } from "@/components/layout/ReminderBadge";
import { LocaleTabs, ThemeTabs, useSignOut } from "@/components/layout/SystemControls";
import { MENU_NAV, PRIMARY_NAV, isNavActive, type NavItem } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

/** Navigasi desktop: kolom tinta dengan menu teks, sama gayanya dengan bilah bawah di HP. */
export function Sidebar() {
  const t = useTranslations();
  const pathname = usePathname();
  const signOut = useSignOut();

  const link = (item: NavItem) => {
    const active = isNavActive(pathname, item.href);
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-10 shrink-0 items-center px-3 font-pixel text-[9px] leading-none short:h-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cartoon-yellow",
          active ? "bg-[#2a2d5c] text-cartoon-yellow" : "text-[#b9b5e0] hover:text-cream"
        )}
      >
        {t(`nav.${item.key}`)}
      </Link>
    );
  };

  return (
    // Selalu bertema malam, seperti bilah bawah di HP
    <aside className="dark hidden w-[236px] shrink-0 flex-col gap-4 bg-ink px-4 py-6 text-cream lg:flex short:gap-3 short:py-4">
      <Link href="/dashboard" className="flex items-center gap-3 px-2">
        <Mascot size={36} motion="blink" />
        <span className="font-pixel text-[14px] leading-none text-cartoon-yellow">Koin</span>
      </Link>

      <Button asChild size="default" className="shrink-0">
        <Link href="/transactions/new">+ {t("nav.new")}</Link>
      </Button>

      <nav className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1 scrollbar-hide" aria-label={t("nav.main")}>
        {PRIMARY_NAV.map(link)}
        <span aria-hidden="true" className="my-2 h-1 shrink-0 bg-[#2a2d5c]" />
        {MENU_NAV.map(link)}
      </nav>

      <div className="space-y-2">
        <Link href="/menu" className="flex h-8 items-center gap-2 px-3 font-pixel text-[9px] leading-none text-[#b9b5e0] hover:text-cream">
          {t("nav.reminders")} <ReminderBadge />
        </Link>
        <ThemeTabs short />
        <div className="flex gap-2 [&>*]:flex-1">
          <LocaleTabs short />
          <button
            type="button"
            onClick={signOut}
            className="h-10 bg-segment px-2 font-pixel text-[9px] leading-none text-cartoon-pink hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {t("menu.logout")}
          </button>
        </div>
      </div>
    </aside>
  );
}
