/*
 * node bundle.js --check
 * node bundle.js meshloom
 * Source directories sit beside this repository. No third-party packages.
 */
'use strict';
const fs = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');

const names = ['inkscreen','meshloom','formpress','typequarry','springplot','hookframe','beatcaps'];
const tools = join(__dirname, 'tools');
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
const license = read(join(tools, 'LICENSE'));
const target = name => join(tools, name + '.html');
const pagePath = join(__dirname, 'index.html');
const charset = '<meta charset="utf-8">';
const sha = body => "'sha256-" + createHash('sha256').update(body).digest('base64') + "'";

function policy(bodies) {
  return [
    "default-src 'none'",
    'script-src ' + bodies.map(sha).join(' '),
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'media-src blob:',
    'font-src blob: data:',
    "connect-src 'none'",
    "base-uri 'none'",
    "form-action 'none'"
  ].join('; ');
}

function check(html) {
  const bodies = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert(bodies.length > 0, 'No scripts found');
  assert.equal((html.match(/<script\b/gi) || []).length, bodies.length, 'Unexpected script tag');
  assert(!html.includes('<link rel="stylesheet"'), 'Unbundled stylesheet');
  assert(html.includes('<!--\n' + license + '-->'), 'Missing MIT notice');
  const meta = '<meta http-equiv="Content-Security-Policy" content="' + policy(bodies) + '">';
  assert(html.includes(meta) && html.indexOf(meta) < html.indexOf('<script>'), 'Rebuild required for script hashes');
}

function build(name) {
  const folder = join(__dirname, '..', name);
  function source(file) {
    assert(/^(?:[a-z][a-z0-9.-]*\.(?:js|css)|index\.html|LICENSE)$/i.test(file), 'Expected a local source file');
    const path = join(folder, file);
    assert(fs.lstatSync(path).isFile(), 'Expected a regular file');
    return read(path);
  }
  assert.equal(source('LICENSE'), license, 'Check the source license');
  const bodies = [];
  let html = source('index.html')
    .replace(/<link rel="stylesheet" href="([^"]+\.css)">/g, (_, file) =>
      '<style>\n' + source(file) + '</style>')
    .replace(/<script(?: defer)? src="([^"]+\.js)"><\/script>/g, (_, file) => {
      bodies.push('\n' + source(file) + '\n');
      return '';
    }).replace(/<\/body>|<\/html>/g, '');
  const header = [
    charset,
    '<meta http-equiv="Content-Security-Policy" content="' + policy(bodies) + '">',
    '<meta name="referrer" content="no-referrer">',
    '<!--\n' + license + '-->\n'
  ].join('\n');
  html = html.replace(charset, () => header) +
    bodies.map(body => '<script>' + body + '</script>').join('\n') + '\n</body>\n</html>\n';
  check(html);
  return html;
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--check') {
  const page = read(pagePath);
  for (const name of names) {
    const file = read(target(name));
    check(file);
    assert(page.includes('href="tools/' + name + '.html" download="' + name + '.html"'), 'Missing download');
    console.log(name, 'OK');
  }
} else {
  assert(args.length && args.every(n => names.includes(n)), 'Pass --check or one or more tool names.');
  let page = read(pagePath);
  const files = args.map(name => [name, build(name)]);
  for (const [name, html] of files) {
    const size = Math.round(Buffer.byteLength(html) / 1024);
    page = page.replace(new RegExp('(download="' + name + '[.]html"[^\\n]*?HTML · )\\d+ KB'),
      (_, label) => label + size + ' KB');
    fs.writeFileSync(target(name), html);
    console.log('Built', name, size, 'KB');
  }
  fs.writeFileSync(pagePath, page);
}
