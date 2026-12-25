import { cn } from "@/lib/utils";

interface LogRowProps {
  name: React.ReactNode;
  /** Rincian kecil di bawah nama: kategori, akun, tanggal. */
  detail?: React.ReactNode;
  value?: React.ReactNode;
  valueClassName?: string;
  /** Tombol/menu di ujung kanan. */
  action?: React.ReactNode;
  className?: string;
}

/** Baris log terminal: "> ANGKOT ........ −7.000". */
export function LogRow({ name, detail, value, valueClassName, action, className }: LogRowProps) {
  return (
    <div className={cn("flex min-w-0 items-start gap-2 py-1 leading-tight", className)}>
      <span aria-hidden="true">&gt;</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate">{name}</span>
          {value !== undefined && <span className={cn("shrink-0", valueClassName)}>{value}</span>}
        </div>
        {detail && <div className="truncate text-xs text-muted-foreground">{detail}</div>}
      </div>
      {action}
    </div>
  );
}
