import {
  LayoutGrid,
  ArrowRightLeft,
  Target,
  Wallet,
  Flag,
  Coins,
  CalendarDays,
  BarChart3,
  ScanLine,
  MessageSquare,
  Settings,
  Tags,
  Repeat,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Sticker color used in the "Lainnya" sheet and dashboard menu. */
  color: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid, color: "#5ce07a" },
  { label: "Transaksi", href: "/transactions", icon: ArrowRightLeft, color: "#5ad1ff" },
  { label: "Rutin", href: "/recurring", icon: Repeat, color: "#b49cff" },
  { label: "Budget", href: "/budgets", icon: Target, color: "#ffd23f" },
  { label: "Akun", href: "/accounts", icon: Wallet, color: "#5ce07a" },
  { label: "Goals", href: "/goals", icon: Flag, color: "#7ef0c8" },
  { label: "Utang", href: "/debts", icon: Coins, color: "#ff6fa1" },
  { label: "Kategori", href: "/categories", icon: Tags, color: "#ff6fa1" },
  { label: "Rencana", href: "/planner", icon: CalendarDays, color: "#b49cff" },
  { label: "Statistik", href: "/statistics", icon: BarChart3, color: "#ff9f43" },
  { label: "Scanner", href: "/scanner", icon: ScanLine, color: "#5ad1ff" },
  { label: "AI Advisor", href: "/ai-advisor", icon: MessageSquare, color: "#ffffff" },
  { label: "Pengaturan", href: "/settings", icon: Settings, color: "#c9c3ef" },
];

export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function pageTitleFor(pathname: string) {
  if (pathname.startsWith("/transactions/new")) return "Catat Transaksi";
  if (pathname.includes("/edit")) return "Ubah Transaksi";
  if (pathname.startsWith("/categories")) return "Kategori";
  return NAV_ITEMS.find((item) => isNavActive(pathname, item.href))?.label ?? "Koin";
}
