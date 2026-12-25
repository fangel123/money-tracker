"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { LiveMascot } from "@/components/common/LiveMascot";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  titleKey: string;
  descriptionKey?: string;
  actionKey?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({ titleKey, descriptionKey, actionKey, onAction, className }: EmptyStateProps) {
  const t = useTranslations();

  return (
    <div className={cn("flex flex-col items-center justify-center px-4 py-8 text-center", className)}>
      <LiveMascot size={70} mood="sleepy" className="mb-4" />
      <h3 className="text-lg">{t(titleKey)}</h3>
      {descriptionKey && <p className="mt-1 max-w-xs text-sm normal-case text-muted-foreground">{t(descriptionKey)}</p>}
      {actionKey && onAction && (
        <Button onClick={onAction} variant="yellow" className="mt-5">
          {t(actionKey)}
        </Button>
      )}
    </div>
  );
}
