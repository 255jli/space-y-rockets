/**
 * SpaceY silo scene — loads parts A-D then starts
 */
async function loadText(path) {
  const res = await fetch(new URL(path, import.meta.url).href);
  if (!res.ok) throw new Error('load ' + path);
  return res.text();
}

(async () => {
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
