import { describe, expect, it } from "vitest";

import { canEdit, canManage, canView, getRole } from "./authz";

const doc = { ownerId: "user-owner" };
const shares = [
  { userId: "user-editor", role: "EDITOR" as const },
  { userId: "user-viewer", role: "VIEWER" as const },
];

describe("getRole", () => {
  it("returns OWNER for the document owner", () => {
    expect(getRole(doc, shares, "user-owner")).toBe("OWNER");
  });

  it("returns the shared role for collaborators", () => {
    expect(getRole(doc, shares, "user-editor")).toBe("EDITOR");
    expect(getRole(doc, shares, "user-viewer")).toBe("VIEWER");
  });

  it("returns null for users with no relationship to the document", () => {
    expect(getRole(doc, shares, "stranger")).toBeNull();
  });

  it("returns null when there is no user (unauthenticated)", () => {
    expect(getRole(doc, shares, undefined)).toBeNull();
    expect(getRole(doc, shares, null)).toBeNull();
  });
});

describe("capability checks", () => {
  it("only owners and editors can edit", () => {
    expect(canEdit("OWNER")).toBe(true);
    expect(canEdit("EDITOR")).toBe(true);
    expect(canEdit("VIEWER")).toBe(false);
    expect(canEdit(null)).toBe(false);
  });

  it("any role with access can view; no access cannot", () => {
    expect(canView("VIEWER")).toBe(true);
    expect(canView("OWNER")).toBe(true);
    expect(canView(null)).toBe(false);
  });

  it("only owners can manage sharing", () => {
    expect(canManage("OWNER")).toBe(true);
    expect(canManage("EDITOR")).toBe(false);
    expect(canManage("VIEWER")).toBe(false);
  });

  it("a viewer cannot escalate to edit", () => {
    const role = getRole(doc, shares, "user-viewer");
    expect(canEdit(role)).toBe(false);
    expect(canManage(role)).toBe(false);
  });
});
