"use client";

import { useEffect } from "react";
import { useReminders } from "@/hooks/use-reminders";

const NOTIFIED_KEY = "koin-notified-reminders";

/** Tanpa tampilan: meneruskan pengingat baru jadi notifikasi browser (kalau diizinkan). Dipasang sekali di layout. */
export function ReminderNotifier() {
  const { data: reminders } = useReminders();

  // Tiap pengingat cukup sekali (id-nya sudah memuat tanggal/periode)
  useEffect(() => {
    if (!reminders?.length || !("Notification" in window) || Notification.permission !== "granted") return;
    let notified: string[] = [];
    try {
      notified = JSON.parse(localStorage.getItem(NOTIFIED_KEY) || "[]");
    } catch {
      notified = [];
    }
    const fresh = reminders.filter((r) => !notified.includes(r.id));
    if (fresh.length === 0) return;
    for (const r of fresh) {
      try {
        new Notification(r.title, { body: r.detail, icon: "/icon-192.png", tag: r.id });
      } catch {
        // Beberapa browser (mis. Android Chrome) hanya mengizinkan notifikasi lewat service worker
      }
    }
    try {
      localStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notified, ...fresh.map((r) => r.id)].slice(-100)));
    } catch {
      // abaikan storage penuh / diblokir
    }
  }, [reminders]);

  return null;
}
