import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { InviteNotFound, RouteError } from "@/components/route-states";
import { supabase } from "@/integrations/supabase/client";
import { acceptInvite, documentKeys, isInviteToken } from "@/lib/documents";

// An invite link. The link itself is the proof of the invitation: it gives the signed-in person
// the access the owner chose, once. Runs in the browser only, because the session lives there.
export const Route = createFileRoute("/invite/$token")({
  ssr: false,
  beforeLoad: async ({ params }) => {
    if (!isInviteToken(params.token)) throw notFound();
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({ to: "/auth", search: { mode: "signup", invite: params.token } });
    }
  },
  loader: async ({ params, context }) => {
    const documentId = await acceptInvite(params.token);
    if (!documentId) throw notFound();
    await context.queryClient.invalidateQueries({ queryKey: documentKeys.all });
    throw redirect({ to: "/d/$docId", params: { docId: documentId }, replace: true });
  },
  head: () => ({
    meta: [{ title: "Invitation — DocSpace" }, { name: "robots", content: "noindex" }],
  }),
  component: () => null,
  errorComponent: RouteError,
  notFoundComponent: InviteNotFound,
});
