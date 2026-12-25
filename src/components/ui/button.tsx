import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Tombol game: warna rata dengan sisi bawah 4px; saat ditekan turun menutup sisi bawahnya
const press = "active:translate-y-1 active:shadow-none";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-pixel text-[10px] uppercase leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: `bg-primary text-ink shadow-press-green hover:brightness-105 ${press}`,
        yellow: `bg-cartoon-yellow text-ink shadow-press-yellow hover:brightness-105 ${press}`,
        destructive: `bg-cartoon-pink text-ink shadow-press-pink hover:brightness-105 ${press}`,
        secondary: `bg-segment text-foreground shadow-press-dark hover:brightness-110 ${press}`,
        outline: `bg-segment text-foreground shadow-press-dark hover:brightness-110 ${press}`,
        ghost: "text-muted-foreground hover:bg-accent hover:text-foreground",
        link: "text-signal underline-offset-4 hover:underline",
      },
      size: {
        default: "h-[46px] px-4",
        sm: "h-9 px-3 text-[9px]",
        lg: "h-[52px] px-6 text-[11px]",
        xl: "h-14 px-8 text-[12px]",
        icon: "h-[46px] w-[46px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
