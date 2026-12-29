import { cn } from "@/lib/utils";

export type HpTone = "green" | "yellow" | "red" | "sky" | "broken";

const FILL: Record<HpTone, string> = {
  green: "bg-cartoon-lime shadow-[inset_0_4px_0_#a6f5b5]",
  yellow: "bg-cartoon-yellow shadow-[inset_0_4px_0_#ffe58a]",
  red: "bg-cartoon-red shadow-[inset_0_4px_0_#ff97a8]",
  sky: "bg-cartoon-sky shadow-[inset_0_4px_0_#b3ebff]",
  broken: "bg-[#5a2340]",
};

/** Sisa HP → warna: hijau aman, kuning menipis, merah hampir habis. */
export function hpTone(percentLeft: number): HpTone {
  return percentLeft > 50 ? "green" : percentLeft > 25 ? "yellow" : "red";
}

interface HpBarProps {
  /** Isi bar, 0–100. */
  percent: number;
  tone?: HpTone;
  /** lg = bar jatah harian; sm = bar perisai/misi di daftar. */
  size?: "sm" | "lg";
  segments?: number;
  /** Untuk pembaca layar; tanpa label bar dianggap hiasan. */
  label?: string;
  className?: string;
}

/** Bar HP bersegmen (tiap kotak = 10%). "broken" = semua kotak pecah dengan garis merah muda. */
export function HpBar({ percent, tone = "green", size = "sm", segments = 10, label, className }: HpBarProps) {
  const broken = tone === "broken";
  const value = Math.max(0, Math.min(100, percent));
  const filled = broken ? segments : value <= 0 ? 0 : Math.max(1, Math.round((value / 100) * segments));
  const large = size === "lg";
  return (
    <div
      className={cn(
        "grid w-full bg-ink",
        large ? "gap-[3px] p-1" : "gap-[2px] p-[3px]",
        broken && "shadow-[inset_0_0_0_2px_#ff6fa1]",
        className
      )}
      style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          className={cn(large ? "h-[18px]" : "h-3", i < filled ? cn(FILL[tone], !large && !broken && "shadow-none") : "bg-[#3a3d6e]")}
        />
      ))}
    </div>
  );
}

interface HpRowProps {
  name: React.ReactNode;
  value: React.ReactNode;
  percent: number;
  tone?: HpTone;
  segments?: number;
  barLabel?: string;
  /** Baris kecil di bawah bar. */
  note?: React.ReactNode;
  /** Tombol di ujung kanan nama (mis. menu titik tiga). */
  action?: React.ReactNode;
  className?: string;
}

/** Baris tanpa kotak: nama kiri, angka kanan, bar tipis di bawahnya. Dipakai di Budget, Quest, Utang, Statistik. */
export function HpRow({ name, value, percent, tone = "green", segments, barLabel, note, action, className }: HpRowProps) {
  const broken = tone === "broken";
  return (
    <div className={cn("min-w-0", className)}>
      <div className={cn("flex items-center justify-between gap-3 leading-none", broken && "text-expense")}>
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span className={cn("shrink-0", broken ? "motion-safe:animate-koin-flash" : "text-muted-foreground")}>{value}</span>
        {action}
      </div>
      <HpBar percent={percent} tone={tone} segments={segments} label={barLabel} className="mt-1" />
      {note && <p className="mt-1.5 text-xs normal-case text-muted-foreground">{note}</p>}
    </div>
  );
}
