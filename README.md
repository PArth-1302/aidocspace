# DocSpace

A collaborative document editor: write rich text, import files, and share each document with
specific people as viewers or editors.

## What it does

- Email and password accounts (email confirmation required).
- Create, rename, edit and delete documents. Changes save automatically.
- Formatting: bold, italic, underline, strikethrough, headings 1 to 3, bulleted and numbered
  lists, quotes, undo and redo.
- Import `.txt`, `.md` and `.docx` files (up to 5 MB) as new editable documents.
- Share a document by email with an existing user as **Can view** or **Can edit**; change the
  role or remove access at any time.
- Separate lists for **My documents** and **Shared with me**.

## Architecture

| Layer | Choice |
| --- | --- |
| App | TanStack Start (React 19 + TypeScript), file-based routes in `src/routes` |
| UI | Tailwind CSS v4 + shadcn/ui, tokens in `src/styles.css` |
| Editor | TipTap; content stored as JSON |
| Backend | Lovable Cloud: auth, Postgres, row-level security |

```text
src/
  routes/                 landing, /auth, and signed-in pages under _authenticated/
  components/             editor, toolbar, share dialog, lists, app shell
  hooks/                  autosave, create/import actions
  lib/                    data access, permissions, import converters
  test/                   unit tests
drizzle/migrations/       database schema, policies and functions
```

## Data and security

Three tables: `profiles`, `documents` (owner, title, JSON content) and `document_shares`
(document, user, role). Row-level security is on for all of them, so the database, not the
screen, decides access:

- Read a document: its owner or anyone it is shared with.
- Change title or content: the owner or an editor. No one can change the owner.
- Share, change roles, remove people, delete: the owner only. A recipient can remove themselves.
- Sharing goes through `share_document(document, email, role)`, which checks ownership before
  looking up the email, so the list of users is never exposed.

## Simultaneous edits

There is no live multi-cursor editing. Each save carries the version the editor last saw; if
someone else saved in between, the save is refused and the editor offers "Load their version" or
"Keep my version". An open document also refreshes every 10 seconds when it has no unsaved
changes.

## Tests

```sh
bunx vitest run
```

Covers the access rules (owner, editor, viewer, outsider) and file import (accepted types, size
limit, text and Markdown conversion, unsafe markup removal).

## Known limits

- Sharing only works with people who already have an account.
- `.docx` import keeps text, headings, lists and basic emphasis; tables, images and layout are
  dropped.
- No password reset screen, comments, version history or folders.
