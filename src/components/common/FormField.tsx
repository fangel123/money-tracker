import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  error?: string;
  hint?: React.ReactNode;
  /** Tautan kecil di kanan label, mis. "Lupa kata sandi?". */
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Label + kolom isian + pesan kesalahan. */
export function FormField({ label, htmlFor, error, hint, action, className, children }: FormFieldProps) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <Label htmlFor={htmlFor}>{label}</Label>
        {action}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-sm normal-case text-muted-foreground">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-sm normal-case text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Pesan hasil di atas formulir: "! ..." merah muda atau "> ..." hijau. */
export function FormMessage({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <p className={cn("flex gap-2 normal-case leading-tight", tone === "error" ? "text-destructive" : "text-income")} role="alert">
      <span aria-hidden="true">{tone === "error" ? "!" : ">"}</span>
      <span>{children}</span>
    </p>
  );
}
