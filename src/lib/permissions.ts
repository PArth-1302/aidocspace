export type ShareRole = "viewer" | "editor";
export type AccessRole = "owner" | ShareRole | "none";

/** Works out what a user may do with a document. The database enforces the same rules. */
export function resolveAccess(input: {
  ownerId: string;
  userId: string;
  shareRole: ShareRole | null;
}): AccessRole {
  if (input.ownerId === input.userId) return "owner";
  return input.shareRole ?? "none";
}

export const canView = (role: AccessRole) => role !== "none";
export const canEdit = (role: AccessRole) => role === "owner" || role === "editor";
export const canShare = (role: AccessRole) => role === "owner";
export const canDelete = (role: AccessRole) => role === "owner";

export function isShareRole(value: unknown): value is ShareRole {
  return value === "viewer" || value === "editor";
}

export const roleLabels: Record<AccessRole, string> = {
  owner: "Owner",
  editor: "Can edit",
  viewer: "Can view",
  none: "No access",
};
