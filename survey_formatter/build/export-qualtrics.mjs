// Write the choice questions as Qualtrics Advanced Format TXT, to import instead of pasting question by question.
// One file per block plus one with all blocks, in out_qualtrics/ at the repo root (or --out <folder>).
// Each run is stamped <MMDD>_<NNN> (local date, then that day's run number in the output folder), so
// file names are e.g. CHD_block1_1203_001.txt, and meta_<stamp>.txt records the settings and sources.
// Usage: node build/export-qualtrics.mjs --design CHD [--block 1] [--cells text|image] [--pipe-titles yes] [--base <image base URL>] [--out <folder>]
// --cells text (default): icon and label as separate image and text, styled for phones; image: one compiled PNG per cell
// Import in Qualtrics: survey editor > Tools > Import/Export > Import Survey, choose the .txt file.
// survey_formatter_py/export_qualtrics.py does the same in Python: keep the two in step.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICON_BASE, VERSIONS, applyLevels, groupByBlock, parseCsv, parseDefs, questionHtml, titleField } from '../shared.js';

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

const csvRel = `Surveys/${version.file}`, defsRel = `def/${version.attrs}`;
const csvText = await readFile(path.join(ROOT, csvRel), 'utf8');
const defsText = await readFile(path.join(ROOT, defsRel), 'utf8');
const { rows } = parseCsv(csvText);
const defs = JSON.parse(defsText);
const { order, titles } = parseDefs(defs, version.attrs);
applyLevels(rows, defs, version.attrs); // labels from def/*.json, not the CSV's label columns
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

// ---- Run stamp ----

const pad = (x, n = 2) => String(x).padStart(n, '0');
const now = new Date();
const offset = -now.getTimezoneOffset();
const created = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
  + `${offset < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
const day = created.slice(5, 7) + created.slice(8, 10);
const META = new RegExp(`^meta_${day}_(\\d{3})\\.txt$`);

await mkdir(OUT, { recursive: true });
const seq = 1 + Math.max(0, ...(await readdir(OUT)).map(f => f.match(META)).filter(Boolean).map(m => Number(m[1])));
if (seq > 999) throw new Error(`Over 999 runs on ${day} in ${OUT}`);
const stamp = `${day}_${pad(seq, 3)}`;

const written = [];
async function write(name, text) {
  await writeFile(path.join(OUT, name), text);
  written.push(name);
}

const exported = [];
const parts = [];
for (const [block, sets] of Object.entries(blocks)) {
  if (args.block && args.block !== block) continue;
  const text = blockText(block, sets);
  parts.push(text);
  exported.push([block, sets.length]);
  await write(`${version.id}_block${block}_${stamp}.txt`, `[[AdvancedFormat]]\n\n${text}`);
}
if (!exported.length) throw new Error(`No block ${args.block}; blocks are ${Object.keys(blocks).join(', ')}`);
if (!args.block) await write(`${version.id}_all_blocks_${stamp}.txt`, `[[AdvancedFormat]]\n\n${parts.join('\n')}`);
if (titlePipes) await write(`${version.id}_survey_flow_fields_${stamp}.txt`, order.map(k => `${titleField(k)} = ${titles[k]}`).join('\n') + '\n');

// ---- Meta file: settings, sources and outputs of this run ----

const md5 = text => createHash('md5').update(text, 'utf8').digest('hex');
function git(...a) {
  try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return null; }
}
const commit = git('rev-parse', 'HEAD');
const dirty = commit === null ? 'unknown' : (git('status', '--porcelain', '--', csvRel, defsRel) ? 'yes' : 'no');

const meta = [
  `stamp: ${stamp}`,
  `created: ${created}`,
  `tool: node ${process.version}, survey_formatter/build/export-qualtrics.mjs`,
  `git_commit: ${commit ?? 'unknown'}`,
  `sources_uncommitted: ${dirty}`,
  `design: ${version.id} (${version.label})`,
  `choice_sets: ${csvRel} (md5 ${md5(csvText)})`,
  `attributes: ${defsRel} (md5 ${md5(defsText)})`,
  `blocks: ${exported.map(([b]) => b).join(', ')}`,
  `questions_per_block: ${exported.map(([b, n]) => `${b}=${n}`).join(', ')}`,
  `cells: ${cells}`,
  `pipe_titles: ${titlePipes ? 'yes' : 'no'}`,
  `icon_base: ${ICON_BASE}`,
  `image_base: ${imageBase}${legacy ? ' (not used with cells text)' : ''}`,
  `row_order: ${order.join(', ')}`,
  'row_titles:',
  ...order.map(k => `  ${k} = ${titles[k]}`),
  'outputs:',
  ...written.map(f => `  ${f}`),
  '',
].join('\n');
await write(`meta_${stamp}.txt`, meta);

for (const f of written) console.log(path.relative(ROOT, path.join(OUT, f)).replace(/\\/g, '/'));
