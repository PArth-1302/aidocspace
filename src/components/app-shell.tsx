import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouteContext } from "@tanstack/react-router";
import { FileText, LogOut, Plus, Users } from "lucide-react";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { ImportButton } from "@/components/import-button";
import { Button } from "@/components/ui/button";
import { useDocumentActions } from "@/hooks/use-document-actions";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/profile";

const navLink =
  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-accent-foreground";

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
}

/** The frame around the document lists and the profile: navigation, new and import. */
export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const profile = useQuery(profileQuery(user.id));
  const actions = useDocumentActions();
  const signOut = useSignOut();
  const name = profile.data?.displayName ?? user.email;

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 border-b bg-sidebar px-4 py-4 md:sticky md:top-0 md:h-screen md:border-r md:border-b-0 md:py-6">
        <Link to="/documents" aria-label="DocSpace, my documents" className="px-1">
          <Brand />
        </Link>

        <div className="flex gap-2 md:flex-col">
          <Button
            className="flex-1 md:flex-none"
            disabled={actions.busy}
            onClick={() => void actions.createBlank()}
          >
            <Plus aria-hidden="true" />
            New document
          </Button>
          <ImportButton
            className="flex-1 md:flex-none"
            disabled={actions.busy}
            onFile={(file) => void actions.importFile(file)}
          />
        </div>

        <nav aria-label="Documents" className="flex gap-1 md:flex-col">
          <Link to="/documents" className={navLink}>
            <FileText className="size-4" aria-hidden="true" />
            My documents
          </Link>
          <Link to="/shared" className={navLink}>
            <Users className="size-4" aria-hidden="true" />
            Shared with me
          </Link>
        </nav>

        <div className="mt-auto hidden border-t pt-4 md:block">
          <Link
            to="/profile"
            className="block rounded-md px-3 py-2 transition-colors hover:bg-accent data-[status=active]:bg-accent"
          >
            <span className="block truncate text-sm font-medium">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 w-full justify-start text-muted-foreground"
            onClick={() => void signOut()}
          >
            <LogOut aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-4xl px-5 py-8 md:px-10 md:py-12">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <h1 className="truncate font-serif text-3xl font-medium tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <Link
            to="/profile"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline md:hidden"
          >
            Profile
          </Link>
        </div>
        <div className="mt-8">{children}</div>
      </main>
    </div>
  );
}
