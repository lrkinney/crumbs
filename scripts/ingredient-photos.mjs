#!/usr/bin/env node
/**
 * Ingredient photo pipeline for Gemini (or any image model).
 *
 *   node scripts/ingredient-photos.mjs prompts [--batch-size 8]
 *       Writes design-system/ingredient-photos/prompts.md: one shared style prompt plus batches of ingredients still missing a photo.
 *   node scripts/ingredient-photos.mjs sheet <image> --batch N
 *       One image with a grid of dishes (what prompts.md asks Gemini for): finds each dish, cuts out the magenta and saves them in reading order.
 *   node scripts/ingredient-photos.mjs import <folder> [--batch N]
 *       Cuts the magenta background out of every image in <folder>, centres it on a square, saves it to assets/crumbs/ingredients/<foodId>.png
 *       and rewrites src/components/ingredient-images.generated.ts. Files are matched by name (garlic.png), or with --batch N by the order
 *       they were saved in (oldest first), which is the order listed in prompts.md. Also writes a labelled contact sheet to check by eye.
 *
 * Needs ImageMagick (`magick`). Existing hand-made photos (the 7 in food-image.tsx) are left alone.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const foods = JSON.parse(fs.readFileSync(path.join(root, 'data/ingredients.json'), 'utf8'));
const outDir = path.join(root, 'assets/crumbs/ingredients');
const docDir = path.join(root, 'design-system/ingredient-photos');
const have = new Set(['chicken', 'sriracha', 'honey', 'olive-oil', 'coconut-aminos', 'lime-juice', 'garlic']); // hand-made, in food-image.tsx
/** Near-duplicates share one photo. */
const alias = {
  'light-soy-sauce': 'soy-sauce', 'low-sodium-soy-sauce': 'soy-sauce', 'salted-butter': 'butter', 'unsalted-butter': 'butter', 'tofu-extra-firm': 'tofu',
  'japanese-rice-dried': 'rice', 'jasmine-rice-dried': 'rice', 'rapeseed-oil': 'vegetable-oil', 'reduced-fat-creme-fraiche': 'creme-fraiche',
  'wholemeal-spaghetti-dried': 'spaghetti-dried', 'salted-peanuts': 'roasted-peanuts', 'sourdough-bread': 'bread', 'chicken-thigh-boneless': 'chicken-thigh-boneless',
};
delete alias['chicken-thigh-boneless'];
const unique = foods.filter(f => !alias[f.foodId]);
const todo = unique.filter(f => !have.has(f.foodId));
const label = f => f.label.replace(/\b(dried|ready cooked|drained)\b/gi, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** What goes in the dish, by what kind of food it is. */
function look(f) {
  const l = label(f);
  if (f.aisle === 'Protein') return `${l}, raw, on a round white plate`;
  if (f.aisle === 'Bakery') return `${l}, on a round white plate`;
  if (f.aisle === 'Dairy') return f.unit === 'ml' ? `${l} in a small round white dish` : `${l}, a small portion in a round white dish`;
  if (f.aisle === 'Frozen') return `${l} in a small round white bowl`;
  if (f.aisle === 'Produce') return f.unit === 'each' ? `${l}, whole, arranged on a round white plate` : `${l}, fresh and loose, in a round white bowl`;
  if (f.unit === 'ml') return `${l}, a glossy pool in a small round white dish`;
  return `${l}, a small portion in a round white bowl`;
}

const STYLE = `Match the attached reference photos exactly: the same round white dish, top-down camera, soft light, colour and level of detail. Only the ingredient changes.
Top-down (overhead) product photo of one ingredient in a plain round white ceramic dish, centred, square 1:1 image.
The dish and its contents fill about 85% of the frame. Soft, even daylight, natural colours, realistic food photography, shallow detail like a cookbook.
Background: a flat, solid, pure magenta (#FF00FF) with no shadow, no gradient, no texture and no props. Nothing else in the picture. No text, no logo, no hands.`;

function prompts() {
  const size = Number(process.argv[process.argv.indexOf('--batch-size') + 1]) || 6;
  const batches = Array.from({ length: Math.ceil(todo.length / size) }, (_, i) => todo.slice(i * size, i * size + size));
  const md = [`# Ingredient photo prompts`, '',
    `${todo.length} photos to make (${foods.length - unique.length} more ingredients reuse one of these, and ${have.size} already exist). ${batches.length} batches of up to ${size}.`, '',
    '## How to use', '',
    '1. Open one Gemini chat. Upload `style-reference.png` (your 7 existing photos on magenta, in this folder), paste the **Style prompt**, and send both together. Tell it: "Match the attached photos exactly (dish shape, lighting, camera angle, how full the dish is) and remember this for every image I ask for."',
    '2. For each batch, paste the batch block. Gemini makes one image: a grid of dishes.',
    '3. Download the image (full size) and save it as `batch-<number>.png`.',
    '4. Run `node scripts/ingredient-photos.mjs sheet batch-<number>.png --batch <number>`. It finds each dish, cuts out the background, names the photos in order and writes a contact sheet to check.',
    '5. Redo any that look wrong: ask Gemini for just that one, save it as `<foodId>.png` in a folder, and run `node scripts/ingredient-photos.mjs import <folder>`.', '',
    '## Style prompt', '', '```', STYLE, '```', ''];
  batches.forEach((batch, i) => {
    const cols = batch.length > 4 ? 3 : 2;
    md.push(`## Batch ${i + 1}`, '', '```', `Make ONE image: a grid of ${batch.length} dishes, ${cols} per row, reading left to right then top to bottom. Same style for every dish.`,
      'Keep wide, even gaps of plain magenta between the dishes so they never touch or overlap. No labels, no numbers, no text.', ...batch.map((f, j) => `${j + 1}. ${look(f)}`), '```', '', `In order: ${batch.map(f => `\`${f.foodId}\``).join(', ')}`, '');
  });
  fs.mkdirSync(docDir, { recursive: true });
  fs.writeFileSync(path.join(docDir, 'prompts.md'), md.join('\n'));
  console.log(`Wrote design-system/ingredient-photos/prompts.md (${todo.length} photos, ${batches.length} batches)`);
}

const KEY = ['-alpha', 'set', '-fuzz', '22%', '-transparent', '#FF00FF', '-channel', 'A', '-morphology', 'Erode', 'Disk:2.5', '+channel'];
const FIT = ['-trim', '+repage', '-background', 'none', '-gravity', 'center', '-resize', '224x224', '-extent', '256x256', '-depth', '8', '-strip'];

/** One image with a grid of dishes: key out the magenta, find each dish as a blob, and save them in reading order as the batch's ingredients. */
function importSheet(file, batchNo) {
  const size = Number(process.argv[process.argv.indexOf('--batch-size') + 1]) || 6;
  const batch = todo.slice((batchNo - 1) * size, batchNo * size);
  const tmp = fs.mkdtempSync(path.join(path.dirname(file), '.sheet-'));
  const keyed = path.join(tmp, 'keyed.png');
  execFileSync('magick', [file, ...KEY, keyed]);
  const [w] = execFileSync('magick', ['identify', '-format', '%w', keyed]).toString().split(' ').map(Number);
  const report = execFileSync('magick', [keyed, '-alpha', 'extract', '-threshold', '50%', '-define', 'connected-components:verbose=true',
    '-define', `connected-components:area-threshold=${Math.round(w * w * 0.004)}`, '-connected-components', '8', 'null:']).toString();
  // lines look like "  3: 612x598+40+52 340.5,350.0 301234 srgb(255,255,255)"; the first is the background, which has the whole image's box
  const blobs = [...report.matchAll(/^\s*\d+: (\d+)x(\d+)\+(\d+)\+(\d+) [\d.]+,[\d.]+ (\d+) (\S+)/gm)]
    .map(m => ({ w: +m[1], h: +m[2], x: +m[3], y: +m[4], area: +m[5], color: m[6] })).filter(b => /255,255,255|white/.test(b.color) && b.area > 0 && b.w < w * 0.9);
  // reading order: group into rows by vertical centre, then left to right
  blobs.sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2));
  const rows = [];
  for (const b of blobs) { const row = rows.at(-1); if (row && Math.abs(b.y + b.h / 2 - (row[0].y + row[0].h / 2)) < b.h * 0.5) row.push(b); else rows.push([b]); }
  const ordered = rows.flatMap(r => r.sort((a, b) => a.x - b.x));
  console.log(`Found ${ordered.length} dishes; batch ${batchNo} expects ${batch.length}.`);
  if (ordered.length !== batch.length) console.warn('The count differs, so names may be off. Check the contact sheet, or ask Gemini to redo the sheet with wider gaps.');
  fs.mkdirSync(outDir, { recursive: true });
  const made = [];
  ordered.slice(0, batch.length).forEach((b, i) => {
    const pad = 6;
    execFileSync('magick', [keyed, '-crop', `${b.w + pad * 2}x${b.h + pad * 2}+${Math.max(0, b.x - pad)}+${Math.max(0, b.y - pad)}`, '+repage', ...FIT, path.join(outDir, `${batch[i].foodId}.png`)]);
    made.push(batch[i].foodId); console.log(`  ${batch[i].foodId}`);
  });
  fs.rmSync(tmp, { recursive: true });
  writeIndex();
  contactSheet(made, path.join(path.dirname(file), `contact-sheet-batch-${batchNo}.png`));
}
function contactSheet(ids, out) {
  const font = ['/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf'].find(p => fs.existsSync(p));
  if (ids.length) execFileSync('magick', ['montage', '-background', '#e9e5da', '-fill', '#1f1f1f', ...(font ? ['-font', font, '-pointsize', '14'] : []), '-label', '%t', ...ids.map(id => path.join(outDir, `${id}.png`)),
    '-tile', '6x', '-geometry', '160x180+6+6', out]);
  console.log(`Contact sheet: ${out}`);
}

function importPhotos(folder, batchNo) {
  const files = fs.readdirSync(folder).filter(f => /\.(png|jpe?g|webp)$/i.test(f) && f !== 'contact-sheet.png').map(f => path.join(folder, f));
  const size = Number(process.argv[process.argv.indexOf('--batch-size') + 1]) || 6;
  const ids = new Set(foods.map(f => f.foodId));
  const byName = new Map(), loose = [];
  for (const file of files) { const id = path.basename(file).replace(/\.[^.]+$/, ''); if (ids.has(id)) byName.set(id, file); else loose.push(file); }
  if (loose.length && batchNo) {
    const batch = todo.slice((batchNo - 1) * size, batchNo * size).filter(f => !byName.has(f.foodId));
    loose.sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
    if (loose.length !== batch.length) console.warn(`Warning: batch ${batchNo} has ${batch.length} ingredients but the folder has ${loose.length} unnamed images; matching in order until one runs out.`);
    loose.forEach((file, i) => batch[i] && byName.set(batch[i].foodId, file));
  } else if (loose.length) console.warn(`Skipping ${loose.length} files not named after an ingredient (use --batch N to match by order): ${loose.map(f => path.basename(f)).join(', ')}`);
  fs.mkdirSync(outDir, { recursive: true });
  for (const [id, file] of byName) {
    execFileSync('magick', [file, '-alpha', 'set', '-fuzz', '22%', '-transparent', '#FF00FF', '-channel', 'A', '-morphology', 'Erode', 'Disk:2.5', '+channel',
      '-trim', '+repage', '-background', 'none', '-gravity', 'center', '-resize', '224x224', '-extent', '256x256', path.join(outDir, `${id}.png`)]);
    console.log(`  ${id}`);
  }
  writeIndex();
  const made = [...byName.keys()];
  const font = ['/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf'].find(p => fs.existsSync(p));
  if (made.length) execFileSync('magick', ['montage', '-background', '#e9e5da', '-fill', '#1f1f1f', ...(font ? ['-font', font, '-pointsize', '14'] : []), '-label', '%t', ...made.map(id => path.join(outDir, `${id}.png`)),
    '-tile', '6x', '-geometry', '160x180+6+6', path.join(folder, 'contact-sheet.png')]);
  console.log(`Imported ${made.length}. Contact sheet: ${path.join(folder, 'contact-sheet.png')}`);
}

/** Every photo in assets/crumbs/ingredients, plus the aliases that share one, as static requires (Metro needs literal paths). */
function writeIndex() {
  const present = new Set(fs.existsSync(outDir) ? fs.readdirSync(outDir).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)) : []);
  const entries = [...present].map(id => [id, id]);
  for (const [from, to] of Object.entries(alias)) if (present.has(to)) entries.push([from, to]);
  entries.sort((a, b) => a[0].localeCompare(b[0]));
  const lines = entries.map(([id, file]) => `  '${id}': require('../../assets/crumbs/ingredients/${file}.png'),`);
  fs.writeFileSync(path.join(root, 'src/components/ingredient-images.generated.ts'),
    `// Generated by scripts/ingredient-photos.mjs. Do not edit.\nexport const generatedIngredientImages: Record<string, number> = {\n${lines.join('\n')}\n};\n`);
}

/** The hand-made photos on the same magenta background the new ones use, as one image to upload to Gemini as a style reference. */
function reference() {
  const dir = path.join(root, 'assets/crumbs');
  const files = fs.readdirSync(dir).filter(f => /^crumbs-ingredient-image-(?!placeholder).*\.png$/.test(f)).map(f => path.join(dir, f));
  fs.mkdirSync(docDir, { recursive: true });
  const out = path.join(docDir, 'style-reference.png');
  execFileSync('magick', ['montage', ...files, '-background', '#FF00FF', '-tile', '4x', '-geometry', '256x256+24+24', '-filter', 'Lanczos', out]);
  console.log(`Wrote ${path.relative(root, out)} (${files.length} photos)`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'prompts') prompts();
else if (cmd === 'import' && arg) importPhotos(path.resolve(arg), Number(process.argv[process.argv.indexOf('--batch') + 1]) || 0);
else if (cmd === 'index') writeIndex();
else if (cmd === 'reference') reference();
else if (cmd === 'sheet' && arg) importSheet(path.resolve(arg), Number(process.argv[process.argv.indexOf('--batch') + 1]) || 1);
else console.log('Usage: ingredient-photos.mjs prompts | reference | sheet <image> --batch N | import <folder> [--batch N] | index');
