import { expect, it } from 'vitest'
import { docxReportTable, privateWritingDocxEntries } from '../../src/composables/writingExport.js'

it('exports already-projected report table cells as native Word table XML', () => {
  const snapshot = new DOMParser().parseFromString(
    '<table><tr><th>Topic</th><th>State</th></tr><tr><td>Σημείωση</td><td>Reviewed</td></tr></table>',
    'text/html',
  )
  const table = docxReportTable(snapshot.querySelector('table'))
  const entries = privateWritingDocxEntries({ type: 'doc', content: [table] })
  const xml = entries['word/document.xml']
  expect(xml).toContain('<w:tbl>')
  expect(xml.match(/<w:tc>/g)).toHaveLength(4)
  expect(xml).toContain('Σημείωση')
  expect(xml).toContain('<w:b/>')
})
