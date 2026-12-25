import { LiveMascot } from "@/components/common/LiveMascot";
import { DialogBox } from "@/components/common/MascotBubble";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-5 py-8">
      <h1 className="font-pixel text-[14px] leading-snug text-gold">Level tidak ditemukan</h1>
      <p className="mt-0.5 normal-case text-muted-foreground">Halaman ini tidak ada, atau sudah dipindahkan.</p>
      <div className="mt-6 flex items-end gap-3 pr-1">
        <LiveMascot size={70} mood="worried" className="shrink-0" />
        <DialogBox className="mb-1 flex-1">Kita nyasar! Balik ke base, yuk.</DialogBox>
      </div>
      <Button asChild size="lg" className="mt-8">
        <a href="/">Kembali ke base</a>
      </Button>
    </main>
  );
}
