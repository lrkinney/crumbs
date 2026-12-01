#!/usr/bin/env node
/**
 * Recipe plate photos and cook-step photos, made from Gemini grid sheets.
 *
 *   node scripts/recipe-photos.mjs recipes prompts            writes design-system/recipe-photos/recipe-prompts.md (2 dishes per sheet) and a style reference
 *   node scripts/recipe-photos.mjs recipes sheet <img> --batch N   splits a sheet into plates (hero + tile, with the app's soft shadow)
 *   node scripts/recipe-photos.mjs steps prompts              writes design-system/recipe-photos/step-prompts.md (4 photos per sheet)
 *   node scripts/recipe-photos.mjs steps sheet <img> --batch N     splits a sheet into step photos (960x600 JPEGs)
 *
 * Needs ImageMagick (`magick`). Recipes that already have a photo (recipe.image set) are skipped.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contactSheet, findBlobs, keyMagenta } from './lib/sheet-split.mjs';
import { SHOTS } from './lib/step-shots.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docDir = path.join(root, 'design-system/recipe-photos');
const recipes = JSON.parse(fs.readFileSync(path.join(root, 'data/recipes.json'), 'utf8'));
const list = Array.isArray(recipes) ? recipes : recipes.recipes;
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const BASICS = new Set(['olive-oil', 'vegetable-oil', 'rapeseed-oil', 'salt', 'black-pepper', 'sugar', 'water']);
const magick = args => execFileSync('magick', args);

/* ---------------------------------------------------------------- recipes */
const todoRecipes = list.filter(r => !r.image);
const dishLine = r => {
  const main = r.ingredients.filter(i => !BASICS.has(i.foodId) && !i.optional).slice(0, 6).map(i => i.label.toLowerCase());
  return `${r.title}: plated as one generous dinner portion, with ${main.join(', ')}`;
};
const RECIPE_STYLE = `Match the attached reference photos exactly: each dish is on a round white plate or bowl, shot from directly above, soft even daylight, natural colours, realistic cookbook food photography, the same camera distance and how much of the plate the food fills.
Background: a flat, solid, pure magenta (#FF00FF) with no shadow, no gradient and no props. Only the plated dish on the background. No text, no logos, no hands, no cutlery, no napkins.`;

