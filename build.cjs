const fs = require('node:fs');
const path = require('node:path');
process.chdir(__dirname);
const source = require('esbuild').buildSync({
  entryPoints: ['main.js'],
  bundle: true,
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
fs.writeFileSync(
  'index.html',
  fs.readFileSync('template.html', 'utf8').replace(
    '<!--APP-->',
    () => '<!--\nThree.js\n' + license + '\n-->\n<script>' + source.replace(/<\/script/gi, '<\\/script') + '</script>',
  ),
);
