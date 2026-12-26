import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LocateFixed, Send, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  canReview,
  failureMessages,
  findingLabels,
  isOutdated,
  MAX_QUESTION_LENGTH,
  type Answer,
  type InsightResult,
} from "@/lib/insights";
import { askDocument, reviewDocument } from "@/lib/insights.functions";
import type { AccessRole } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface SharedProps {
  documentId: string;
  documentUpdatedAt: string;
  /** Saves pending changes so the assistant reads the latest text. */
  beforeRun: () => Promise<void>;
  /** Highlights passages in the document and returns how many were found. */
  onShowQuotes: (quotes: string[]) => number;
}

function Quote({ text, onShow }: { text: string; onShow: (quotes: string[]) => number }) {
  return (
    <div className="mt-2 border-l-2 border-border pl-3">
      <p className="text-sm text-muted-foreground italic">“{text}”</p>
      <button
        type="button"
        className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline"
        onClick={() => {
          if (onShow([text]) === 0) toast.info("That passage is no longer in the document.");
        }}
      >
        <LocateFixed className="size-3" aria-hidden="true" />
        Show in document
      </button>
    </div>
  );
}

function ReviewTab({ documentId, documentUpdatedAt, beforeRun, onShowQuotes }: SharedProps) {
  const runReview = useServerFn(reviewDocument);
  const review = useMutation({
    mutationFn: async () => {
      await beforeRun();
      return runReview({ data: { documentId } });
    },
  });
  const result = review.data;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Checks your draft for contradictions, vague commitments, unsupported claims and missing
        risks before you share it. Nothing in the document is changed.
      </p>
      <Button size="sm" disabled={review.isPending} onClick={() => review.mutate()}>
        {review.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {review.isPending ? "Reviewing…" : result ? "Review again" : "Review this document"}
      </Button>

      {review.isError && <p role="alert">{failureMessages.failed}</p>}
      {result && !result.ok && <p role="alert">{failureMessages[result.reason]}</p>}
      {result?.ok && !review.isPending && (
        <div className="space-y-3">
          {isOutdated(result.basedOn, documentUpdatedAt) && (
            <p className="rounded-md border bg-background px-3 py-2 text-sm">
              The document has changed since this review.
            </p>
          )}
          {result.truncated && (
            <p className="text-sm text-muted-foreground">
              This document is very long, so only its first part was reviewed.
            </p>
          )}
          {result.data.length === 0 ? (
            <p>No blind spots found in this draft.</p>
          ) : (
            <ul aria-label="Review findings" className="space-y-3">
              {result.data.map((finding, index) => (
                <li key={index} className="rounded-md border bg-background p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent-foreground">
                    {findingLabels[finding.kind]}
                  </p>
                  <p className="mt-1 font-medium">{finding.title}</p>
                  <p className="mt-1 text-sm leading-relaxed">{finding.detail}</p>
                  {finding.quote.trim() && <Quote text={finding.quote} onShow={onShowQuotes} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

interface Exchange {
  id: number;
  question: string;
  result: InsightResult<Answer> | "pending" | "error";
}

function AskTab({ documentId, documentUpdatedAt, beforeRun, onShowQuotes }: SharedProps) {
  const ask = useServerFn(askDocument);
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const nextId = useRef(1);
  const busy = exchanges.some((exchange) => exchange.result === "pending");

  const setResult = (id: number, result: Exchange["result"]) =>
    setExchanges((current) =>
      current.map((exchange) => (exchange.id === id ? { ...exchange, result } : exchange)),
    );

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    const id = nextId.current++;
    setExchanges((current) => [...current, { id, question: text, result: "pending" }]);
    setQuestion("");
    try {
      await beforeRun();
      const result = await ask({ data: { documentId, question: text } });
      setResult(id, result);
      if (result.ok && result.data.quotes.length > 0) onShowQuotes(result.data.quotes);
    } catch {
      setResult(id, "error");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Ask a question in your own words. The answer comes only from this document, and the
        sentences it is based on are highlighted on the page.
      </p>
      <ol aria-label="Questions and answers" className="space-y-4">
        {exchanges.map((exchange) => (
          <li key={exchange.id}>
            <p className="font-medium">{exchange.question}</p>
            {exchange.result === "pending" ? (
              <p
                role="status"
                className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"
              >
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Looking through the document…
              </p>
            ) : exchange.result === "error" ? (
              <p role="alert" className="mt-1 text-sm">
                {failureMessages.failed}
              </p>
            ) : !exchange.result.ok ? (
              <p role="alert" className="mt-1 text-sm">
                {failureMessages[exchange.result.reason]}
              </p>
            ) : (
              <div className="mt-1">
                {isOutdated(exchange.result.basedOn, documentUpdatedAt) && (
                  <p className="mb-1 text-xs text-muted-foreground">
                    The document has changed since this answer.
                  </p>
                )}
                <p className="text-sm leading-relaxed">{exchange.result.data.answer}</p>
                {exchange.result.data.quotes.map((quote, index) => (
                  <Quote key={index} text={quote} onShow={onShowQuotes} />
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
      <form onSubmit={(event) => void submit(event)} className="mt-auto flex gap-2">
        <Input
          aria-label="Your question"
          value={question}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="What does this say about…"
          onChange={(event) => setQuestion(event.target.value)}
        />
        <Button type="submit" size="icon" disabled={busy || !question.trim()} aria-label="Ask">
          <Send aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}

/** The side panel with the blind-spot review (owner and editors) and questions (everyone). */
export function AssistantPanel({
  open,
  access,
  onClose,
  ...shared
}: SharedProps & { open: boolean; access: AccessRole; onClose: () => void }) {
  const reviewAllowed = canReview(access);
  return (
    <aside
      aria-label="Assistant"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 max-h-[70vh] flex-col border-t bg-card lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:max-h-none lg:w-[24rem] lg:shrink-0 lg:border-t-0 lg:border-l",
        open ? "flex" : "hidden",
      )}
    >
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <h2 className="font-serif text-lg font-semibold">Assistant</h2>
        <Button variant="ghost" size="icon" aria-label="Close assistant" onClick={onClose}>
          <X aria-hidden="true" />
        </Button>
      </div>
      {reviewAllowed ? (
        <Tabs defaultValue="review" className="flex min-h-0 flex-1 flex-col">
          <TabsList className="mx-4 mt-3 self-start">
            <TabsTrigger value="review">Review</TabsTrigger>
            <TabsTrigger value="ask">Ask</TabsTrigger>
          </TabsList>
          <TabsContent value="review" className="min-h-0 flex-1 overflow-y-auto p-4">
            <ReviewTab {...shared} />
          </TabsContent>
          <TabsContent
            value="ask"
            forceMount
            className="min-h-0 flex-1 overflow-y-auto p-4 data-[state=active]:flex data-[state=inactive]:hidden"
          >
            <AskTab {...shared} />
          </TabsContent>
        </Tabs>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
          <AskTab {...shared} />
        </div>
      )}
    </aside>
  );
}
