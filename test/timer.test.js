import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, initialState, remaining, transition, restoreState, formatTime, durationMs } from '../extension/timer.js';

test('shared presets are 6, 8 and 11 minutes from boiling water', () => {
  assert.deepEqual(Object.values(PRESETS).map(p => p.seconds), [360, 480, 660]);
});
test('countdown follows elapsed wall time, not popup ticks', () => {
  const state = transition(initialState(), { type: 'start' }, 1000);
  assert.equal(remaining(state, 61000), 300000);
  assert.equal(transition(state, { type: 'get' }, 361000).status, 'done');
});
test('pause retains partial seconds; resume excludes paused time', () => {
  const running = transition(initialState('medium'), { type: 'start' }, 1000);
  const paused = transition(running, { type: 'pause' }, 2250);
  assert.equal(remaining(paused, 999999), 478750);
  const resumed = transition(paused, { type: 'resume' }, 1000000);
  assert.equal(resumed.endsAt, 1478750);
});
test('repeated start or resume cannot extend a running timer', () => {
  const running = transition(initialState(), { type: 'start' }, 1000);
  assert.deepEqual(transition(running, { type: 'start' }, 2000), running);
  assert.deepEqual(transition(running, { type: 'resume' }, 3000), running);
});
test('preset selection is locked until reset, including while paused', () => {
  const running = transition(initialState(), { type: 'start' }, 1000);
  assert.equal(transition(running, { type: 'select', preset: 'hard' }, 2000).preset, 'soft');
  const paused = transition(running, { type: 'pause' }, 2000);
  assert.equal(transition(paused, { type: 'select', preset: 'hard' }, 3000).preset, 'soft');
  const reset = transition(paused, { type: 'reset' }, 4000);
  assert.equal(transition(reset, { type: 'select', preset: 'hard' }).remainingMs, 660000);
});
test('expiration takes priority over pause and is never negative', () => {
  const running = transition(initialState(), { type: 'start' }, 1000);
  assert.equal(transition(running, { type: 'pause' }, 900000).status, 'done');
  assert.equal(remaining(running, 900000), 0);
});
test('completion rings until acknowledged, preserving the done state', () => {
  const running = transition(initialState(), { type: 'start' }, 1000);
  const done = transition(running, { type: 'get' }, 361000);
  assert.equal(done.alerting, true);
  const acknowledged = transition(done, { type: 'acknowledge' }, 362000);
  assert.equal(acknowledged.status, 'done');
  assert.equal(acknowledged.alerting, false);
  assert.equal(transition(acknowledged, { type: 'reset' }).status, 'idle');
});
test('persisted running state survives restore; malformed state is discarded', () => {
  const running = transition(initialState('hard'), { type: 'start' }, 1000);
  assert.deepEqual(restoreState(JSON.parse(JSON.stringify(running))), running);
  for (const invalid of [null, {}, { ...running, endsAt: null }, { ...running, preset: '__proto__' }, { ...running, remainingMs: -1 }]) {
    assert.deepEqual(restoreState(invalid), initialState());
  }
});
test('time rounds up until the deadline', () => {
  assert.equal(formatTime(60001), '01:01');
  assert.equal(formatTime(1), '00:01');
  assert.equal(formatTime(0), '00:00');
});
test('ice bath starts explicitly after cooking, lasts two minutes, and cannot be restarted', () => {
  const running = transition(initialState('medium'), { type:'start' }, 1000);
  assert.deepEqual(transition(running, { type:'cool' }, 2000), running);
  const done = transition(running, { type:'get' }, 481000);
  assert.equal(done.phase, 'cook');
  assert.equal(done.endsAt, null);
  const cool = transition(done, { type:'cool' }, 500000);
  assert.equal(cool.phase, 'cool');
  assert.equal(cool.endsAt, 620000);
  assert.equal(cool.alerting, false);
  assert.equal(durationMs(cool), 120000);
  assert.deepEqual(transition(cool, { type:'cool' }, 510000), cool);
  const paused = transition(cool, { type:'pause' }, 530000);
  assert.equal(paused.remainingMs, 90000);
  assert.deepEqual(restoreState(paused), paused);
  const resumed = transition(paused, { type:'resume' }, 600000);
  const cooled = transition(resumed, { type:'get' }, 690000);
  assert.equal(cooled.phase, 'cool');
  assert.equal(cooled.alerting, true);
  assert.equal(cooled.status, 'done');
  assert.deepEqual(transition(cooled, { type:'reset' }), initialState('medium'));
});
