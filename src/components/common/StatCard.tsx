import { cn } from "@/lib/utils";

interface StatCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Warna bilah judul; tanpa warna bilahnya ikut warna permukaan. */
  color?: string;
  note?: React.ReactNode;
  icon?: React.ReactNode;
  /** Warna angka, mis. "text-expense". */
  valueClassName?: string;
  className?: string;
}

/** Kartu ringkasan kecil bergaya jendela game (label di bilah judul, angka besar di panel). */
export function StatCard({ label, value, color, note, icon, valueClassName, className }: StatCardProps) {
  return (
    <section className={cn("flex min-w-0 flex-col border-3 border-line bg-card shadow-cartoon", className)}>
      <div
        className={cn("flex items-center justify-between gap-2 border-b-3 border-line px-4 py-1.5", color ? "text-ink" : "bg-secondary")}
        style={color ? { background: color } : undefined}
      >
        <span className="min-w-0 font-pixel text-[8px] uppercase leading-normal">{label}</span>
        {icon && <span className="shrink-0 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:stroke-[2.5]">{icon}</span>}
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 px-4 py-3">
        <div className={cn("truncate font-display text-[30px] leading-none xl:text-[34px]", valueClassName)}>{value}</div>
        {note && <p className="text-[13px] font-semibold text-muted-foreground">{note}</p>}
      </div>
    </section>
  );
}
