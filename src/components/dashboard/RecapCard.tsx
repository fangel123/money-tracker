"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Monster } from "@/components/common/Monster";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";

interface RecapCardProps {
  /** Nama bulannya, mis. "Desember". */
  month: string;
  /** Panjang siklus yang baru tamat. */
  days: number;
  onLater: () => void;
}

/** Kartu di BASE saat satu siklus gajian baru tamat dan rekapnya belum dibuka. */
export function RecapCard({ month, days, onLater }: RecapCardProps) {
  const t = useTranslations("recap.card");
  return (
    <Panel>
      <div className="flex items-center gap-3.5">
        <div className="min-w-0 flex-1">
          <PixelLabel tone="yellow" className="text-[10px]">
            {t("title", { month })}
          </PixelLabel>
          <p className="mt-2 leading-[1.1]">
            {t("days", { count: days })}
            <br />
            {t("question")}
          </p>
        </div>
        <Monster className="w-16" />
      </div>
      <div className="mb-1 mt-3.5 flex gap-2.5">
        <Button asChild className="flex-1 px-3">
          <Link href="/statistics/recap">{t("open")}</Link>
        </Button>
        <Button variant="secondary" className="px-3" onClick={onLater}>
          {t("later")}
        </Button>
      </div>
    </Panel>
  );
}
