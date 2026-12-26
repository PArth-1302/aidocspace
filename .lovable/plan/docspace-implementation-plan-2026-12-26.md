# DocSpace: implementation plan

## Assumptions to confirm

The message says the full assignment requirements would follow, but only the planning brief arrived. This plan is based on the brief plus these assumptions:

- "Collaborative" means two or more users can open and edit the same shared document securely. Live multi-cursor co-editing is not assumed to be mandatory.
- Required formatting: bold, italic, underline, headings, bulleted and numbered lists.
- File import means turning an uploaded .txt, .md or .docx file into a new editable document.
- Sharing is by the email address of an existing user, with viewer or editor access.
- Deliverables include a live URL, a README, and at least one automated test.

If the real assignment text differs, send it and the plan will be adjusted before any building starts.

## 1. Requirements breakdown

| Area | What is needed |
|---|---|
| Core features | Sign up / sign in, create, rename, edit, delete documents, rich text, import a file, share with another user, owned vs shared lists |
| Frontend | Auth screens, dashboard, editor with toolbar and autosave, share dialog, import dialog, profile |
| Backend | Auth, document storage, access rules enforced in the database, a safe "share by email" operation |
| Data | Profiles, documents, shares. File storage only if original uploads must be kept |
| Auth and access | Email + password. Owner, editor, viewer roles enforced by row-level security |
| Testing | Unit tests for import conversion and permission logic, a two-user access check |
| Deployment | Public URL reviewers can open, with two demo accounts |

Dependencies: auth before documents, documents before sharing, editor before import.

Main challenges: access rules that reference each other (recursion), finding a user by email without exposing the user list, two people saving the same document, converting .docx reliably.

## 2. Architecture

| Proposed | Verdict | Why |
|---|---|---|
| React + TypeScript | Keep | Type safety across editor content and data |
| Tailwind + shadcn/ui | Keep | Fast, consistent, easy to restyle away from a generic look |
| Supabase Auth, Postgres, RLS, Storage | Keep, via Lovable Cloud | Lovable Cloud runs on Supabase, so these are the same capabilities with no separate account or setup |
| TipTap | Keep | Stores structured JSON, has the needed formatting out of the box, and can add live collaboration later |
| Supabase Storage | Skip for now | Imported files are converted in the browser into document content, so the original need not be stored |
| Vercel | Replace with Lovable publishing | One-click public URL. A second deployment pipeline costs time with no benefit to the reviewer |

Framework note: a web app in this project is a TanStack Start app (React + TypeScript with file-based routes), not a plain Vite single-page app. Everything else in the proposed stack is unchanged.

Complexity to avoid: live multi-cursor editing (Yjs), version history, comments, folders, public links, a custom API layer where database rules already do the job.

## 3. Database

```text
profiles            documents                 document_shares
--------            ---------                 ---------------
id (= auth user)    id                        id
email               owner_id -> profiles      document_id -> documents (cascade)
display_name        title                     user_id     -> profiles  (cascade)
created_at          content (jsonb)           role ('viewer' | 'editor')
                    created_at                created_at
                    updated_at                unique (document_id, user_id)
```

- Constraints: title not empty and capped in length, role limited to the two values, an owner cannot share with themselves.
- Indexes: documents(owner_id, updated_at desc), document_shares(user_id), document_shares(document_id).
- Triggers: create a profile on sign-up, refresh updated_at on every save.

Access rules (RLS on all three tables):

| Table | Read | Create | Update | Delete |
|---|---|---|---|---|
| profiles | Own profile, plus people you share a document with | By sign-up trigger only | Own display name | No |
| documents | Owner or anyone with a share | Signed-in user, as owner | Owner or editor, title and content only | Owner |
| document_shares | Document owner, or the person the share is for | Owner | Owner (change role) | Owner, or the recipient leaving |

How two users share safely: user A owns a document and shares it with user B's email as editor. A database function, callable only by the owner, looks up B and creates the share, returning only success or "no such user". B then sees the document under Shared with Me, and the database itself allows B's reads and saves. A third user C gets nothing back, even with the document's link.

## 4. Product and screens

Visual direction: paper-like and calm. Warm off-white canvas, a centered page with generous margins, a serif for document titles and a clean sans for the interface, one ink-blue accent, thin borders instead of cards and shadows.

