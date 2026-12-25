"use client";

import { useRefreshData } from "@/hooks/use-refresh-data";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mascot } from "@/components/common/Mascot";
import { DialogBox } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { PixelLabel } from "@/components/common/Panel";
import { PixelIcon } from "@/components/common/pixel";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  action?: string;
  image?: string;
}

const STORAGE_KEY = "ai_advisor_history";
const INITIAL_MSG: ChatMessage = {
  role: "assistant",
  content: "Halo, aku Koin! Aku tahu isi dompet, riwayat transaksi, dan budget kamu. Tanya apa saja, atau suruh aku menambah dan menghapus data. Contoh: “Berapa total saldoku?”, “Hapus pengeluaran kopi kemarin”, “Buat dompet OVO saldo 100rb”."
};

const SUGGESTIONS = ["Berapa sisa budget bulan ini?", "Kapan goal terdekatku tercapai?", "Ringkas pengeluaran bulan ini", "Tips hemat transport"];

// Data yang dikirim ke AI oleh /api/ai/advisor
const CONTEXT_SOURCES = ["Dompet", "50 transaksi terakhir", "Kategori", "Budget", "Misi tabungan", "Utang", "Rencana"];

export function AIAdvisorContent() {
  const refreshData = useRefreshData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  // Load history
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (e) {
        setMessages([INITIAL_MSG]);
      }
    } else {
      setMessages([INITIAL_MSG]);
    }
  }, []);

  // Save history & scroll to bottom
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // Reset
  };

  const clearHistory = () => {
    setMessages([INITIAL_MSG]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleSend = async (preset?: string) => {
    if (isLoading) return;
    if (!preset && !input.trim() && !imagePreview) return;

    const userText = preset ?? input.trim();
    const currentImage = imagePreview;
    
    setMessages(prev => [...prev, { role: "user", content: userText, image: currentImage || undefined }]);
    setInput("");
    setImagePreview(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/ai/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: userText, imageBase64: currentImage })
      });

      if (!res.ok) throw new Error("Gagal menghubungi AI");

      const aiResponse = await res.json();
      
      setMessages(prev => [...prev, {
        role: "assistant",
        content: aiResponse.message || "Done!",
        action: aiResponse.action
      }]);
      
      // Jika AI melakukan perubahan data, refresh aplikasi
      if (aiResponse.action && aiResponse.action !== "answer" && aiResponse.action !== "error") {
        refreshData();
      }

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: "assistant", content: "Duh, ada sedikit gangguan sistem saat memproses permintaan kamu. Coba lagi nanti ya." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestions = (
    <div className="flex flex-col items-start gap-2">
      {SUGGESTIONS.map((text) => (
        <button
          key={text}
          type="button"
          disabled={isLoading}
          onClick={() => handleSend(text)}
          className="text-left leading-tight text-signal hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          &gt; {text}
        </button>
      ))}
    </div>
  );

  return (
    // Tinggi tetap supaya hanya obrolan yang bergulir dan kolom ketik selalu di bawah
    <div className="flex h-[calc(100dvh-120px)] flex-col lg:h-[calc(100dvh-72px)]">
      <PageHeader
        title="Tanya Koin"
        description="Koin membaca datamu untuk menjawab."
        action={
          <Button variant="secondary" size="sm" onClick={clearHistory}>
            Chat baru
          </Button>
        }
      />

      <div className="mt-4 grid min-h-0 flex-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-h-0 min-w-0 flex-col">
          <div ref={chatRef} className="-mx-1 min-h-0 flex-1 space-y-5 overflow-y-auto px-2 py-2">
            {messages.map((msg, i) =>
              msg.role === "user" ? (
                <div key={i} className="ml-auto w-fit max-w-[85%] bg-primary px-3 py-2 normal-case leading-tight text-ink shadow-frame">
                  {msg.image && (
                    // eslint-disable-next-line @next/next/no-img-element -- data URL dari pengguna
                    <img src={msg.image} alt="Foto yang kamu kirim" className="mb-2 max-h-48 object-cover" />
                  )}
                  {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
                </div>
              ) : (
                <div key={i} className="flex max-w-[95%] items-end gap-3">
                  <Mascot size={36} motion="blink" className="mb-1 shrink-0" />
                  <div className="min-w-0">
                    <DialogBox className="normal-case leading-[1.1]">
                      <span className="whitespace-pre-wrap">{msg.content}</span>
                    </DialogBox>
                    {msg.action && msg.action !== "answer" && (
                      <p className={cn("mt-2 text-sm", msg.action === "error" ? "text-expense" : "text-income")}>
                        {msg.action === "error" ? "! Gagal menjalankan perintah" : "> Data sudah diperbarui"}
                      </p>
                    )}
                  </div>
                </div>
              )
            )}
            {isLoading && (
              <div className="flex items-end gap-3" role="status" aria-label="Koin sedang berpikir">
                <Mascot size={36} motion="blink" className="mb-1 shrink-0 motion-safe:animate-koin-hop" />
                <DialogBox>…</DialogBox>
              </div>
            )}
            {messages.length <= 1 && !isLoading && <div className="pt-1 lg:hidden">{suggestions}</div>}
          </div>

          {imagePreview && (
            <div className="flex items-center gap-3 pt-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL dari pengguna */}
              <img src={imagePreview} alt="Foto yang akan dikirim" className="h-14 w-14 object-cover" />
              <button type="button" onClick={() => setImagePreview(null)} className="flex items-center gap-2 text-sm text-expense">
                <PixelIcon name="close" className="w-3" /> Hapus foto
              </button>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2.5 pb-1 pt-4"
          >
            <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
            <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="shrink-0 px-3">
              Foto
            </Button>
            <div className="terminal-field flex h-[46px] min-w-0 flex-1 items-center px-2.5 text-lg leading-none">
              <span aria-hidden="true" className="text-cartoon-sky">
                &gt;
              </span>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="tanya atau suruh Koin"
                aria-label="Pesan untuk Koin"
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent pl-1.5 text-cream outline-none placeholder:text-cream/45"
                disabled={isLoading}
              />
            </div>
            <Button type="submit" disabled={(!input.trim() && !imagePreview) || isLoading} className="shrink-0 px-3">
              Enter
            </Button>
          </form>
        </div>

        <aside className="hidden flex-col gap-8 lg:flex">
          <section>
            <PixelLabel tone="yellow">Coba tanya</PixelLabel>
            <div className="mt-2.5">{suggestions}</div>
          </section>
          <section>
            <PixelLabel tone="sky">Yang Koin baca</PixelLabel>
            <ul className="mt-1.5 text-muted-foreground">
              {CONTEXT_SOURCES.map((src) => (
                <li key={src}>&gt; {src}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
