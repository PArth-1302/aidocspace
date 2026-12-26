import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";

import { DocumentEditor } from "@/components/document-editor";
import { DocumentNotFound, RouteError } from "@/components/route-states";
import { useDocumentLive, type LiveReason } from "@/hooks/use-document-live";
import { documentKeys, documentQuery, isDocumentId } from "@/lib/documents";
import { profileQuery } from "@/lib/profile";

export const Route = createFileRoute("/_authenticated/d/$docId")({
  loader: async ({ context, params }) => {
    if (!isDocumentId(params.docId)) throw notFound();
    const doc = await context.queryClient.ensureQueryData(
      documentQuery(params.docId, context.user.id),
    );
    if (!doc) throw notFound();
  },
  head: () => ({
    meta: [{ title: "Document — DocSpace" }, { name: "robots", content: "noindex" }],
  }),
  component: DocumentPage,
  errorComponent: RouteError,
  notFoundComponent: DocumentNotFound,
});

const LIVE_FRESH_MS = 10_000;
const LIVE_POLL_MS = 60_000;
const OFFLINE_POLL_MS = 10_000;

function DocumentPage() {
  const { docId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [reloadKey, setReloadKey] = useState(0);
  const profile = useQuery(profileQuery(user.id));

  // A collaborator's saves and access changes are announced live; re-read the document then.
  const handleChanged = useCallback(
    (reason: LiveReason) => {
      const queryKey = documentKeys.detail(docId, user.id);
      if (reason === "join") {
        // The copy that was just loaded is still fresh.
        const state = queryClient.getQueryState(queryKey);
        const fresh = state && Date.now() - state.dataUpdatedAt < LIVE_FRESH_MS;
        if (!state || fresh || state.fetchStatus === "fetching") return;
      }
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: documentKeys.shares(docId) });
    },
    [queryClient, docId, user.id],
  );
  // Someone whose access was removed leaves the live topic; the background re-check goes on.
  const [available, setAvailable] = useState(true);
  const { people, live } = useDocumentLive({
    documentId: docId,
    userId: user.id,
    name: profile.data?.displayName || user.email.split("@")[0] || "",
    enabled: available,
    onChanged: handleChanged,
  });

  // Background re-check: a slow safety net while live, the only source of updates when not.
  const { data: doc } = useSuspenseQuery({
    ...documentQuery(docId, user.id),
    refetchInterval: live ? LIVE_POLL_MS : OFFLINE_POLL_MS,
  });
  const hasAccess = doc != null;
  useEffect(() => setAvailable(hasAccess), [hasAccess]);

  if (!doc) return <DocumentNotFound />;

  return (
    <DocumentEditor
      key={`${docId}:${reloadKey}`}
      document={doc}
      userEmail={user.email}
      people={people}
      onReload={() => {
        void queryClient
          .fetchQuery({ ...documentQuery(docId, user.id), staleTime: 0 })
          .finally(() => setReloadKey((key) => key + 1));
      }}
    />
  );
}
