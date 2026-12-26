import { createFileRoute, Link } from "@tanstack/react-router";
import { FileUp, PenLine, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const description =
  "Write in a clean editor, bring in Word, Markdown or text files, and share each document with exactly the people who need it.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DocSpace — write and share documents together" },
      { name: "description", content: description },
      { property: "og:title", content: "DocSpace — write and share documents together" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: PenLine,
    title: "A page, not a form",
    body: "Headings, lists and emphasis on a quiet page that saves as you type.",
  },
  {
    icon: FileUp,
    title: "Bring your files",
    body: "Import .docx, .md or .txt and keep editing where you left off.",
  },
  {
    icon: Users,
    title: "Share on your terms",
    body: "Invite someone by email as a viewer or an editor. Nobody else gets in.",
  },
];

function Landing() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(data.session !== null));
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Brand />
        <Button asChild variant="ghost">
          {signedIn ? <Link to="/documents">Your documents</Link> : <Link to="/auth">Sign in</Link>}
        </Button>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6">
        <section className="max-w-2xl py-16 sm:py-24">
          <h1 className="font-serif text-5xl leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl">
            Documents your team can actually write in.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {description}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              {signedIn ? (
                <Link to="/documents">Open your documents</Link>
              ) : (
                <Link to="/auth" search={{ mode: "signup" }}>
                  Create a free account
                </Link>
              )}
            </Button>
          </div>
        </section>

        <section className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="bg-card p-6">
              <feature.icon className="size-5 text-primary" aria-hidden="true" />
              <h2 className="mt-4 font-serif text-xl font-medium">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-6 py-8 text-sm text-muted-foreground">
        DocSpace
      </footer>
    </div>
  );
}
