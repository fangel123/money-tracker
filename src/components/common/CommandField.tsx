"use client";

import { forwardRef } from "react";

interface CommandFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  value: string;
}

/** Kolom perintah ala terminal: tanda ">" lalu teks bebas seperti "kopi susu 20rb". */
export const CommandField = forwardRef<HTMLInputElement, CommandFieldProps>(({ id, label, value, ...props }, ref) => (
  <div className="terminal-field flex h-[46px] min-w-0 flex-1 items-center px-2.5 text-lg leading-none">
    <label className="sr-only" htmlFor={id}>
      {label}
    </label>
    <span aria-hidden="true" className="text-cartoon-sky">
      &gt;
    </span>
    <input
      ref={ref}
      id={id}
      value={value}
      autoComplete="off"
      className="peer h-full min-w-0 flex-1 bg-transparent pl-1.5 text-cream outline-none placeholder:text-cream/45"
      {...props}
    />
    {!value && <span aria-hidden="true" className="h-5 w-2.5 shrink-0 bg-cartoon-sky peer-focus:hidden motion-safe:animate-koin-cursor" />}
  </div>
));
CommandField.displayName = "CommandField";
