ALTER TABLE public.document_invites
  ADD COLUMN token text NOT NULL
  DEFAULT (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
  CHECK (token ~ '^[0-9a-f]{64}$');
CREATE UNIQUE INDEX document_invites_token_idx ON public.document_invites (token);

-- Sign-up emails are not verified, so an email address alone must never turn an invite into access.
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;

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
  RETURN NEW;
END;
$$;

DROP FUNCTION IF EXISTS public.handle_user_confirmed();
DROP FUNCTION IF EXISTS public.claim_document_invites(uuid, text);

-- The secret link is the proof: whoever is signed in and holds it gets the invited access, once.
CREATE FUNCTION public.accept_document_invite(_token text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _invite public.document_invites%ROWTYPE;
  _owner uuid;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;
  IF _token IS NULL OR _token !~ '^[0-9a-f]{64}$' THEN
    RETURN NULL;
  END IF;
  SELECT * INTO _invite FROM public.document_invites WHERE token = _token FOR UPDATE;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  SELECT owner_id INTO _owner FROM public.documents WHERE id = _invite.document_id;
  IF _owner = _uid THEN
    RETURN _invite.document_id;
  END IF;
  INSERT INTO public.document_shares (document_id, user_id, role)
  VALUES (_invite.document_id, _uid, _invite.role)
  ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role;
  DELETE FROM public.document_invites WHERE id = _invite.id;
  RETURN _invite.document_id;
END;
$$;
REVOKE ALL ON FUNCTION public.accept_document_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_document_invite(text) TO authenticated;