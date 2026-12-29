"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { saveCostume } from "@/app/[locale]/(app)/quest/costumes/actions";
import { newCostume } from "@/lib/costumes";
import { LiveMascot } from "@/components/common/LiveMascot";
import { RewardDialog } from "@/components/common/RewardDialog";
import { useCostume } from "@/components/providers/CostumeProvider";
import { Button } from "@/components/ui/button";

interface LevelUpDialogProps {
  level: number;
  /** Level terakhir yang sudah diumumkan; null = pertama kali, dicatat diam-diam. */
  seenLevel: number | null;
  onClose?: () => void;
}

/** Muncul di Dashboard saat naik ke level yang membuka kostum baru. */
export function LevelUpDialog({ level, seenLevel, onClose }: LevelUpDialogProps) {
  const t = useTranslations("costumes");
  const { setCostume } = useCostume();
  const [seen, setSeen] = useState(seenLevel);
  const costume = seen === null ? null : newCostume(seen, level);

  // Naik level tanpa kostum baru (atau pertama kali): cukup dicatat, tidak perlu mengganggu
  const quiet = !costume && level > (seen ?? 0);
  useEffect(() => {
    if (!quiet) return;
    setSeen(level);
    saveCostume({ seenLevel: level }).catch(() => undefined);
  }, [quiet, level]);

  if (!costume) return null;

  const close = (wear: boolean) => {
    setSeen(level);
    onClose?.();
    if (wear) setCostume(costume.id);
    saveCostume({ seenLevel: level, ...(wear && { costume: costume.id }) })
      .catch(() => ({ success: false }))
      .then((result) => wear && !result.success && toast.error(t("error")));
  };

  return (
    <RewardDialog title={t("levelUp")} onClose={() => close(false)}>
      <p className="mt-3.5 text-xl leading-none">
        {t("level", { level: seen ?? level })} <span className="text-muted-foreground">&gt;</span>{" "}
        <span className="text-income">{t("level", { level })}</span>
      </p>
      <div className="mt-[34px] flex justify-center">
        <LiveMascot size={126} mood="celebrate" costume={costume.id} />
      </div>
      <p className="mt-7 font-pixel text-[9px] leading-normal text-signal">{t("unlocked")}</p>
      <p className="mt-1.5 text-2xl leading-none">{t(`names.${costume.id}`)}</p>
      <div className="mt-[22px] flex gap-2.5">
        <Button size="lg" className="flex-1 px-3 text-[10px]" onClick={() => close(true)}>
          {t("wear")}
        </Button>
        <Button size="lg" variant="secondary" className="flex-1 px-3 text-[10px]" onClick={() => close(false)}>
          {t("later")}
        </Button>
      </div>
    </RewardDialog>
  );
}
