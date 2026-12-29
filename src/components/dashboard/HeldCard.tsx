"use client";

import { useTranslations } from "next-intl";
import { HOLD_DAYS, type HeldItem } from "@/lib/held";
import { daysBetween, localNow, toDateStr } from "@/lib/payday";
import { HeldActions } from "@/components/common/HeldActions";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { Hourglass } from "@/components/common/QuestSprites";

interface HeldCardProps {
  item: HeldItem;
  money: (amount: number) => string;
  onForgotten: () => void;
}

/** Kartu di BASE saat barang yang ditahan sudah lewat tiga hari. */
export function HeldCard({ item, money, onForgotten }: HeldCardProps) {
  const t = useTranslations("held");
  const days = Math.max(HOLD_DAYS, daysBetween(item.since, toDateStr(localNow())));
  return (
    <Panel>
      <div className="flex items-center gap-3.5">
        <div className="min-w-0 flex-1">
          <PixelLabel tone="yellow" className="text-[10px]">
            {t("card.title", { days })}
          </PixelLabel>
          <p className="mt-2 break-words leading-[1.1]">
            {t("card.item", { name: item.name, amount: money(item.amount) })}
            <br />
            {t("card.question")}
          </p>
        </div>
        <Hourglass className="mr-1.5 w-12" />
      </div>
      <HeldActions item={item} money={money} onForgotten={onForgotten} className="mb-1 mt-3.5" />
    </Panel>
  );
}
