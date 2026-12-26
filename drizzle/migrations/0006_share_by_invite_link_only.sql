CREATE OR REPLACE FUNCTION public.share_document(_document_id uuid, _email text, _role text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _clean text := lower(btrim(coalesce(_email, '')));
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;
  IF _role NOT IN ('viewer', 'editor') THEN
    RAISE EXCEPTION 'Invalid role' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.documents WHERE id = _document_id AND owner_id = _uid) THEN
    RAISE EXCEPTION 'Only the owner can share this document' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = _uid AND lower(email) = _clean) THEN
    RETURN 'self';
  END IF;
  -- Someone who already has access under that address: only their role changes.
  UPDATE public.document_shares s SET role = _role
  FROM public.profiles p
  WHERE s.document_id = _document_id AND p.id = s.user_id AND lower(p.email) = _clean;
  IF FOUND THEN
    DELETE FROM public.document_invites WHERE document_id = _document_id AND email = _clean;
    RETURN 'shared';
  END IF;
  -- Sign-up emails are unverified, so an address is never resolved to an account here:
  -- new access is only handed out through the invite's secret link.
  IF char_length(_clean) > 254 OR _clean !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RETURN 'invalid';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.document_invites WHERE document_id = _document_id AND email = _clean)
     AND (SELECT count(*) FROM public.document_invites WHERE document_id = _document_id) >= 100 THEN
    RETURN 'limit';
  END IF;
  INSERT INTO public.document_invites (document_id, email, role)
  VALUES (_document_id, _clean, _role)
  ON CONFLICT (document_id, email) DO UPDATE SET role = EXCLUDED.role;
  RETURN 'invited';
END;
$$;