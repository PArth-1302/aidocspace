-- Doorbell: tell people who have a document open that it changed. The event carries no data;
-- they re-read the document through the normal access rules.
CREATE FUNCTION public.ring_document_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    _id := OLD.id;
  ELSE
    _id := NEW.id;
  END IF;
  PERFORM realtime.send('{}'::jsonb, 'changed', 'document:' || _id::text, true);
  RETURN NULL;
END;
$$;

CREATE FUNCTION public.ring_document_access_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    _id := OLD.document_id;
  ELSE
    _id := NEW.document_id;
  END IF;
  PERFORM realtime.send('{}'::jsonb, 'changed', 'document:' || _id::text, true);
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.ring_document_changed() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ring_document_access_changed() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER documents_ring_changed
AFTER UPDATE OR DELETE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.ring_document_changed();

CREATE TRIGGER document_shares_ring_changed
AFTER INSERT OR UPDATE OR DELETE ON public.document_shares
FOR EACH ROW EXECUTE FUNCTION public.ring_document_access_changed();

-- Only people who can open a document may join its live topic.
CREATE POLICY "Document members listen to their document topic"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  (SELECT realtime.topic()) IN (
    SELECT 'document:' || id::text FROM public.owned_document_ids() AS id
    UNION ALL
    SELECT 'document:' || id::text FROM public.shared_document_ids() AS id
  )
);

-- ...and only they may announce that they are present in it. Nothing else can be sent.
CREATE POLICY "Document members announce presence in their document topic"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (
  extension = 'presence'
  AND (SELECT realtime.topic()) IN (
    SELECT 'document:' || id::text FROM public.owned_document_ids() AS id
    UNION ALL
    SELECT 'document:' || id::text FROM public.shared_document_ids() AS id
  )
);