| Screen | Behaviour |
|---|---|
| Sign in / sign up | Single centered form, toggle between the two, clear error messages |
| Dashboard | Left rail: My Documents, Shared with Me. Main area: document list with title, owner, last edited. New document and Import buttons. Friendly empty states |
| Editor | Inline editable title, formatting toolbar, "Saving… / Saved" indicator, Share button, read-only banner for viewers |
| Share dialog | Email field, role picker, list of people with access, change role or remove |
| Import | Pick or drop a file, convert, open the new document in the editor |
| Profile | Display name, email, sign out |

Journeys:
1. Sign up, land on an empty dashboard, create a document, type, see it autosave.
2. Import a .docx, review it in the editor, rename it.
3. Share with a colleague as editor. Colleague signs in, opens it from Shared with Me, edits, owner sees the change.

## 5. Roadmap

| Phase | Features | Depends on | Outcome | Tests | Risk |
|---|---|---|---|---|---|
| 1. Foundation (45 min) | App shell, design tokens, Lovable Cloud, sign-up / sign-in, protected pages | None | A user can sign in and reach an empty dashboard | Sign up, sign in, sign out, blocked when signed out | Email confirmation slowing reviewers; provide demo accounts |
| 2. Documents (60 min) | Tables and rules, create, list, rename, delete | 1 | My Documents works end to end | Second user cannot see first user's documents | Rule recursion; solved with helper functions |
| 3. Editor (75 min) | TipTap, toolbar, debounced autosave, save indicator | 2 | Formatted content persists after reload | Format, reload, content intact | Lost edits on fast navigation; flush on leave |
| 4. Sharing (60 min) | Share by email, roles, Shared with Me, viewer read-only | 2, 3 | Two users edit the same document | Editor can save, viewer cannot, outsider sees nothing | Leaking which emails exist; generic message |
| 5. Import (40 min) | .txt, .md, .docx to new document | 3 | Uploaded file opens as an editable document | Unit tests for each format | Complex .docx layout; state supported subset |
| 6. Polish and ship (40 min) | Profile, empty and error states, README, publish | All | Live URL with demo accounts | Full walkthrough on the published site | Time overrun; cut from optional list first |

## 6. Scope for 4 to 6 hours

- Must have: auth, document create / rename / edit / delete, rich text, autosave, share by email with roles, owned vs shared lists, file import, database-enforced access, one automated test, live URL.
- Simplify: last save wins with a warning when someone else saved more recently, instead of live merging. Import supports text, headings, lists, bold and italic only. Profile is display name only.
- Postpone: live cursors, comments, version history, folders, search, public links, export, storing original uploads.
- Safe shortcuts: convert files in the browser, rely on database rules instead of a separate API, use ready-made interface parts.

## 7. Final report summary

1. Architecture: TanStack Start (React + TypeScript), Tailwind + shadcn/ui, TipTap, Lovable Cloud for auth and database.
2. Schema: three tables as above.
3. Folder structure:

```text
src/
  routes/        sign-in, dashboard, shared, document editor, profile
  components/    editor, toolbar, share dialog, import dialog, document list, layout
  lib/           document queries, sharing, import converters, permissions
  hooks/         autosave, current user
```

4. User flows: the three journeys in section 4.
5. Security: row-level security on every table, role checked in the database not just the screen, share lookup through a locked-down function, editors limited to title and content, file type and size limits (5 MB), no private keys in the browser.
6. Roadmap: six phases in section 5.
7. Testing: automated unit tests for import conversion and role logic, plus a two-account check of owner, editor, viewer and outsider on the running app.
8. Deployment: publish from Lovable, README with URL, demo accounts and known limits.
9. Risks and tradeoffs: no live co-editing (simultaneous edits can overwrite, mitigated by a warning), .docx fidelity is partial, sharing only works with people who already have an account.

## Technical details

- Rule recursion is avoided with two security-definer functions, `can_read_document(doc_id)` and `can_edit_document(doc_id)`, used by the documents policies so they never query through another table's policies.
- Sharing uses a security-definer function `share_document(doc_id, email, role)` that checks the caller owns the document before looking up the email.
- Editors are limited by column-level update grants on `title` and `content`, so `owner_id` cannot be changed.
- Content is stored as TipTap JSON in `jsonb`; autosave is debounced at about 800 ms and sends the last known `updated_at` to detect a newer save.
- Import: .txt to paragraphs, .md through a Markdown parser, .docx through mammoth to HTML, then into TipTap.

## Optional ideas

- Live refresh of an open document when a collaborator saves.
- A `last_edited_by` column to show who changed a document last.
