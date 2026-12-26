import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { ConfirmAction } from "@/components/confirm-action";
import { DocumentList, DocumentRow, EmptyState } from "@/components/document-list";
import { ImportButton } from "@/components/import-button";
import { DocumentNotFound, RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { deleteDocument, documentKeys, myDocumentsQuery } from "@/lib/documents";

export const Route = createFileRoute("/_authenticated/documents")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(myDocumentsQuery(context.user.id)),
  head: () => ({
    meta: [{ title: "My documents — DocSpace" }, { name: "robots", content: "noindex" }],
  }),
  component: MyDocuments,
  errorComponent: RouteError,
  notFoundComponent: DocumentNotFound,
});

function MyDocuments() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: documents } = useSuspenseQuery(myDocumentsQuery(user.id));
  const actions = useDocumentActions();

  const remove = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => toast.success("Document deleted"),
    onError: () => toast.error("Could not delete the document."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });

  return (
    <AppShell title="My documents" subtitle="Documents you created and own.">
      {documents.length === 0 ? (
        <EmptyState
          title="Start with a blank page"
          body="Create your first document, or import a Word, Markdown or text file to keep working on it here."
        >
          <Button disabled={actions.busy} onClick={() => void actions.createBlank()}>
            <Plus aria-hidden="true" />
            New document
          </Button>
          <ImportButton disabled={actions.busy} onFile={(file) => void actions.importFile(file)} />
        </EmptyState>
      ) : (
        <DocumentList detailHeading="Sharing">
          {documents.map((doc) => (
            <DocumentRow
              key={doc.id}
              id={doc.id}
              title={doc.title}
              updatedAt={doc.updatedAt}
              detail={
                doc.sharedWith === 0
                  ? "Only you"
                  : `Shared with ${doc.sharedWith} ${doc.sharedWith === 1 ? "person" : "people"}`
              }
              action={
                <ConfirmAction
                  icon={Trash2}
                  label={`Delete ${doc.title}`}
                  title="Delete this document?"
                  description={`“${doc.title}” will be removed for you and everyone it is shared with. This cannot be undone.`}
                  confirmLabel="Delete"
                  onConfirm={() => remove.mutate(doc.id)}
                />
              }
            />
          ))}
        </DocumentList>
      )}
    </AppShell>
  );
}
