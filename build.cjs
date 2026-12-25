const fs = require('node:fs');
const path = require('node:path');
process.chdir(__dirname);
const source = require('esbuild').buildSync({
  entryPoints: ['main.js'],
  bundle: true,
  loader: { '.glb': 'binary' },
  write: false,
  format: 'iife',
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
  nodePaths: (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean),
}).outputFiles[0].text;
const license = fs.readFileSync(
  path.resolve(path.dirname(require.resolve('three')), '../LICENSE'),
  'utf8',
);
const lib = fs.readFileSync(
  path.resolve(path.dirname(require.resolve('three')), '../examples/jsm/libs/fflate.module.js'),
  'utf8',
);
const attribution =
  'Three.js\n' +
  license +
  '\nfflate\n' +
  lib.slice(0, lib.indexOf('*/') + 2) +
  '\nCopyright (c) 2023 Arjun Barrett\n\nMeshoptimizer\nCopyright (C) 2016-2022, by Arseny Kapoulkine\n\n' +
  license.slice(license.indexOf('Permission is hereby granted'));
fs.writeFileSync(
  'index.html',
  fs
    .readFileSync('template.html', 'utf8')
    .replace(
      '<!--APP-->',
      () =>
        '<!--\n' +
        attribution +
        '\n-->\n<script>' +
        source.replace(/<\/script/gi, '<\\/script') +
        '</script>',
    ),
);
