-- 051 (6/12/2026, anh Quang): tin CÀO (source = 'crawl') chỉ hiện tối đa 10 ngày kể từ lần Radar thấy đầu tiên
-- (first_seen_at), dù trang nguồn còn đăng. Crawler web chuyển sang 3 ngày/lần nên phải có bước hạ HẰNG NGÀY trong DB:
-- chạy ở đây không tốn egress (không có dữ liệu đi ra khỏi Supabase).
-- Cùng luật: crawler/daily.mjs (bỏ qua tin quá hạn khi thấy lại + hạ 'gone'), crawler/db-prune.mjs.
-- Không đụng rổ hàng (ro_hang), tin Zalo, tin tự đăng.
--
-- Idempotent (chạy lại được). Hoàn tác: select cron.unschedule('ha-tin-cao-qua-han'); drop function public.ha_tin_cao_qua_han(int);

create or replace function public.ha_tin_cao_qua_han(so_ngay int default 10)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  update public.listings
     set status = 'gone'
   where source = 'crawl'
     and status = 'published'
     and first_seen_at < now() - make_interval(days => so_ngay);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.ha_tin_cao_qua_han(int) from public, anon, authenticated;

-- 05:10 giờ VN mỗi ngày (22:10 UTC): sau lượt cào 04:00 và trước mốc làm mới kho đọc trên máy 146 (05:30).
select cron.unschedule('ha-tin-cao-qua-han') where exists (select 1 from cron.job where jobname = 'ha-tin-cao-qua-han');
select cron.schedule(
  'ha-tin-cao-qua-han',
  '10 22 * * *',
  $job$select public.ha_tin_cao_qua_han(10)$job$
);
