import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { FileText } from "lucide-react";
import type { ReactNode } from "react";

const columns =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[minmax(0,1fr)_11rem_11rem_2rem]";

export function DocumentList({
  detailHeading,
  children,
}: {
  detailHeading: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div
        className={`${columns} border-b pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase`}
      >
        <span>Name</span>
        <span className="hidden sm:block">{detailHeading}</span>
        <span className="hidden sm:block">Last edited</span>
        <span className="sr-only">Actions</span>
      </div>
      <ul>{children}</ul>
    </div>
  );
}

export function DocumentRow({
  id,
  title,
  detail,
  updatedAt,
  action,
}: {
  id: string;
  title: string;
  detail: string;
  updatedAt: string;
  action: ReactNode;
}) {
  const edited = formatDistanceToNow(new Date(updatedAt), { addSuffix: true });
  return (
    <li className={`${columns} border-b transition-colors hover:bg-muted/60`}>
      <Link
        to="/d/$docId"
        params={{ docId: id }}
        className="flex min-w-0 items-center gap-3 py-3.5 pl-1"
      >
        <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0">
          <span className="block truncate font-serif text-lg leading-snug">{title}</span>
          <span className="block truncate text-xs text-muted-foreground sm:hidden">
            {detail} · {edited}
          </span>
        </span>
      </Link>
      <span className="hidden truncate text-sm text-muted-foreground sm:block">{detail}</span>
      <span className="hidden text-sm text-muted-foreground sm:block">{edited}</span>
      <span className="flex justify-end">{action}</span>
    </li>
  );
}

export function EmptyState({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed px-6 py-16 text-center">
      <h2 className="font-serif text-2xl font-medium">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}
