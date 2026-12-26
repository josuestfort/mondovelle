// The game as one page, for trying it out: node tools/page.mjs → dist/index.html and dist/mondo-gt.js
import { build } from 'esbuild'; import fs from 'node:fs'; import zlib from 'node:zlib';
fs.mkdirSync('dist', { recursive: true }); await build({ entryPoints: ['src/play.js'], bundle: true, minify: true, outfile: 'dist/mondo-gt.js', loader: { '.webp': 'dataurl' }, format: 'iife', target: ['es2020', 'safari15'], logLevel: 'warning', define: { __DEV__: 'false' }, legalComments: 'inline', charset: 'utf8' });
const F = '../src/fonts/', font = f => 'data:font/woff2;base64,' + fs.readFileSync(F + f).toString('base64');
fs.writeFileSync('dist/index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Mondo GT</title>
<meta name="claude:search" content="A glossy 3D car racing game that runs in the browser. The player drives a sports car against five rivals on a coast road, through a valley or up a mountain pass, drifts to fill a boost, collects glass marbles, and gets a new road of the day. It looks like an arcade racer, with sunlit landscapes, reflections and white lacquer menus.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1530">
<style>@font-face{font-family:D;src:url(${font('display.woff2')}) format("woff2");font-weight:400 800;font-display:block}@font-face{font-family:T;src:url(${font('text.woff2')}) format("woff2");font-weight:400 800;font-display:block}html,body{margin:0;height:100%;background:#0b1530;overflow:hidden;overscroll-behavior:none}</style>
</head>
<body>
<script src="mondo-gt.js"></script>
</body>
</html>
`);
for (const f of ['index.html', 'mondo-gt.js']) { const b = fs.readFileSync('dist/' + f); console.log(f, (b.length / 1024).toFixed(0), 'KB, over the line', (zlib.gzipSync(b, { level: 9 }).length / 1024).toFixed(0), 'KB'); }
