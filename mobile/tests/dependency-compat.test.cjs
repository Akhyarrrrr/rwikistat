const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('installed Markdown parser preserves lesson tables, R fences, images and links', () => {
  const MarkdownIt=require('markdown-it');
  const parser=MarkdownIt({typographer:true});
  const source='| Ukuran | Nilai |\n| --- | --- |\n| Mean | 6 |\n\n```r\nmean(c(2,4,6))\n```\n\n![Grafik](http://localhost:8080/files/figure.png)\n\n[Materi](https://example.org)\n\n<script>bad()</script>';
  const tokens=parser.parse(source,{});
  assert.ok(tokens.some(token=>token.type==='table_open'));
  assert.ok(tokens.some(token=>token.type==='fence'&&token.info==='r'&&token.content.includes('mean(')));
  const inline=tokens.flatMap(token=>token.children||[]);
  assert.equal(inline.find(token=>token.type==='image').attrGet('src'),'http://localhost:8080/files/figure.png');
  assert.equal(inline.find(token=>token.type==='link_open').attrGet('href'),'https://example.org');
  assert.ok(!tokens.some(token=>token.type==='html_block'));
});

test('Markdown images pass React keys separately from spread props', () => {
  const source = fs.readFileSync(path.join(__dirname, '../node_modules/react-native-markdown-display/src/lib/renderRules.js'), 'utf8');
  const props = source.match(/const imageProps = \{([\s\S]*?)\n    \};/)?.[1];
  assert.ok(props);
  assert.doesNotMatch(props, /\bkey\s*:/);
  assert.match(source, /<FitImage key=\{node.key\} \{\.\.\.imageProps\}/);
});
