// Write the choice questions as Qualtrics Advanced Format TXT, to import instead of pasting question by question.
// One file per block plus one with all blocks, in out_qualtrics/ at the repo root (or --out <folder>).
// Usage: node build/export-qualtrics.mjs --design CHD [--block 1] [--cells text|image] [--pipe-titles yes] [--base <image base URL>] [--out <folder>]
// --cells text (default): icon and label as separate image and text, styled for phones; image: one compiled PNG per cell
// Import in Qualtrics: survey editor > Tools > Import/Export > Import Survey, choose the .txt file.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSIONS, groupByBlock, parseCsv, parseDefs, questionHtml, titleField } from '../shared.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// Same image host as the app's copied HTML (jsDelivr serving the release branch)
const DEFAULT_BASE = 'https://cdn.jsdelivr.net/gh/TimeWz667/HPRU_DCE100Days@release/survey_formatter/dist/';

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => (
  a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc
), []));

const version = VERSIONS.find(v => v.id === args.design);
if (!version) throw new Error(`Give --design, one of: ${VERSIONS.map(v => v.id).join(', ')}`);
const titlePipes = ['yes', 'true', '1'].includes(String(args['pipe-titles']).toLowerCase());
const imageBase = args.base ?? DEFAULT_BASE;
const cells = args.cells ?? 'text';
if (!['text', 'image'].includes(cells)) throw new Error('--cells must be text or image');
const legacy = cells === 'text';
const OUT = args.out ? path.resolve(args.out) : path.join(ROOT, 'out_qualtrics');

const { rows } = parseCsv(await readFile(path.join(ROOT, 'Surveys', version.file), 'utf8'));
const { order, titles } = parseDefs(JSON.parse(await readFile(path.join(ROOT, 'def', version.attrs), 'utf8')), version.attrs);
const blocks = groupByBlock(rows);

// Advanced Format reads the question text up to the next [[tag]], so keep the HTML on one line
const oneLine = html => html.replace(/>\s+</g, '><').replace(/\s*\n\s*/g, ' ').trim();

function blockText(block, sets) {
  const questions = sets.map((set, i) => {
    const n = i + 1;
    const html = questionHtml(n, set, { versionId: version.id, block, imageBase, order, titles, titlePipes, legacy });
    return [
      '[[Question:MC:SingleAnswer:Horizontal]]',
      `[[ID:${version.id}_b${block}_q${String(n).padStart(2, '0')}]]`,
      oneLine(html),
      '',
      '[[Choices]]',
      'Version 1',
      'Version 2',
    ].join('\n');
  });
  return `[[Block:${version.label} - block ${block}]]\n\n${questions.join('\n\n[[PageBreak]]\n\n')}\n`;
}

await mkdir(OUT, { recursive: true });
const written = [];
const parts = [];
for (const [block, sets] of Object.entries(blocks)) {
  if (args.block && args.block !== block) continue;
  const text = blockText(block, sets);
  parts.push(text);
  const file = path.join(OUT, `${version.id}_block${block}.txt`);
  await writeFile(file, `[[AdvancedFormat]]\n\n${text}`);
  written.push(file);
}
if (!args.block) {
  const file = path.join(OUT, `${version.id}_all_blocks.txt`);
  await writeFile(file, `[[AdvancedFormat]]\n\n${parts.join('\n')}`);
  written.push(file);
}
if (titlePipes) {
  const file = path.join(OUT, `${version.id}_survey_flow_fields.txt`);
  await writeFile(file, order.map(k => `${titleField(k)} = ${titles[k]}`).join('\n') + '\n');
  written.push(file);
}
for (const f of written) console.log(path.relative(ROOT, f));
