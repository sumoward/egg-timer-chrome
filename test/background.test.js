import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/timer.js';

function fakeChrome(stored) {
  const events = {};
  const alarms = new Map();
  const notices = [];
  const windows = [];
  const focusedWindows = [];
  let audioOpen = false;
  const storage = { timer: stored };
  const event = name => ({ addListener(fn) { events[name] = fn; } });
  return {
    events, alarmsMap: alarms, notices,
    runtime: { onMessage: event('message'), onInstalled: event('installed'), onStartup: event('startup'),
      getURL: path => `chrome-extension://test/${path}`,
      getContexts: async filter => filter.contextTypes.includes('TAB')
        ? windows.map((_, index) => ({ contextType:'TAB', windowId:index + 1, tabId:index + 10 }))
        : audioOpen ? [{ contextType: 'OFFSCREEN_DOCUMENT' }] : [],
      sendMessage: async () => ({ ok: true }),
    },
    offscreen: { createDocument: async () => { audioOpen = true; }, closeDocument: async () => { audioOpen = false; } },
    audioOpen: () => audioOpen,
    tabs: { update: async () => {} },
    windows: { update: async id => focusedWindows.push(id), create: async value => windows.push(value) },
    openedWindows: windows,
    focusedWindows,
    alarms: {
      onAlarm: event('alarm'), get: async name => alarms.get(name),
      create: async (name, info) => alarms.set(name, { ...info, scheduledTime: info.when }),
      clear: async name => alarms.delete(name),
    },
    action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {}, setTitle: async () => {} },
    storage: { local: { get: async () => storage, set: async value => Object.assign(storage, value) } },
    notifications: { create: async (id, data) => notices.push({ id, ...data }), clear: async () => {},
      onClicked: event('noticeClick'), onButtonClicked: event('noticeButton'), onClosed: event('noticeClosed'),
    },
    read: () => storage.timer,
  };
}
let revision = 0;
async function boot(stored) {
  const api = fakeChrome(stored);
  globalThis.chrome = api;
  await import(`../extension/background.js?boot=${revision++}`);
  api.send = action => new Promise((resolve, reject) => api.events.message({ target:'egg-timer', action }, {},
    result => result.error ? reject(new Error(result.error)) : resolve(result.state)));
  await api.send({ type:'get' });
  return api;
}
test('worker recreates lost alarms after restart and completes once', async () => {
  const api = await boot({ ...initialState(), status:'running', endsAt:Date.now() + 60000 });
  assert(api.alarmsMap.has('egg-finish'));
  assert(api.alarmsMap.has('egg-badge'));
  api.read().endsAt = Date.now() - 1000;
  api.events.alarm({ name:'egg-finish' });
  const state = await api.send({ type:'get' });
  assert.equal(state.status, 'done');
  assert.equal(api.notices.length, 1);
  assert.equal(api.audioOpen(), true);
  assert.equal(api.notices[0].requireInteraction, true);
  assert.equal(api.alarmsMap.size, 0);
  await api.send({ type:'get' });
  assert.equal(api.notices.length, 1);
});
test('overdue timer on boot notifies; an already-completed timer does not repeat', async () => {
  const deadline = Date.now() - 64000;
  const first = await boot({ ...initialState('hard'), status:'running', endsAt:deadline });
  assert.equal(first.read().status, 'done');
  assert.equal(first.notices.length, 1);
  assert.equal(first.notices[0].eventTime, deadline);
  assert(first.notices[0].message.startsWith(`Ready since ${new Date(deadline).toLocaleTimeString()}.`));
  const second = await boot(first.read());
  assert.equal(second.notices.length, 0);
});
test('pause and reset clear alarms; concurrent starts do not restart countdown', async () => {
  const api = await boot();
  const [first, second] = await Promise.all([api.send({ type:'start' }), api.send({ type:'start' })]);
  assert.equal(first.endsAt, second.endsAt);
  await api.send({ type:'pause' });
  assert.equal(api.alarmsMap.size, 0);
  await api.send({ type:'resume' });
  assert.equal(api.alarmsMap.size, 2);
  assert.equal((await api.send({ type:'reset' })).status, 'idle');
  assert.equal(api.alarmsMap.size, 0);
});
test('blocked notifications do not lose timer completion', async () => {
  const api = await boot({ ...initialState(), status:'running', endsAt:Date.now() + 60000 });
  api.notifications.create = async () => { throw new Error('OS notifications disabled'); };
  api.read().endsAt = Date.now() - 1;
  assert.equal((await api.send({ type:'get' })).status, 'done');
  assert.equal(api.audioOpen(), true);
  assert.equal(api.openedWindows.length, 1);
});
test('denied notification cleanup cannot lock timer controls', async () => {
  const api = await boot();
  api.notifications.clear = async () => { throw new Error('Notifications denied'); };
  assert.equal((await api.send({ type:'get' })).status, 'idle');
  assert.equal((await api.send({ type:'start' })).status, 'running');
  assert.equal((await api.send({ type:'pause' })).status, 'paused');
  assert.equal((await api.send({ type:'reset' })).status, 'idle');
});
test('alarm is acknowledged without discarding completion; notification click opens the timer', async () => {
  const api = await boot({ ...initialState(), status:'running', endsAt:Date.now() - 1 });
  assert.equal(api.read().alerting, true);
  assert.equal(api.audioOpen(), true);
  api.events.noticeClick('egg-ready');
  const state = await api.send({ type:'get' });
  assert.equal(state.status, 'done');
  assert.equal(state.alerting, false);
  assert.equal(api.audioOpen(), false);
  assert.equal(api.openedWindows.length, 1);
});
test('an audio failure opens a visible fallback; notification Stop acknowledges it', async () => {
  const api = await boot({ ...initialState(), status:'running', endsAt:Date.now() + 10000 });
  api.runtime.sendMessage = async () => ({ error: 'Audio blocked' });
  api.read().endsAt = Date.now() - 1;
  await api.send({ type:'get' });
  assert.equal(api.openedWindows.length, 1);
  assert.equal(api.notices.length, 1);
  api.events.noticeButton('egg-ready', 0);
  assert.equal((await api.send({ type:'get' })).alerting, false);
  assert.equal(api.audioOpen(), false);
});
test('cooking and ice bath have separate persisted deadlines and alerts', async () => {
  const api = await boot({ ...initialState(), status:'running', endsAt:Date.now() - 1 });
  assert.equal(api.notices[0].title, 'Your egg is ready!');
  const before = Date.now();
  const cooling = await api.send({ type:'cool' });
  assert.equal(cooling.phase, 'cool');
  assert.equal(cooling.status, 'running');
  assert(cooling.endsAt >= before + 120000);
  assert.equal(api.audioOpen(), false);
  assert.equal(api.alarmsMap.get('egg-finish').scheduledTime, cooling.endsAt);
  const restored = await boot(cooling);
  assert.equal(restored.read().phase, 'cool');
  assert.equal(restored.alarmsMap.get('egg-finish').scheduledTime, cooling.endsAt);
  restored.read().endsAt = Date.now() - 1;
  await restored.send({ type:'get' });
  assert.equal(restored.notices.length, 1);
  assert.equal(restored.notices[0].title, 'Ice bath finished!');
  assert.equal(restored.audioOpen(), true);
  await restored.send({ type:'acknowledge' });
  assert.equal(restored.audioOpen(), false);
});
test('both phase notification clicks reuse one completion window without reading tab URLs', async () => {
  const api = await boot({ ...initialState(), status:'running', endsAt:Date.now() - 1 });
  api.events.noticeClick('egg-ready');
  await api.send({ type:'get' });
  assert.equal(api.openedWindows.length, 1);
  await api.send({ type:'cool' });
  api.read().endsAt = Date.now() - 1;
  await api.send({ type:'get' });
  api.events.noticeClick('egg-ready');
  await api.send({ type:'get' });
  assert.equal(api.openedWindows.length, 1);
  assert.deepEqual(api.focusedWindows, [1]);
});
