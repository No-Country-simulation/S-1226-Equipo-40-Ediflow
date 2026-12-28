/**
 * Purpose: Unit tests for guests pure business logic and validation helpers.
 * Inputs: Synthetic guest pass inputs and role contexts.
 * Outputs: Pass/fail assertions executed by Node's built-in test runner.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPhysicalDescriptionText,
  canCancelGuestPass,
  canCreateGuestPass,
  getEffectiveGuestPassStatus,
  isGuestPassExpired,
  validateGuestPassInput,
} from '../logic';

describe('guests logic', () => {
  it('detects expired active passes lazily (FL-04)', () => {
    const now = new Date('2026-12-28T12:00:00Z');
    assert.equal(
      isGuestPassExpired({ status: 'active', validTo: '2026-12-27T12:00:00Z' }, now),
      true
    );
    assert.equal(
      getEffectiveGuestPassStatus({ status: 'active', validTo: '2026-12-27T12:00:00Z' }, now),
      'expired'
    );
    assert.equal(
      getEffectiveGuestPassStatus({ status: 'active', validTo: '2026-12-29T12:00:00Z' }, now),
      'active'
    );
    assert.equal(
      getEffectiveGuestPassStatus({ status: 'cancelled', validTo: '2026-12-27T12:00:00Z' }, now),
      'cancelled'
    );
  });

  it('builds operational physical description text when doc_num is absent (BR-11)', () => {
    const text = buildPhysicalDescriptionText({
      gender: 'female',
      ageRange: '26_35',
      heightRange: 'medium',
      build: 'average',
    });
    assert.equal(text, 'gender:female, age:26_35, height:medium, build:average');
  });

  it('validates guest pass input including validity range and maxGuests (BR-08, BR-11, BR-13)', () => {
    const validWithDoc = validateGuestPassInput({
      unitId: 'unit-1',
      firstName: 'Jamie',
      docNum: 'DEMO-001',
      passType: 'single_use',
      maxGuests: 2,
      validFrom: '2026-12-28T10:00:00Z',
      validTo: '2026-12-28T18:00:00Z',
    });
    assert.equal(validWithDoc.valid, true);
    assert.deepEqual(validWithDoc.errors, []);

    const missingDocAndDesc = validateGuestPassInput({
      unitId: 'unit-1',
      firstName: 'Robin',
      docNum: '',
      passType: 'recurring',
      maxGuests: 0,
      validFrom: '2026-12-28T18:00:00Z',
      validTo: '2026-12-28T10:00:00Z',
    });
    assert.equal(missingDocAndDesc.valid, false);
    assert.ok(missingDocAndDesc.errors.includes('invalid_max_guests'));
    assert.ok(missingDocAndDesc.errors.includes('invalid_validity_range'));
    assert.ok(missingDocAndDesc.errors.includes('physical_description_required'));
  });

  it('enforces create permissions for staff, service restriction, and rented units (BR-05, BR-06)', () => {
    assert.deepEqual(
      canCreateGuestPass({
        role: 'staff',
        isUnitRented: false,
        ownerUseRented: false,
        isGuestRegRestricted: false,
      }),
      { allowed: false, reason: 'staff_read_only' }
    );
    assert.deepEqual(
      canCreateGuestPass({
        role: 'owner',
        isUnitRented: true,
        ownerUseRented: false,
        isGuestRegRestricted: false,
      }),
      { allowed: false, reason: 'owner_unit_rented' }
    );
    assert.deepEqual(
      canCreateGuestPass({
        role: 'tenant',
        isUnitRented: true,
        ownerUseRented: false,
        isGuestRegRestricted: true,
      }),
      { allowed: false, reason: 'service_restricted' }
    );
    assert.deepEqual(
      canCreateGuestPass({
        role: 'manager',
        isUnitRented: true,
        ownerUseRented: false,
        isGuestRegRestricted: true,
      }),
      { allowed: true }
    );
  });

  it('enforces cancel permissions only for manager or creator on active passes (BR-07, DEC-02)', () => {
    assert.equal(
      canCancelGuestPass({
        role: 'staff',
        actorContactId: 'c-staff',
        passRegBy: 'c-owner',
        passStatus: 'active',
      }),
      false
    );
    assert.equal(
      canCancelGuestPass({
        role: 'manager',
        actorContactId: 'c-mgr',
        passRegBy: 'c-owner',
        passStatus: 'active',
      }),
      true
    );
    assert.equal(
      canCancelGuestPass({
        role: 'owner',
        actorContactId: 'c-owner',
        passRegBy: 'c-owner',
        passStatus: 'active',
      }),
      true
    );
    assert.equal(
      canCancelGuestPass({
        role: 'owner',
        actorContactId: 'c-other',
        passRegBy: 'c-owner',
        passStatus: 'active',
      }),
      false
    );
    assert.equal(
      canCancelGuestPass({
        role: 'manager',
        actorContactId: 'c-mgr',
        passRegBy: 'c-owner',
        passStatus: 'used',
      }),
      false
    );
  });
});
