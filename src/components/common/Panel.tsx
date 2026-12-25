import { cn } from "@/lib/utils";

const TONES = {
  green: "text-income",
  yellow: "text-gold",
  sky: "text-signal",
  pink: "text-expense",
  muted: "text-muted-foreground",
} as const;

export type LabelTone = keyof typeof TONES;

/** Label kecil Press Start 2P di atas panel atau daftar ("QUEST HARIAN", "LOG HARI INI"). */
export function PixelLabel({
  tone = "muted",
  as: Tag = "h2",
  className,
  children,
}: {
  tone?: LabelTone;
  as?: "h2" | "h3" | "p" | "span";
  className?: string;
  children: React.ReactNode;
}) {
  return <Tag className={cn("font-pixel text-[9px] leading-normal", TONES[tone], className)}>{children}</Tag>;
}

interface PanelProps {
  label?: React.ReactNode;
  tone?: LabelTone;
  /** Teks di kanan label, mis. "HARI 11/30". */
  right?: React.ReactNode;
  /** Panel utama halaman: label sedikit lebih besar + bayangan jauh. */
  hero?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** Kotak panel HUD: warna rata + bingkai piksel 4px. */
export function Panel({ label, tone = "muted", right, hero, className, children }: PanelProps) {
  return (
    <section className={cn("bg-card p-3.5 text-card-foreground", hero ? "shadow-hud" : "shadow-frame", className)}>
      {(label || right) && (
        <div className="flex items-baseline justify-between gap-3">
          {label && (
            <PixelLabel tone={tone} className={hero ? "text-[10px]" : undefined}>
              {label}
            </PixelLabel>
          )}
          {right && <div className="shrink-0 text-sm text-muted-foreground">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
