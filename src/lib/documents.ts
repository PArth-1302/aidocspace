import { queryOptions } from "@tanstack/react-query";
import type { JSONContent } from "@tiptap/core";

import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

type JsonValue = NonNullable<Json>;

import { parsePageSettings, type PageSettings } from "./formatting";
import { isShareRole, resolveAccess, type AccessRole, type ShareRole } from "./permissions";

export const UNTITLED = "Untitled document";
export const EMPTY_DOCUMENT: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isDocumentId = (value: string) => UUID.test(value);

const INVITE_TOKEN = /^[0-9a-f]{64}$/;
/** The private code at the end of an invite link. */
export const isInviteToken = (value: unknown): value is string =>
  typeof value === "string" && INVITE_TOKEN.test(value);

export const documentKeys = {
  all: ["documents"] as const,
  mine: (userId: string) => ["documents", "mine", userId] as const,
  shared: (userId: string) => ["documents", "shared", userId] as const,
  detail: (id: string, userId: string) => ["documents", "detail", id, userId] as const,
  shares: (id: string) => ["documents", "shares", id] as const,
  invites: (id: string) => ["documents", "invites", id] as const,
};

export interface OwnedDocument {
  id: string;
  title: string;
  updatedAt: string;
  sharedWith: number;
}

export function myDocumentsQuery(userId: string) {
  return queryOptions({
    queryKey: documentKeys.mine(userId),
    queryFn: async (): Promise<OwnedDocument[]> => {
      const { data, error } = await supabase
        .from("documents")
        .select("id, title, updated_at, document_shares(count)")
        .eq("owner_id", userId)
        .order("updated_at", { ascending: false })
        .order("id");
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        title: row.title,
        updatedAt: row.updated_at,
        sharedWith: row.document_shares[0]?.count ?? 0,
      }));
    },
  });
}

export interface SharedDocument {
  id: string;
  title: string;
  updatedAt: string;
  role: ShareRole;
  ownerName: string;
}

export function sharedDocumentsQuery(userId: string) {
  return queryOptions({
    queryKey: documentKeys.shared(userId),
    queryFn: async (): Promise<SharedDocument[]> => {
      const { data, error } = await supabase
        .from("document_shares")
        .select(
          "role, document:documents!inner(id, title, updated_at, owner:profiles!documents_owner_id_fkey(display_name, email))",
        )
        .eq("user_id", userId);
      if (error) throw error;
      return data
        .map((row) => ({
          id: row.document.id,
          title: row.document.title,
          updatedAt: row.document.updated_at,
          role: isShareRole(row.role) ? row.role : ("viewer" as const),
          ownerName: row.document.owner.display_name || row.document.owner.email,
        }))
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    },
  });
}

export interface DocumentDetail {
  id: string;
  title: string;
  content: JSONContent;
  updatedAt: string;
  ownerName: string;
  access: AccessRole;
  /** Margins, document font, paper and page border. */
  page: PageSettings;
}

/** Null when the document does not exist or the signed-in user may not open it. */
export function documentQuery(id: string, userId: string) {
  return queryOptions({
    queryKey: documentKeys.detail(id, userId),
    queryFn: async (): Promise<DocumentDetail | null> => {
      const { data, error } = await supabase
        .from("documents")
        .select(
          "id, title, content, page_settings, owner_id, updated_at, owner:profiles!documents_owner_id_fkey(display_name, email)",
        )
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;

      let shareRole: ShareRole | null = null;
      if (data.owner_id !== userId) {
        const share = await supabase
          .from("document_shares")
          .select("role")
          .eq("document_id", id)
          .eq("user_id", userId)
          .maybeSingle();
        if (share.error) throw share.error;
        shareRole = isShareRole(share.data?.role) ? share.data.role : null;
      }
      const access = resolveAccess({ ownerId: data.owner_id, userId, shareRole });
      if (access === "none") return null;

      return {
        id: data.id,
        title: data.title,
        content: data.content as JSONContent,
        updatedAt: data.updated_at,
        ownerName: data.owner.display_name || data.owner.email,
        access,
        page: parsePageSettings(data.page_settings),
      };
    },
  });
}

