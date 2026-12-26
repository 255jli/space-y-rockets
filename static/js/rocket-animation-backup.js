/**
 * SpaceY silo scene — perf helpers + modules A-D
 */
async function loadText(path) {
  const res = await fetch(new URL(path, import.meta.url).href);
  if (!res.ok) throw new Error('load ' + path);
  return res.text();
}

(async () => {
  // Perf first so modules can read window.__spaceYPerf
  try {
    (0, eval)(await loadText('lunar-silo-perf.js'));
  } catch (e) {
    console.warn('[SpaceY Silo] perf helpers skipped', e);
  }
  const parts = ['lunar-silo-a.js', 'lunar-silo-b.js', 'lunar-silo-c.js', 'lunar-silo-d.js'];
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
