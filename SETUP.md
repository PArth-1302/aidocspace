# DocSpace setup guide

This guide takes you from nothing to a running copy of DocSpace on your own computer, one step
at a time. No prior experience is assumed: each step says what to type and what you should see.

For what the application does and how it is built, read **[README.md](./README.md)**.

---

## Contents

1. [The quickest way: no installation](#1-the-quickest-way-no-installation)
2. [What you need to run it on your computer](#2-what-you-need-to-run-it-on-your-computer)
3. [Step-by-step installation](#3-step-by-step-installation)
4. [Create an account and try it](#4-create-an-account-and-try-it)
5. [Try sharing with two accounts](#5-try-sharing-with-two-accounts)
6. [Run the automated tests](#6-run-the-automated-tests)
7. [All available commands](#7-all-available-commands)
8. [Settings file (.env)](#8-settings-file-env)
9. [The backend and the database](#9-the-backend-and-the-database)
10. [Putting the app online](#10-putting-the-app-online)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. The quickest way: no installation

DocSpace is a Lovable project. If you have access to the project in Lovable, open it and use
the preview on the right-hand side: the application is already running there, connected to its
backend. You only need the rest of this guide if you want to run the code on your own computer.

---

## 2. What you need to run it on your computer

| You need | Why | How to check you have it |
| --- | --- | --- |
| A computer with Windows, macOS or Linux | To run the application | n/a |
| A modern browser (Chrome, Edge, Firefox or Safari) | To use the application | n/a |
| **Bun**, a recent version (this project was built with 1.4.5) | Installs the project's building blocks and runs it | Type `bun --version` in a terminal |
| **Git** (optional) | To download the code | Type `git --version` in a terminal |
| An internet connection | The app talks to its online backend | n/a |

**What is a terminal?** A window where you type commands. On Windows open "PowerShell" from the
Start menu; on macOS open "Terminal" from Applications > Utilities; on Linux open "Terminal".

**Installing Bun.** Follow the one-line instruction for your system at <https://bun.sh>. Close
and reopen the terminal afterwards, then type `bun --version`. A version number such as `1.4.5`
means it worked.

> This project was developed and tested with Bun (1.4.5) and Node.js 24. `npm` can also install
> and run it, but the project ships a Bun lockfile, so Bun gives you exactly the tested versions.

---

## 3. Step-by-step installation

### Step 1: Get the code

If the project is connected to GitHub, copy its address from the repository page and run:

```sh
git clone <address of the repository>
cd <name of the folder that was created>
```

If you received the code as a ZIP file instead, unzip it, open a terminal, and move into the
folder:

```sh
cd path/to/the/unzipped/folder
```

You are in the right place if typing `ls` (or `dir` on Windows) shows `package.json`,
`README.md` and a `src` folder.

### Step 2: Install the building blocks

```sh
bun install
```

This downloads everything the project depends on into a folder called `node_modules`. It takes
between a few seconds and a couple of minutes. It is finished when you see the prompt again
with no red error text.

### Step 3: Check the settings file

The project contains a file called `.env` with the address and public key of its backend. It
is already filled in, so **there is nothing to change**. Section 8 explains what is inside.

### Step 4: Start the application

```sh
bun run dev
```

After a moment the terminal prints a line with a local address, for example:

```text
http://localhost:8080/
```

Leave this terminal window open. The application runs for as long as it stays open.

### Step 5: Open it

Open your browser and go to the address the terminal printed. You should see the DocSpace
welcome page.

To stop the application later, click the terminal window and press `Ctrl` + `C`.

---

## 4. Create an account and try it

1. On the welcome page choose to create an account.
2. Enter your name, an email address and a password. Very common passwords are refused;
   choose something less guessable. There is no confirmation email: you are signed in at once.
3. You land on **My documents**, which is empty the first time.
4. Create a new document, type a title, and write something. Try the formatting buttons.
   Watch the status near the top change to "Saved".
5. Reload the page. Your text is still there.
6. Go back to My documents and import a `.txt`, `.md` or `.docx` file from your computer. It
   opens as a new document.

---

## 5. Try sharing with two accounts

Sharing needs two people. You can play both on one computer.

1. Create a **second account** with a different email address, exactly as in
   section 4. An easy way to stay signed in to both at once is to use a normal browser window
   for the first account and a private (incognito) window for the second.
2. As the first person, open a document and choose **Share**.
3. Type the second person's email address, leave the access as **Can edit**, and choose
   **Invite**. They are listed as "Pending". Choose **Copy link**.
4. As the second person, paste the invite link into the address bar. The document opens, and it
   is now listed under **Shared with me**. Change some text; it saves.
5. As the first person, wait about ten seconds with the document open. The other person's
   change appears.
6. As the first person, open Share again and switch the second person to **Can view**.
7. As the second person, reload the document. The formatting buttons are gone and the text can
   no longer be changed.
8. As the first person, remove the second person's access.
9. As the second person, reload. The document is gone from Shared with me, and its link shows
   "Document not available".

Someone without an account can use the same invite link: it asks them to sign up first and then
opens the document. Each link works once, and the email address alone never gives access.

---

## 6. Run the automated tests

Open a second terminal in the project folder (the first one may keep running the app) and type:

```sh
bun run test
```

You should see three files and eleven tests, all marked as passed:

```text
 ✓ src/test/import.test.ts (6 tests)
 ✓ src/test/permissions.test.ts (4 tests)
 ✓ src/test/app-routing.test.tsx (1 test)

 Test Files  3 passed (3)
      Tests  11 passed (11)
```

The tests need no account and no internet connection. What each file checks is described in
section 10 of the README.

---

## 7. All available commands

Run each from the project folder.

| Command | What it does |
| --- | --- |
| `bun install` | Downloads the project's building blocks. Run once, and again after the code is updated. |
| `bun run dev` | Starts the application for development. Changes to the code appear in the browser immediately. |
| `bun run test` | Runs all automated tests once. |
| `bun run test:watch` | Runs the tests again every time a file changes. |
| `bun run lint` | Checks the code for common mistakes. |
| `bun run format` | Tidies the layout of the code files. |
| `bun run build` | Produces the optimized version that is put online. |
| `bun run preview` | Serves the result of `bun run build` locally so you can check it. |

---

## 8. Settings file (.env)

The `.env` file in the project folder holds six lines:

| Name | Meaning |
| --- | --- |
| `VITE_SUPABASE_URL` | The address of the backend, used by the browser. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The public key that identifies this application to the backend. |
| `VITE_SUPABASE_PROJECT_ID` | The backend's identifier. |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID` | The same three values, for code that runs on the server. |

Is it safe that these are in the code? Yes. They are **public** values by design: the same ones
are sent to every visitor's browser. They do not unlock anything on their own, because every
request is still checked against the signed-in person (see section 5 of the README). No private
key or password is stored anywhere in this project.

---

## 9. The backend and the database

The backend (accounts and stored documents) is **Lovable Cloud**, which is managed for you and
already set up. Running the app on your computer connects to that same backend, so:

- You do not need to install or start a database.
- Accounts and documents you create locally are real and are the same ones seen in the Lovable
  preview and in the published app.

The database structure and every access rule are recorded as two files, applied in this order:

| File | What it sets up |
| --- | --- |
| `drizzle/migrations/0000_create_docspace_schema.sql` | The three tables, the access rules, the sharing function, and the automatic profile created on sign-up. |
| `drizzle/migrations/0001_lock_down_table_privileges.sql` | Removes all default permissions and grants back only what is needed, so a document's owner and a profile's email cannot be changed. |
| `drizzle/migrations/0002_document_live_updates.sql` | Live updates: tells everyone who has a document open that it changed, and lets only people with access listen. |
| `drizzle/migrations/0003_document_page_settings.sql` | Lets each document remember its page look (margins, font, paper, border). |
| `drizzle/migrations/0004_pending_document_invites.sql` | Lets an owner invite an email address that has no account yet; the invite waits as pending. |
| `drizzle/migrations/0005_invite_links_replace_email_claim.sql` | Gives every pending invite a private one-time link; access now comes from opening that link, never from the email typed at sign-up. |
| `drizzle/migrations/0006_share_by_invite_link_only.sql` | Sharing always creates an invite link, also for addresses that already have an account. |

**Changing the database.** Changes are made from inside the Lovable project, which writes a new
migration file and applies it to the backend. Do not edit the existing migration files by hand,
and do not edit the generated files in `src/integrations/supabase/`.

**Using your own separate backend.** This is only needed if you want a copy that is completely
independent of the original. Create a Supabase project, run the migration files above in
order in its SQL editor, turn on email-and-password sign-in without email confirmation, and
replace the values in `.env` with your project's address, publishable key and identifier. This
path has not been tested as part of this project.

---

## 10. Putting the app online

1. Open the project in Lovable.
2. Choose **Publish** at the top right.
3. Lovable builds the application and gives you a public web address to share.

The published app uses the same backend as the preview, so accounts and documents carry over.
After later changes to the code, publish again to update the public version. Changes to the
database take effect immediately and do not need publishing.

At the time of writing, this project has not been published yet.

---

## 11. Troubleshooting

| What you see | Likely reason | What to do |
| --- | --- | --- |
| `bun: command not found` | Bun is not installed, or the terminal was not reopened after installing | Install Bun (section 2), then close and reopen the terminal. |
| `bun install` shows errors | Interrupted download or an old Bun version | Update Bun to the latest version, delete the `node_modules` folder, and run `bun install` again. |
| The address does not open in the browser | The app is not running, or it started on a different address | Check the terminal still shows the app running and use exactly the address it printed. |
| "Port is already in use" | Another program, or an earlier copy of the app, is using that address | Close the other terminal running the app, or use the new address the terminal prints. |
| "That email or password is not right." | Wrong email or password | Check both and try again. |
| "That password is too easy to guess." | The password appears in lists of leaked passwords | Choose a longer, less common password. |
| Sharing says no account uses that email | The other person has not signed up yet | Ask them to create an account, then share again. |
| "That file is larger than 5 MB." | The import limit was reached | Split the file or remove large content, then import again. |
| An imported Word file lost its tables or pictures | Only text, headings, lists and basic emphasis are imported | This is a known limit (README, section 11). |
| "Document not available" | You have no access, or the document was deleted | Ask the owner to share it with you again. |
| A notice about a newer version appears while editing | Someone else saved the same document | Choose "Load their version" or "Keep my version" (README, section 6). |
| A blank page after changing code | A mistake in the code stopped the page | Read the red text in the terminal running `bun run dev`; it names the file and line. |
