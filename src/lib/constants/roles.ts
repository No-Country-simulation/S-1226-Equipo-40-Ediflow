/**
 * Purpose: Define fixed role, contact type, and reference type constants for Trunk.
 * Inputs: None.
 * Outputs: Read-only constant arrays, maps, and derived TypeScript union types.
 */

/**
 * Valid contact types stored in contact.type.
 */
export const CONTACT_TYPES = ['person', 'company'] as const;
export type ContactType = (typeof CONTACT_TYPES)[number];

/**
 * Valid target entity types stored in contact_relationship.ref_type.
 */
export const RELATIONSHIP_REF_TYPES = ['private_unit', 'property'] as const;
export type RelationshipRefType = (typeof RELATIONSHIP_REF_TYPES)[number];

/**
 * All roles allowed in contact_relationship.role (including non-login roles).
 */
export const RELATIONSHIP_ROLES = [
  'manager',
  'staff',
  'owner',
  'tenant',
  'resident',
  'guest',
  'provider',
] as const;
export type RelationshipRole = (typeof RELATIONSHIP_ROLES)[number];

/**
 * Roles allowed to log in and hold records in user_role.role.
 */
export const USER_ROLES = ['manager', 'staff', 'owner', 'tenant', 'resident'] as const;
export type UserRoleType = (typeof USER_ROLES)[number];

/**
 * Roles that operate at property level (user_role.unit_id must be null).
 */
export const PROPERTY_SCOPED_ROLES: readonly UserRoleType[] = ['manager', 'staff'];

/**
 * Roles that operate at private unit level (user_role.unit_id is required).
 */
export const UNIT_SCOPED_ROLES: readonly UserRoleType[] = ['owner', 'tenant', 'resident'];

/**
 * Roles that cannot hold a system login (user_role).
 */
export const NON_LOGIN_ROLES: readonly RelationshipRole[] = ['guest', 'provider'];

/**
 * Returns true if the given relationship role is allowed to have a user_role grant.
 * @param role - Role to check.
 * @returns Whether the role can log in to the system.
 */
export function isLoginRole(role: RelationshipRole): role is UserRoleType {
  return (USER_ROLES as readonly string[]).includes(role);
}
