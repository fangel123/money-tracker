"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterFormData } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormField, FormMessage } from "@/components/common/FormField";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError: setFormError,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.full_name,
          },
        },
      });

      if (authError) {
        setFormError("root", { message: authError.message || "Gagal mendaftar. Silakan coba lagi." });
        return;
      }

      router.push("/login?registered=true");
      router.refresh();
    } catch {
      setFormError("root", { message: "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-pixel text-[13px] leading-relaxed text-gold">Player baru</h1>
        <p className="mt-0.5 normal-case text-muted-foreground">Buat akun, lalu mulai dari level 1.</p>
      </div>

      {/* Error message */}
      {errors.root && (
        <FormMessage tone="error">{errors.root.message}</FormMessage>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField label="Nama" htmlFor="full_name" error={errors.full_name?.message}>
          <Input
            {...register("full_name")}
            id="full_name"
            type="text"
            placeholder="Nama kamu"
            disabled={isLoading}
            autoComplete="name"
          />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            {...register("email")}
            id="email"
            type="email"
            placeholder="anda@email.com"
            disabled={isLoading}
            autoComplete="email"
          />
        </FormField>
        <FormField label="Kata sandi" htmlFor="password" error={errors.password?.message}>
          <PasswordInput
            {...register("password")}
            id="password"
            placeholder="Minimal 8 karakter"
            disabled={isLoading}
            autoComplete="new-password"
          />
        </FormField>
        <FormField label="Ulangi kata sandi" htmlFor="confirm_password" error={errors.confirm_password?.message}>
          <PasswordInput
            {...register("confirm_password")}
            id="confirm_password"
            placeholder="Ulangi kata sandi"
            disabled={isLoading}
            autoComplete="new-password"
          />
        </FormField>

        {/* Submit */}
        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
          {isLoading ? "Memuat..." : "Daftar"}
        </Button>
      </form>

      {/* Login link */}
      <p className="text-center text-sm normal-case text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/login" className="text-signal">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}