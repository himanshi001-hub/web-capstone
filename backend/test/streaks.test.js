const test = require('node:test');
const assert = require('node:assert/strict');
const { dailyStreaks, weeklyStreaks, calcStreaks } = require('../src/utils/streaks');

const TODAY = '2026-11-27'; // a Friday

test('daily: consecutive days ending today', () => {
  const r = dailyStreaks(['2026-11-25', '2026-11-26', '2026-11-27'], TODAY);
  assert.deepEqual(r, { current: 3, longest: 3 });
});

test('daily: streak survives if the last check-in was yesterday', () => {
  const r = dailyStreaks(['2026-11-25', '2026-11-26'], TODAY);
  assert.equal(r.current, 2);
});

test('daily: a missed day resets current but keeps longest', () => {
  const r = dailyStreaks(['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-26'], TODAY);
  assert.deepEqual(r, { current: 1, longest: 4 });
  const broken = dailyStreaks(['2026-11-10', '2026-11-11', '2026-11-12'], TODAY);
  assert.deepEqual(broken, { current: 0, longest: 3 });
});

test('daily: empty and duplicate input', () => {
  assert.deepEqual(dailyStreaks([], TODAY), { current: 0, longest: 0 });
  assert.equal(dailyStreaks(['2026-11-27', '2026-11-27'], TODAY).longest, 1);
});

test('weekly: counts consecutive weeks that meet the target', () => {
  const dates = ['2026-11-24', '2026-11-25', '2026-11-17', '2026-11-18', '2026-11-03'];
  assert.deepEqual(weeklyStreaks(dates, 2, TODAY), { current: 2, longest: 2 });
});

test('weekly: current week in progress does not break the streak', () => {
  const dates = ['2026-11-17', '2026-11-18', '2026-11-24'];
  assert.equal(weeklyStreaks(dates, 2, TODAY).current, 1);
});

test('weekly: skipped week resets the streak', () => {
  const dates = ['2026-11-03', '2026-11-04'];
  assert.deepEqual(weeklyStreaks(dates, 2, TODAY), { current: 0, longest: 1 });
});

test('calcStreaks picks the unit from the frequency', () => {
  assert.equal(calcStreaks({ frequency: 'daily' }, [], TODAY).unit, 'day');
  assert.equal(calcStreaks({ frequency: 'weekly', target: 3 }, [], TODAY).unit, 'week');
});
