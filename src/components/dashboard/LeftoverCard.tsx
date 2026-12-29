"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { saveLeftover } from "@/app/[locale]/(app)/dashboard/actions";
import type { Leftover } from "@/lib/leftover";
import type { Account, Goal } from "@/types/domain";
import { ChipSelect } from "@/components/common/ChipSelect";
import { HpRow } from "@/components/common/HpBar";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { Chest } from "@/components/common/QuestSprites";
import { Button } from "@/components/ui/button";

export interface Deposit {
  goal: string;
  amount: number;
  /** Isi misinya setelah setoran ini. */
  current: number;
  target: number;
}

interface LeftoverCardProps {
  leftover: Leftover;
  /** Misi yang belum tercapai. */
  goals: Goal[];
  accounts: Account[];
  goal: Goal | null;
  accountId: string | null;
  /** Yang akan disetor: sisanya, atau kekurangan misinya kalau lebih kecil. */
  amount: number;
  money: (amount: number) => string;
  onPick: (pick: { goalId?: string; accountId?: string }) => void;
  onSaved: (deposit: Deposit) => void;
  onSkip: () => void;
}

/** Kartu di BASE saat jatah kemarin bersisa: masukkan ke misi tabungan sekali tekan. */
export function LeftoverCard({ leftover, goals, accounts, goal, accountId, amount, money, onPick, onSaved, onSkip }: LeftoverCardProps) {
  const t = useTranslations("leftover");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!goal || !accountId) return;
    setSaving(true);
    const result = await saveLeftover({ day: leftover.day, goalId: goal.id, accountId, amount }).catch(() => ({ success: false as const, answered: false }));
    if (result.success) return onSaved({ goal: goal.name, amount, current: result.current, target: Number(goal.target_amount) });
    if (result.answered) {
      toast.info(t("answered"));
      return onSkip();
    }
    setSaving(false);
    toast.error(t("error"));
  };

  return (
    <Panel>
      <div className="flex items-center gap-3.5">
        <div className="min-w-0 flex-1">
          <PixelLabel tone="yellow" className="text-[10px]">
            {t("title", { amount: money(leftover.amount) })}
          </PixelLabel>
          <p className="mt-2 leading-[1.1]">{goal ? t("question") : t("noGoal")}</p>
          {goal && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <ChipSelect options={goals} value={goal.id} onChange={(goalId) => onPick({ goalId })} placeholder={t("pickGoal")} />
              <ChipSelect options={accounts} value={accountId} onChange={(id) => onPick({ accountId: id })} placeholder={t("pickWallet")} />
            </div>
          )}
        </div>
        <Chest className="w-[72px]" />
      </div>
      <div className="mb-1 mt-3.5 flex gap-2.5">
        {goal ? (
          <Button className="min-w-0 flex-1 px-3" onClick={save} disabled={saving || !accountId}>
            {t("save", { amount: money(amount) })}
          </Button>
        ) : (
          <Button asChild className="flex-1 px-3">
            <Link href="/goals">{t("create")}</Link>
          </Button>
        )}
        <Button variant="secondary" className="px-3" onClick={onSkip} disabled={saving}>
          {t("skip")}
        </Button>
      </div>
    </Panel>
  );
}

/** Pengganti kartunya setelah tersimpan: misinya maju sejauh mana. */
export function DepositCard({ deposit, money }: { deposit: Deposit; money: (amount: number) => string }) {
  const t = useTranslations("leftover");
  const { goal, amount, current, target } = deposit;
  const percent = Math.min(100, Math.floor((current / target) * 100));
  const left = target - current;
  return (
    <Panel>
      <div className="flex items-baseline justify-between gap-3">
        <PixelLabel tone="green" className="text-[10px]">
          {t("saved")}
        </PixelLabel>
        <span className="shrink-0 text-lg leading-[1.1] text-income">+{money(amount)}</span>
      </div>
      <HpRow
        className="mt-3"
        name={goal}
        value={<span className="text-foreground">{percent}%</span>}
        percent={percent}
        segments={20}
        tone={left <= 0 ? "green" : "sky"}
        barLabel={t("progress", { goal, percent })}
      />
      <p className="mt-[7px] flex flex-wrap justify-between gap-x-3 text-xs leading-none text-muted-foreground">
        <span>
          {money(current)} / {money(target)}
        </span>
        <span>{left <= 0 ? t("reached") : t("short", { amount: money(left) })}</span>
      </p>
    </Panel>
  );
}
