import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultStatements,
  adminAc,
  ownerAc,
  memberAc,
} from "better-auth/plugins/organization/access";

/**
 * Sentimail permission statement: default org resources (organization, member,
 * invitation, team, ac) merged with Sentimail-specific resources.
 * Use `as const` for correct type inference.
 */
const statement = {
  ...defaultStatements,
  member: ["create", "update", "delete", "deleteAny"] as const,
  invitation: ["create", "cancel", "delete"] as const,
  providerConfig: ["create", "update", "delete", "read"] as const,
  template: ["create", "update", "delete", "read", "sync"] as const,
} as const;

export const ac = createAccessControl(statement);

/** Owner: full control over all resources. */
export const owner = ac.newRole({
  ...ownerAc.statements,
  member: ["create", "update", "delete", "deleteAny"],
  invitation: ["create", "cancel", "delete"],
  providerConfig: ["create", "update", "delete", "read"],
  template: ["create", "update", "delete", "read", "sync"],
});

/** Admin: all except organization delete / owner change. */
export const admin = ac.newRole({
  ...adminAc.statements,
  member: ["create", "update", "delete", "deleteAny"],
  invitation: ["create", "cancel", "delete"],
  providerConfig: ["create", "update", "delete", "read"],
  template: ["create", "update", "delete", "read", "sync"],
});

/** Member: read-only on providerConfig and template; no org/member/invitation actions. */
export const member = ac.newRole({
  ...memberAc.statements,
  providerConfig: ["read"],
  template: ["read"],
});
