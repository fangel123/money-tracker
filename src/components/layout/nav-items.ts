export interface NavItem {
  /** Kunci di messages: nav.<key> (dan menu.hint.<key> untuk item di halaman Menu). */
  key: string;
  href: string;
}

/** Lima tab bawah di HP; di desktop jadi kelompok pertama di sidebar. */
export const PRIMARY_NAV: NavItem[] = [
  { key: "base", href: "/dashboard" },
  { key: "wallet", href: "/accounts" },
  { key: "log", href: "/transactions" },
  { key: "quest", href: "/quest" },
];

/** Sisanya: daftar di halaman Menu (HP) dan kelompok kedua di sidebar (desktop). */
export const MENU_NAV: NavItem[] = [
  { key: "check", href: "/check" },
  { key: "held", href: "/held" },
  { key: "budgets", href: "/budgets" },
  { key: "goals", href: "/goals" },
  { key: "debts", href: "/debts" },
  { key: "split", href: "/split" },
  { key: "recurring", href: "/recurring" },
  { key: "planner", href: "/planner" },
  { key: "statistics", href: "/statistics" },
  { key: "categories", href: "/categories" },
  { key: "scanner", href: "/scanner" },
  { key: "advisor", href: "/ai-advisor" },
  { key: "settings", href: "/settings" },
];

export function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}
