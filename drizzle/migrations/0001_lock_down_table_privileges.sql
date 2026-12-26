REVOKE ALL ON public.profiles, public.documents, public.document_shares FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;

GRANT SELECT, DELETE ON public.documents TO authenticated;
GRANT INSERT (title, content) ON public.documents TO authenticated;
GRANT UPDATE (title, content) ON public.documents TO authenticated;

GRANT SELECT, DELETE ON public.document_shares TO authenticated;
GRANT UPDATE (role) ON public.document_shares TO authenticated;