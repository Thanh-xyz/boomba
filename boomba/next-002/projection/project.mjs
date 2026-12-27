import { classify } from '../../next-001c/rooms/transition.mjs';
import { resultView } from '../../next-001c/client/result.mjs';

// Two decoded polls from one round, already filtered by request context.
export function project(previous, next, seat, k03Approved = false) {
  const decision = seat === 0 || seat === 1 ? classify(previous, next) : 'resync';
  if (decision === 'resync') {
    // Only a structurally valid poll can be its own duplicate.
    const snapshot = classify(previous, previous) === 'duplicate' ? previous : null;
    const view = resultView({ mode: 'room', seat });
    return { decision, snapshot, view, announce: true, inputLocked: true };
  }

  const snapshot = decision === 'accept' ? next : previous;
  const { status, state } = snapshot;
  const view = resultView({ mode: 'room', status, state, seat, k03Approved });
  const announce = decision === 'accept' && previous.status !== status;
  return { decision, snapshot, view, announce, inputLocked: view.inputLocked };
}
