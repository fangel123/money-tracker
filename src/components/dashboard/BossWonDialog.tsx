"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { saveBossSeen } from "@/app/[locale]/(app)/dashboard/actions";
import type { BossWeek } from "@/lib/boss";
import { recapFormat } from "@/lib/recap-format";
import { BossDays } from "@/components/common/BossDays";
import { LiveMascot } from "@/components/common/LiveMascot";
import { Monster } from "@/components/common/Monster";
import { PixelLabel } from "@/components/common/Panel";
import { Trophy } from "@/components/common/QuestSprites";
import { RewardDialog } from "@/components/common/RewardDialog";
import { Button } from "@/components/ui/button";

/** Muncul sekali di BASE setelah bos mingguan kalah. */
export function BossWonDialog({ week, locale }: { week: BossWeek; locale: "id" | "en" }) {
  const t = useTranslations("boss");
  const router = useRouter();
  const [open, setOpen] = useState(true);
  if (!open) return null;

  const close = () => {
    setOpen(false);
    saveBossSeen(week.start).catch(() => undefined);
  };

  return (
    <RewardDialog title={t("won.title", { name: t(`names.${week.boss}`) })} titleClassName="text-[16px] leading-snug" onClose={close}>
      <p className="mt-3 text-lg leading-none text-muted-foreground">{recapFormat(locale).range(week.start, week.end).replace("–", " – ")}</p>
      <div className="mt-[34px] flex items-end justify-center gap-[30px]">
        <LiveMascot size={92} mood="celebrate" />
        <Monster boss={week.boss} look="defeated" className="w-[92px]" />
      </div>
      <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-[260px] max-w-full bg-ink" />
      <BossDays days={week.days} className="mt-[22px]" />
      <div className="mt-[26px] flex items-center gap-4 bg-segment p-3.5 text-left">
        <Trophy className="w-14 motion-safe:animate-koin-bob" />
        <div className="min-w-0">
          <PixelLabel as="p" tone="sky">
            {t("won.trophy")}
          </PixelLabel>
          <p className="mt-1 text-xl leading-none">{t(`trophies.${week.boss}`)}</p>
        </div>
      </div>
      <div className="mt-[22px] flex gap-2.5">
        <Button
          size="lg"
          className="flex-1 px-3 text-[10px]"
          onClick={() => {
            close();
            router.push("/quest/trophies");
          }}
        >
          {t("won.see")}
        </Button>
        <Button size="lg" variant="secondary" className="px-3 text-[10px]" onClick={close}>
          {t("won.close")}
        </Button>
      </div>
    </RewardDialog>
  );
}
