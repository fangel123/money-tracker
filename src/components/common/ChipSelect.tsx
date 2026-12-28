"use client";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PixelIcon } from "@/components/common/pixel";

/** Gaya kotak kecil datar untuk pilihan & nama. */
export const chipClass = "inline-flex h-9 min-w-0 items-center gap-2 bg-segment px-2.5 text-sm leading-none hover:brightness-110";

interface ChipSelectProps {
  options: { id: string; name: string }[];
  value: string | null;
  onChange: (id: string) => void;
  /** Tampil kalau belum ada yang terpilih. */
  placeholder: string;
}

/** Pilihan berbentuk kotak kecil, mis. kategori atau dompet di catat cepat. */
export function ChipSelect({ options, value, onChange, placeholder }: ChipSelectProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={chipClass}>
        <span className="truncate">{options.find((o) => o.id === value)?.name ?? placeholder}</span> <PixelIcon name="down" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
        {options.map((o) => (
          <DropdownMenuItem key={o.id} onClick={() => onChange(o.id)}>
            {o.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
