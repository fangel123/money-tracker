"use client";

import { useTranslations, useLocale } from "next-intl";
import { useThemeStore, useLocaleStore } from "@/store";
import { usePathname, useRouter } from "@/i18n/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { PillTabs } from "@/components/common/PillTabs";
import type { Locale } from "@/i18n/routing";

/** Tema siang/malam/otomatis. */
export function ThemeTabs({ short }: { short?: boolean }) {
  const t = useTranslations();
  const { theme, setTheme } = useThemeStore();
  return (
    <PillTabs
      label={t("common.theme")}
      stretch
      className={short ? "gap-1.5 [&>button]:px-2" : undefined}
      value={theme}
      onChange={setTheme}
      options={[
        { value: "light", label: t("menu.themeLight") },
        { value: "dark", label: t("menu.themeDark") },
        { value: "system", label: short ? "Auto" : t("menu.themeSystem") },
      ]}
    />
  );
}

/** Bahasa aplikasi; pindah ke alamat halaman yang sama dalam bahasa lain. */
export function LocaleTabs({ short }: { short?: boolean }) {
  const t = useTranslations();
  const active = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const { setLocale } = useLocaleStore();
  return (
    <PillTabs
      label={t("common.language")}
      stretch
      value={active}
      onChange={(locale: Locale) => {
        setLocale(locale);
        router.replace(pathname, { locale });
      }}
      options={[
        { value: "id", label: short ? "ID" : "Indonesia" },
        { value: "en", label: short ? "EN" : "English" },
      ]}
    />
  );
}

export function useSignOut() {
  const router = useRouter();
  return async () => {
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };
}
