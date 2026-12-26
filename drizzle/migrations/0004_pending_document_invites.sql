CREATE TABLE public.document_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254),
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'editor')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, email)
);
CREATE INDEX document_invites_email_idx ON public.document_invites (email);

REVOKE ALL ON public.document_invites FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.document_invites TO authenticated;
GRANT UPDATE (role) ON public.document_invites TO authenticated;
GRANT ALL ON public.document_invites TO service_role;
ALTER TABLE public.document_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read pending invites" ON public.document_invites FOR SELECT TO authenticated
  USING (document_id IN (select public.owned_document_ids()));
CREATE POLICY "Owners change pending invite roles" ON public.document_invites FOR UPDATE TO authenticated
  USING (document_id IN (select public.owned_document_ids()))
  WITH CHECK (document_id IN (select public.owned_document_ids()));
CREATE POLICY "Owners remove pending invites" ON public.document_invites FOR DELETE TO authenticated
  USING (document_id IN (select public.owned_document_ids()));

-- Turns the pending invites for an email address into real access for the account that owns it.
CREATE FUNCTION public.claim_document_invites(_user_id uuid, _email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _clean text := lower(btrim(coalesce(_email, '')));
BEGIN
  IF _clean = '' THEN
    RETURN;
  END IF;
  INSERT INTO public.document_shares (document_id, user_id, role)
  SELECT i.document_id, _user_id, i.role
  FROM public.document_invites i
  JOIN public.documents d ON d.id = i.document_id
  WHERE i.email = _clean AND d.owner_id <> _user_id
  ON CONFLICT (document_id, user_id) DO NOTHING;
  DELETE FROM public.document_invites WHERE email = _clean;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_document_invites(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _name text := left(btrim(coalesce(NEW.raw_user_meta_data->>'display_name', '')), 80);
BEGIN
  IF _name = '' THEN
    _name := left(coalesce(nullif(split_part(coalesce(NEW.email, ''), '@', 1), ''), 'User'), 80);
  END IF;
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, coalesce(NEW.email, ''), _name)
  ON CONFLICT (id) DO NOTHING;
  IF NEW.email_confirmed_at IS NOT NULL THEN
    BEGIN
      PERFORM public.claim_document_invites(NEW.id, NEW.email);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'claim_document_invites failed for %: %', NEW.id, SQLERRM;
    END;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.handle_user_confirmed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    PERFORM public.claim_document_invites(NEW.id, NEW.email);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'claim_document_invites failed for %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_user_confirmed() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_confirmed AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.handle_user_confirmed();

-- Share by email: an existing account gets access now, any other address gets a pending invite.
CREATE OR REPLACE FUNCTION public.share_document(_document_id uuid, _email text, _role text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _target uuid;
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
  SELECT id INTO _target FROM public.profiles WHERE lower(email) = _clean;
  IF _target = _uid THEN
    RETURN 'self';
  END IF;
  IF _target IS NOT NULL THEN
    INSERT INTO public.document_shares (document_id, user_id, role)
    VALUES (_document_id, _target, _role)
    ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role;
    DELETE FROM public.document_invites WHERE document_id = _document_id AND email = _clean;
    RETURN 'shared';
  END IF;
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