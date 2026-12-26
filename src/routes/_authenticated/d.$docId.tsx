import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";

import { DocumentEditor } from "@/components/document-editor";
import { DocumentNotFound, RouteError } from "@/components/route-states";
import { documentQuery, isDocumentId } from "@/lib/documents";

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

function DocumentPage() {
  const { docId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [reloadKey, setReloadKey] = useState(0);
  // Re-checked in the background so a collaborator's saves and access changes show up.
  const { data: doc } = useSuspenseQuery({
    ...documentQuery(docId, user.id),
    refetchInterval: 10_000,
  });

  if (!doc) return <DocumentNotFound />;

  return (
    <DocumentEditor
      key={`${docId}:${reloadKey}`}
      document={doc}
      userEmail={user.email}
      onReload={() => {
        void queryClient
          .fetchQuery({ ...documentQuery(docId, user.id), staleTime: 0 })
          .finally(() => setReloadKey((key) => key + 1));
      }}
    />
  );
}
