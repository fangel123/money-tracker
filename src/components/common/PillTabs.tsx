import { cn } from "@/lib/utils";

interface PillTabsProps<T extends string> {
  options: readonly { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  /** Warna pilihan aktif. */
  tone?: "green" | "yellow";
  label?: string;
  /** Bagi rata selebar wadah. */
  stretch?: boolean;
  className?: string;
}

/** Pilihan mendatar gaya tombol datar: aktif hijau/kuning, sisanya abu ungu. */
export function PillTabs<T extends string>({ options, value, onChange, tone = "yellow", label, stretch, className }: PillTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-2 overflow-x-auto scrollbar-hide", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-10 shrink-0 px-3 font-pixel text-[9px] leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              stretch && "flex-1",
              active ? cn("text-ink", tone === "yellow" ? "bg-cartoon-yellow" : "bg-primary") : "bg-segment text-foreground/80 hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
