"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, type ForgotPasswordFormData } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormMessage } from "@/components/common/FormField";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function ForgotPasswordPage() {
  const locale = useLocale();
  const t = useTranslations("auth.forgotPassword");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError: setFormError,
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/${locale}/reset-password`,
      });

      if (error) {
        setFormError("root", { message: t("error") });
        return;
      }

      setSuccess(true);
    } catch {
      setFormError("root", { message: "Gagal mengirim link reset" });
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

      {success ? (
        <FormMessage tone="success">{t("success")}</FormMessage>
      ) : (
        <>
          {/* Error message */}
          {errors.root && (
            <FormMessage tone="error">{errors.root.message}</FormMessage>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label={t("emailLabel")} htmlFor="email" error={errors.email?.message}>
          <Input
            {...register("email")}
            id="email"
            type="email"
            disabled={isLoading}
            autoComplete="email"
          />
        </FormField>

            {/* Submit */}
            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading ? "Mengirim..." : t("submit")}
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