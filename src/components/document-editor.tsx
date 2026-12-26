import { Link } from "@tanstack/react-router";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import { AlertTriangle, ArrowLeft, Check, Eye, Loader2, Printer, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { AssistantPanel } from "@/components/assistant-panel";
import { EditorToolbar } from "@/components/editor-toolbar";
import { LensSwitcher, LensView } from "@/components/lens-view";
import { PageSetup } from "@/components/page-setup";
import { PresenceAvatars } from "@/components/presence-avatars";
import { ShareDialog } from "@/components/share-dialog";
import { Button } from "@/components/ui/button";
import { useDocumentSaver, type SaveStatus } from "@/hooks/use-document-saver";
import { UNTITLED, type DocumentDetail } from "@/lib/documents";
import { documentExtensions } from "@/lib/editor-extensions";
import type { PageSettings } from "@/lib/formatting";
import { MAX_TITLE_LENGTH } from "@/lib/import";
import type { ReadingView } from "@/lib/insights";
import { canEdit, canShare, roleLabels } from "@/lib/permissions";
import type { PresentPerson } from "@/lib/presence";
import { clearHighlights, highlightQuotes, SourceHighlight } from "@/lib/source-highlight";
import { cn } from "@/lib/utils";

const extensions = [
  ...documentExtensions,
  Placeholder.configure({ placeholder: "Start writing…" }),
  SourceHighlight,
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
  people,
  onReload,
}: {
  /** The latest copy from the server; it refreshes in the background. */
  document: DocumentDetail;
  userEmail: string;
  /** The other people who have this document open right now. */
  people: PresentPerson[];
  /** Throw away local changes and load the newest version. */
  onReload: () => void;
}) {
  const editable = canEdit(doc.access);
  const [title, setTitle] = useState(doc.title);
  const [page, setPage] = useState(doc.page);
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
    // Keep the reader's place when a collaborator's version replaces the text.
    const { from, to } = editor.state.selection;
    const focused = editor.isFocused;
    editor.commands.setContent(doc.content, { emitUpdate: false });
    if (focused) {
      const end = editor.state.doc.content.size;
      editor.commands.setTextSelection({ from: Math.min(from, end), to: Math.min(to, end) });
    }
    setTitle(doc.title);
    setPage(doc.page);
    setVersion(doc.updatedAt);
  }, [editor, doc.updatedAt, doc.content, doc.title, doc.page, getVersion, isDirty, setVersion]);

  function changePage(change: Partial<PageSettings>) {
    const next = { ...page, ...change };
    setPage(next);
    queue({ page: next });
  }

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
  const [view, setView] = useState<ReadingView>("full");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const { flush } = saver;

  /** Marks the quoted passages on the page and scrolls to the first one. */
  function showInDocument(quotes: string[]): number {
    if (!editor) return 0;
    const found = highlightQuotes(editor, quotes);
    if (found > 0) {
      setView("full");
      requestAnimationFrame(() => {
        editor.view.dom
          .querySelector(".source-highlight")
          ?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    }
    return found;
  }

  function closeAssistant() {
    setAssistantOpen(false);
    if (editor) clearHighlights(editor);
  }

  return (
    <div className="min-h-screen bg-background lg:flex print:block print:min-h-0">
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm print:hidden">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <Button asChild variant="ghost" size="sm" className="shrink-0 text-muted-foreground">
                <Link to={owner ? "/documents" : "/shared"}>
                  <ArrowLeft aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {owner ? "My documents" : "Shared with me"}
                  </span>
                </Link>
              </Button>
              <span className="hidden min-w-0 truncate text-sm text-muted-foreground sm:block">
                {owner ? "Owned by you" : `Owned by ${doc.ownerName}`}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <PresenceAvatars people={people} />
              {editable && <SaveIndicator status={saver.status} />}
              {!owner && (
                <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
                  {roleLabels[doc.access]}
                </span>
              )}
              {canShare(doc.access) && (
                <ShareDialog documentId={doc.id} documentTitle={title} ownerEmail={userEmail} />
              )}
              <Button
                variant={assistantOpen ? "secondary" : "outline"}
                size="sm"
                aria-pressed={assistantOpen}
                onClick={() => (assistantOpen ? closeAssistant() : setAssistantOpen(true))}
              >
                <Sparkles aria-hidden="true" />
                <span className="hidden sm:inline">Assistant</span>
                <span className="sr-only sm:hidden">Assistant</span>
              </Button>
            </div>
          </div>
          <div className="mx-auto grid max-w-[52rem] grid-cols-[minmax(0,1fr)_auto] items-center border-t">
            <LensSwitcher value={view} onChange={setView} />
            <div className="flex shrink-0 items-center gap-0.5 pr-2">
              {editable && view === "full" && <PageSetup value={page} onChange={changePage} />}
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => window.print()}
              >
                <Printer aria-hidden="true" />
                <span className="hidden sm:inline">Print</span>
                <span className="sr-only sm:hidden">Print</span>
              </Button>
            </div>
          </div>
          {editable && editor && view === "full" && (
            <div className="mx-auto max-w-[52rem] border-t">
              <EditorToolbar editor={editor} />
            </div>
          )}
        </header>

        {saver.status === "conflict" && (
          <div
            role="alert"
            className="mx-auto mt-4 flex max-w-[52rem] flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-card px-4 py-3 text-sm print:hidden"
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
            className="mx-auto mt-4 flex max-w-[52rem] flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-card px-4 py-3 text-sm print:hidden"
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
          <div className="mx-auto mt-4 flex max-w-[52rem] items-center gap-2 rounded-md border bg-card px-4 py-2.5 text-sm text-muted-foreground print:hidden">
            <Eye className="size-4 shrink-0" aria-hidden="true" />
            You can read this document but not change it.
          </div>
        )}

        <main
          className={cn(
            "px-3 py-6 sm:px-6 sm:py-10 print:p-0",
            assistantOpen && "pb-[72vh] lg:pb-10",
          )}
        >
          <article
            data-margin={page.margin}
            data-font={page.font}
            data-paper={page.paper}
            data-border={page.border}
            data-border-color={page.borderColor}
            className={cn("doc-page mx-auto max-w-[52rem] rounded-sm", view !== "full" && "hidden")}
          >
            <p className="hidden text-4xl font-semibold tracking-tight print:block">
              {title.trim() || UNTITLED}
            </p>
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
              className="w-full bg-transparent text-4xl font-semibold tracking-tight outline-hidden placeholder:text-muted-foreground/60 print:hidden"
            />
            <div className="mt-6">
              <EditorContent editor={editor} />
            </div>
          </article>
          {view !== "full" && (
            <LensView
              documentId={doc.id}
              title={title.trim() || UNTITLED}
              lens={view}
              documentUpdatedAt={doc.updatedAt}
              beforeRun={flush}
            />
          )}
        </main>
      </div>
      <div className="contents print:hidden">
        <AssistantPanel
          open={assistantOpen}
          access={doc.access}
          documentId={doc.id}
          documentUpdatedAt={doc.updatedAt}
          beforeRun={flush}
          onShowQuotes={showInDocument}
          onClose={closeAssistant}
        />
      </div>
    </div>
  );
}
