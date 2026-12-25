import { cn } from "@/lib/utils";

interface HeroCardProps {
  /** Warna bilah judul jendela — salah satu warna palet. */
  color: string;
  label: React.ReactNode;
  value: React.ReactNode;
  children?: React.ReactNode;
  /** Ditaruh di kanan, sejajar bawah (mis. botol ramuan). */
  aside?: React.ReactNode;
  className?: string;
}

/** Kartu ringkasan besar bergaya jendela game: bilah judul berwarna, angka besar di panel. */
export function HeroCard({ color, label, value, children, aside, className }: HeroCardProps) {
  return (
    <section className={cn("relative overflow-hidden border-3 border-line bg-card text-card-foreground shadow-cartoon-lg", className)}>
      <div className="border-b-3 border-line px-4 py-1.5 text-ink" style={{ background: color }}>
        <span className="font-pixel text-[9px] uppercase">{label}</span>
      </div>
      <div className="flex items-end gap-3 p-4 lg:p-5">
        <div className="min-w-0 flex-1">
          <div className="break-words font-display text-[clamp(32px,11vw,44px)] leading-none lg:text-[48px]">{value}</div>
          {children}
        </div>
        {aside}
      </div>
    </section>
  );
}

/**
 * Bar bersegmen ala bar HP: tiap kotak = 10%. Dipakai di budget, goals, utang, rencana.
 * Tinggi lewat className (mis. h-4); default 18px.
 */
export function CartoonBar({ percent, color, className, segments = 10 }: { percent: number; color: string; className?: string; segments?: number }) {
  const value = Math.max(0, Math.min(100, percent));
  const filled = value <= 0 ? 0 : Math.max(1, Math.round((value / 100) * segments));
  return (
    <div
      className={cn("grid h-[18px] w-full gap-[2px] bg-line p-[3px]", className)}
      style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          className={cn("h-full", i >= filled && "bg-segment")}
          style={i < filled ? { background: color, boxShadow: "inset 0 2px 0 rgb(255 255 255 / 0.45)" } : undefined}
        />
      ))}
    </div>
  );
}
