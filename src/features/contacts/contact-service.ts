/**
 * Purpose: Enforce business rules for contacts and contact_relationship lifecycles.
 * Inputs: Contact records, doc_num lookups, relationship records, and reference dates.
 * Outputs: Reused/validated contact payloads, derived rented status, and lifecycle checks.
 */

import { ACTIVITY_EVENT } from '@/lib/constants/events';
import {
  CONTACT_TYPES,
  RELATIONSHIP_REF_TYPES,
  RELATIONSHIP_ROLES,
  type ContactType,
  type RelationshipRefType,
  type RelationshipRole,
} from '@/lib/constants/roles';
import type { Database } from '@/types/database.types';

export type ContactRow = Database['public']['Tables']['contact']['Row'];
export type ContactInsert = Database['public']['Tables']['contact']['Insert'];
export type ContactRelationshipRow = Database['public']['Tables']['contact_relationship']['Row'];

/**
 * Minimal contact representation needed for deduplication and validation.
 */
export type ContactRecord = Pick<ContactRow, 'id' | 'property_id' | 'doc_num' | 'is_active'>;

/**
 * Minimal contact_relationship representation needed for lifecycle rules.
 */
export interface ContactRelationshipRecord
  extends Pick<
    ContactRelationshipRow,
    'id' | 'property_id' | 'contact_id' | 'ref_id' | 'valid_from' | 'valid_to' | 'is_active'
  > {
  ref_type: RelationshipRefType;
  role: RelationshipRole;
}

/**
 * Input to create a contact.
 */
export interface CreateContactInput {
  property_id: string;
  actor_id: string;
  code: string;
  type: ContactType;
  first_name: string;
  last_name?: string | null;
  display_name: string;
  doc_type?: string | null;
  doc_num?: string | null;
  phone?: string | null;
  email?: string | null;
}

/**
 * Input to start a contact relationship (DEC-04 allows multiple active roles per unit).
 */
export interface StartRelationshipInput {
  property_id: string;
  actor_id: string;
  contact_id: string;
  ref_type: RelationshipRefType;
  ref_id: string;
  role: RelationshipRole;
  valid_from: string;
}

/**
 * Finds an existing contact by doc_num within the same property (BR-11 / AC-08).
 * @param contacts - Existing contacts in the property.
 * @param docNum - Document number to match.
 * @returns Matching contact or null if not found.
 */
export function findContactByDocNum(
  contacts: readonly ContactRecord[],
  docNum: string | null | undefined,
): ContactRecord | null {
  const normalized = docNum?.trim();
  if (!normalized) {
    return null;
  }
  return contacts.find((c) => c.doc_num?.trim() === normalized) ?? null;
}

/**
 * Validates a contact creation input and builds a PII-free contact_created event.
 * @param input - Contact fields.
 * @returns Validated contact payload and audit event descriptor.
 * @throws Error when required fields or contact type are invalid.
 */
export function prepareCreateContact(input: CreateContactInput) {
  if (!(CONTACT_TYPES as readonly string[]).includes(input.type)) {
    throw new Error(`Invalid contact type: ${input.type}`);
  }
  if (!input.code.trim() || !input.first_name.trim() || !input.display_name.trim()) {
    throw new Error('Contact code, first_name, and display_name are required.');
  }

  return {
    contact: {
      property_id: input.property_id,
      code: input.code.trim(),
      type: input.type,
      first_name: input.first_name.trim(),
      last_name: input.last_name?.trim() ?? null,
      display_name: input.display_name.trim(),
      doc_type: input.doc_type?.trim() ?? null,
      doc_num: input.doc_num?.trim() ?? null,
      phone: input.phone?.trim() ?? null,
      email: input.email?.trim() ?? null,
    },
    event: {
      property_id: input.property_id,
      actor_id: input.actor_id,
      event_type: ACTIVITY_EVENT.CONTACT_CREATED,
      ref_type: 'contact',
      detail: {
        contact_type: input.type,
      },
    },
  };
}

