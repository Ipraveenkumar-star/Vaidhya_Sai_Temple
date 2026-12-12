-- =====================================================================
-- 0005_storage.sql — photo storage ("gallery" bucket)
-- Public can VIEW photos by link. Only editors / super admins can upload.
-- Limits: 5 MB per file, JPEG / PNG / WebP only.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "gallery staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery' and public.has_role('super_admin', 'editor'));
create policy "gallery staff replace" on storage.objects for update to authenticated
  using (bucket_id = 'gallery' and public.has_role('super_admin', 'editor'))
  with check (bucket_id = 'gallery' and public.has_role('super_admin', 'editor'));
create policy "gallery staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'gallery' and public.has_role('super_admin', 'editor'));
