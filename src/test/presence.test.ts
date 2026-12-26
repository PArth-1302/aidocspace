import { describe, expect, it } from "vitest";

import { initials, presentPeople } from "@/lib/presence";

describe("who else is in the document", () => {
  it("lists each other person once and leaves out the signed-in user", () => {
    const state = {
      me: [{ userId: "me", name: "Parth" }],
      asha: [
        { userId: "asha", name: "Asha Rao" },
        { userId: "asha", name: "Asha Rao" },
      ],
      ben: [{ userId: "ben", name: "Ben" }],
    };
    expect(presentPeople(state, "me")).toEqual([
      { userId: "asha", name: "Asha Rao" },
      { userId: "ben", name: "Ben" },
    ]);
  });

  it("ignores entries that are not a person", () => {
    const state = { a: [{ name: "No id" }, null, "text"], b: "nope", c: [{ userId: "c", name: 5 }] };
    expect(presentPeople(state, "me")).toEqual([{ userId: "c", name: "Someone" }]);
  });

  it("shows up to two initials", () => {
    expect(initials("asha rao")).toBe("AR");
    expect(initials("Ben")).toBe("B");
    expect(initials("  ")).toBe("?");
  });
});