function recipePrompts() {
  fs.mkdirSync(docDir, { recursive: true });
  const ref = ['chicken', 'souvlaki', 'ratatouille', 'tofu', 'toasts'].map(k => path.join(root, `assets/crumbs/plates/hero/${k}.png`));
  magick(['montage', ...ref, '-background', '#FF00FF', '-tile', '5x', '-geometry', '300x300+16+16', path.join(docDir, 'recipe-style-reference.png')]);
  const batches = Array.from({ length: Math.ceil(todoRecipes.length / 2) }, (_, i) => todoRecipes.slice(i * 2, i * 2 + 2));
  const md = ['# Recipe photo prompts', '', `${todoRecipes.length} recipes need a photo, ${batches.length} sheets of 2.`, '',
    '## How to use', '',
    '1. Open one Gemini chat. Upload `recipe-style-reference.png` (the 5 existing recipe photos on magenta, in this folder), paste the **Style prompt** and send both. Add: "Match the attached photos exactly and remember this for every image."',
    '2. For each batch, paste the batch block. Ask for the largest image size and a wide (16:9) shape if it offers one.',
    '3. Save the image as `recipe-batch-<number>.png`.',
    '4. Run `node scripts/recipe-photos.mjs recipes sheet recipe-batch-<number>.png --batch <number>`.', '',
    '## Style prompt', '', '```', RECIPE_STYLE, '```', ''];
  batches.forEach((b, i) => md.push(`## Batch ${i + 1}`, '', '```', `Make ONE wide image with 2 plated dishes side by side, left then right, with a wide gap of plain magenta between them so they never touch. Same style for both. No labels or text.`,
    ...b.map((r, j) => `${j + 1}. ${dishLine(r)}`), '```', '', `In order: ${b.map(r => `\`${r.id}\``).join(', ')}`, ''));
  fs.writeFileSync(path.join(docDir, 'recipe-prompts.md'), md.join('\n'));
  console.log(`Wrote design-system/recipe-photos/recipe-prompts.md (${todoRecipes.length} recipes, ${batches.length} sheets)`);
}

/* Plates go on a square transparent canvas with the app's soft shadow: hero (418, top 40) and tile (400, top 22), like scripts/normalize-plates.py. */

function recipeSheet(file, batchNo) {
  const batch = todoRecipes.slice((batchNo - 1) * 2, batchNo * 2);
  const tmp = fs.mkdtempSync(path.join(path.dirname(file), '.recipes-'));
  const keyed = path.join(tmp, 'keyed.png');
  keyMagenta(file, keyed, 2.5);
  const blobs = findBlobs(keyed, 0.01);
  console.log(`Found ${blobs.length} dishes; batch ${batchNo} expects ${batch.length}.`);
  if (blobs.length !== batch.length) console.warn('The count differs, so names may be off. Ask Gemini for wider gaps and redo the sheet.');
  const made = [];
  blobs.slice(0, batch.length).forEach((b, i) => {
    const id = batch[i].id, dish = path.join(tmp, `${id}.png`), pad = 70, PLATE = 337;
    magick([keyed, '-crop', `${b.w + 12}x${b.h + 12}+${Math.max(0, b.x - 6)}+${Math.max(0, b.y - 6)}`, '+repage', '-trim', '+repage', '-resize', `${PLATE}x${PLATE}`,
      '-background', 'none', '-gravity', 'center', '-extent', `%[fx:w+${pad * 2}]x%[fx:h+${pad * 2}]`, dish]);
    const mask = path.join(tmp, `${id}-shadow.png`), lit = path.join(tmp, `${id}-lit.png`);
    magick([dish, '-alpha', 'extract', '-blur', '0x15', '-evaluate', 'Multiply', '0.17', '-roll', '+0+12', mask]);
    magick(['-size', `${PLATE + pad * 2}x${PLATE + pad * 2}`, 'xc:#272727', mask, '-compose', 'CopyOpacity', '-composite', dish, '-compose', 'Over', '-composite', lit]);
    for (const [kind, size, top] of [['hero', 418, 40], ['tile', 400, 22]]) {
      const dir = path.join(root, 'assets/crumbs/plates', kind);
      fs.mkdirSync(dir, { recursive: true });
      // the dish's own top edge sits `pad` px into `lit`; put that edge `top` px from the canvas top, centred
      const rise = pad - top;
      magick(['-size', `${size}x${size}`, 'xc:none', lit, '-gravity', 'north', '-geometry', `+0${rise >= 0 ? '-' : '+'}${Math.abs(rise)}`, '-composite', '-depth', '8', '-strip', path.join(dir, `${id}.png`)]);
    }
    made.push(id); console.log(`  ${id}`);
  });
  fs.rmSync(tmp, { recursive: true });
  writePlateIndex();
  const out = path.join(path.dirname(file), `recipes-contact-${batchNo}.png`);
  contactSheet(made.map(id => path.join(root, 'assets/crumbs/plates/hero', `${id}.png`)), out, '260x260+6+6', '4x');
  console.log(`Contact sheet: ${out}`);
}

function writePlateIndex() {
  const dir = path.join(root, 'assets/crumbs/plates/hero');
  const ids = fs.readdirSync(dir).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)).filter(id => list.some(r => r.id === id)).sort();
  const map = kind => ids.map(id => `    '${id}': require('../../../assets/crumbs/plates/${kind}/${id}.png'),`).join('\n');
  fs.writeFileSync(path.join(root, 'src/features/recipes/recipe-plates.generated.ts'),
    `// Generated by scripts/recipe-photos.mjs. Do not edit.\nexport const generatedPlates: Record<'hero' | 'tile', Record<string, number>> = {\n  hero: {\n${map('hero')}\n  },\n  tile: {\n${map('tile')}\n  },\n};\n`);
}

/* ------------------------------------------------------------------ steps */
const STEP_STYLE = `Realistic cookbook food photography of one cooking step, landscape, shot from about 45° above, soft natural window light from the left, shallow depth of field.
Always the same kitchen: a light wooden cutting board, a warm off-white countertop, white ceramic bowls, a matte stainless steel pan. Warm, natural, slightly muted colours. Hands may appear (no face, no jewelry, plain short nails). No text, no logos, no packaging, no cutlery clutter.
Each photo is a full rectangle. Between the photos leave a wide, flat, solid pure magenta (#FF00FF) gutter so they never touch.`;
/** `--recipe <id>` limits to one recipe; `--size N` photos per sheet (default 4, in 2 columns). */
const shots = Object.entries(SHOTS).filter(([k]) => !arg('--recipe') || k.startsWith(`${arg('--recipe')}/`));
const perSheet = Number(arg('--size', 4));

