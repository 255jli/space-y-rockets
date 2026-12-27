/**
 * SpaceY silo scene bootstrap
 * Modules A–D are eval'd (classic script scope) — no import.meta inside them.
 * FX layer last: SpaceX-style cinematic polish without touching end-card flow.
 */
const __siloScriptUrl = import.meta.url;
const __siloBase = new URL('./', __siloScriptUrl).href;

// Shared by eval'd modules (must not use import.meta)
window.__SPACEY_ASSET_ROOT = new URL('../', __siloScriptUrl).href.replace(/\/$/, '');

async function loadText(path) {
  const res = await fetch(new URL(path, __siloBase).href);
  if (!res.ok) throw new Error('load ' + path + ' ' + res.status);
  return res.text();
}

(async () => {
  try {
    (0, eval)(await loadText('lunar-silo-perf.js'));
  } catch (e) {
    console.warn('[SpaceY Silo] perf helpers skipped', e);
  }
  const parts = [
    'lunar-silo-a.js',
    'lunar-silo-b.js',
    'lunar-silo-c.js',
    'lunar-silo-d.js',
    'lunar-silo-fx.js'
  ];
  let code = '';
  for (const p of parts) {
    code += await loadText(p) + '\n';
  }
  (0, eval)(code);
})().catch(err => {
  console.error('[SpaceY Silo] failed to assemble scene', err);
  window.startRocketAnimation = () => console.error('Silo scene missing', err);
  window.stopRocketAnimation = () => {};
});
