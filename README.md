# DocSpace

DocSpace is an online writing space, similar in spirit to Google Docs or Notion. You sign in,
write documents in your browser, and decide exactly who else may read or change each one.

This file explains **what the application does and how it is built**. It is written so that
someone with no technical background can read the first half and understand the product, while
a developer can read the second half and understand the code.

To install and run the application yourself, follow the separate step-by-step guide:
**[SETUP.md](./SETUP.md)**.

---

## Contents

1. [What DocSpace is, in one minute](#1-what-docspace-is-in-one-minute)
2. [Features, explained in plain language](#2-features-explained-in-plain-language)
3. [A walk through the screens](#3-a-walk-through-the-screens)
4. [Who can do what](#4-who-can-do-what)
5. [How your documents are kept safe](#5-how-your-documents-are-kept-safe)
6. [What happens when two people edit at once](#6-what-happens-when-two-people-edit-at-once)
7. [How it is built (for developers)](#7-how-it-is-built-for-developers)
8. [Where things live in the code](#8-where-things-live-in-the-code)
9. [The stored data](#9-the-stored-data)
10. [Automated tests](#10-automated-tests)
11. [Known limits](#11-known-limits)
12. [Glossary](#12-glossary)

---

## 1. What DocSpace is, in one minute

- You create an account with your email and a password.
- You write documents with headings, lists and other formatting. Your work is saved for you
  automatically; there is no Save button to remember.
- You can bring in a file you already have (a text file, a Markdown file or a Word document)
  and continue editing it in DocSpace.
- You can share any of your documents with another person by inviting their email address and
  sending them a private invite link, and choose whether they may only **read** it or also
  **edit** it.
- You can change that choice, or take access away again, at any time.

Everything runs in a web browser. There is nothing to install for the people who use it.

---

## 2. Features, explained in plain language

### Accounts

| Feature | What it means for you |
| --- | --- |
| Sign up | Create an account with an email address and a password. |
| Straight in | After signing up you are signed in at once. There is no confirmation email to wait for, so an invited person can start right away. The trade-off: DocSpace does not check that an email address really belongs to the person who typed it. |
| Sign in / sign out | Your documents are only visible after you sign in. Signing out hides them again on that device. |
| Profile | You can change the name other people see next to documents you share. Your email address cannot be changed. |

### Writing

| Feature | What it means for you |
| --- | --- |
| New document | One click creates an empty page titled "Untitled document". |
| Title | Click the title at the top of the page to rename the document. |
| Formatting toolbar | **Bold**, *italic*, underline, strikethrough, three sizes of heading, bulleted lists, numbered lists, quotes and divider lines. |
| Fonts | Seven fonts in three groups: professional (Newsreader, IBM Plex Sans, Merriweather), stylized (Playfair Display, IBM Plex Mono) and handwritten (Caveat, Dancing Script). Pick one for selected text, or set one for the whole document. |
| Text color and highlight | Six text colors and four highlighter colors for selected text. |
| Page setup | Narrow, normal or wide margins; white, cream, mist or blush paper; and a page border (line, double or bold) in six colors. The page look is saved with the document, so everyone sees the same. |
| Print | The Print button prints only the page (or saves it as a PDF from the print window), with its margins, paper and border. Anyone who can open the document can print it. |
| Undo and redo | Step backwards and forwards through your recent changes. |
| Automatic saving | A moment after you stop typing, your changes are saved. A small status near the top shows "Saving…" and then "Saved". |
| Leaving safely | If you try to close the page while a change has not finished saving, the browser asks you to confirm first. |
| Delete | The owner can delete a document from the My documents list. You are asked to confirm, because this cannot be undone. |

### Importing files

| Feature | What it means for you |
| --- | --- |
| Supported files | Plain text (`.txt`), Markdown (`.md`) and Word (`.docx`). |
| Size limit | Up to 5 MB per file. |
| Result | The file becomes a brand-new DocSpace document that you own and can edit. The file name becomes the title. The original file on your computer is not changed. |
| What is kept | Text, headings, lists, bold and italic. |
| What is not kept | Tables, images, page layout and any formatting DocSpace does not support. This is deliberate: it also strips out anything unsafe hidden in a file. |

### Sharing

| Feature | What it means for you |
| --- | --- |
| Share by email | Open a document you own, choose **Share**, type the other person's email address, then **Copy link** and send them the invite link. |
| Two levels of access | **Can view** (read only) or **Can edit** (read and change the title and text). |
| Change access | Switch a person between "Can view" and "Can edit" at any time. |
| Remove access | Remove a person and the document disappears from their list straight away; their old link stops working too. |
| Shared with me | Documents other people shared with you appear in their own list, separate from your own. |
| Leave a document | If someone shared a document with you and you no longer want it, you can remove yourself. |

You can invite any email address. The person is listed as "Pending" in the Share window with a
**Copy link** button. Send them that private invite link yourself (DocSpace does not email it):
when they open it and sign in or sign up, the document opens for them with the access you chose.
The link works once. The email address is only a label: typing or owning a matching address
never gives access, because DocSpace does not check who owns an email address.

---

### The assistant (AI features)

Three features use an AI assistant to help people read and check a document. None of them ever
changes the document itself.

| Feature | What it does | Who can use it |
| --- | --- | --- |
| Reading views | Buttons above the page show the same document as an **Executive brief** (headline, key points, why it matters, decisions needed), as **Action items** (task, owner, due date) or as **Decisions** (what is decided, what is still open). "Full document" brings the normal page back. | Everyone who can open the document |
| Review | In the Assistant panel, "Review this document" lists contradictions, vague commitments, unsupported claims and missing risks, each with the sentence it refers to. | The owner and people who can edit |
| Ask | In the Assistant panel, type a question. The answer comes only from the document, and the sentences it is based on are highlighted on the page. | Everyone who can open the document |

Results are written by an AI and can be wrong, so check important details against the document.
When the document is saved again, earlier results are marked as out of date. Very long documents
are read only up to their first 60,000 characters. Each result uses the app's AI allowance.

## 3. A walk through the screens

| Screen | Address | What you see |
| --- | --- | --- |
| Welcome page | `/` | A short introduction and buttons to sign in or create an account. |
| Sign in / Sign up | `/auth` | Email and password form. After signing up you go straight to your documents. |
| My documents | `/documents` | Every document you own, most recently changed first, with buttons to create a new one, import a file or delete one. |
| Shared with me | `/shared` | Documents other people shared with you, with who owns each and what you may do. |
| Document | `/d/<document id>` | The page you write on: title, formatting toolbar, save status and (for the owner) the Share button. |
| Profile | `/profile` | Your email address and the display name others see. |

A typical first visit:

```text
Welcome page -> Sign up -------------------------------> My documents
                                                         |
                          +------------------------------+-----------------------------+
                          |                              |                             |
                    New document                   Import a file                Shared with me
                          |                              |                             |
                          +------------> Document page <-+-----------------------------+
                                             |
                                    Share (owner only)
```

---

## 4. Who can do what

Every person has one of three relationships with a document.

| Action | Owner | Editor ("Can edit") | Viewer ("Can view") | Anyone else |
| --- | :-: | :-: | :-: | :-: |
| Open and read the document | Yes | Yes | Yes | No |
| Change the title or text | Yes | Yes | No | No |
| Share it with someone | Yes | No | No | No |
| Change or remove someone's access | Yes | No | No | No |
| Remove their own access | n/a | Yes | Yes | n/a |
| Delete the document | Yes | No | No | No |
| Become the owner | n/a | No | No | No |

The **owner** is the person who created or imported the document. Ownership never changes.

A person who opens the link to a document they have no access to sees a "Document not
available" message. They are not told whether the document exists.

---

## 5. How your documents are kept safe

In many simple applications, the screen decides what you are allowed to see: a button is hidden,
so you cannot click it. That is not real protection, because a determined person can talk to the
storage behind the screen directly.

DocSpace does not rely on the screen. The rules in the table above are written into the place
where documents are stored, and every single request is checked there against the signed-in
person:

- A request to read a document is answered only for its owner and the people it is shared with.
- A request to change a document is accepted only from its owner or an editor, and only the
  title and the text can be changed. The owner of a document cannot be changed by anyone.
- A person's email address cannot be edited, so nobody can pretend to be the person a document
  was shared with.
- Sharing checks that you own the document, then creates a private one-time invite link. It
  never matches an email address to an account, so it cannot reveal who has an account and
  cannot hand a document to someone who merely registered that address.
- Passwords are handled by the account service and are never stored in a readable form or seen
  by the application.

These rules were tested with two separate accounts: sharing, editing by the second person,
switching them to read-only, and removing their access all behaved as described, and direct
attempts to change a document's owner or a profile's email address were refused.

---

## 6. What happens when two people edit at once

DocSpace is collaborative in the sense that several people can work on the same document, and
they can see each other there:

- **Who is here.** Small round avatars at the top of a document show the other people who have
  it open right now. Hover over one to see the name. An avatar disappears when that person
  leaves.
- **Instant updates.** When someone saves, renames or deletes the document, or the owner changes
  who has access, everyone who has it open sees the result within a moment.

It does **not** show other people's cursors or their typing letter by letter, as Google Docs
does. A change appears for others when it is saved (about a second after typing stops), and
DocSpace protects you from silently losing work:

1. While a document is open and you have no unsaved changes, a newer saved version is shown as
   soon as it is announced. If the live connection drops, DocSpace falls back to checking every
   10 seconds.
2. Every save tells the storage which version you were looking at.
3. If someone else saved in the meantime, your save is not applied. A notice appears with two
   choices: **Load their version** (discard your unsaved changes and see theirs) or
   **Keep my version** (replace theirs with yours).

Nothing is ever overwritten without you choosing it.

---

## 7. How it is built (for developers)

| Layer | Choice | Why |
| --- | --- | --- |
| Application | TanStack Start, React 19, TypeScript | File-based routes, server rendering for the public pages, strict types end to end. |
| Interface | Tailwind CSS v4 and shadcn/ui | Accessible building blocks; all colours and fonts are design tokens in `src/styles.css`. |
| Editor | TipTap (StarterKit + Placeholder) | Rich text stored as structured JSON rather than raw HTML. |
| Import | `mammoth` for `.docx`, `marked` for `.md` | Files are converted in the browser, so no file is ever uploaded or stored. |
| Data fetching | TanStack Query | Caching, background refresh and optimistic updates. |
| Backend | Lovable Cloud (managed PostgreSQL, authentication, row-level security; built on Supabase) | Access rules live in the database. No custom server code is needed. |
| Tests | Vitest with Testing Library | Fast unit tests for the rules that matter. |
| Hosting | Lovable publishing | The app and its backend are deployed together. |

Design decisions worth knowing:

- **The database is the guard.** `src/lib/permissions.ts` only mirrors the database rules so the
  interface can hide controls a person cannot use.
- **The browser talks to the backend directly** through the helpers in `src/lib`. Row-level
  security scopes every request to the signed-in user, so no server functions are involved.
- **Policies never query another table directly.** They call small helper functions
  (`owned_document_ids`, `shared_document_ids`, `editable_document_ids`, `related_user_ids`)
  to avoid policies calling each other in a loop.
- **Shares are created only through the `share_document` database function**, which checks
  ownership and creates a pending invite; `accept_document_invite` turns the invite's secret
  link into access.
- **Saves go through `useDocumentSaver`**, which waits 800 ms after the last keystroke, sends
  saves one after another, and includes the last seen `updated_at` so a newer version is never
  silently overwritten.
- **Imported files become HTML, then TipTap JSON** using the editor's own extensions, so only
  supported formatting survives and no unsafe markup is stored.
- **Tables start with every privilege revoked**, then receive column-level grants. For example,
  signed-in users may update only `title` and `content` on documents.

---

## 8. Where things live in the code

```text
README.md                  this file
SETUP.md                   how to install and run the app
AGENTS.md                  project rules for anyone (or any AI) changing the code
.env                       public connection settings for the backend
drizzle/migrations/        the database structure and access rules, in order
public/                    favicon and robots file
src/
  routes/
    index.tsx              welcome page
    auth.tsx               sign in, sign up
    _authenticated/        everything that needs a signed-in person
      route.tsx            the sign-in gate
      documents.tsx        My documents
      shared.tsx           Shared with me
      profile.tsx          Profile
      d.$docId.tsx         a single document
  components/
    app-shell.tsx          header and navigation for signed-in pages
    document-list.tsx      the lists on My documents / Shared with me
    document-editor.tsx    the page you write on
    editor-toolbar.tsx     formatting buttons
    share-dialog.tsx       the Share window
    import-button.tsx      file import
    confirm-action.tsx     "are you sure?" prompts
    ui/                    shadcn/ui building blocks
  hooks/
    use-document-saver.ts  automatic saving and conflict handling
    use-document-actions.ts create and import actions
  lib/
    documents.ts           reading, saving, deleting and sharing documents
    profile.ts             reading and updating the profile
    permissions.ts         who can view / edit / share / delete (interface mirror)
    import.ts              .txt / .md / .docx conversion
    editor-extensions.ts   the formatting the editor supports
  integrations/supabase/   generated backend client and types (do not edit)
  test/                    automated tests
  styles.css               colours, fonts and document typography
```

---

## 9. The stored data

Three tables hold everything.

| Table | One row is | Important fields |
| --- | --- | --- |
| `profiles` | A person | `id` (same as their account), `email`, `display_name` |
| `documents` | A document | `owner_id`, `title`, `content` (TipTap JSON), `created_at`, `updated_at` |
| `document_shares` | One person's access to one document | `document_id`, `user_id`, `role` (`viewer` or `editor`) |

```text
profiles 1 ---- many documents            (a person owns many documents)
documents 1 --- many document_shares      (a document is shared with many people)
profiles 1 ---- many document_shares      (a person has many documents shared with them)
```

- A profile is created automatically when someone signs up.
- A person can appear only once per document in `document_shares`.
- Deleting a document also deletes its shares. Deleting an account deletes its documents.
- `updated_at` is set by the database on every change, never by the browser.

The full definition, including every access rule, is in `drizzle/migrations/`.

---

## 10. Automated tests

Run them with `bun run test` (details in [SETUP.md](./SETUP.md)). There are 11 tests in 3 files:

| File | What it proves |
| --- | --- |
| `src/test/permissions.test.ts` | Owner, editor, viewer and outsider each get exactly the abilities in the table in section 4. |
| `src/test/import.test.ts` | Only `.txt`, `.md` and `.docx` are accepted; files over 5 MB are refused; text and Markdown convert correctly; unsafe markup is removed. |
| `src/test/app-routing.test.tsx` | The application's routing starts up correctly. |

In addition, the complete two-person journey (create, share, edit as the second person, switch
to read-only, remove access, delete) was run in a real browser against the real backend. That
check was done by hand-written browser scripts during development and is not part of the
repository's test command.

---

## 11. Known limits

These were left out on purpose to keep the project focused:

- No live cursors or letter-by-letter co-editing (see section 6 for what happens instead).
- There are no invitation emails: someone invited before they have an account must be sent their
  invite link by the owner.
- No "forgot password" screen.
- `.docx` import keeps text, headings, lists and basic emphasis; tables, images and layout are
  dropped.
- No comments, version history, folders, search or public "anyone with the link" sharing.
- Nothing can be exported back to Word or PDF.

---

## 12. Glossary

| Word | Meaning |
| --- | --- |
| Owner | The person who created or imported a document. |
| Editor | Someone the owner allowed to read and change a document. |
| Viewer | Someone the owner allowed to read a document only. |
| Autosave | Saving that happens by itself shortly after you stop typing. |
| Import | Turning a file from your computer into a DocSpace document. |
| Markdown | A simple way of writing formatted text using symbols such as `#` for headings. |
| Backend | The part of the application you do not see: accounts and stored documents. |
| Database | Where documents, profiles and sharing choices are stored. |
| Row-level security (RLS) | Database rules that decide, row by row, what each signed-in person may read or change. |
| Migration | A file that describes a change to the database structure, applied in order. |
| Environment variables (`.env`) | Settings the application reads when it starts, such as the backend address. |