function stepPrompts() {
  fs.mkdirSync(docDir, { recursive: true });
  const batches = Array.from({ length: Math.ceil(shots.length / perSheet) }, (_, i) => shots.slice(i * perSheet, i * perSheet + perSheet));
  const md = ['# Cook step photo prompts', '', `${shots.length} step photos for ${arg('--recipe') ?? 'the 5 guided recipes'}, ${batches.length} ${batches.length === 1 ? 'sheet' : 'sheets'} of up to ${perSheet} (2 across). "Mince the garlic" uses the video and "Heat the oven" uses a headline number, so neither is here.`, '',
    '## How to use', '',
    '1. Open one Gemini chat, paste the **Style prompt** and send it. Add: "Remember this style for every image."',
    '2. Paste Batch 1. Ask for the largest size and a 4:3 shape. When you like the result, **attach that sheet to every later request** as the style reference.',
    '3. Save each as `step-batch-<number>.png`.',
    `4. Run \`node scripts/recipe-photos.mjs steps sheet step-batch-<number>.png --batch <number>${arg('--recipe') ? ` --recipe ${arg('--recipe')} --size ${perSheet}` : ''}\`.`, '',
    '## Style prompt', '', '```', STEP_STYLE, '```', ''];
  batches.forEach((b, i) => md.push(`## Batch ${i + 1}`, '', '```', `Make ONE image: ${b.length} separate landscape photos in a grid, 2 across and ${Math.ceil(b.length / 2)} down, reading left to right then top to bottom, in the same style and kitchen. Wide magenta gutters between them. No labels or text.`,
    ...b.map(([, d], j) => `${j + 1}. ${d}`), '```', '', `In order: ${b.map(([k]) => `\`${k}\``).join(', ')}`, ''));
  fs.writeFileSync(path.join(docDir, arg('--recipe') ? `step-prompts-${arg('--recipe')}.md` : 'step-prompts.md'), md.join('\n'));
  console.log(`Wrote design-system/recipe-photos/${arg('--recipe') ? `step-prompts-${arg('--recipe')}.md` : 'step-prompts.md'} (${shots.length} photos, ${batches.length} sheets)`);
}

function stepSheet(file, batchNo) {
  const batch = shots.slice((batchNo - 1) * perSheet, batchNo * perSheet);
  const dir = path.join(root, 'assets/crumbs/steps');
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.dirname(file), '.steps-'));
  const keyed = path.join(tmp, 'keyed.png');
  keyMagenta(file, keyed, 3);
  const blobs = findBlobs(keyed, 0.02);
  console.log(`Found ${blobs.length} photos; batch ${batchNo} expects ${batch.length}.`);
  if (blobs.length !== batch.length) console.warn('The count differs, so names may be off. Ask Gemini for wider gutters and redo the sheet.');
  const made = [];
  blobs.slice(0, batch.length).forEach((b, i) => {
    const name = batch[i][0].replace('/', '--');
    magick([file, '-crop', `${b.w}x${b.h}+${b.x}+${b.y}`, '+repage', '-resize', '960x600^', '-gravity', 'center', '-extent', '960x600', '-strip', '-quality', '82', path.join(dir, `${name}.jpg`)]);
    made.push(path.join(dir, `${name}.jpg`)); console.log(`  ${batch[i][0]}`);
  });
  fs.rmSync(tmp, { recursive: true });
  writeStepIndex();
  const out = path.join(path.dirname(file), `steps-contact-${batchNo}.png`);
  contactSheet(made, out, '320x200+6+6', '2x');
  console.log(`Contact sheet: ${out}`);
}
function writeStepIndex() {
  const dir = path.join(root, 'assets/crumbs/steps');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).sort() : [];
  const lines = files.map(f => `  '${f.slice(0, -4).replace('--', '/')}': require('../../../assets/crumbs/steps/${f}'),`);
  fs.writeFileSync(path.join(root, 'src/features/cook/step-photos.generated.ts'),
    `// Generated by scripts/recipe-photos.mjs. Do not edit.\nexport const stepPhotos: Record<string, number> = {\n${lines.join('\n')}\n};\n`);
}

const [what, cmd, file] = process.argv.slice(2);
if (what === 'recipes' && cmd === 'prompts') recipePrompts();
else if (what === 'recipes' && cmd === 'sheet' && file) recipeSheet(path.resolve(file), Number(arg('--batch', 1)));
else if (what === 'steps' && cmd === 'prompts') stepPrompts();
else if (what === 'steps' && cmd === 'sheet' && file) stepSheet(path.resolve(file), Number(arg('--batch', 1)));
else if (what === 'index') { writePlateIndex(); writeStepIndex(); }
else console.log('Usage: recipe-photos.mjs recipes|steps prompts | recipes|steps sheet <image> --batch N | index');
