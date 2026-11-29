const assert = require('node:assert/strict');
const { test } = require('node:test');

test('Session Zero subsection numbers follow the display order and reset on rerender', async () => {
  const { createZeroSubsectionLabel, normalizeZeroStep, zeroStepIds } =
    await import('../src/screens/sessionZeroSteps.js');

  const story = createZeroSubsectionLabel(7);
  assert.equal(story('Campaign Origin'), '05.1 — Campaign Origin');
  assert.equal(story('Narrative Foundation'), '05.2 — Narrative Foundation');
  assert.equal(createZeroSubsectionLabel(9)('Attendance'), '07.1 — Attendance');
  assert.equal(createZeroSubsectionLabel(7)('A newly inserted panel'), '05.1 — A newly inserted panel');

  const index = zeroStepIds.indexOf(7);
  zeroStepIds.splice(index, 1);
  zeroStepIds.splice(index - 1, 0, 7);
  try {
    assert.equal(createZeroSubsectionLabel(7)('Campaign Origin'), '04.1 — Campaign Origin');
    assert.equal(normalizeZeroStep(7), 7);
  } finally {
    zeroStepIds.splice(index - 1, 1);
    zeroStepIds.splice(index, 0, 7);
  }
});
