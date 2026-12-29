"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { Dialog, DialogOverlay, DialogPortal } from "@/components/ui/dialog";

interface RewardDialogProps {
  title: string;
  titleClassName?: string;
  /** Ditutup lewat Esc atau menekan luar kotak. */
  onClose: () => void;
  children: React.ReactNode;
}

/** Layar hadiah di tengah BASE: naik level, bos kalah. */
export function RewardDialog({ title, titleClassName, onClose, children }: RewardDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // Fokus ke kotaknya, bukan ke Koin yang kebetulan tombol pertama
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2.5rem)] w-[calc(100%-3rem)] max-w-[342px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto bg-card px-[18px] pb-[26px] pt-6 text-center shadow-hud focus:outline-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className={cn("font-pixel text-[18px] leading-none text-gold", titleClassName)}>{title}</DialogPrimitive.Title>
          {children}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
