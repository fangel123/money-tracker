import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNav } from "@/components/layout/BottomNav";
import { PageTransition } from "@/components/layout/PageTransition";
import { ReminderNotifier } from "@/components/layout/ReminderNotifier";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    // Tanpa warna latar di sini: grid piksel digambar di <body>
    <div className="flex h-[100dvh] overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-h-0 flex-1 overflow-y-auto">
          <PageTransition className="mx-auto flex min-h-full w-full max-w-[1240px] flex-col px-5 pb-6 pt-[22px] lg:px-10 lg:pb-10 lg:pt-8">
            {children}
          </PageTransition>
        </main>
        <BottomNav />
      </div>
      <ReminderNotifier />
    </div>
  );
}
