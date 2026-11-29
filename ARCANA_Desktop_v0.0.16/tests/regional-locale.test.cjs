const { test } = require('node:test')
const assert = require('node:assert/strict')

test('regional display keeps system locale separate from the English interface', async () => {
  const { regionalLocale, formatDateOnly } = await import('../src/composables/regionalLocale.js')
  for (const [locale, number] of [['en-US', '1,234.5'], ['en-GB', '1,234.5'], ['el-GR', '1.234,5']]) {
    assert.equal(new Intl.NumberFormat(regionalLocale(locale)).format(1234.5), number)
    assert.equal(new Intl.DateTimeFormat(regionalLocale(locale), { hour: 'numeric' }).resolvedOptions().hourCycle, new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle)
    const day = new Intl.DateTimeFormat(regionalLocale(locale), { dateStyle: 'short', timeZone: 'UTC' }).formatToParts(new Date('2026-03-29T00:00:00Z'))
    assert.equal(formatDateOnly('2026-03-29', locale), new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeZone: 'UTC' }).format(new Date('2026-03-29T00:00:00Z')))
    assert.equal(day.find(part => part.type === 'day').value, '29')
  }
  assert.equal(formatDateOnly('2026-02-30', 'en-US'), '2026-02-30')
  assert.equal(regionalLocale('bad_locale'), undefined)
})
