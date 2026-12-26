import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-2xl font-medium">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong while loading your documents. Please try again.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button
            onClick={() => {
              void router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link to="/documents">My documents</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function DocumentNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-2xl font-medium">Document not available</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It may have been deleted, or it has not been shared with this account.
        </p>
        <Button asChild className="mt-6">
          <Link to="/documents">Back to my documents</Link>
        </Button>
      </div>
    </div>
  );
}

export function InviteNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-2xl font-medium">This invite link no longer works</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It was already used or the owner removed it. Ask them to share the document with you
          again.
        </p>
        <Button asChild className="mt-6">
          <Link to="/documents">Go to my documents</Link>
        </Button>
      </div>
    </div>
  );
}
