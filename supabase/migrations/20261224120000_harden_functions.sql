-- Rekomendasi Supabase Security Advisor:
-- 1) Kunci search_path fungsi supaya tidak bisa dibajak lewat schema lain.
-- 2) Fungsi trigger SECURITY DEFINER tidak perlu bisa dipanggil langsung lewat /rest/v1/rpc.
--    Trigger tetap jalan normal; hak EXECUTE hanya dicek saat CREATE TRIGGER.

alter function public.handle_new_user() set search_path = public;
alter function public.update_updated_at_column() set search_path = public;
alter function public.update_account_balance() set search_path = public;
alter function public.set_user_id_on_accounts() set search_path = public;
alter function public.reset_planner_item_on_transaction_delete() set search_path = public;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.update_account_balance() from public, anon, authenticated;
revoke execute on function public.set_user_id_on_accounts() from public, anon, authenticated;
revoke execute on function public.reset_planner_item_on_transaction_delete() from public, anon, authenticated;
