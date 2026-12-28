-- Pendaftaran akun baru gagal: handle_new_user() membuat 3 dompet awal sebelum ada yang login,
-- tetapi pemicu ini selalu menimpa user_id dengan auth.uid(), yang saat itu masih NULL.
-- Pengguna yang sedang login tetap hanya bisa membuat dompet atas namanya sendiri.
create or replace function public.set_user_id_on_accounts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.user_id := coalesce(auth.uid(), new.user_id);
  return new;
end;
$$;
