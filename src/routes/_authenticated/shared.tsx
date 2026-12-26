import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { ConfirmAction } from "@/components/confirm-action";
import { DocumentList, DocumentRow, EmptyState } from "@/components/document-list";
import { DocumentNotFound, RouteError } from "@/components/route-states";
import { documentKeys, leaveDocument, sharedDocumentsQuery } from "@/lib/documents";
import { roleLabels } from "@/lib/permissions";

export const Route = createFileRoute("/_authenticated/shared")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(sharedDocumentsQuery(context.user.id)),
  head: () => ({
    meta: [{ title: "Shared with me — DocSpace" }, { name: "robots", content: "noindex" }],
  }),
  component: SharedWithMe,
  errorComponent: RouteError,
  notFoundComponent: DocumentNotFound,
});

function SharedWithMe() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: documents } = useSuspenseQuery(sharedDocumentsQuery(user.id));

  const leave = useMutation({
    mutationFn: (documentId: string) => leaveDocument(documentId, user.id),
    onSuccess: () => toast.success("Removed from your list"),
    onError: () => toast.error("Could not remove the document."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: documentKeys.all }),
  });

  return (
    <AppShell title="Shared with me" subtitle="Documents other people invited you to.">
      {documents.length === 0 ? (
        <EmptyState
          title="Nothing shared yet"
          body="When you open an invite link someone sent you, the document will appear here."
        />
      ) : (
        <DocumentList detailHeading="Owner">
          {documents.map((doc) => (
            <DocumentRow
              key={doc.id}
              id={doc.id}
              title={doc.title}
              updatedAt={doc.updatedAt}
              detail={`${doc.ownerName} · ${roleLabels[doc.role]}`}
              action={
                <ConfirmAction
                  icon={LogOut}
                  label={`Remove ${doc.title} from my list`}
                  title="Remove this document from your list?"
                  description={`You will lose access to “${doc.title}” until ${doc.ownerName} shares it with you again.`}
                  confirmLabel="Remove"
                  onConfirm={() => leave.mutate(doc.id)}
                />
              }
            />
          ))}
        </DocumentList>
      )}
    </AppShell>
  );
}
