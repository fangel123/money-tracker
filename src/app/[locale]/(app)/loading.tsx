import { Mascot } from "@/components/common/Mascot";
import { DialogBox } from "@/components/common/MascotBubble";

/** Langsung tampil saat pindah halaman, selagi server mengambil data. */
export default function AppLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Memuat">
      <div className="flex items-end gap-3 pr-1">
        <Mascot size={70} motion="blink" className="motion-safe:animate-koin-hop" />
        <DialogBox className="mb-1 flex-1">Sebentar, Koin lagi ambil datamu…</DialogBox>
      </div>
      <div className="h-32 animate-pulse bg-card shadow-frame" />
      <div className="h-24 animate-pulse bg-card shadow-frame" />
      <div className="h-48 animate-pulse bg-card shadow-frame" />
    </div>
  );
}
