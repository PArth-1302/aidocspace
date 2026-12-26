<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Document access is enforced by row-level security; `src/lib/permissions.ts` only mirrors it for the UI. Why: the screen must never be the only guard.
- Browser code reads and writes through the Lovable Cloud client in `src/lib/*.ts`; no server functions unless a secret is needed. Why: RLS already scopes every request to the signed-in user.
- Policies that need another table call the security-definer helpers (`owned_document_ids`, `shared_document_ids`, `editable_document_ids`, `related_user_ids`). Why: direct cross-table subqueries recurse.
- Shares and pending invites are created only through the `share_document` function; a pending invite becomes a share only through `accept_document_invite` with its secret token, never from a sign-up email. Why: sign-up emails are unverified, so an address proves nothing.
- Document saves go through `useDocumentSaver`, which sends the last seen `updated_at`. Why: a save must not silently overwrite a newer version.
- Imported files become HTML, then TipTap JSON via `htmlToDocument` with the editor's own extensions. Why: only supported formatting survives, so no unsafe markup is stored.
- New tables start with `REVOKE ALL ... FROM PUBLIC, anon, authenticated`, then grant only the needed columns. Why: default privileges give those roles full table access, which makes column grants meaningless.
- AI features call the Lovable AI Gateway from `src/lib/insights.server.ts` behind `requireSupabaseAuth` server functions that read the document as the caller. Why: the key stays on the server and RLS decides whose documents the AI may read.
- Live updates use one private Realtime topic per document (`document:<id>`): database triggers ring it with a data-free event, the page re-reads through RLS, and presence is the only thing a browser may send. Why: document text never travels outside RLS-checked reads.
- Assistant results use query keys starting with `"insights"` and are excluded from blanket invalidation. Why: each refetch is a paid AI request, so they are remade only when the user asks.
- Document looks (fonts, colours, highlights, page settings) are stored as short keys from `src/lib/formatting.ts`, and every editor extension in `src/lib/editor-extensions.ts` checks or fixes stored attributes before they reach the page. Why: anyone with edit access can write document JSON directly, so stored values must never become classes or styles.
