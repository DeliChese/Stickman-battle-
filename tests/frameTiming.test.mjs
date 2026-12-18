import assert from 'node:assert/strict';
import test from 'node:test';
import { FrameClock, FrameMonitor, STEP_SECONDS } from '../src/game/features/frameTiming.ts';

test('ten seconds of rounded display timestamps always advance 600 ticks', () => {
  for (const hz of [10, 15, 20, 24, 30, 50, 60, 75, 90, 120, 144, 165, 240]) {
    const clock = new FrameClock();
    let last = 0;
    let ticks = 0;
    for (let i = 1; i <= hz * 10; i++) {
      const now = Math.round(i * 10000 / hz) / 10;
      ticks += clock.advance(now - last);
      last = now;
    }
    assert.equal(ticks, 600, `${hz} Hz`);
    assert.equal(ticks * STEP_SECONDS, 10);
  }
});

test('catch-up is bounded and carries the remainder across frames', () => {
  const clock = new FrameClock();
  assert.equal(clock.advance(NaN), 0);
  assert.equal(clock.advance(0), 0);
  assert.equal(clock.advance(400), 15);
  assert.equal(clock.advance(100), 15);
  assert.equal(clock.advance(5000), 15);
  assert.equal(clock.advance(250), 15);
  assert.equal(clock.advance(10), 15);
  assert.equal(clock.advance(10), 15);
  assert.equal(clock.advance(10), 15);
  assert.equal(clock.advance(10), 2);
});

test('FPS and P95 include slow frames without clamping or averaging reciprocal times', () => {
  const monitor = new FrameMonitor();
  for (let i = 0; i < 9; i++) assert.equal(monitor.record(20, 1), false);
  assert.equal(monitor.record(820, 1), true);
  assert.equal(monitor.stats.fps, 10);
  assert.equal(monitor.stats.meanMs, 100);
  assert.equal(monitor.stats.p95Ms, 820);
});

test('a spike does not reduce resolution and recovery never exceeds the starting scale', () => {
  const monitor = new FrameMonitor();
  let resolution = 1;
  function windowAt(hz) {
    for (let i = 0; i < hz; i++) monitor.record(1000 / hz, resolution);
    resolution = monitor.nextResolution(resolution, 1, true);
  }
  windowAt(20);
  assert.equal(resolution, 1);
  windowAt(20);
  assert.ok(resolution < 1);
  for (let i = 0; i < 40; i++) windowAt(60);
  assert.equal(resolution, 1);
  for (let i = 0; i < 10; i++) windowAt(30);
  assert.equal(resolution, 0.9);
  for (let i = 0; i < 10; i++) windowAt(15);
  assert.equal(resolution, 0.6);
  assert.equal(monitor.nextResolution(resolution, 1, false), 1);
});
