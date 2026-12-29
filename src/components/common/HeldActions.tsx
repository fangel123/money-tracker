"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { settleHeldItem } from "@/app/[locale]/(app)/held/actions";
import { useRefreshData } from "@/hooks/use-refresh-data";
import { heldHref, type HeldItem } from "@/lib/held";
import { cn } from "@/lib/utils";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { Button } from "@/components/ui/button";

interface HeldActionsProps {
  item: HeldItem;
  money: (amount: number) => string;
  onForgotten?: () => void;
  className?: string;
}

/** LUPAKAN atau BELI. Hijau = saran Koin. BELI membuka Cek Dulu supaya dampaknya terlihat dulu. */
export function HeldActions({ item, money, onForgotten, className }: HeldActionsProps) {
  const t = useTranslations("held");
  const refreshData = useRefreshData();
  const [saving, setSaving] = useState(false);

  const forget = async () => {
    setSaving(true);
    const result = await settleHeldItem(item.id, "forgotten").catch(() => ({ success: false }));
    setSaving(false);
    if (!result.success) return toast.error(t("error"));
    toast.success(t("forgotten", { amount: money(item.amount) }));
    celebrateKoin();
    onForgotten?.();
    refreshData();
  };

  return (
    <div className={cn("flex gap-2.5", className)}>
      <Button className="flex-1 px-3" onClick={forget} disabled={saving}>
        {t("forget")}
      </Button>
      <Button asChild variant="secondary" className="flex-1 px-3">
        <Link href={heldHref(item)}>{t("buy")}</Link>
      </Button>
    </div>
  );
}