/**
 * Checks whether a relationship is active on the given ISO date (YYYY-MM-DD).
 * @param rel - Relationship record.
 * @param onDate - Reference ISO date string.
 * @returns True if the relationship is currently in effect.
 */
export function isRelationshipInEffect(rel: ContactRelationshipRecord, onDate: string): boolean {
  if (!rel.is_active) {
    return false;
  }
  if (rel.valid_from > onDate) {
    return false;
  }
  return rel.valid_to === null || rel.valid_to >= onDate;
}

/**
 * Derives whether a private unit is currently rented based on active tenant relationships (BR-03).
 * @param relationships - Relationships scoped to the property.
 * @param unitId - Private unit id.
 * @param onDate - Reference ISO date string (YYYY-MM-DD).
 * @returns True if at least one tenant relationship is in effect.
 */
export function isUnitRented(
  relationships: readonly ContactRelationshipRecord[],
  unitId: string,
  onDate: string,
): boolean {
  return relationships.some(
    (rel) =>
      rel.ref_type === 'private_unit' &&
      rel.ref_id === unitId &&
      rel.role === 'tenant' &&
      isRelationshipInEffect(rel, onDate),
  );
}

/**
 * Ensures a contact has no active relationships before deactivating it (BR-13).
 * @param contactId - Contact id to deactivate.
 * @param relationships - Property relationships.
 * @param onDate - Reference ISO date string.
 * @throws Error if the contact still has an active relationship.
 */
export function assertCanDeactivateContact(
  contactId: string,
  relationships: readonly ContactRelationshipRecord[],
  onDate: string,
): void {
  const hasActive = relationships.some(
    (rel) => rel.contact_id === contactId && isRelationshipInEffect(rel, onDate),
  );
  if (hasActive) {
    throw new Error('Cannot deactivate a contact with active relationships.');
  }
}

/**
 * Ensures ending a relationship does not remove the last active manager of the property (DEC-06).
 * @param target - Relationship to end.
 * @param relationships - All relationships in the property.
 * @param onDate - Reference ISO date string.
 * @throws Error if target is the last active manager.
 */
export function assertCanEndRelationship(
  target: ContactRelationshipRecord,
  relationships: readonly ContactRelationshipRecord[],
  onDate: string,
): void {
  if (target.role !== 'manager' || target.ref_type !== 'property') {
    return;
  }
  const activeManagers = relationships.filter(
    (rel) =>
      rel.ref_type === 'property' &&
      rel.role === 'manager' &&
      isRelationshipInEffect(rel, onDate),
  );
  if (activeManagers.length <= 1) {
    throw new Error('Cannot end the relationship of the last active manager.');
  }
}

/**
 * Validates starting a new contact relationship and builds a PII-free event descriptor.
 * @param input - Relationship attributes.
 * @returns Validated relationship payload and relationship_started event.
 * @throws Error when ref_type, role, or valid_from is invalid.
 */
export function prepareStartRelationship(input: StartRelationshipInput) {
  if (!(RELATIONSHIP_REF_TYPES as readonly string[]).includes(input.ref_type)) {
    throw new Error(`Invalid ref_type: ${input.ref_type}`);
  }
  if (!(RELATIONSHIP_ROLES as readonly string[]).includes(input.role)) {
    throw new Error(`Invalid role: ${input.role}`);
  }
  if (!input.valid_from.trim()) {
    throw new Error('valid_from is required.');
  }

  return {
    relationship: {
      property_id: input.property_id,
      contact_id: input.contact_id,
      ref_type: input.ref_type,
      ref_id: input.ref_id,
      role: input.role,
      valid_from: input.valid_from,
      valid_to: null,
    },
    event: {
      property_id: input.property_id,
      unit_id: input.ref_type === 'private_unit' ? input.ref_id : null,
      actor_id: input.actor_id,
      event_type: ACTIVITY_EVENT.RELATIONSHIP_STARTED,
      ref_type: 'contact_relationship',
      detail: {
        role: input.role,
        ref_type: input.ref_type,
      },
    },
  };
}
