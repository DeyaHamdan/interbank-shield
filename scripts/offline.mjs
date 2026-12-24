// Inline the production bundle so the same build works over HTTP and from a local file.
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
const output = resolve('dist')
const page = resolve(output, 'index.html')
const icon =
  'data:image/svg+xml;base64,' + (await readFile(resolve(output, 'shield.svg'))).toString('base64')
const brand =
  'data:image/jpeg;base64,' +
  (await readFile(resolve(output, 'interbank-identity.jpeg'))).toString('base64')
let html = await readFile(page, 'utf8')
for (const [tag, path] of html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)) {
  const cssPath = resolve(output, path)
  let css = await readFile(cssPath, 'utf8')
  for (const [url, assetPath] of css.matchAll(/url\(["']?([^)"']+\.woff2)["']?\)/g)) {
    const font = await readFile(resolve(dirname(cssPath), assetPath))
    css = css.replaceAll(url, 'url(data:font/woff2;base64,' + font.toString('base64') + ')')
  }
  html = html.replace(tag, () => '<style>' + css + '</style>')
}
for (const [tag, path] of html.matchAll(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g)) {
  const js = (await readFile(resolve(output, path), 'utf8'))
    .replaceAll('./interbank-identity.jpeg', brand)
    .replace(/<\/script/gi, '<\\/script')
  html = html.replace(tag, () => '<script type="module">' + js + '</script>')
}
html = html.replaceAll('href="./shield.svg"', 'href="' + icon + '"')
const fontLicense = await readFile(resolve(output, 'Inter-LICENSE.txt'), 'utf8')
html = html.replace(
  '</head>',
  () => '<!-- Embedded Inter font license\n' + fontLicense + '\n-->\n</head>',
)
await writeFile(page, html)
// Existing bookmarks open the same operational workspace.
await writeFile(
  resolve(output, 'briefing-ar.html'),
  '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./index.html?lang=ar#command"><title>InterBank Shield</title><a href="./index.html?lang=ar#command">مركز القيادة</a></html>',
)
console.log('Offline workspace ready in dist/index.html')
