import { Link } from "@tanstack/react-router";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import { AlertTriangle, ArrowLeft, Check, Eye, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { EditorToolbar } from "@/components/editor-toolbar";
import { ShareDialog } from "@/components/share-dialog";
import { Button } from "@/components/ui/button";
import { useDocumentSaver, type SaveStatus } from "@/hooks/use-document-saver";
import { UNTITLED, type DocumentDetail } from "@/lib/documents";
import { documentExtensions } from "@/lib/editor-extensions";
import { MAX_TITLE_LENGTH } from "@/lib/import";
import { canEdit, canShare, roleLabels } from "@/lib/permissions";

const extensions = [
  ...documentExtensions,
  Placeholder.configure({ placeholder: "Start writing…" }),
];

function SaveIndicator({ status }: { status: SaveStatus }) {
  const view = {
    saved: { icon: Check, text: "Saved", tone: "text-muted-foreground" },
    unsaved: { icon: Loader2, text: "Saving…", tone: "text-muted-foreground" },
    saving: { icon: Loader2, text: "Saving…", tone: "text-muted-foreground" },
    error: { icon: AlertTriangle, text: "Not saved", tone: "text-destructive" },
    conflict: { icon: AlertTriangle, text: "Not saved", tone: "text-destructive" },
  }[status];
  const spinning = status === "saving" || status === "unsaved";
  return (
    <span role="status" className={`flex items-center gap-1.5 text-sm ${view.tone}`}>
      <view.icon className={`size-3.5 ${spinning ? "animate-spin" : ""}`} aria-hidden="true" />
      {view.text}
    </span>
  );
}

export function DocumentEditor({
  document: doc,
  userEmail,
  onReload,
}: {
  /** The latest copy from the server; it refreshes in the background. */
  document: DocumentDetail;
  userEmail: string;
  /** Throw away local changes and load the newest version. */
  onReload: () => void;
}) {
  const editable = canEdit(doc.access);
  const [title, setTitle] = useState(doc.title);
  const saver = useDocumentSaver(doc.id, doc.updatedAt);
  const { queue, isDirty, getVersion, setVersion } = saver;

  const editor = useEditor({
    extensions,
    content: doc.content,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "doc-content", "aria-label": "Document body" },
    },
    onUpdate: ({ editor: current }) => queue({ content: current.getJSON() }),
  });

  // Access can change while the document is open (viewer to editor or back).
  useEffect(() => {
    editor?.setEditable(editable, false);
  }, [editor, editable]);

  // Show a collaborator's newer version when there is nothing unsaved here.
  useEffect(() => {
    if (!editor) return;
    if (Date.parse(doc.updatedAt) <= Date.parse(getVersion())) return;
    if (isDirty()) return;
    editor.commands.setContent(doc.content, { emitUpdate: false });
    setTitle(doc.title);
    setVersion(doc.updatedAt);
  }, [editor, doc.updatedAt, doc.content, doc.title, getVersion, isDirty, setVersion]);

  function handleTitleChange(next: string) {
    setTitle(next);
    const trimmed = next.trim();
    if (trimmed) queue({ title: trimmed });
  }

  function handleTitleBlur() {
    if (title.trim()) return;
    setTitle(UNTITLED);
    queue({ title: UNTITLED });
  }

  const owner = doc.access === "owner";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="shrink-0 text-muted-foreground">
              <Link to={owner ? "/documents" : "/shared"}>
                <ArrowLeft aria-hidden="true" />
                <span className="hidden sm:inline">{owner ? "My documents" : "Shared with me"}</span>
              </Link>
            </Button>
            <span className="hidden min-w-0 truncate text-sm text-muted-foreground sm:block">
              {owner ? "Owned by you" : `Owned by ${doc.ownerName}`}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {editable && <SaveIndicator status={saver.status} />}
            {!owner && (
              <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
                {roleLabels[doc.access]}
              </span>
            )}
            {canShare(doc.access) && (
              <ShareDialog documentId={doc.id} documentTitle={title} ownerEmail={userEmail} />
            )}
          </div>
        </div>
        {editable && editor && (
          <div className="mx-auto max-w-[52rem] border-t">
            <EditorToolbar editor={editor} />
          </div>
        )}
      </header>

      {saver.status === "conflict" && (
        <div
          role="alert"
          className="mx-auto mt-4 flex max-w-[52rem] flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-card px-4 py-3 text-sm"
        >
          <AlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            Someone else saved this document while you were editing. Your latest changes are not
            saved yet.
          </span>
          <Button size="sm" variant="outline" onClick={onReload}>
            Load their version
          </Button>
          <Button size="sm" onClick={() => void saver.overwrite()}>
            Keep my version
          </Button>
        </div>
      )}
      {saver.status === "error" && (
        <div
          role="alert"
          className="mx-auto mt-4 flex max-w-[52rem] flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-card px-4 py-3 text-sm"
        >
          <AlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            Your changes could not be saved. Check your connection, or whether you still have edit
            access.
          </span>
          <Button size="sm" onClick={() => void saver.flush()}>
            Try again
          </Button>
        </div>
      )}
      {!editable && (
        <div className="mx-auto mt-4 flex max-w-[52rem] items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm text-muted-foreground">
          <Eye className="size-4 shrink-0" aria-hidden="true" />
          You can read this document but not change it.
        </div>
      )}

      <main className="px-3 py-6 sm:px-6 sm:py-10">
        <article className="mx-auto max-w-[52rem] rounded-sm border bg-card px-6 py-10 sm:px-16 sm:py-16">
          <input
            aria-label="Document title"
            value={title}
            readOnly={!editable}
            maxLength={MAX_TITLE_LENGTH}
            placeholder={UNTITLED}
            onChange={(event) => handleTitleChange(event.target.value)}
            onBlur={handleTitleBlur}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                editor?.commands.focus("start");
              }
            }}
            className="w-full bg-transparent font-serif text-4xl font-semibold tracking-tight outline-hidden placeholder:text-muted-foreground/60"
          />
          <div className="mt-6">
            <EditorContent editor={editor} />
          </div>
        </article>
      </main>
    </div>
  );
}
