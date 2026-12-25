import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Tombol di kanan judul. */
  action?: React.ReactNode;
  className?: string;
}

/** Judul halaman: Press Start 2P kuning + satu kalimat penjelas. */
export function PageHeader({ title, description, action, className }: PageHeaderProps) {
  return (
    <header className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <h1 className="break-words font-pixel text-[14px] leading-snug text-gold lg:text-[16px]">{title}</h1>
        {description && <p className="mt-0.5 normal-case text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  );
}
