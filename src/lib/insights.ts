import { canEdit, canView, type AccessRole } from "./permissions";

export const LENSES = ["brief", "actions", "decisions"] as const;
export type Lens = (typeof LENSES)[number];
export type ReadingView = "full" | Lens;

export const viewLabels: Record<ReadingView, string> = {
  full: "Full document",
  brief: "Executive brief",
  actions: "Action items",
  decisions: "Decisions",
};

/** Anyone who can open a document can read it through a lens or ask it a question. */
export const canUseLenses = (role: AccessRole) => canView(role);
export const canAsk = (role: AccessRole) => canView(role);
/** The blind-spot review is an author's tool: only people who can edit may run it. */
export const canReview = (role: AccessRole) => canEdit(role);

export const MAX_QUESTION_LENGTH = 500;

export interface Brief {
  headline: string;
  keyPoints: string[];
  whyItMatters: string;
  decisionsNeeded: string[];
}

export interface ActionItem {
  task: string;
  owner: string;
  due: string;
}

export interface Decisions {
  decided: string[];
  openQuestions: string[];
}

export type LensData =
  | { lens: "brief"; brief: Brief }
  | { lens: "actions"; items: ActionItem[] }
  | { lens: "decisions"; decisions: Decisions };

export const FINDING_KINDS = ["contradiction", "vague", "unsupported", "missing_risk"] as const;
export type FindingKind = (typeof FINDING_KINDS)[number];

export const findingLabels: Record<FindingKind, string> = {
  contradiction: "Contradiction",
  vague: "Vague commitment",
  unsupported: "Unsupported claim",
  missing_risk: "Missing risk",
};

export interface Finding {
  kind: FindingKind;
  title: string;
  detail: string;
  /** The exact words from the document this finding is about; empty when none apply. */
  quote: string;
}

export interface Answer {
  /** False when the document does not contain the answer. */
  answered: boolean;
  answer: string;
  /** Exact sentences from the document that support the answer. */
  quotes: string[];
}

export type InsightFailure =
  "empty" | "unavailable" | "forbidden" | "credits" | "busy" | "blocked" | "failed";

export type InsightResult<T> =
  | {
      ok: true;
      data: T;
      /** The saved version of the document this was made from. */
      basedOn: string;
      /** True when the document was too long and only its first part was read. */
      truncated: boolean;
    }
  | { ok: false; reason: InsightFailure };

export const failureMessages: Record<InsightFailure, string> = {
  empty: "There is nothing to read yet. Write a few sentences first.",
  unavailable: "This document is no longer available to you.",
  forbidden: "Only people who can edit this document can run a review.",
  credits:
    "The assistant's allowance for this app has run out. The app's owner needs to add credits.",
  busy: "The assistant is busy right now. Please try again in a minute.",
  blocked: "The assistant could not process this document's content.",
  failed: "Something went wrong. Please try again.",
};

/** True when the document was saved after the result was made. */
export function isOutdated(basedOn: string, documentUpdatedAt: string): boolean {
  return Date.parse(documentUpdatedAt) > Date.parse(basedOn);
}

export function lensToText(title: string, data: LensData): string {
  const list = (items: string[]) =>
    items.length ? items.map((item) => `- ${item}`).join("\n") : "- None";
  if (data.lens === "brief") {
    return [
      `${title} — Executive brief`,
      data.brief.headline,
      `Key points\n${list(data.brief.keyPoints)}`,
      `Why it matters\n${data.brief.whyItMatters}`,
      `Decisions needed\n${list(data.brief.decisionsNeeded)}`,
    ].join("\n\n");
  }
  if (data.lens === "actions") {
    return [
      `${title} — Action items`,
      list(data.items.map((item) => `${item.task} (Owner: ${item.owner}; Due: ${item.due})`)),
    ].join("\n\n");
  }
  return [
    `${title} — Decisions`,
    `Decided\n${list(data.decisions.decided)}`,
    `Open questions\n${list(data.decisions.openQuestions)}`,
  ].join("\n\n");
}
