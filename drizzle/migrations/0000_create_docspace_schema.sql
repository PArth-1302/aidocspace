-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX profiles_email_lower_idx ON public.profiles (lower(email));
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Documents
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Untitled document' CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  content jsonb NOT NULL DEFAULT '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX documents_owner_updated_idx ON public.documents (owner_id, updated_at DESC);
GRANT SELECT, DELETE ON public.documents TO authenticated;
GRANT INSERT (title, content) ON public.documents TO authenticated;
GRANT UPDATE (title, content) ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Shares
CREATE TABLE public.document_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'editor')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, user_id)
);
CREATE INDEX document_shares_user_idx ON public.document_shares (user_id, document_id);
GRANT SELECT, DELETE ON public.document_shares TO authenticated;
GRANT UPDATE (role) ON public.document_shares TO authenticated;
GRANT ALL ON public.document_shares TO service_role;
ALTER TABLE public.document_shares ENABLE ROW LEVEL SECURITY;

-- Helper functions (security definer so policies never recurse into each other)
CREATE FUNCTION public.owned_document_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.documents WHERE owner_id = auth.uid()
$$;
CREATE FUNCTION public.shared_document_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT document_id FROM public.document_shares WHERE user_id = auth.uid()
$$;
CREATE FUNCTION public.editable_document_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT document_id FROM public.document_shares WHERE user_id = auth.uid() AND role = 'editor'
$$;
CREATE FUNCTION public.related_user_ids() RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT d.owner_id FROM public.documents d
    JOIN public.document_shares s ON s.document_id = d.id
    WHERE s.user_id = auth.uid()
  UNION
  SELECT s.user_id FROM public.document_shares s
    JOIN public.documents d ON d.id = s.document_id
    WHERE d.owner_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.owned_document_ids(), public.shared_document_ids(), public.editable_document_ids(), public.related_user_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owned_document_ids(), public.shared_document_ids(), public.editable_document_ids(), public.related_user_ids() TO authenticated, service_role;

-- Policies
CREATE POLICY "Read own and related profiles" ON public.profiles FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR id IN (select public.related_user_ids()));
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE POLICY "Read owned and shared documents" ON public.documents FOR SELECT TO authenticated
  USING (owner_id = (select auth.uid()) OR id IN (select public.shared_document_ids()));
CREATE POLICY "Create own documents" ON public.documents FOR INSERT TO authenticated
  WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Owners and editors update documents" ON public.documents FOR UPDATE TO authenticated
  USING (owner_id = (select auth.uid()) OR id IN (select public.editable_document_ids()))
  WITH CHECK (owner_id = (select auth.uid()) OR id IN (select public.editable_document_ids()));
CREATE POLICY "Owners delete documents" ON public.documents FOR DELETE TO authenticated
  USING (owner_id = (select auth.uid()));

CREATE POLICY "Owners and recipients read shares" ON public.document_shares FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR document_id IN (select public.owned_document_ids()));
CREATE POLICY "Owners change share roles" ON public.document_shares FOR UPDATE TO authenticated
  USING (document_id IN (select public.owned_document_ids()))
  WITH CHECK (document_id IN (select public.owned_document_ids()));
CREATE POLICY "Owners remove shares, recipients leave" ON public.document_shares FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()) OR document_id IN (select public.owned_document_ids()));

-- Share by email: only the owner may call it for their document
CREATE FUNCTION public.share_document(_document_id uuid, _email text, _role text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _target uuid;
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
  SELECT id INTO _target FROM public.profiles WHERE lower(email) = lower(btrim(_email));
  IF _target IS NULL THEN
    RETURN 'not_found';
  END IF;
  IF _target = _uid THEN
    RETURN 'self';
  END IF;
  INSERT INTO public.document_shares (document_id, user_id, role)
  VALUES (_document_id, _target, _role)
  ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role;
  RETURN 'shared';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.share_document(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.share_document(uuid, text, text) TO authenticated, service_role;

-- Triggers
CREATE FUNCTION public.touch_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;
CREATE TRIGGER documents_touch_updated_at BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE FUNCTION public.handle_new_user() RETURNS trigger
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
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
