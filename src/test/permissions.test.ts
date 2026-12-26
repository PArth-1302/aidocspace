import { describe, expect, it } from "vitest";

import { canDelete, canEdit, canShare, canView, resolveAccess } from "@/lib/permissions";

const owner = "user-owner";
const other = "user-other";

describe("document access", () => {
  it("gives the owner full control", () => {
    const role = resolveAccess({ ownerId: owner, userId: owner, shareRole: null });
    expect(role).toBe("owner");
    expect([canView(role), canEdit(role), canShare(role), canDelete(role)]).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  it("lets an editor change the document but not share or delete it", () => {
    const role = resolveAccess({ ownerId: owner, userId: other, shareRole: "editor" });
    expect(role).toBe("editor");
    expect([canView(role), canEdit(role), canShare(role), canDelete(role)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("lets a viewer read only", () => {
    const role = resolveAccess({ ownerId: owner, userId: other, shareRole: "viewer" });
    expect(role).toBe("viewer");
    expect([canView(role), canEdit(role), canShare(role), canDelete(role)]).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it("gives someone the document is not shared with no access", () => {
    const role = resolveAccess({ ownerId: owner, userId: other, shareRole: null });
    expect(role).toBe("none");
    expect([canView(role), canEdit(role), canShare(role), canDelete(role)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});
