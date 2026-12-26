import { useCallback, useEffect, useRef, useState } from "react";

import { saveDocument, type DocumentPatch } from "@/lib/documents";

export type SaveStatus = "saved" | "unsaved" | "saving" | "error" | "conflict";

const SAVE_DELAY_MS = 800;

/**
 * Autosaves a document. Changes are queued, sent one at a time, and each save only lands if
 * nobody else saved since the version this editor last saw; otherwise the status is "conflict".
 */
export function useDocumentSaver(documentId: string, initialVersion: string) {
  const [status, setStatusState] = useState<SaveStatus>("saved");
  const statusRef = useRef<SaveStatus>("saved");
  const pending = useRef<DocumentPatch>({});
  const version = useRef(initialVersion);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const saving = useRef(false);

  const setStatus = useCallback((next: SaveStatus) => {
    statusRef.current = next;
    setStatusState(next);
  }, []);

  const hasPending = () => Object.keys(pending.current).length > 0;

  const flush = useCallback(
    (force = false): Promise<void> => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      chain.current = chain.current.then(async () => {
        const patch = pending.current;
        if (Object.keys(patch).length === 0) return;
        pending.current = {};
        saving.current = true;
        setStatus("saving");
        try {
          const result = await saveDocument(documentId, patch, force ? null : version.current);
          if (result.ok) {
            version.current = result.updatedAt;
            setStatus(hasPending() ? "unsaved" : "saved");
          } else {
            pending.current = { ...patch, ...pending.current };
            setStatus(force ? "error" : "conflict");
          }
        } catch {
          pending.current = { ...patch, ...pending.current };
          setStatus("error");
        } finally {
          saving.current = false;
        }
      });
      return chain.current;
    },
    [documentId, setStatus],
  );

  const queue = useCallback(
    (patch: DocumentPatch) => {
      pending.current = { ...pending.current, ...patch };
      if (statusRef.current === "conflict") return;
      if (statusRef.current !== "saving") setStatus("unsaved");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush, setStatus],
  );

  // Save whatever is left when leaving the document, and warn before closing the tab.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length > 0 || saving.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (statusRef.current !== "conflict") void flush();
    };
  }, [flush]);

  return {
    status,
    queue,
    flush,
    /** Overwrites the newer version with this editor's changes. */
    overwrite: useCallback(() => flush(true), [flush]),
    isDirty: useCallback(() => Object.keys(pending.current).length > 0 || saving.current, []),
    getVersion: useCallback(() => version.current, []),
    setVersion: useCallback((next: string) => {
      version.current = next;
    }, []),
  };
}
