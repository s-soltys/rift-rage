#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// 1. Copy standalone Web Lab as root index.html
fs.copyFileSync(path.join(root, 'app/index.html'), path.join(dist, 'index.html'));

// 2. Copy Print-and-Play sheets, CSVs, docs, 3D STL/SCAD downloads, and Polaroid art assets
for (const dir of ['print-and-play', 'data', 'docs', 'models-3d', 'assets']) {
  fs.cpSync(path.join(root, dir), path.join(dist, dir), { recursive: true });
}

// 3. Add .nojekyll so GitHub Pages serves every asset cleanly
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

console.log('Built GitHub Pages bundle in dist/ successfully!');
