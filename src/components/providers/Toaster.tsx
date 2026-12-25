"use client";

import { Toaster as SonnerToaster } from "sonner";
import { PixelIcon } from "@/components/common/pixel";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      icons={{
        success: <PixelIcon name="check" className="w-3.5" />,
        error: <PixelIcon name="close" className="w-3" />,
        warning: <span aria-hidden="true">!</span>,
        info: <span aria-hidden="true">&gt;</span>,
      }}
      toastOptions={{
        duration: 4000,
        unstyled: true,
        // Kotak rata berwarna dengan teks tinta supaya terbaca di mode siang & malam
        classNames: {
          toast: "flex w-full items-center gap-2 bg-bubble px-3 py-2.5 font-sans text-base uppercase leading-none text-bubble-foreground shadow-frame",
          success: "!bg-cartoon-lime !text-ink",
          error: "!bg-cartoon-pink !text-ink",
          warning: "!bg-cartoon-yellow !text-ink",
          info: "!bg-cartoon-sky !text-ink",
        },
      }}
    />
  );
}
