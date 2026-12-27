// Only gameplay presses occupy a seat. 'idle' is an output, not a press.
const actions = new Set(['up', 'down', 'left', 'right', 'bomb']);

export function createIntent() {
  return {
    focus: false, visible: false, play: false, active: false,
    pending: [null, null],
  };
}

function enabled(state) {
  return state.focus && state.visible && state.play && state.active;
}

export function reduceIntent(state, event) {
  switch (event?.type) {
    case 'restart':
      return createIntent();
    case 'focus':
    case 'visible':
    case 'play':
    case 'active': {
      const value = event.value === true;
      if (state[event.type] === value) return state;
      return { ...state, [event.type]: value, pending: [null, null] };
    }
    case 'press': {
      const { seat, action, repeat } = event;
      if (!enabled(state) || repeat !== false || (seat !== 0 && seat !== 1)
          || !actions.has(action) || state.pending[seat] !== null) return state;
      const pending = state.pending.slice();
      pending[seat] = action;
      return { ...state, pending };
    }
    default:
      return state;
  }
}

// The caller carries the returned state into the next event or tick.
export function takeTick(state) {
  return {
    actions: state.pending.map(action => action ?? 'idle'),
    state: { ...state, pending: [null, null] },
  };
}
