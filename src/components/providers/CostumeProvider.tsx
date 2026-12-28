"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { CostumeId } from "@/lib/costumes";

interface CostumeContextValue {
  costume: CostumeId;
  setCostume: (id: CostumeId) => void;
}

// Di luar aplikasi (halaman login, 404) Koin tampil polos
const CostumeContext = createContext<CostumeContextValue>({ costume: "plain", setCostume: () => {} });

export const useCostume = () => useContext(CostumeContext);

/** Kostum yang sedang dipakai, supaya semua Koin di aplikasi ikut berganti sekaligus. */
export function CostumeProvider({ initial, children }: { initial: CostumeId; children: React.ReactNode }) {
  const [costume, setCostume] = useState(initial);
  const value = useMemo(() => ({ costume, setCostume }), [costume]);
  return <CostumeContext.Provider value={value}>{children}</CostumeContext.Provider>;
}
