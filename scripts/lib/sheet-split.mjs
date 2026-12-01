import { execFileSync } from 'node:child_process';

/** Make the magenta background transparent. `erode` trims that many px off every edge so no pink fringe is left. */
export const keyMagenta = (input, output, erode = 2.5) =>
  execFileSync('magick', [input, '-alpha', 'set', '-fuzz', '22%', '-transparent', '#FF00FF', '-channel', 'A', '-morphology', 'Erode', `Disk:${erode}`, '+channel', output]);

/** Find every separate non-transparent blob in a keyed sheet, in reading order (rows top to bottom, each row left to right). */
export function findBlobs(keyed, minAreaFraction = 0.004) {
  const w = Number(execFileSync('magick', ['identify', '-format', '%w', keyed]).toString());
  const report = execFileSync('magick', [keyed, '-alpha', 'extract', '-threshold', '50%', '-define', 'connected-components:verbose=true',
    '-define', `connected-components:area-threshold=${Math.round(w * w * minAreaFraction)}`, '-connected-components', '8', 'null:']).toString();
  // lines look like "  3: 612x598+40+52 340.5,350.0 301234 srgb(255,255,255)"; the background blob is black and spans the whole image
  const blobs = [...report.matchAll(/^\s*\d+: (\d+)x(\d+)\+(\d+)\+(\d+) [\d.]+,[\d.]+ ([\d.e+]+) (\S+)/gm)]
    .map(m => ({ w: +m[1], h: +m[2], x: +m[3], y: +m[4], area: +m[5], color: m[6] })).filter(b => /255,255,255|white/.test(b.color) && b.area > 0 && b.w < w * 0.95);
  blobs.sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2));
  const rows = [];
  for (const b of blobs) { const row = rows.at(-1); if (row && Math.abs(b.y + b.h / 2 - (row[0].y + row[0].h / 2)) < b.h * 0.5) row.push(b); else rows.push([b]); }
  return rows.flatMap(r => r.sort((a, b) => a.x - b.x));
}

export const contactSheet = (files, out, geometry = '200x200+6+6', tile = '6x') => {
  const font = ['/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/Supplemental/Arial.ttf'].find(p => { try { return execFileSync('test', ['-f', p]) !== null; } catch { return false; } });
  execFileSync('magick', ['montage', '-background', '#e9e5da', '-fill', '#1f1f1f', ...(font ? ['-font', font, '-pointsize', '13'] : []), '-label', '%t', ...files, '-tile', tile, '-geometry', geometry, out]);
};
