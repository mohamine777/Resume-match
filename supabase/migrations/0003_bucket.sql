-- =====================================================================
-- 0003_bucket.sql — Private storage for resumes
-- Bucket is PRIVATE: files only served via short-lived signed URLs.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880, -- 5 MB
  array['application/pdf']
) on conflict (id) do nothing;

-- ---------------------------------------------------------------
-- policies: users can list/read/upload/delete only their OWN prefix
-- ---------------------------------------------------------------
create policy "own resumes read" on storage.objects
  for select using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "own resumes insert" on storage.objects
  for insert with check (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "own resumes delete" on storage.objects
  for delete using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "own resumes update" on storage.objects
  for update using (
    bucket_id = 'resumes'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
