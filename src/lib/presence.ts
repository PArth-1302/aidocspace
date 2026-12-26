/** One person who currently has the document open. */
export interface PresentPerson {
  userId: string;
  name: string;
}

const MAX_NAME_LENGTH = 80;

/** The live topic of a document. Only people who can open the document may join it. */
export const documentTopic = (documentId: string) => `document:${documentId}`;

function readPerson(entry: unknown): PresentPerson | null {
  if (typeof entry !== "object" || entry === null) return null;
  const { userId, name } = entry as { userId?: unknown; name?: unknown };
  if (typeof userId !== "string" || !userId) return null;
  const clean = typeof name === "string" ? name.trim().slice(0, MAX_NAME_LENGTH) : "";
  return { userId, name: clean || "Someone" };
}

/**
 * The other people in the document: one entry per person however many tabs they have open,
 * without the signed-in user, sorted by name.
 */
export function presentPeople(state: Record<string, unknown>, selfId: string): PresentPerson[] {
  const byUser = new Map<string, PresentPerson>();
  for (const entries of Object.values(state)) {
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      const person = readPerson(entry);
      if (!person || person.userId === selfId || byUser.has(person.userId)) continue;
      byUser.set(person.userId, person);
    }
  }
  return [...byUser.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.userId.localeCompare(b.userId),
  );
}

export function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("");
  return letters.toUpperCase() || "?";
}

/** A stable number from 0 to count-1 for a person, used to pick their avatar colour. */
export function toneIndex(userId: string, count: number): number {
  let hash = 0;
  for (const char of userId) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003;
  return hash % count;
}
