"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRefreshData } from "@/hooks/use-refresh-data";
import type { ShieldSuggestion } from "@/lib/recap";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";
import { installShield } from "./actions";
import { recapFormat } from "@/lib/recap-format";

interface ShieldMissionProps {
  locale: "id" | "en";
  shield: ShieldSuggestion;
  currentShield: number | null;
  month: string;
  previousMonth: string;
}

/** Misi bulan depan: satu perisai budget yang bisa dipasang langsung dari rekap. */
export function ShieldMission({ locale, shield, currentShield, month, previousMonth }: ShieldMissionProps) {
  const t = useTranslations("recap.mission");
  const refreshData = useRefreshData();
  const format = recapFormat(locale);
  const [state, setState] = useState<"idle" | "saving" | "installed">(currentShield !== null && currentShield <= shield.amount ? "installed" : "idle");
  // Perisai lama yang lebih ketat tetap dipakai, jadi angkanya yang ditampilkan
  const [amount] = useState(currentShield !== null && currentShield <= shield.amount ? currentShield : shield.amount);

  const install = async () => {
    setState("saving");
    const result = await installShield({ categoryId: shield.categoryId, amount: shield.amount }).catch(() => ({ success: false }));
    if (!result.success) {
      setState("idle");
      toast.error(t("error"));
      return;
    }
    setState("installed");
    toast.success(t("done", { name: shield.name, amount: format.money(shield.amount) }));
    celebrateKoin();
    refreshData();
  };

  const spent = { name: shield.name, month: format.month(month), amount: format.money(shield.current) };
  return (
    <Panel className="mt-6">
      <div className="flex items-baseline justify-between gap-3">
        <PixelLabel tone="yellow" className="text-[10px]">
          {t("title", { month: format.month(month, 1) })}
        </PixelLabel>
        <span className="shrink-0 text-sm text-muted-foreground">{t("by")}</span>
      </div>
      <p className="mt-2 break-words text-lg leading-none">{t("shield", { name: shield.name, amount: format.money(amount) })}</p>
      <p className="mt-[5px] text-xs normal-case text-muted-foreground">
        {shield.previous !== null
          ? t("rise", { ...spent, previousMonth: format.month(previousMonth), previous: format.money(shield.previous) })
          : t(shield.top ? "top" : "plain", spent)}
        {state !== "installed" && currentShield !== null && `. ${t("now", { amount: format.money(currentShield) })}`}
      </p>
      <Button variant={state === "installed" ? "secondary" : "yellow"} className="mb-1 mt-3.5 w-full" disabled={state !== "idle"} onClick={install}>
        {t(state === "installed" ? "installed" : currentShield !== null ? "shrink" : "install")}
      </Button>
    </Panel>
  );
}
