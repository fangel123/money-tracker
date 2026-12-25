"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/common/Panel";
import { INSTALL_PROMPT_EVENT } from "@/components/providers/PwaRegister";

type Mode = "installed" | "prompt" | "ios" | "manual";

/** Kartu "Pasang Koin di HP" di Pengaturan — tombol instal (Android/Chrome) atau panduan (iPhone). */
export function InstallCard({ className }: { className?: string }) {
  const [mode, setMode] = useState<Mode>("manual");

  useEffect(() => {
    const update = () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      setMode(standalone ? "installed" : window.__koinInstallPrompt ? "prompt" : ios ? "ios" : "manual");
    };
    update();
    window.addEventListener(INSTALL_PROMPT_EVENT, update);
    return () => window.removeEventListener(INSTALL_PROMPT_EVENT, update);
  }, []);

  const install = async () => {
    const prompt = window.__koinInstallPrompt;
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    window.__koinInstallPrompt = null;
    window.dispatchEvent(new Event(INSTALL_PROMPT_EVENT));
  };

  return (
    <Panel tone="sky" label="Pasang Koin di HP" className={className}>
      {mode === "installed" ? (
        <p className="mt-2 text-income">&gt; Koin sudah terpasang di perangkat ini</p>
      ) : (
        <div className="mt-2 space-y-3 text-sm normal-case leading-tight">
          <p className="text-muted-foreground">Buka Koin dari layar utama seperti aplikasi biasa: layar penuh, lebih cepat, dan ada pintasan Catat cepat.</p>
          {mode === "prompt" && (
            <Button onClick={install} className="mb-1">
              Pasang Koin
            </Button>
          )}
          {mode === "ios" && (
            <ol className="space-y-1">
              <li>1. Buka di Safari, ketuk tombol Bagikan</li>
              <li>2. Pilih “Tambahkan ke Layar Utama”</li>
            </ol>
          )}
          {mode === "manual" && <p>Di Chrome HP: buka menu titik tiga, lalu pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.</p>}
        </div>
      )}
    </Panel>
  );
}
