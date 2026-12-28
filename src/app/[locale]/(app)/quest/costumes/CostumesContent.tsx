"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { COSTUMES, costumeProgress, isUnlocked, type CostumeId } from "@/lib/costumes";
import { levelFromXp } from "@/lib/quest";
import { cn } from "@/lib/utils";
import { HpRow } from "@/components/common/HpBar";
import { LiveMascot, celebrateKoin } from "@/components/common/LiveMascot";
import { Mascot } from "@/components/common/Mascot";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { useCostume } from "@/components/providers/CostumeProvider";
import { saveCostume } from "./actions";

/** Lemari kostum: pilih yang sudah terbuka, Koin langsung memakainya di semua halaman. */
export function CostumesContent({ xp }: { xp: number }) {
  const t = useTranslations("costumes");
  const { costume, setCostume } = useCostume();
  const [saving, setSaving] = useState(false);
  const { level } = levelFromXp(xp);
  const progress = costumeProgress(xp);

  const wear = async (id: CostumeId) => {
    if (id === costume || saving) return;
    const previous = costume;
    setSaving(true);
    setCostume(id);
    celebrateKoin();
    const result = await saveCostume({ costume: id }).catch(() => ({ success: false }));
    setSaving(false);
    if (!result.success) {
      setCostume(previous);
      toast.error(t("error"));
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="mt-5 grid gap-x-10 gap-y-[26px] lg:grid-cols-2 lg:items-start">
        <Panel hero tone="yellow" label={t("wearing")} right={t("level", { level })}>
          <div className="mt-8 flex justify-center">
            <LiveMascot size={112} />
          </div>
          <div aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-[126px] bg-ink" />
          <p className="mt-2.5 text-center text-xl leading-none" aria-live="polite">
            {t(`names.${costume}`)}
          </p>
        </Panel>

        <div className="flex min-w-0 flex-col gap-5">
          <section>
            <PixelLabel tone="sky">{t("wardrobe")}</PixelLabel>
            <ul className="mt-2.5 grid grid-cols-3 gap-2.5">
              {COSTUMES.map((c) => {
                const name = t(`names.${c.id}`);
                const worn = c.id === costume;
                // Kostum yang sedang dipakai tetap boleh dipakai walau levelnya turun
                const locked = !worn && !isUnlocked(c.id, level);
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      disabled={locked}
                      aria-pressed={worn}
                      aria-label={locked ? t("locked", { name, level: c.level }) : name}
                      onClick={() => wear(c.id)}
                      className={cn(
                        "flex w-full flex-col items-center px-1.5 pb-2.5 pt-[26px] leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        locked ? "bg-card/55 text-muted-foreground" : "bg-card hover:brightness-110",
                        worn && "shadow-[inset_0_0_0_3px_#ffd23f]"
                      )}
                    >
                      <Mascot size={46} costume={c.id} className={locked ? "opacity-50" : undefined} />
                      <span className="mt-2.5 max-w-full truncate text-sm leading-none">{name}</span>
                      <span className={cn("mt-2 font-pixel text-[8px] leading-normal", worn ? "text-gold" : locked ? "text-muted-foreground" : "text-signal")}>
                        {worn ? t("worn") : locked ? t("level", { level: c.level }) : t("wear")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {progress ? (
            <HpRow
              name={t("next", { name: t(`names.${progress.next.id}`), level: progress.next.level })}
              value={<span className="text-gold">{t("xpLeft", { xp: progress.xpLeft })}</span>}
              percent={progress.percent}
              tone="yellow"
              barLabel={t("progress", { percent: progress.percent })}
            />
          ) : (
            <p className="text-gold">{t("complete")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
