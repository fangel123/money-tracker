"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/common/PageHeader";
import { MascotBubble } from "@/components/common/MascotBubble";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { Panel } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { PasswordInput } from "@/components/ui/password-input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema, preferencesSchema, changePasswordSchema, type ProfileFormData, type PreferencesFormData, type ChangePasswordFormData } from "@/lib/validators/auth";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useRouter, usePathname } from "next/navigation";
import { useLocaleStore, useThemeStore } from "@/store";
import { toast } from "sonner";
import { deleteAccount } from "./actions";
import { downloadCsv } from "@/lib/csv";
import { InstallCard } from "@/components/settings/InstallCard";
import { Switch } from "@/components/ui/switch";
import type { ReminderPrefs } from "@/lib/reminders";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { localNow, toDateStr } from "@/lib/payday";

interface SettingsContentProps {
  reminders: ReminderPrefs;
  payday: number | null;
  locale: "id" | "en";
  user: { id: string; email: string };
  profile: {
    full_name: string | null;
    avatar_url: string | null;
    default_currency: string;
    locale: string;
    theme: "light" | "dark" | "system";
    created_at?: string;
  } | null;
}

export function SettingsContent({ locale, user, profile, reminders: initialReminders, payday: initialPayday }: SettingsContentProps) {
  const t = useTranslations("settings");
  const ct = useTranslations("common");
  const mt = useTranslations("menu");
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [reminders, setReminders] = useState<ReminderPrefs>(initialReminders);

  // Disimpan langsung ke user_metadata akun Supabase, tanpa tombol simpan
  const toggleReminder = async (key: keyof ReminderPrefs, value: boolean) => {
    const previous = reminders;
    const next = { ...reminders, [key]: value };
    setReminders(next);
    const { error } = await createBrowserSupabaseClient().auth.updateUser({ data: { reminders: next } });
    if (error) {
      setReminders(previous);
      toast.error("Gagal menyimpan pengingat");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["reminders"] });
  };

  const [payday, setPayday] = useState<number | null>(initialPayday);
  const changePayday = async (value: string) => {
    const previous = payday;
    const next = value === "none" ? null : Number(value);
    setPayday(next);
    const { error } = await createBrowserSupabaseClient().auth.updateUser({ data: { payday: next } });
    if (error) {
      setPayday(previous);
      toast.error("Gagal menyimpan tanggal gajian");
      return;
    }
    toast.success(next ? `Tanggal gajian: ${next}` : "Tanggal gajian dihapus");
    router.refresh();
  };
  const { setLocale } = useLocaleStore();
  const { setTheme, theme } = useThemeStore();

  const supabase = createBrowserSupabaseClient();


  // Profile Form
  const profileForm = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || "",
      avatar_url: profile?.avatar_url || "",
    },
  });

  const profileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      const { error } = await supabase
        .from("profiles")
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success(t("profile.saved"));
    },
    onError: () => {
      toast.error(t("profile.error"));
    },
  });

  const handleProfileSubmit = (data: ProfileFormData) => {
    profileMutation.mutate(data);
  };

  // Preferences Form
  const preferencesForm = useForm<PreferencesFormData>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      locale: (profile?.locale as "id" | "en") || "id",
      theme: profile?.theme || "system",
    },
  });

  const preferencesMutation = useMutation({
    mutationFn: async (data: PreferencesFormData): Promise<PreferencesFormData> => {
      const { error } = await supabase
        .from("profiles")
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq("id", user.id);
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setLocale(data.locale as "id" | "en");
      setTheme(data.theme);
      // Update URL with new locale
      const newPath = pathname.replace(/^\/[a-z]{2}/, `/${data.locale}`);
      router.push(newPath);
      router.refresh();
      toast.success(t("preferences.saved"));
    },
    onError: () => {
      toast.error(t("preferences.error"));
    },
  });

  const handlePreferencesSubmit = (data: PreferencesFormData) => {
    preferencesMutation.mutate(data);
  };

  // Change Password Form
  const passwordForm = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async (data: ChangePasswordFormData) => {
      // Pastikan sandi lama benar sebelum menggantinya
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: data.current_password,
      });
      if (verifyError) throw new Error("Kata sandi saat ini salah");

      const { error } = await supabase.auth.updateUser({
        password: data.new_password,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      passwordForm.reset();
      toast.success(t("security.passwordChanged"));
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handlePasswordSubmit = (data: ChangePasswordFormData) => {
    passwordMutation.mutate(data);
  };

  // Export Data — semua transaksi ke CSV, dibuat di browser
  const [isExporting, setIsExporting] = useState(false);
  const exportData = async () => {
    setIsExporting(true);
    try {
      const { data, error } = await supabase
        .from("transactions")
        .select(
          "date, type, amount, note, category:categories(name), account:accounts!transactions_account_id_fkey(name), to_account:accounts!transactions_to_account_id_fkey(name)"
        )
        .eq("user_id", user.id)
        .order("date", { ascending: false });
      if (error) throw error;

      const typeLabel: Record<string, string> = { income: "Pemasukan", expense: "Pengeluaran", transfer: "Transfer" };
      const rows = ((data || []) as unknown as {
        date: string;
        type: string;
        amount: number;
        note: string | null;
        category: { name: string } | null;
        account: { name: string } | null;
        to_account: { name: string } | null;
      }[]).map((tx) => [
        tx.date.slice(0, 10),
        typeLabel[tx.type] ?? tx.type,
        tx.category?.name,
        tx.account?.name,
        tx.to_account?.name,
        tx.note,
        Number(tx.amount),
      ]);
      downloadCsv(`koin-export-${toDateStr(localNow())}.csv`, [
        ["Tanggal", "Tipe", "Kategori", "Akun", "Akun Tujuan", "Catatan", "Jumlah"],
        ...rows,
      ]);
      toast.success(t("data.exportSuccess"));
    } catch {
      toast.error(t("data.exportError"));
    } finally {
      setIsExporting(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push(`/${locale}/login`);
    router.refresh();
  };

  // Delete Account Dialog
  const [deleteConfirm, setDeleteConfirm] = useState("");

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== t("dangerZone.confirmDeleteWord")) {
      toast.error(t("dangerZone.confirmDelete"));
      return;
    }

    try {
      // Hapus akun lewat server action (butuh service role key, tidak bisa dari browser)
      const result = await deleteAccount();
      if (!result.success) {
        toast.error(t("dangerZone.deleteError"));
        return;
      }

      router.push(`/${locale}/login`);
      router.refresh();
    } catch {
      toast.error(t("dangerZone.deleteError"));
    }
  };

  const joined = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(locale === "en" ? "en-US" : "id-ID", { month: "long", year: "numeric" })
    : null;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("title")} description={t("subtitle")} />

      <MascotBubble
        mood={payday ? "happy" : "worried"}
        className="mt-5 lg:max-w-2xl"
        lines={[
          payday
            ? `Gajianmu tanggal ${payday}. Jatah harian aku hitung dari gajian ke gajian.`
            : "Atur tanggal gajian dulu, ya. Biar HP jatah harianku akurat.",
          "Pasang Koin di layar utama HP biar bisa catat dalam dua detik.",
          "Data kamu aman, cuma kamu yang bisa lihat.",
        ]}
      />

      <div className="mt-7 grid gap-x-10 gap-y-8 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <Panel tone="yellow" label="Gajian & pengingat">
            <FormField
              className="mt-4"
              label="Tanggal gajian"
              hint="Jatah harian dihitung dari gajian ke gajian. Sabtu/Minggu otomatis maju ke Jumat; gaji yang cair lebih awal ikut terbaca."
            >
              <Select value={payday ? String(payday) : "none"} onValueChange={changePayday}>
                <SelectTrigger aria-label="Tanggal gajian">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="none">Tidak diatur</SelectItem>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      Tanggal {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <div className="mt-5 space-y-4">
              {(
                [
                  ["budget", "Pengingat budget", "Kabari kalau budget sudah lewat batas peringatannya."],
                  ["debt", "Pengingat utang", "H-1 sebelum jatuh tempo, dan saat sudah lewat."],
                ] as const
              ).map(([key, label, hint]) => (
                <div key={key} className="flex items-center gap-4">
                  <div className="min-w-0 flex-1 leading-tight">
                    <p id={`reminder-${key}`}>{label}</p>
                    <p className="text-sm normal-case text-muted-foreground">{hint}</p>
                  </div>
                  <Switch aria-labelledby={`reminder-${key}`} checked={reminders[key]} onCheckedChange={(v) => toggleReminder(key, v)} />
                </div>
              ))}
            </div>
          </Panel>

          <div id="preferensi" className="scroll-mt-6">
            <Panel tone="sky" label={t("preferences.title")}>
              <form onSubmit={preferencesForm.handleSubmit(handlePreferencesSubmit)} className="mt-4 flex flex-col gap-5">
                <FormField label={t("preferences.languageLabel")}>
                  <PillTabs
                    stretch
                    label={t("preferences.languageLabel")}
                    value={preferencesForm.watch("locale")}
                    onChange={(value) => preferencesForm.setValue("locale", value)}
                    options={[
                      { value: "id", label: "Indonesia" },
                      { value: "en", label: "English" },
                    ]}
                  />
                </FormField>
                <FormField label={t("preferences.themeLabel")}>
                  <PillTabs
                    stretch
                    label={t("preferences.themeLabel")}
                    value={preferencesForm.watch("theme")}
                    onChange={(value) => preferencesForm.setValue("theme", value)}
                    options={[
                      { value: "light", label: mt("themeLight") },
                      { value: "dark", label: mt("themeDark") },
                      { value: "system", label: mt("themeSystem") },
                    ]}
                  />
                </FormField>
                <Button type="submit" className="mb-1" disabled={preferencesMutation.isPending}>
                  {preferencesMutation.isPending ? t("preferences.saving") : t("preferences.save")}
                </Button>
              </form>
            </Panel>
          </div>

          <InstallCard />
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <Panel tone="green" label={t("profile.title")} right={joined && `Sejak ${joined}`}>
            <form onSubmit={profileForm.handleSubmit(handleProfileSubmit)} className="mt-4 flex flex-col gap-5">
              <FormField label={t("profile.nameLabel")} htmlFor="full_name" error={profileForm.formState.errors.full_name?.message}>
                <Input {...profileForm.register("full_name")} id="full_name" placeholder={t("profile.namePlaceholder")} />
              </FormField>
              <FormField label={t("profile.emailLabel")} htmlFor="email" hint={t("profile.emailNote")}>
                <Input id="email" value={user.email} disabled />
              </FormField>
              <Button type="submit" className="mb-1" disabled={profileMutation.isPending}>
                {profileMutation.isPending ? t("profile.saving") : "Simpan profil"}
              </Button>
            </form>
          </Panel>

          <Panel label={t("security.title")}>
            <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="mt-4 flex flex-col gap-5">
              {(
                [
                  ["current_password", "Sandi sekarang", "current-password", undefined],
                  ["new_password", "Sandi baru", "new-password", t("security.newPasswordNote")],
                  ["confirm_password", "Ulangi sandi baru", "new-password", undefined],
                ] as const
              ).map(([name, label, autoComplete, hint]) => (
                <FormField key={name} label={label} htmlFor={name} hint={hint} error={passwordForm.formState.errors[name]?.message}>
                  <PasswordInput {...passwordForm.register(name)} id={name} autoComplete={autoComplete} />
                </FormField>
              ))}
              <Button type="submit" variant="secondary" className="mb-1" disabled={passwordMutation.isPending}>
                {passwordMutation.isPending ? t("security.updating") : "Ganti sandi"}
              </Button>
            </form>
          </Panel>

          <Panel tone="yellow" label={t("data.title")}>
            <p className="mt-2 text-sm normal-case text-muted-foreground">Unduh semua transaksi ke file CSV.</p>
            <div className="mt-3 flex gap-2.5 pb-1">
              <Button onClick={exportData} disabled={isExporting} variant="yellow" className="flex-1">
                {isExporting ? "Mengekspor…" : "Ekspor CSV"}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={handleSignOut}>
                Keluar
              </Button>
            </div>
          </Panel>

          <Panel tone="pink" label={t("dangerZone.title")}>
            <p className="mt-2 text-sm normal-case text-muted-foreground">Hapus akun dan semua data secara permanen.</p>
            <FormField className="mt-4" label={t("dangerZone.confirmDelete")} htmlFor="delete_confirm">
              <Input
                id="delete_confirm"
                type="text"
                placeholder={t("dangerZone.confirmDeleteWord")}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
              />
            </FormField>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="mb-1 mt-4 w-full" disabled={deleteConfirm !== t("dangerZone.confirmDeleteWord")}>
                  {t("dangerZone.deleteAccountButton")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("dangerZone.deleteAccountTitle")}</AlertDialogTitle>
                  <AlertDialogDescription>{t("dangerZone.deleteAccountDescription")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{ct("cancel")}</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteAccount} disabled={deleteConfirm !== t("dangerZone.confirmDeleteWord")}>
                    {t("dangerZone.deleteAccountButton")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </Panel>
        </div>
      </div>
    </div>
  );
}
