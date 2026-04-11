import JSZip from 'jszip';

interface LevelDef {
  numFmt: string;
  lvlText: string;
  start: number;
}

/**
 * Pre-process a .docx buffer to inject Word auto-numbering as literal text.
 *
 * Word stores numbering definitions in word/numbering.xml separately from
 * paragraph content. Libraries like mammoth only handle simple list numbering
 * and lose complex formats like "第%1条". This function:
 * 1. Parses numbering.xml for format definitions
 * 2. Finds numbered paragraphs in document.xml
 * 3. Injects the formatted number as text into the paragraph
 * 4. Removes numPr so mammoth doesn't double-number
 */
export async function preprocessDocxNumbering(buffer: Buffer): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buffer);

  const numFile = zip.file('word/numbering.xml');
  const docFile = zip.file('word/document.xml');
  if (!numFile || !docFile) return buffer;

  const numXml = await numFile.async('string');
  const docXml = await docFile.async('string');

  const lookup = buildNumberingLookup(numXml);
  if (lookup.size === 0) return buffer;

  const counters = new Map<string, number>();
  let modified = false;

  const newDocXml = docXml.replace(
    /<w:p\b[^>]*>[\s\S]*?<\/w:p>/g,
    (para) => {
      const numIdMatch = para.match(/<w:numId\s+w:val="(\d+)"/);
      if (!numIdMatch) return para;

      const numId = numIdMatch[1];
      if (numId === '0') return para;

      const ilvlMatch = para.match(/<w:ilvl\s+w:val="(\d+)"/);
      const ilvl = ilvlMatch?.[1] || '0';

      const key = `${numId}-${ilvl}`;
      const def = lookup.get(key);
      if (!def) return para;

      // Increment counter
      const count = (counters.get(key) ?? (def.start - 1)) + 1;
      counters.set(key, count);

      // Format the number text
      const formatted = formatLvlText(def.lvlText, count, def.numFmt, counters, numId);
      // Use full-width space after number for Japanese docs
      const text = escapeXml(formatted);

      modified = true;

      // Build a run element with the number text
      const run = `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;

      // Remove numPr to prevent mammoth from creating <ol>/<li>
      let result = para.replace(/<w:numPr>[\s\S]*?<\/w:numPr>/, '');

      // Insert run after </w:pPr> or at the start of paragraph content
      if (result.includes('</w:pPr>')) {
        result = result.replace('</w:pPr>', '</w:pPr>' + run);
      } else {
        result = result.replace(/(<w:p\b[^>]*>)/, '$1' + run);
      }

      return result;
    }
  );

  if (!modified) return buffer;

  zip.file('word/document.xml', newDocXml);
  return Buffer.from(await zip.generateAsync({ type: 'nodebuffer' }));
}

function buildNumberingLookup(numXml: string): Map<string, LevelDef> {
  // Parse abstractNum definitions
  const abstractNums = new Map<string, Map<string, LevelDef>>();

  const abstractRegex =
    /<w:abstractNum\s[^>]*w:abstractNumId="(\d+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g;
  let m;
  while ((m = abstractRegex.exec(numXml)) !== null) {
    const levels = new Map<string, LevelDef>();
    const lvlRegex = /<w:lvl\s[^>]*w:ilvl="(\d+)"[^>]*>([\s\S]*?)<\/w:lvl>/g;
    let lm;
    while ((lm = lvlRegex.exec(m[2])) !== null) {
      const fmtMatch = lm[2].match(/<w:numFmt\s[^>]*w:val="([^"]+)"/);
      const textMatch = lm[2].match(/<w:lvlText\s[^>]*w:val="([^"]*)"/);
      const startMatch = lm[2].match(/<w:start\s[^>]*w:val="(\d+)"/);
      levels.set(lm[1], {
        numFmt: fmtMatch?.[1] || 'decimal',
        lvlText: textMatch?.[1] || `%${parseInt(lm[1]) + 1}.`,
        start: parseInt(startMatch?.[1] || '1'),
      });
    }
    abstractNums.set(m[1], levels);
  }

  // Map numId → abstractNumId, with optional startOverride
  const result = new Map<string, LevelDef>();
  const numRegex =
    /<w:num\s[^>]*w:numId="(\d+)"[^>]*>([\s\S]*?)<\/w:num>/g;
  while ((m = numRegex.exec(numXml)) !== null) {
    const numId = m[1];
    const body = m[2];
    const abstractMatch = body.match(
      /<w:abstractNumId\s[^>]*w:val="(\d+)"/
    );
    if (!abstractMatch) continue;

    const levels = abstractNums.get(abstractMatch[1]);
    if (!levels) continue;

    for (const [ilvl, def] of levels) {
      // Check for startOverride
      const overrideRegex = new RegExp(
        `<w:lvlOverride\\s[^>]*w:ilvl="${ilvl}"[^>]*>[\\s\\S]*?<w:startOverride\\s[^>]*w:val="(\\d+)"[\\s\\S]*?<\\/w:lvlOverride>`
      );
      const overrideMatch = body.match(overrideRegex);
      result.set(`${numId}-${ilvl}`, {
        ...def,
        start: overrideMatch ? parseInt(overrideMatch[1]) : def.start,
      });
    }
  }

  return result;
}

function formatLvlText(
  lvlText: string,
  currentNum: number,
  numFmt: string,
  counters: Map<string, number>,
  numId: string
): string {
  return lvlText.replace(/%(\d+)/g, (_, lvlStr) => {
    const lvl = parseInt(lvlStr) - 1; // %1 = level 0
    const key = `${numId}-${lvl}`;
    const num = counters.get(key) ?? currentNum;
    return formatNumber(num, numFmt);
  });
}

function formatNumber(num: number, numFmt: string): string {
  switch (numFmt) {
    case 'decimal':
    case 'decimalFullWidth':
      return String(num);
    case 'decimalEnclosedCircle':
      return num <= 20
        ? '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'[num - 1]
        : String(num);
    case 'japaneseCounting':
    case 'japaneseDigitalTenThousand': {
      const k = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
      if (num <= 10) return k[num];
      if (num <= 19) return '十' + k[num - 10];
      if (num <= 99) {
        const tens = Math.floor(num / 10);
        const ones = num % 10;
        return (tens > 1 ? k[tens] : '') + '十' + (ones > 0 ? k[ones] : '');
      }
      return String(num);
    }
    case 'aiueo':
    case 'aiueoFullWidth': {
      const a = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
      return num <= a.length ? a[num - 1] : String(num);
    }
    case 'iroha':
    case 'irohaFullWidth': {
      const i = 'イロハニホヘトチリヌルヲワカヨタレソツネナラムウヰノオクヤマケフコエテアサキユメミシヱヒモセスン';
      return num <= i.length ? i[num - 1] : String(num);
    }
    case 'upperLetter':
      return String.fromCharCode(64 + num);
    case 'lowerLetter':
      return String.fromCharCode(96 + num);
    case 'upperRoman': {
      const vals = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
      const syms = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
      let r = '', n = num;
      for (let i = 0; i < vals.length; i++) { while (n >= vals[i]) { r += syms[i]; n -= vals[i]; } }
      return r;
    }
    case 'lowerRoman': {
      const vals = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
      const syms = ['m', 'cm', 'd', 'cd', 'c', 'xc', 'l', 'xl', 'x', 'ix', 'v', 'iv', 'i'];
      let r = '', n = num;
      for (let i = 0; i < vals.length; i++) { while (n >= vals[i]) { r += syms[i]; n -= vals[i]; } }
      return r;
    }
    default:
      return String(num);
  }
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
