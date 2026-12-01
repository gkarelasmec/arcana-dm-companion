import { flushPromises, mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { expect, it, vi } from 'vitest'
import SessionZeroReportPreview from '../../src/components/SessionZeroReportPreview.vue'

it('exports audience-filtered native lists, nested items and rich content exactly once', async () => {
  const dispatch = vi.fn()
  const wrapper = mount(SessionZeroReportPreview, {
    global: { plugins: [createVuetify()] },
    props: {
      dispatch,
      model: {
        sessionId: 'native-list-fixture',
        audience: 'public',
        html:
          '<h1>Party report</h1><section><h3>Released plans</h3><p><strong>Lead:</strong> <a href="https://example.test/lead">The party</a></p>' +
          '<ol start="4"><li><p><a href="https://example.test/">Lantern</a></p>' +
          '<ul><li>&#937; nested</li></ul></li><li>Second</li></ol></section>' +
          '<section data-report-rich="released"><h3>Approved notes</h3><ul><li>Render once</li></ul></section>' +
          '<section><h3>Supplies</h3><table><tr><td><a href="https://example.test/rope">Rope</a></td></tr></table></section>',
        richDocuments: {
          released: {
            type: 'doc',
            content: [
              {
                type: 'bulletList',
                content: [
                  {
                    type: 'listItem',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Render once' }] }],
                  },
                ],
              },
            ],
          },
          hidden: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Private entry' }] }] },
        },
      },
    },
  })
  await wrapper
    .findAll('button')
    .find(button => button.text() === 'Export DOCX')
    .trigger('click')
  await flushPromises()
  const [, , files] = dispatch.mock.calls.find(([action]) => action === 'downloadSessionZeroDocx')
  const xml = files['word/document.xml']
  expect(xml.match(/Lantern/g)).toHaveLength(1)
  expect(xml.match(/Ω nested/g)).toHaveLength(1)
  expect(xml.match(/Render once/g)).toHaveLength(1)
  expect(xml).not.toContain('Private entry')
  expect(xml).toContain('<w:pStyle w:val="Heading3"/>')
  expect(xml).toContain('<w:tbl>')
  expect(files['word/_rels/document.xml.rels']).toContain('Target="https://example.test/rope"')
  expect(files['word/_rels/document.xml.rels']).toContain('Target="https://example.test/lead"')
  expect(xml).toContain('<w:ind w:left="720"/>')
  expect(xml).toContain('<w:ilvl w:val="1"/>')
  expect(files['word/numbering.xml']).toContain('<w:start w:val="4"/>')
  expect(files['word/numbering.xml']).toContain('w:val="bullet"')
  expect(files['word/_rels/document.xml.rels']).toContain('Target="https://example.test/"')
  expect(files['word/_rels/document.xml.rels']).toContain('Target="styles.xml"')
  wrapper.unmount()
})
