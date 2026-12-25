"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useReminders } from "@/hooks/use-reminders";
import { Button } from "@/components/ui/button";
import { LocaleTabs, ThemeTabs, useSignOut } from "@/components/layout/SystemControls";
import { MENU_NAV } from "@/components/layout/nav-items";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PixelIcon } from "@/components/common/pixel";

/** Semua yang tidak muat di bilah bawah: pengingat, fitur lain, dan kontrol sistem. */
export function MenuContent() {
  const t = useTranslations();
  const signOut = useSignOut();
  const { data: reminders = [], isPending } = useReminders();
  const [canAsk, setCanAsk] = useState(false);
  useEffect(() => setCanAsk("Notification" in window && Notification.permission === "default"), []);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("menu.title")} description={t("menu.description")} />

      <div className="mt-6 grid gap-x-10 gap-y-7 lg:grid-cols-2 lg:items-start">
        <Panel tone={reminders.length > 0 ? "pink" : "green"} label={t("nav.reminders")} className="lg:col-start-2 lg:row-start-1">
          {reminders.length === 0 ? (
            <p className="mt-1.5 text-sm normal-case text-muted-foreground">{isPending ? t("common.loading") : t("menu.noReminders")}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {reminders.map((r) => (
                <li key={r.id}>
                  <Link href={r.href} className="flex items-start gap-2 leading-tight">
                    <span className={r.severity === "danger" ? "text-expense" : "text-gold"}>!</span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block", r.severity === "danger" ? "text-expense" : "text-gold")}>{r.title}</span>
                      <span className="block text-xs text-muted-foreground">{r.detail}</span>
                    </span>
                    <PixelIcon name="right" className="mt-1.5 w-2" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-signal">
            <Link href="/settings#preferensi">{t("menu.reminderSettings")} &gt;</Link>
            {canAsk && (
              <button type="button" onClick={async () => setCanAsk((await Notification.requestPermission()) === "default")}>
                {t("menu.enableNotifications")} &gt;
              </button>
            )}
          </div>
        </Panel>

        <section className="lg:row-span-2">
          <PixelLabel tone="sky">{t("menu.features")}</PixelLabel>
          <ul className="mt-1.5">
            {MENU_NAV.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="flex min-h-[44px] items-center gap-2 leading-none hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span aria-hidden="true">&gt;</span>
                  <span className="shrink-0">{t(`nav.${item.key}`)}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-sm normal-case text-muted-foreground">{t(`menu.hint.${item.key}`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <PixelLabel tone="yellow">{t("menu.system")}</PixelLabel>
          <ThemeTabs />
          <LocaleTabs />
          <Button variant="destructive" className="w-full" onClick={signOut}>
            {t("menu.logout")}
          </Button>
        </section>
      </div>
    </div>
  );
}
