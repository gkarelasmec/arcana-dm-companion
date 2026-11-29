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

test('restored progress keeps its stable story step while fallback headings follow visible panels', async () => {
  const { campaignStoryHeadings, normalizeZeroStep, zeroStepSkipped } =
    await import('../src/screens/sessionZeroSteps.js');
  const restored = JSON.parse('{"step":7,"visited":[0,1,2,7],"data":{"skipped":[0,1,2],"concept":"05.2 Author heading"}}');
  const before = structuredClone(restored);
  const story = campaignStoryHeadings();
  assert.match(story.framework, /^05\.1 /);
  assert.match(story.manuscript, /^05\.2 /);
  assert.match(story.opening, /^05\.3 /);
  const fallback = campaignStoryHeadings({ framework: false });
  assert.equal(fallback.framework, undefined);
  assert.match(fallback.manuscript, /^05\.1 /);
  assert.match(fallback.opening, /^05\.2 /);
  assert.equal(normalizeZeroStep(restored.step), 7);
  assert.equal(normalizeZeroStep(restored.visited[1]), 0);
  assert.equal(zeroStepSkipped(0, restored.data.skipped), true);
  assert.deepEqual(restored, before);
});
