const pp = require('premierepro');
const fs = require('uxp').storage.localFileSystem;
const base = probeDirectory;
const path = base + '/Helper-Probe.prproj';
async function active() {
  const p = await pp.Project.getActiveProject();
  if (!p || p.path !== path) throw Error('Refusing: active project is not Helper-Probe.prproj');
  return p;
}
async function create() {
  if (pp.Project.isProject(path)) throw Error('Test project already exists; open it instead.');
  const p = await pp.Project.createProject(path);
  if (!p || p.path !== path) throw Error('Unexpected project');
  const root = await p.getRootItem();
  await p.importFiles([base + '/reference.png'], true, root, false);
  const clip = pp.ClipProjectItem.cast((await root.getItems())[0]);
  const seq = await p.createSequenceFromMedia('Helper probe RGB', [clip], root);
  await p.openSequence(seq);
  const item = (await (await seq.getVideoTrack(0)).getTrackItems(pp.Constants.TrackItemType.CLIP, false))[0];
  pp.TrackItemSelection.createEmptySelection(selection => {selection.addItem(item, true); seq.setSelection(selection);});
  const chain = await item.getComponentChain();
  const match = (await pp.VideoFilterFactory.getMatchNames()).find(name => /lumetri/i.test(name));
  if (!match) throw Error('Lumetri not available');
  const effect = await pp.VideoFilterFactory.createComponent(match);
  p.lockedAccess(() => p.executeTransaction(c => c.addAction(chain.createAppendComponentAction(effect)), 'Probe: add native Lumetri'));
  await p.save();
  return 'Created disposable RGB test. Wait until the RGB image is visible before capturing.';
}
async function capture(name) {
  const p = await active(), seq = await p.getActiveSequence();
  const ok = await pp.Exporter.exportSequenceFrame(seq, pp.TickTime.createWithSeconds(0), name + '.png', base, 384, 256);
  if (!ok) throw Error('Capture failed');
  return 'Captured ' + name;
}
const actions = {
  create,
  open: async () => {
    const p = await pp.Project.open(path);
    await p.openSequence((await p.getSequences())[0]);
    return 'Opened disposable test. Verify the RGB image is visible.';
  },
  step: () => request('step', document.getElementById('stage').value,
    Number(document.getElementById('delta').value), document.getElementById('expected').value || undefined),
  reset: () => request('reset', document.getElementById('stage').value),
  baseline: () => capture('baseline'),
  manual: () => capture('manual'),
  automatic: () => capture('automatic'),
  reopened: () => capture('reopened'),
  save: async () => {
    await (await active()).save();
    return 'Saved test';
  },
  reopen: async () => {
    const previous = await active();
    await previous.save();
    if (!await previous.close()) throw Error('Project did not close');
    const p = await pp.Project.open(path);
    if (p.path !== path) throw Error('Unexpected reopened project');
    await p.openSequence((await p.getSequences())[0]);
    return 'Opened test. Verify media readiness before capture.';
  },
};
let busy = false;
for (const [id, action] of Object.entries(actions)) {
  document.getElementById(id).addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try {
      const value = await action();
      document.getElementById('status').textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    } catch (error) {
      document.getElementById('status').textContent = String(error.stack || error);
    } finally {
      busy = false;
    }
  });
}
async function request(op, stage, delta = 0, expectedBefore) {
  if (!['step', 'reset'].includes(op) || !['creative', 'technical'].includes(stage) ||
      !Number.isInteger(delta) || Math.abs(delta) > 500) throw Error('Invalid request');
  const p = await active(), seq = await p.getActiveSequence();
  if (seq.name !== 'Helper probe RGB') throw Error('Unexpected sequence');
  const items = await (await seq.getVideoTrack(0)).getTrackItems(pp.Constants.TrackItemType.CLIP, false);
  if (items.length !== 1) throw Error('Expected one test clip');
  const media = pp.ClipProjectItem.cast(await items[0].getProjectItem());
  if (await media.getMediaFilePath() !== base + '/reference.png') throw Error('Unexpected media');
  pp.TrackItemSelection.createEmptySelection(selection => {
    selection.addItem(items[0], true);
    seq.setSelection(selection);
  });
  const selected = await (await seq.getSelection()).getTrackItems();
  if (selected.length !== 1) throw Error('Unexpected selection');
  const chain = await items[0].getComponentChain();
  if (await chain.getComponentCount() !== 3 ||
      await (await chain.getComponentAtIndex(2)).getMatchName() !== 'AE.ADBE Lumetri') {
    throw Error('Expected exactly one native Lumetri effect');
  }
  const folder = await fs.getEntryWithUrl('file:' + base);
  const snapshot = JSON.parse(await (await folder.getEntry('snapshot.json')).read());
  const age = Date.now() / 1000 - snapshot.timestamp;
  if (snapshot.readOnly !== false || !Number.isFinite(age) || age < 0 || age > 5) {
    throw Error('Mutation probe is not running');
  }
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const lease = await folder.createFile('attestation.json', { overwrite: true });
  const cmd = await folder.createFile('command.json', { overwrite: true });
  await active();
  await lease.write(JSON.stringify({ id, project: p.path, oneTestClipSelected: true }));
  await cmd.write(JSON.stringify({
    id, op, menu: stage === 'creative' ? 'Lumetri.Creative.Look' : 'Lumetri.Basic.InputLUT',
    delta, expires: Date.now() / 1000 + 4,
    ...(expectedBefore === undefined ? {} : { expectedBefore }),
  }));
  for (let n = 0; n < 20; n++) {
    await new Promise(resolve => setTimeout(resolve, 300));
    try {
      const result = JSON.parse(await (await folder.getEntry('result.json')).read());
      if (result.id === id) return result;
    } catch { /* A missing or incomplete report is not a response. */ }
  }
  throw Error('Native request timed out');
}