export async function createDocument(input?: {
  title?: string;
  content?: JSONContent;
}): Promise<string> {
  const { data, error } = await supabase
    .from("documents")
    .insert({
      title: input?.title?.trim() || UNTITLED,
      content: (input?.content ?? EMPTY_DOCUMENT) as JsonValue,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function deleteDocument(id: string): Promise<void> {
  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) throw error;
}

export interface DocumentPatch {
  title?: string;
  content?: JSONContent;
  page?: PageSettings;
}

export type SaveResult = { ok: true; updatedAt: string } | { ok: false };

/**
 * Saves a change. With expectedUpdatedAt the save only lands if nobody else saved since that
 * version; ok:false then means someone did (or edit access was removed).
 */
export async function saveDocument(
  id: string,
  patch: DocumentPatch,
  expectedUpdatedAt: string | null,
): Promise<SaveResult> {
  const update: { title?: string; content?: JsonValue; page_settings?: JsonValue } = {};
  if (patch.page !== undefined) update.page_settings = { ...patch.page };
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.content !== undefined) update.content = patch.content as JsonValue;

  let query = supabase.from("documents").update(update).eq("id", id);
  if (expectedUpdatedAt) query = query.eq("updated_at", expectedUpdatedAt);
  const { data, error } = await query.select("updated_at");
  if (error) throw error;
  const row = data[0];
  return row ? { ok: true, updatedAt: row.updated_at } : { ok: false };
}

export interface DocumentShare {
  id: string;
  role: ShareRole;
  name: string;
  email: string;
}

export function documentSharesQuery(documentId: string) {
  return queryOptions({
    queryKey: documentKeys.shares(documentId),
    queryFn: async (): Promise<DocumentShare[]> => {
      const { data, error } = await supabase
        .from("document_shares")
        .select(
          "id, role, created_at, user:profiles!document_shares_user_id_fkey(display_name, email)",
        )
        .eq("document_id", documentId)
        .order("created_at");
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        role: isShareRole(row.role) ? row.role : "viewer",
        name: row.user.display_name,
        email: row.user.email,
      }));
    },
  });
}

/** Someone invited by email who has not opened their invite link yet. Only the owner can see these. */
export interface DocumentInvite {
  id: string;
  role: ShareRole;
  email: string;
  /** Private code for the invite link; whoever opens the link signed in gets the access. */
  token: string;
}

export function documentInvitesQuery(documentId: string) {
  return queryOptions({
    queryKey: documentKeys.invites(documentId),
    queryFn: async (): Promise<DocumentInvite[]> => {
      const { data, error } = await supabase
        .from("document_invites")
        .select("id, role, email, token, created_at")
        .eq("document_id", documentId)
        .order("created_at")
        .order("id");
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        role: isShareRole(row.role) ? row.role : "viewer",
        email: row.email,
        token: row.token,
      }));
    },
  });
}

/**
 * Uses an invite link for the signed-in user. Returns the document it opens, or null when the
 * link was already used, removed or never existed. An email address alone never grants access,
 * because sign-up does not check that an address belongs to the person typing it.
 */
export async function acceptInvite(token: string): Promise<string | null> {
  if (!isInviteToken(token)) return null;
  const { data, error } = await supabase.rpc("accept_document_invite", { _token: token });
  if (error) throw error;
  return typeof data === "string" ? data : null;
}

const SHARE_OUTCOMES = ["shared", "invited", "self", "invalid", "limit"] as const;
/**
 * shared: someone who already had access got the new role. invited: the access waits until
 * someone opens the invite link; an email address is never matched to an account.
 */
export type ShareOutcome = (typeof SHARE_OUTCOMES)[number];

export async function shareDocument(
  documentId: string,
  email: string,
  role: ShareRole,
): Promise<ShareOutcome> {
  const { data, error } = await supabase.rpc("share_document", {
    _document_id: documentId,
    _email: email,
    _role: role,
  });
  if (error) throw error;
  const outcome = SHARE_OUTCOMES.find((value) => value === data);
  if (!outcome) throw new Error("Unexpected sharing result");
  return outcome;
}

export async function updateInviteRole(inviteId: string, role: ShareRole): Promise<void> {
  const { error } = await supabase.from("document_invites").update({ role }).eq("id", inviteId);
  if (error) throw error;
}

export async function removeInvite(inviteId: string): Promise<void> {
  const { error } = await supabase.from("document_invites").delete().eq("id", inviteId);
  if (error) throw error;
}

export async function updateShareRole(shareId: string, role: ShareRole): Promise<void> {
  const { error } = await supabase.from("document_shares").update({ role }).eq("id", shareId);
  if (error) throw error;
}

export async function removeShare(shareId: string): Promise<void> {
  const { error } = await supabase.from("document_shares").delete().eq("id", shareId);
  if (error) throw error;
}

/** Removes the signed-in user's own access to a document shared with them. */
export async function leaveDocument(documentId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from("document_shares")
    .delete()
    .eq("document_id", documentId)
    .eq("user_id", userId);
  if (error) throw error;
}
