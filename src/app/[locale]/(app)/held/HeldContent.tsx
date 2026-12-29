"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { useRefreshData } from "@/hooks/use-refresh-data";
import { HOLD_DAYS, heldDaysLeft, heldHref, sortHeld, type HeldItem, type HeldList } from "@/lib/held";
import { recapFormat } from "@/lib/recap-format";
import { HeldActions } from "@/components/common/HeldActions";
import { HpRow } from "@/components/common/HpBar";
import { MascotBubble } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { RowMenu } from "@/components/common/RowMenu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { settleHeldItem } from "./actions";

/** Daftar tahan: barang dari Cek Dulu yang ditunggu tiga hari sebelum diputuskan. */
export function HeldContent({ locale, held }: { locale: "id" | "en"; held: HeldList }) {
  const t = useTranslations("held");
  const refreshData = useRefreshData();
  const { money, day } = recapFormat(locale);
  const { due, waiting } = sortHeld(held.items);

  const remove = async (item: HeldItem) => {
    const result = await settleHeldItem(item.id, "removed").catch(() => ({ success: false }));
    if (!result.success) return toast.error(t("error"));
    toast.success(t("menu.removed", { name: item.name }));
    refreshData();
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel hero>
            <div className="flex items-baseline justify-between gap-3">
              <PixelLabel tone="green" className="text-[10px]">
                {t("notSpent")}
              </PixelLabel>
              <span className="shrink-0 text-sm text-muted-foreground">{t("items", { count: held.count })}</span>
            </div>
            <p className="mt-3 truncate text-4xl leading-none text-income">{money(held.total)}</p>
          </Panel>

          {due.length > 0 && (
            <section>
              <PixelLabel tone="yellow">{t("due")}</PixelLabel>
              <ul className="mt-3.5 flex flex-col gap-5">
                {due.map((item) => (
                  <li key={item.id}>
                    <Panel>
                      <div className="flex items-baseline justify-between gap-3 text-xl leading-none">
                        <span className="min-w-0 truncate">{item.name}</span>
                        <span className="shrink-0">{money(item.amount)}</span>
                      </div>
                      <p className="mt-[5px] text-xs normal-case leading-none text-muted-foreground">{t("since", { date: day(item.since) })}</p>
                      <HeldActions item={item} money={money} className="mb-1 mt-3.5" />
                    </Panel>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {waiting.length > 0 && (
            <section>
              <PixelLabel tone="sky">{t("waiting")}</PixelLabel>
              <ul className="mt-2.5 flex flex-col gap-3">
                {waiting.map((item) => {
                  const left = heldDaysLeft(item);
                  const days = HOLD_DAYS - left;
                  return (
                    <li key={item.id}>
                      <HpRow
                        name={item.name}
                        value={<span className="text-foreground">{money(item.amount)}</span>}
                        percent={(days / HOLD_DAYS) * 100}
                        segments={HOLD_DAYS}
                        tone="yellow"
                        barLabel={t("waited", { name: item.name, days, total: HOLD_DAYS })}
                        note={t("askIn", { days: left })}
                        action={
                          <RowMenu label={t("menu.label", { name: item.name })}>
                            <DropdownMenuItem asChild>
                              <Link href={heldHref(item)}>{t("menu.check")}</Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => remove(item)} className="text-destructive focus:text-destructive">
                              {t("menu.remove")}
                            </DropdownMenuItem>
                          </RowMenu>
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <MascotBubble mood="happy" lines={[held.items.length === 0 ? t("koin.empty") : t("koin.forget")]} />
        </div>
      </div>

      <div className="mt-auto flex pt-5 lg:max-w-md">
        <Button asChild size="lg" variant="yellow" className="flex-1 text-[10px]">
          <Link href="/check">? {t("checkOther")}</Link>
        </Button>
      </div>
    </div>
  );
}
