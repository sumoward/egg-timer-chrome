import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../extension/timer.js';

function fakeChrome(stored) {
  const events = {};
  const alarms = new Map();
  const notices = [];
  const storage = { timer: stored };
  const event = name => ({ addListener(fn) { events[name] = fn; } });
  return {
    events, alarmsMap: alarms, notices,
    runtime: { onMessage: event('message'), onInstalled: event('installed'), onStartup: event('startup') },
    alarms: {
      onAlarm: event('alarm'), get: async name => alarms.get(name),
      create: async (name, info) => alarms.set(name, { ...info, scheduledTime: info.when }),
      clear: async name => alarms.delete(name),
    },
    action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {}, setTitle: async () => {} },
    storage: { local: { get: async () => storage, set: async value => Object.assign(storage, value) } },
    notifications: { create: async (id, data) => notices.push({ id, ...data }), clear: async () => {} },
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
  assert.equal(api.alarmsMap.size, 0);
  await api.send({ type:'get' });
  assert.equal(api.notices.length, 1);
});
test('overdue timer on boot notifies; an already-completed timer does not repeat', async () => {
  const first = await boot({ ...initialState('hard'), status:'running', endsAt:Date.now() - 10000 });
  assert.equal(first.read().status, 'done');
  assert.equal(first.notices.length, 1);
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
});
