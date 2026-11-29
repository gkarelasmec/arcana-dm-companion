const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { test } = require('node:test');

test('optional schedule fields validate and retain their existing storage formats', async () => {
  const { parseScheduleValue: parse, displayScheduleValue: display } =
    await import('../src/composables/scheduleValues.js');
  assert.equal(parse('date', ''), '');
  assert.equal(parse('time', '  '), '');
  assert.equal(parse('date', '2/29/2024'), '2024-02-29');
  assert.equal(parse('date', '2/29/2026'), null);
  assert.equal(parse('date', '2026-04-31'), null);
  assert.equal(parse('time', '12:00 AM'), '00:00');
  assert.equal(parse('time', '12:00 PM'), '12:00');
  assert.equal(parse('time', '7:30 PM'), '19:30');
  assert.equal(parse('time', '24:00'), null);
  assert.equal(display('time', '00:03:05'), '12:03:05 AM');
  assert.equal(display('date', '2026-01-01'), '1/1/2026');
  assert.equal(display('time', 'old imported value'), 'old imported value');
});

test('calendar selection round-trips date-only and wall-clock values across DST zones', () => {
  const source = `
    import assert from 'node:assert/strict';
    import { localCalendarDate, calendarDateValue, parseScheduleValue } from './src/composables/scheduleValues.js';
    for (const value of ['2026-01-01', '2026-03-08', '2026-11-01']) {
      assert.equal(calendarDateValue(localCalendarDate(value)), value);
    }
    assert.equal(parseScheduleValue('time', '2:30 AM'), '02:30');
  `;
  for (const TZ of ['America/Los_Angeles', 'Europe/Athens', 'Pacific/Auckland']) {
    execFileSync(process.execPath, ['--input-type=module', '-e', source], { env: { ...process.env, TZ } });
  }
});
