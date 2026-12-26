ALTER TABLE public.documents
  ADD COLUMN page_settings jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.documents
  ADD CONSTRAINT documents_page_settings_shape
  CHECK (jsonb_typeof(page_settings) = 'object' AND octet_length(page_settings::text) <= 1000);

GRANT UPDATE (page_settings) ON public.documents TO authenticated;