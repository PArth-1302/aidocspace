import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus, X } from "lucide-react";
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
  documentKeys,
  documentSharesQuery,
  removeShare,
  shareDocument,
  updateShareRole,
} from "@/lib/documents";
import { isShareRole, roleLabels, type ShareRole } from "@/lib/permissions";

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
  const shares = useQuery({ ...documentSharesQuery(documentId), enabled: open });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: documentKeys.shares(documentId) }),
      queryClient.invalidateQueries({ queryKey: ["documents", "mine"] }),
    ]);

  const invite = useMutation({
    mutationFn: () => shareDocument(documentId, email.trim(), role),
    onSuccess: async (outcome) => {
      if (outcome === "not_found") {
        setMessage("No DocSpace account uses that email yet. Ask them to sign up first.");
        return;
      }
      if (outcome === "self") {
        setMessage("You already own this document.");
        return;
      }
      setMessage(null);
      toast.success(`Shared with ${email.trim()}`);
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

  const remove = useMutation({
    mutationFn: removeShare,
    onError: () => toast.error("Could not remove access."),
    onSettled: refresh,
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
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
            Invite someone who already has a DocSpace account by their email address.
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
          </ul>
          {shares.isError && (
            <p className="mt-2 text-sm text-destructive">Could not load who has access.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
