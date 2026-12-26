import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppShell, useSignOut } from "@/components/app-shell";
import { DocumentNotFound, RouteError } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileKey, profileQuery, updateDisplayName } from "@/lib/profile";

export const Route = createFileRoute("/_authenticated/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery(context.user.id)),
  head: () => ({
    meta: [{ title: "Profile — DocSpace" }, { name: "robots", content: "noindex" }],
  }),
  component: Profile,
  errorComponent: RouteError,
  notFoundComponent: DocumentNotFound,
});

function Profile() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const [name, setName] = useState(profile.displayName);
  const signOut = useSignOut();

  const save = useMutation({
    mutationFn: (displayName: string) => updateDisplayName(user.id, displayName),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: profileKey(user.id) });
      toast.success("Profile updated");
    },
    onError: () => toast.error("Could not update your profile."),
  });

  const trimmed = name.trim();
  const unchanged = trimmed === profile.displayName;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (trimmed && !unchanged) save.mutate(trimmed);
  }

  return (
    <AppShell title="Profile" subtitle="How you appear to people you share documents with.">
      <form onSubmit={handleSubmit} className="max-w-md space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="display-name">Display name</Label>
          <Input
            id="display-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="profile-email">Email</Label>
          <Input id="profile-email" value={profile.email} readOnly disabled />
          <p className="text-xs text-muted-foreground">
            People share documents with you using this address.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={!trimmed || unchanged || save.isPending}>
            {save.isPending ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" variant="outline" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </form>
    </AppShell>
  );
}
