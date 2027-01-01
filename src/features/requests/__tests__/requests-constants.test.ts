/**
 * Purpose: Unit tests for requests constants, status transitions, and resolution permission helpers.
 * Inputs: None.
 * Outputs: Node test assertions covering valid and invalid transitions and DEC-03 rules.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  canActorResolveRequest,
  canTransitionRequestStatus,
  isClosedRequestStatus,
  REQUEST_STATUS,
} from '@/lib/constants/requests';

describe('requests status transitions', () => {
  it('allows valid transitions from open and in_progress', () => {
    assert.equal(canTransitionRequestStatus(REQUEST_STATUS.OPEN, REQUEST_STATUS.IN_PROGRESS), true);
    assert.equal(canTransitionRequestStatus(REQUEST_STATUS.OPEN, REQUEST_STATUS.CLOSED_DERIVED), true);
    assert.equal(canTransitionRequestStatus(REQUEST_STATUS.OPEN, REQUEST_STATUS.CANCELLED), true);
    assert.equal(
      canTransitionRequestStatus(REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.CLOSED_RESOLVED),
      true,
    );
  });

  it('blocks direct open -> closed_resolved and transitions out of closed states', () => {
    assert.equal(
      canTransitionRequestStatus(REQUEST_STATUS.OPEN, REQUEST_STATUS.CLOSED_RESOLVED),
      false,
    );
    assert.equal(
      canTransitionRequestStatus(REQUEST_STATUS.CLOSED_RESOLVED, REQUEST_STATUS.OPEN),
      false,
    );
    assert.equal(
      canTransitionRequestStatus(REQUEST_STATUS.CLOSED_DERIVED, REQUEST_STATUS.IN_PROGRESS),
      false,
    );
    assert.equal(
      canTransitionRequestStatus(REQUEST_STATUS.CANCELLED, REQUEST_STATUS.OPEN),
      false,
    );
  });

  it('identifies terminal closed statuses', () => {
    assert.equal(isClosedRequestStatus(REQUEST_STATUS.OPEN), false);
    assert.equal(isClosedRequestStatus(REQUEST_STATUS.IN_PROGRESS), false);
    assert.equal(isClosedRequestStatus(REQUEST_STATUS.CLOSED_RESOLVED), true);
    assert.equal(isClosedRequestStatus(REQUEST_STATUS.CLOSED_DERIVED), true);
    assert.equal(isClosedRequestStatus(REQUEST_STATUS.CANCELLED), true);
  });
});

describe('canActorResolveRequest (DEC-03)', () => {
  it('allows manager regardless of assignment', () => {
    assert.equal(canActorResolveRequest('manager', 'c-1', null), true);
    assert.equal(canActorResolveRequest('manager', 'c-1', 'c-2'), true);
  });

  it('allows staff only when assigned to them', () => {
    assert.equal(canActorResolveRequest('staff', 'c-1', 'c-1'), true);
    assert.equal(canActorResolveRequest('staff', 'c-1', 'c-2'), false);
    assert.equal(canActorResolveRequest('staff', 'c-1', null), false);
  });

  it('denies unit roles', () => {
    assert.equal(canActorResolveRequest('owner', 'c-1', 'c-1'), false);
    assert.equal(canActorResolveRequest('tenant', 'c-1', 'c-1'), false);
    assert.equal(canActorResolveRequest('resident', 'c-1', 'c-1'), false);
  });
});
