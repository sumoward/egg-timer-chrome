import { PRESETS, restoreState, reconcile, remaining, transition } from './timer.js';

const FINISH = 'egg-finish';
const TICK = 'egg-badge';
const NOTICE = 'egg-ready';
const ALARM_PAGE = 'offscreen.html';
// All events share a queue so double clicks and alarm/message races cannot lose state.
let queue = Promise.resolve();
const enqueue = (work) => {
  const result = queue.then(work);
  queue = result.catch(console.error);
  return result;
};

async function alarmContext() {
  return (await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [chrome.runtime.getURL(ALARM_PAGE)],
  }))[0];
}

async function syncAudio(state) {
  const context = await alarmContext();
  if (!state.alerting) {
    if (context) await chrome.offscreen.closeDocument();
    return;
  }
  if (!context) {
    await chrome.offscreen.createDocument({ url: ALARM_PAGE, reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play the egg timer alarm until the user acknowledges it.' });
  }
  const result = await chrome.runtime.sendMessage({ target: 'egg-alarm', type: 'play' });
  if (!result?.ok) throw new Error(result?.error || 'Alarm audio did not start.');
}

async function openCompletionWindow() {
  const url = chrome.runtime.getURL('popup.html');
  // Our own contexts are visible without broad permission to read tab URLs.
  const existing = (await chrome.runtime.getContexts({ contextTypes: ['TAB'], documentUrls: [url] }))[0];
  if (existing) {
    try {
      await chrome.tabs.update(existing.tabId, { active: true });
      return await chrome.windows.update(existing.windowId, { focused: true });
    } catch { /* It may have closed between discovery and focus. */ }
  }
  return chrome.windows.create({ url, type: 'popup', width: 420, height: 680, focused: true });
}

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
  const badge = state.alerting ? '!' : state.status === 'running'
    ? (remaining(state) < 60000 ? '<1' : String(Math.ceil(remaining(state) / 60000)))
    : state.status === 'paused' ? 'Ⅱ' : state.status === 'done' ? '✓' : '';
  await chrome.action.setBadgeBackgroundColor({ color: state.alerting ? '#af2418' : state.status === 'done' ? '#48634b' : '#924325' });
  await chrome.action.setBadgeText({ text: badge });
  await chrome.action.setTitle({ title: state.status === 'done'
    ? (state.phase === 'cool' ? 'Ice bath done — enjoy your eggs!' : 'Your egg is ready — start the ice bath!')
    : `${state.phase === 'cool' ? 'Ice bath' : `${PRESETS[state.preset].label} egg`} — ${state.status}` });
}

async function handle(action = { type: 'get' }) {
  const now = Date.now();
  const previous = restoreState((await chrome.storage.local.get('timer')).timer);
  const expired = reconcile(previous, now);
  const state = transition(expired, action, now);
  // Commit completion before notifying: worker restarts must not send it twice.
  await chrome.storage.local.set({ timer: state });
  await syncEffects(state);
  let deliveryFailed = false;
  try {
    await syncAudio(state);
  } catch (error) {
    deliveryFailed = state.alerting;
    console.warn('Egg alarm audio unavailable:', error.message);
  }
  if (previous.status === 'running' && expired.status === 'done' && state.status === 'done' && state.alerting) {
    try {
      const readySince = now - previous.endsAt >= 5000
        ? `Ready since ${new Date(previous.endsAt).toLocaleTimeString()}. ` : '';
      await chrome.notifications.create(NOTICE, {
        type: 'basic', iconUrl: 'icons/egg-128.png',
        title: state.phase === 'cool' ? 'Ice bath finished!' : 'Your egg is ready!',
        message: readySince + (state.phase === 'cool' ? 'Two minutes in ice water, done. Enjoy your eggs!'
          : `${PRESETS[previous.preset].label} egg, just right. Move it to ice water, then start the 2-minute ice bath timer.`),
        eventTime: previous.endsAt,
        priority: 2, requireInteraction: true, silent: true, buttons: [{ title: 'Stop alarm' }],
      });
    } catch (error) {
      deliveryFailed = true;
      console.warn('Egg notification unavailable:', error.message);
    }
  }
  if (!state.alerting) {
    // Cleanup must not block starting/resetting when notifications are denied.
    await chrome.notifications.clear(NOTICE).catch(error => console.warn('Egg notification cleanup unavailable:', error.message));
  }
  // If either alert channel fails, show the timer in a focused window as well.
  if (deliveryFailed) await openCompletionWindow().catch(console.error);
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
chrome.notifications.onClicked.addListener((id) => {
  if (id === NOTICE) enqueue(async () => { await handle({ type: 'acknowledge' }); await openCompletionWindow(); });
});
chrome.notifications.onButtonClicked.addListener((id) => {
  if (id === NOTICE) enqueue(() => handle({ type: 'acknowledge' }));
});
chrome.notifications.onClosed.addListener((id, byUser) => {
  if (id === NOTICE && byUser) enqueue(() => handle({ type: 'acknowledge' }));
});
// Chrome can discard alarms across restarts; restore them on every worker wake.
enqueue(() => handle());
