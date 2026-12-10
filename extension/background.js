import { PRESETS, restoreState, reconcile, remaining, transition } from './timer.js';

const FINISH = 'egg-finish';
const TICK = 'egg-badge';
const NOTICE = 'egg-ready';
// All events share a queue so double clicks and alarm/message races cannot lose state.
let queue = Promise.resolve();
const enqueue = (work) => {
  const result = queue.then(work);
  queue = result.catch(console.error);
  return result;
};

async function syncEffects(state) {
  if (state.status === 'running') {
    const alarm = await chrome.alarms.get(FINISH);
    if (!alarm || alarm.scheduledTime !== state.endsAt) {
      await chrome.alarms.create(FINISH, { when: state.endsAt });
    }
    if (!(await chrome.alarms.get(TICK))) {
      await chrome.alarms.create(TICK, { periodInMinutes: 0.5 });
    }
  } else {
    await chrome.alarms.clear(FINISH);
    await chrome.alarms.clear(TICK);
  }
  const badge = state.status === 'running' ? String(Math.ceil(remaining(state) / 60000))
    : state.status === 'paused' ? 'Ⅱ' : state.status === 'done' ? '✓' : '';
  await chrome.action.setBadgeBackgroundColor({ color: state.status === 'done' ? '#48634b' : '#924325' });
  await chrome.action.setBadgeText({ text: badge });
  await chrome.action.setTitle({ title: state.status === 'done'
    ? 'Your egg is ready — cool it in ice water!'
    : `Egg, exactly — ${PRESETS[state.preset].label.toLowerCase()}${state.status === 'running' ? ' egg cooking' : ''}` });
}

async function handle(action = { type: 'get' }) {
  const now = Date.now();
  const previous = restoreState((await chrome.storage.local.get('timer')).timer);
  const expired = reconcile(previous, now);
  const state = transition(expired, action, now);
  // Commit completion before notifying: worker restarts must not send it twice.
  await chrome.storage.local.set({ timer: state });
  await syncEffects(state);
  if (previous.status === 'running' && expired.status === 'done') {
    try {
      await chrome.notifications.create(NOTICE, {
        type: 'basic', iconUrl: 'icons/egg-128.png', title: 'Your egg is ready!',
        message: `${PRESETS[previous.preset].label} egg, just right. Move it to ice water for 2 minutes.`,
        priority: 2,
      });
    } catch (error) {
      // The finished state and badge still work if OS notifications are blocked.
      console.warn('Egg notification unavailable:', error.message);
    }
  }
  if (action.type === 'reset' || action.type === 'start') await chrome.notifications.clear(NOTICE);
  return state;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== 'egg-timer') return false;
  enqueue(() => handle(message.action)).then(
    (state) => sendResponse({ state }),
    (error) => sendResponse({ error: error.message }),
  );
  return true;
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === FINISH || alarm.name === TICK) enqueue(() => handle());
});
chrome.runtime.onInstalled.addListener(() => enqueue(() => handle()));
chrome.runtime.onStartup.addListener(() => enqueue(() => handle()));
// Chrome can discard alarms across restarts; restore them on every worker wake.
enqueue(() => handle());
