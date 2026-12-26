import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, UserPlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  documentInvitesQuery,
  documentKeys,
  documentSharesQuery,
  removeInvite,
  removeShare,
  shareDocument,
  updateInviteRole,
  updateShareRole,
} from "@/lib/documents";
import { isShareRole, roleLabels, type ShareRole } from "@/lib/permissions";

async function copyInviteLink(token: string) {
  const link = `${window.location.origin}/invite/${token}`;
  try {
    await navigator.clipboard.writeText(link);
    toast.success("Invite link copied. Send it to them yourself.");
  } catch {
    toast.message("Copy this invite link and send it to them", { description: link });
  }
}

function RoleSelect({
  value,
  onChange,
  label,
}: {
  value: ShareRole;
  onChange: (role: ShareRole) => void;
  label: string;
}) {
  return (
    <Select value={value} onValueChange={(next) => isShareRole(next) && onChange(next)}>
      <SelectTrigger aria-label={label} className="w-28 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="viewer">{roleLabels.viewer}</SelectItem>
        <SelectItem value="editor">{roleLabels.editor}</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** Owner-only: invite people by email and manage who has access. */
export function ShareDialog({
  documentId,
  documentTitle,
  ownerEmail,
}: {
  documentId: string;
  documentTitle: string;
  ownerEmail: string;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const shares = useQuery({ ...documentSharesQuery(documentId), enabled: open });
  const invites = useQuery({ ...documentInvitesQuery(documentId), enabled: open });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: documentKeys.shares(documentId) }),
      queryClient.invalidateQueries({ queryKey: documentKeys.invites(documentId) }),
      queryClient.invalidateQueries({ queryKey: ["documents", "mine"] }),
    ]);

  const invite = useMutation({
    mutationFn: () => shareDocument(documentId, email.trim(), role),
    onSuccess: async (outcome) => {
      const address = email.trim();
      if (outcome === "self") {
        setMessage("You already own this document.");
        return;
      }
      if (outcome === "invalid") {
        setMessage("That does not look like an email address.");
        return;
      }
      if (outcome === "limit") {
        setMessage("This document has too many pending invites. Remove one first.");
        return;
      }
      setMessage(null);
      if (outcome === "invited") {
        setNotice(
          `${address} is invited. DocSpace does not email them: copy the invite link below and send it to them. The document opens when they follow the link and sign in.`,
        );
      } else {
        setNotice(null);
        toast.success(`Shared with ${address}`);
      }
      setEmail("");
      await refresh();
    },
    onError: () => setMessage("Could not share the document. Please try again."),
  });

  const changeRole = useMutation({
    mutationFn: (input: { id: string; role: ShareRole }) => updateShareRole(input.id, input.role),
    onError: () => toast.error("Could not change access."),
    onSettled: refresh,
  });

  const changeInviteRole = useMutation({
    mutationFn: (input: { id: string; role: ShareRole }) => updateInviteRole(input.id, input.role),
    onError: () => toast.error("Could not change access."),
    onSettled: refresh,
  });

  const cancelInvite = useMutation({
    mutationFn: removeInvite,
    onError: () => toast.error("Could not remove the invite."),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: removeShare,
    onError: () => toast.error("Could not remove access."),
    onSettled: refresh,
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setNotice(null);
    if (email.trim()) invite.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus aria-hidden="true" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl font-medium">
            Share “{documentTitle}”
          </DialogTitle>
          <DialogDescription>
            Invite anyone by email. People without a DocSpace account get a private invite link
            that you send them; it works once.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-2">
          <Label htmlFor="share-email">Email address</Label>
          <div className="flex gap-2">
            <Input
              id="share-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="min-w-0"
              required
            />
            <RoleSelect value={role} onChange={setRole} label="Access for the new person" />
            <Button type="submit" disabled={invite.isPending}>
              {invite.isPending ? "Sharing…" : "Invite"}
            </Button>
          </div>
          {message && (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-muted-foreground">
              {notice}
            </p>
          )}
        </form>

        <div className="mt-2">
          <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            People with access
          </h3>
          <ul className="mt-2 divide-y">
            <li className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 truncate text-sm">{ownerEmail} (you)</span>
              <span className="text-sm text-muted-foreground">{roleLabels.owner}</span>
            </li>
            {shares.data?.map((share) => (
              <li key={share.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{share.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {share.email}
                  </span>
                </span>
                <RoleSelect
                  value={share.role}
                  label={`Access for ${share.email}`}
                  onChange={(next) => changeRole.mutate({ id: share.id, role: next })}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${share.email}`}
                  title="Remove access"
                  onClick={() => remove.mutate(share.id)}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
            {invites.data?.map((pending) => (
              <li key={pending.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{pending.email}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    Pending — waiting for them to open the invite link
                  </span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Copy invite link for ${pending.email}`}
                  onClick={() => void copyInviteLink(pending.token)}
                >
                  <Link2 aria-hidden="true" />
                  Copy link
                </Button>
                <RoleSelect
                  value={pending.role}
                  label={`Access for ${pending.email}`}
                  onChange={(next) => changeInviteRole.mutate({ id: pending.id, role: next })}
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove invite for ${pending.email}`}
                  title="Remove invite"
                  onClick={() => cancelInvite.mutate(pending.id)}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          {(shares.isError || invites.isError) && (
            <p className="mt-2 text-sm text-destructive">Could not load who has access.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
