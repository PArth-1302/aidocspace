import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { createDocument, documentKeys } from "@/lib/documents";
import { fileToDocument, ImportError } from "@/lib/import";

/** Creating a blank document or importing a file, then opening it in the editor. */
export function useDocumentActions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const open = useCallback(
    async (docId: string) => {
      await queryClient.invalidateQueries({ queryKey: documentKeys.all });
      await navigate({ to: "/d/$docId", params: { docId } });
    },
    [queryClient, navigate],
  );

  const createBlank = useCallback(async () => {
    setBusy(true);
    try {
      await open(await createDocument());
    } catch {
      toast.error("Could not create the document. Please try again.");
    } finally {
      setBusy(false);
    }
  }, [open]);

  const importFile = useCallback(
    async (file: File) => {
      setBusy(true);
      try {
        const imported = await fileToDocument(file);
        await open(await createDocument(imported));
        toast.success(`Imported “${imported.title}”`);
      } catch (error) {
        toast.error(
          error instanceof ImportError ? error.message : "Could not import that file.",
        );
      } finally {
        setBusy(false);
      }
    },
    [open],
  );

  return { busy, createBlank, importFile };
}
