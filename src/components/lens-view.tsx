import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  failureMessages,
  isOutdated,
  lensToText,
  viewLabels,
  type Lens,
  type LensData,
  type ReadingView,
} from "@/lib/insights";
import { getLens } from "@/lib/insights.functions";
import { cn } from "@/lib/utils";

const VIEWS: ReadingView[] = ["full", "brief", "actions", "decisions"];

export function LensSwitcher({
  value,
  onChange,
}: {
  value: ReadingView;
  onChange: (view: ReadingView) => void;
}) {
  return (
    <div role="group" aria-label="Reading view" className="flex gap-1 overflow-x-auto px-2 py-1.5">
      {VIEWS.map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={value === view}
          onClick={() => onChange(view)}
          className={cn(
            "shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
            value === view
              ? "bg-accent font-medium text-accent-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {viewLabels[view]}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Bullets({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="list-disc space-y-2 pl-5 leading-relaxed">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function LensBody({ data }: { data: LensData }) {
  if (data.lens === "brief") {
    return (
      <>
        <p className="mt-6 font-serif text-2xl leading-snug">{data.brief.headline}</p>
        <Section title="Key points">
          <Bullets items={data.brief.keyPoints} empty="No key points found." />
        </Section>
        <Section title="Why it matters">
          <p className="leading-relaxed">{data.brief.whyItMatters}</p>
        </Section>
        <Section title="Decisions needed">
          <Bullets
            items={data.brief.decisionsNeeded}
            empty="This document asks for no decisions."
          />
        </Section>
      </>
    );
  }
  if (data.lens === "actions") {
    if (data.items.length === 0) {
      return <p className="mt-6 text-muted-foreground">This document contains no action items.</p>;
    }
    return (
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="py-2 pr-4 font-semibold">
                Task
              </th>
              <th scope="col" className="py-2 pr-4 font-semibold">
                Owner
              </th>
              <th scope="col" className="py-2 font-semibold">
                Due
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => (
              <tr key={index} className="border-b align-top last:border-b-0">
                <td className="py-3 pr-4 leading-relaxed">{item.task}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{item.owner}</td>
                <td className="py-3 whitespace-nowrap">{item.due}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <>
      <Section title="Decided">
        <Bullets items={data.decisions.decided} empty="Nothing is recorded as decided." />
      </Section>
      <Section title="Open questions">
        <Bullets items={data.decisions.openQuestions} empty="No open questions found." />
      </Section>
    </>
  );
}

/** Shows the document rewritten for one kind of reader. The document itself is never changed. */
export function LensView({
  documentId,
  title,
  lens,
  documentUpdatedAt,
  beforeRun,
}: {
  documentId: string;
  title: string;
  lens: Lens;
  documentUpdatedAt: string;
  /** Saves pending changes so the lens reads the latest text. */
  beforeRun: () => Promise<void>;
}) {
  const fetchLens = useServerFn(getLens);
  const query = useQuery({
    queryKey: ["insights", "lens", documentId, lens],
    queryFn: async () => {
      await beforeRun();
      return fetchLens({ data: { documentId, lens } });
    },
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const result = query.data;
  const loading = query.isFetching;

  async function copy(data: LensData) {
    try {
      await navigator.clipboard.writeText(lensToText(title, data));
      toast.success("Copied");
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.");
    }
  }

  return (
    <article
      aria-label={viewLabels[lens]}
      className="mx-auto max-w-[52rem] rounded-sm border bg-card px-6 py-10 sm:px-16 sm:py-16"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{viewLabels[lens]}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight break-words">
            {title}
          </h1>
        </div>
        {result?.ok && !loading && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => void copy(result.data)}
          >
            <Copy aria-hidden="true" />
            Copy
          </Button>
        )}
      </div>

      {loading ? (
        <div role="status" className="mt-8 space-y-3">
          <p className="text-sm text-muted-foreground">Reading the document…</p>
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-3/5" />
        </div>
      ) : query.isError || !result ? (
        <div role="alert" className="mt-8 space-y-3">
          <p>{failureMessages.failed}</p>
          <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : !result.ok ? (
        <div role="alert" className="mt-8 space-y-3">
          <p>{failureMessages[result.reason]}</p>
          {result.reason !== "unavailable" && (
            <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
              Try again
            </Button>
          )}
        </div>
      ) : (
        <>
          {isOutdated(result.basedOn, documentUpdatedAt) && (
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-md border bg-background px-4 py-2.5 text-sm">
              <span className="min-w-0 flex-1">
                The document has changed since this was written.
              </span>
              <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
                <RefreshCw aria-hidden="true" />
                Update
              </Button>
            </div>
          )}
          {result.truncated && (
            <p className="mt-6 text-sm text-muted-foreground">
              This document is very long, so only its first part was read.
            </p>
          )}
          <LensBody data={result.data} />
          <p className="mt-10 border-t pt-4 text-xs text-muted-foreground">
            Written by an AI assistant from the saved document. Check important details against the
            full document.
          </p>
        </>
      )}
    </article>
  );
}
