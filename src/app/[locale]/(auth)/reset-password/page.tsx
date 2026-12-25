"use client";

import { useEffect, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, type ResetPasswordFormData } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { FormField, FormMessage } from "@/components/common/FormField";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type LinkStatus = "verifying" | "valid" | "invalid";

export default function ResetPasswordPage() {
  const router = useRouter();
  const t = useTranslations("auth.resetPassword");
  const [status, setStatus] = useState<LinkStatus>("verifying");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError: setFormError,
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  // Link dari email membawa ?code=... (PKCE) atau #access_token=... (implicit).
  // Browser client otomatis menukarnya jadi sesi saat inisialisasi;
  // getSession() menunggu proses itu selesai.
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    let cancelled = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) {
        setStatus("valid");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return;
      setStatus((prev) => (prev === "valid" || session ? "valid" : "invalid"));
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const onSubmit = async (data: ResetPasswordFormData) => {
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password: data.password });

      if (error) {
        setFormError("root", { message: t("error") });
        return;
      }

      setSuccess(true);
      router.refresh();
      router.push("/dashboard");
    } catch {
      setFormError("root", { message: t("error") });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-pixel text-[13px] leading-relaxed text-gold">{t("title")}</h1>
        <p className="mt-0.5 normal-case text-muted-foreground">{t("subtitle")}</p>
      </div>

      {status === "verifying" && (
        <p className="text-center text-sm text-muted-foreground" role="status">
          {t("verifying")}
        </p>
      )}

      {status === "invalid" && (
        <div className="space-y-4">
          <FormMessage tone="error">{t("invalidLink")}</FormMessage>
          <Button asChild className="w-full" size="lg">
            <Link href="/forgot-password">{t("requestNewLink")}</Link>
          </Button>
        </div>
      )}

      {status === "valid" && success && (
        <FormMessage tone="success">{t("success")}</FormMessage>
      )}

      {status === "valid" && !success && (
        <>
          {/* Error message */}
          {errors.root && (
            <FormMessage tone="error">{errors.root.message}</FormMessage>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label={t("passwordLabel")} htmlFor="password" error={errors.password?.message}>
          <PasswordInput
            {...register("password")}
            id="password"
            disabled={isLoading}
            autoComplete="new-password"
          />
        </FormField>
        <FormField label={t("confirmLabel")} htmlFor="confirm_password" error={errors.confirm_password?.message}>
          <PasswordInput
            {...register("confirm_password")}
            id="confirm_password"
            disabled={isLoading}
            autoComplete="new-password"
          />
        </FormField>

            {/* Submit */}
            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? t("submitting") : t("submit")}
            </Button>
          </form>
        </>
      )}

      {/* Back to login */}
      <p className="text-center text-sm normal-case text-muted-foreground">
        <Link href="/login" className="text-signal">
          {t("backToLogin")}
        </Link>
      </p>
    </div>
  );
}
