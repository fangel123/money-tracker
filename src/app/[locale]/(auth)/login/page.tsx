"use client";

import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginFormData } from "@/lib/validators/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormField, FormMessage } from "@/components/common/FormField";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";

const SERVER_DOWN = "Server Koin sedang tidak bisa dihubungi. Tunggu sebentar lalu coba lagi.";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError: setFormError,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      remember: false,
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (authError) {
        // Jangan bilang "salah" kalau sebenarnya server-nya yang tidak bisa dihubungi
        setFormError("root", { message: isAuthRetryableFetchError(authError) ? SERVER_DOWN : "Email atau kata sandi salah" });
        setIsLoading(false);
        return;
      }

      // Berhasil login, refresh router untuk memastikan cookies terbaru terbaca
      router.refresh();
      // Pindah ke dashboard
      router.push("/dashboard");
    } catch {
      setFormError("root", { message: SERVER_DOWN });
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-pixel text-[13px] leading-relaxed text-gold">Masuk</h1>
        <p className="mt-0.5 normal-case text-muted-foreground">Selamat datang lagi! Koin sudah nungguin kamu.</p>
      </div>

      {/* Error message */}
      {errors.root && (
        <FormMessage tone="error">{errors.root.message}</FormMessage>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
        <FormField label="Kata sandi" htmlFor="password" error={errors.password?.message}
          action={
            <Link href="/forgot-password" className="text-sm normal-case text-signal">
              Lupa kata sandi?
            </Link>
          }
        >
          <PasswordInput
            {...register("password")}
            id="password"
            placeholder="Masukkan kata sandi"
            disabled={isLoading}
            autoComplete="current-password"
          />
        </FormField>
        <label className="flex cursor-pointer items-center gap-2.5">
          <input type="checkbox" {...register("remember")} className="h-5 w-5 accent-[#5ce07a]" />
          <span className="text-sm">Ingat saya</span>
        </label>

        {/* Submit */}
        <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
          {isLoading ? "Memuat..." : "Masuk"}
        </Button>
      </form>

      {/* Register link */}
      <p className="text-center text-sm normal-case text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/register" className="text-signal">
          Daftar di sini
        </Link>
      </p>
    </div>
  );
}