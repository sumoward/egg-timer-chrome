export const PRESETS = Object.freeze({
  soft: Object.freeze({ label: 'Soft', seconds: 360, texture: 'Runny & golden' }),
  medium: Object.freeze({ label: 'Medium', seconds: 480, texture: 'A jammy centre' }),
  hard: Object.freeze({ label: 'Hard', seconds: 660, texture: 'Firm all the way' }),
});
export const ICE_BATH_SECONDS = 120;
export const durationMs = state => (state.phase === 'cool' ? ICE_BATH_SECONDS : PRESETS[state.preset].seconds) * 1000;

export const initialState = (preset = 'soft') => ({
  preset, phase: 'cook', status: 'idle', remainingMs: PRESETS[preset].seconds * 1000, endsAt: null, alerting: false,
});

export function restoreState(value) {
  if (!value || !Object.hasOwn(PRESETS, value.preset) ||
      !['idle', 'running', 'paused', 'done'].includes(value.status) ||
      !Number.isFinite(value.remainingMs) || value.remainingMs < 0 ||
      value.remainingMs > durationMs(value) ||
      (value.status === 'running' && (!Number.isFinite(value.endsAt) || value.endsAt <= 0))) {
    return initialState();
  }
  return { preset: value.preset, phase: value.phase === 'cool' ? 'cool' : 'cook', status: value.status, remainingMs: value.remainingMs,
    endsAt: value.status === 'running' ? value.endsAt : null,
    alerting: value.status === 'done' && value.alerting === true };
}

export function remaining(state, now = Date.now()) {
  return state.status === 'running' ? Math.max(0, state.endsAt - now) : state.remainingMs;
}

export function reconcile(state, now = Date.now()) {
  return state.status === 'running' && remaining(state, now) === 0
    ? { ...state, status: 'done', remainingMs: 0, endsAt: null, alerting: true } : state;
}

export function transition(input, action, now = Date.now()) {
  const state = reconcile(input, now);
  switch (action.type) {
    case 'get': return state;
    case 'select':
      if (!Object.hasOwn(PRESETS, action.preset)) throw new Error('Choose a valid egg style.');
      if (state.status === 'running' || state.status === 'paused') return state;
      return initialState(action.preset);
    case 'start':
      return state.status === 'idle'
        ? { ...state, status: 'running', endsAt: now + state.remainingMs } : state;
    case 'pause':
      return state.status === 'running'
        ? { ...state, status: 'paused', remainingMs: remaining(state, now), endsAt: null } : state;
    case 'resume':
      return state.status === 'paused'
        ? { ...state, status: 'running', endsAt: now + state.remainingMs } : state;
    case 'reset': return initialState(state.preset);
    case 'cool': return state.status === 'done' && state.phase === 'cook'
      ? { ...state, phase: 'cool', status: 'running', remainingMs: ICE_BATH_SECONDS * 1000,
        endsAt: now + ICE_BATH_SECONDS * 1000, alerting: false } : state;
    case 'acknowledge': return { ...state, alerting: false };
    default: throw new Error('Unknown timer action.');
  }
}

export function formatTime(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
