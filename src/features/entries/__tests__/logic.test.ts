/**
 * Purpose: Unit tests for entries pure business logic and validation helpers.
 * Inputs: Synthetic QR check-in inputs, manual entry payloads, and roles.
 * Outputs: Pass/fail assertions executed by Node's built-in test runner.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canRecordEntry, evaluateQrEntry, validateManualEntryInput } from '../logic';

describe('entries logic', () => {
  const baseValidInput = {
    passPropertyId: 'prop-1',
    actorPropertyId: 'prop-1',
    passStatus: 'active' as const,
    passType: 'single_use' as const,
    validFrom: '2026-12-28T08:00:00Z',
    validTo: '2026-12-28T20:00:00Z',
    guestHasDocNum: true,
  };
  const now = new Date('2026-12-28T12:00:00Z');

  it('transitions single_use pass to used and keeps recurring active (AC-02)', () => {
    const single = evaluateQrEntry(baseValidInput, now);
    assert.deepEqual(single, { allowed: true, nextPassStatus: 'used' });

    const recurring = evaluateQrEntry({ ...baseValidInput, passType: 'recurring' }, now);
    assert.deepEqual(recurring, { allowed: true, nextPassStatus: 'active' });
  });

  it('rejects expired pass and returns nextPassStatus=expired (AC-03)', () => {
    const expired = evaluateQrEntry(
      { ...baseValidInput, validTo: '2026-12-28T10:00:00Z' },
      now
    );
    assert.deepEqual(expired, {
      allowed: false,
      reason: 'pass_expired',
      nextPassStatus: 'expired',
    });
  });

  it('requires doc_num or exception note when guest has no doc_num (BR-05, DEC-01)', () => {
    const blocked = evaluateQrEntry({ ...baseValidInput, guestHasDocNum: false }, now);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.reason, 'doc_num_or_note_required');

    const withDoc = evaluateQrEntry(
      { ...baseValidInput, guestHasDocNum: false, providedDocNum: 'DEMO-999' },
      now
    );
    assert.equal(withDoc.allowed, true);

    const withNote = evaluateQrEntry(
      { ...baseValidInput, guestHasDocNum: false, exceptionNote: 'Authorized by owner' },
      now
    );
    assert.equal(withNote.allowed, true);
  });

  it('rejects cancelled, used, and cross-property passes', () => {
    assert.equal(
      evaluateQrEntry({ ...baseValidInput, passStatus: 'cancelled' }, now).reason,
      'pass_cancelled'
    );
    assert.equal(
      evaluateQrEntry({ ...baseValidInput, passStatus: 'used' }, now).reason,
      'pass_used'
    );
    assert.equal(
      evaluateQrEntry({ ...baseValidInput, actorPropertyId: 'prop-2' }, now).reason,
      'wrong_property'
    );
  });

  it('validates manual entry required fields (AC-05)', () => {
    assert.equal(
      validateManualEntryInput({
        unitId: 'u-1',
        guestId: 'g-1',
        apprBy: 'c-owner',
        recBy: 'c-staff',
      }).valid,
      true
    );
    const invalid = validateManualEntryInput({
      unitId: '',
      guestId: 'g-1',
      apprBy: '',
      recBy: 'c-staff',
    });
    assert.equal(invalid.valid, false);
    assert.deepEqual(invalid.errors, ['unit_required', 'approver_required']);
  });

  it('allows only manager and staff to record entries (BR-07)', () => {
    assert.equal(canRecordEntry('manager'), true);
    assert.equal(canRecordEntry('staff'), true);
    assert.equal(canRecordEntry('owner'), false);
    assert.equal(canRecordEntry('tenant'), false);
    assert.equal(canRecordEntry('resident'), false);
  });
});
