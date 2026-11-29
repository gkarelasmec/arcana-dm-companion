const { test } = require('node:test');
const assert = require('node:assert/strict');

function sampleSheet({ filled = true, unofficial = false } = {}) {
  const fields = [
    ['Text1', '26.1819 743.491 244.473 758.677', ''],
    ['Text6', '25.0909 722.764 143.891 735.818', '(Sage)'],
    ['Text7', '148.364 722.764 245.127 735.818', '(Wizard)'],
    ['Text8', '24.6546 701.382 143.455 714.873', '(High Elf)'],
    ['Text9', '148.364 700.727 245.564 714.873', '(Evoker)'],
    ['Text11', '262.255 726.909 289.2 748.909', '(3)'],
    ['Text100', unofficial ? '1 2 130 20' : '413.018 469.236 585.272 487.309', '50 0 R'],
  ];
  const objects = fields.map(([name, rectangle, value], index) => {
    const field = index === 0 ? '/Parent 40 0 R' : `/T (${name}) /FT /Tx`;
    return `${index + 1} 0 obj << /Subtype /Widget /Rect [${rectangle}] ${field} ${filled && value ? '/V ' + value : ''} >> endobj`;
  });
  objects.push(`40 0 obj << /T (Text1) /FT /Tx ${filled ? '/V (Ari \\(Test\\))' : ''} >> endobj`);
  objects.push('50 0 obj <FEFF004E00650075007400720061006C> endobj');
  return new File(['%PDF-1.7\n' + objects.join('\n') + '\n%%EOF'], '2024-character-sheet.pdf');
}

test('read all seven identity fields from the official 2024 widget layout', async () => {
  const { parsePDFBetter } = await import('../src/characterSheets/readPDF.js');
  assert.deepEqual(await parsePDFBetter(sampleSheet()), {
    name: 'Ari (Test)', background: 'Sage', cls: 'Wizard',
    species: 'High Elf', subclass: 'Evoker', level: '3', alignment: 'Neutral',
  });
});

test('leave blank official fields and generic fields from other layouts empty', async () => {
  const { parsePDFBetter } = await import('../src/characterSheets/readPDF.js');
  assert.deepEqual(await parsePDFBetter(sampleSheet({ filled: false })), {});
  assert.deepEqual(await parsePDFBetter(sampleSheet({ unofficial: true })), {});
});
test('named PDF backstory is opt-in and ambiguous values are ignored', async () => {
  const { parsePDFBetter } = await import('../src/characterSheets/readPDF.js');
  const object = (id, value) => `${id} 0 obj\n<< /FT /Tx /T (Character Backstory) /V (${value}) >>\nendobj\n`;
  const pdf = (...objects) => new Blob(['%PDF-1.7\n', ...objects, '%%EOF']);
  const file = pdf(object(1, 'First line\\nSecond line'));
  assert.equal((await parsePDFBetter(file)).backstory, undefined);
  assert.equal((await parsePDFBetter(file, null, { includeBackstory: true })).backstory, 'First line\nSecond line');
  assert.equal((await parsePDFBetter(pdf(object(1, 'One'), object(2, 'Two')), null, { includeBackstory: true })).backstory, undefined);
});
