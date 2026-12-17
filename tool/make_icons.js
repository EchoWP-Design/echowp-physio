// Erzeugt alle App-Symbole aus branding/symbol/echo-physio-symbol.svg (Headless-Chromium über Playwright).
// Aufruf: node tool/make_icons.js   (lokal, Ergebnis wird eingecheckt)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(R, 'branding/symbol/echo-physio-symbol.svg'), 'utf8');
const noBg = svg.replace(/<circle cx="512" cy="512" r="512" fill="#0A0A0A"\/>/, '');
// Monochrom: Android nutzt nur den Alphakanal. Schwarze Linien (Herzrand, Puls) werden zu Lücken (Luminanzmaske).
const inner = noBg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/#FFD400/g, '#FFFFFF').replace(/#0A0A0A/g, '#000000');
const mono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024"><rect width="1024" height="1024" fill="#000"/>${inner}</mask></defs><rect width="1024" height="1024" fill="#FFFFFF" mask="url(#m)"/></svg>`;
const uri = s => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');

async function render(page, file, size, html) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
  await page.waitForTimeout(50);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, omitBackground: true });
}
const img = (s, size, scale = 1, bg = 'transparent') =>
  `<div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${bg}"><img src="${uri(s)}" style="width:${size * scale}px;height:${size * scale}px"></div>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const S = path.join(R, 'branding/symbol');
  await render(p, `${S}/echo-physio-symbol-1024.png`, 1024, img(svg, 1024));
  await render(p, `${S}/echo-physio-symbol-1024-voll.png`, 1024, img(noBg, 1024, 1, '#0A0A0A'));
  await render(p, `${S}/echo-physio-store-512.png`, 512, img(noBg, 512, 1, '#0A0A0A'));
  // iOS: quadratisch, ohne Transparenz (iOS rundet selbst ab)
  await render(p, path.join(R, 'ios/EchoPhysio/Assets.xcassets/AppIcon.appiconset/icon-1024.png'), 1024, img(noBg, 1024, 1, '#0A0A0A'));
  // Android: Legacy rund (48 dp), adaptiver Vordergrund + Monochrom (108 dp, Inhalt auf 82 % verkleinert, damit er in der Sicherheitszone liegt)
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, f] of Object.entries(dens)) {
    const A = path.join(R, `android/res/mipmap-${d}`);
    await render(p, `${A}/ic_launcher.png`, Math.round(48 * f), img(svg, Math.round(48 * f)));
    await render(p, `${A}/ic_launcher_fg.png`, Math.round(108 * f), img(noBg, Math.round(108 * f), 0.82));
    await render(p, `${A}/ic_launcher_mono.png`, Math.round(108 * f), img(mono, Math.round(108 * f), 0.82));
  }
  // Vorschau zum Prüfen: runde Maske, abgerundetes Quadrat, 48 px
  const fg = uri(noBg);
  await p.setViewportSize({ width: 900, height: 280 });
  await p.setContent(`<html><body style="margin:0;background:#cfd8dc;display:flex;gap:30px;align-items:center;padding:30px;font:14px sans-serif">
    <div style="width:200px;height:200px;border-radius:50%;background:#0A0A0A;overflow:hidden;position:relative"><img src="${fg}" style="position:absolute;left:-50px;top:-50px;width:300px;height:300px"></div>
    <div style="width:200px;height:200px;border-radius:44px;background:#0A0A0A;overflow:hidden;position:relative"><img src="${fg}" style="position:absolute;left:-50px;top:-50px;width:300px;height:300px"></div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px"><img src="${uri(svg)}" style="width:48px;height:48px"><span>48 px</span></div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;background:#fff;padding:10px;border-radius:10px"><img src="${uri(svg)}" style="width:48px;height:48px"><span>auf Weiß</span></div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px;background:#37474f;color:#fff;padding:10px;border-radius:10px"><img src="${uri(mono)}" style="width:72px;height:72px"><span>Monochrom</span></div>
  </body></html>`);
  await p.screenshot({ path: `${S}/launcher-vorschau.png` });
  await b.close();
  console.log('Symbole erzeugt');
})();
