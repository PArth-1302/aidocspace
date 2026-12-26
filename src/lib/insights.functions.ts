import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { LENSES, MAX_QUESTION_LENGTH } from "./insights";
import { buildAnswer, buildLens, buildReview } from "./insights.server";

const documentId = z.uuid();

/** Rewrites a document the caller can open as a brief, action list or decision list. */
export const getLens = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ documentId, lens: z.enum(LENSES) }).parse(input))
  .handler(({ data, context }) =>
    buildLens(context.supabase, context.userId, data.documentId, data.lens),
  );

/** Looks for contradictions, vague commitments and gaps. Owner and editors only. */
export const reviewDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ documentId }).parse(input))
  .handler(({ data, context }) => buildReview(context.supabase, context.userId, data.documentId));

/** Answers a question from the document's own text, with the supporting sentences. */
export const askDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({ documentId, question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH) })
      .parse(input),
  )
  .handler(({ data, context }) =>
    buildAnswer(context.supabase, context.userId, data.documentId, data.question),
  );
