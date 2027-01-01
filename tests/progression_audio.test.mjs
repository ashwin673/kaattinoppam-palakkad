import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { STORY_CHAPTERS } from '../src/story.js';
import { INTRO_SHOTS } from '../src/cutscene.js';
import { chooseAutoQualityTier } from '../src/graphics_quality.js';
import { getDefaultSave, loadGameSave, writeGameSave, clearGameSave } from '../src/save.js';

const saveStore = new Map();
globalThis.localStorage = {
  getItem: (key) => saveStore.get(key) ?? null,
  setItem: (key, value) => saveStore.set(key, value),
  removeItem: (key) => saveStore.delete(key)
};

const checks = [];
async function run(name, fn) {
  await fn();
  checks.push(`PASS  ${name}`);
}

await run('Act III save resumes on Chapter 6 with its objective intact', () => {
  clearGameSave();
  const save = getDefaultSave();
  save.chapterIdx = 5;
  save.pos = { x: 165, y: 0.08, z: 32 };
  assert.equal(writeGameSave(save), true);
  const restored = loadGameSave();
  assert.equal(restored.chapterIdx, 5);
  assert.equal(STORY_CHAPTERS[restored.chapterIdx].chapterLabel, 'ACT III • CH 6 / 12');
  assert.deepEqual(STORY_CHAPTERS[restored.chapterIdx].targetPos, { x: 295, z: -24 });
  clearGameSave();
});

await run('All three Act III chapters advance on arrival', () => {
  const actThree = STORY_CHAPTERS.filter((chapter) => chapter.act.startsWith('ACT III'));
  assert.equal(actThree.length, 3);
  for (const chapter of actThree) assert.equal(chapter.triggerType, 'reach', chapter.chapterLabel);
  assert.deepEqual(actThree.map((chapter) => chapter.chapterLabel), [
    'ACT III • CH 6 / 12',
    'ACT III • CH 7 / 12',
    'ACT III • CH 8 / 12'
  ]);
});

await run('Malayalam cutscene WAV duration matches the five-shot timeline', async () => {
  const bytes = await readFile(new URL('../public/audio/cutscene-ml.wav', import.meta.url));
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE');
  const sampleRate = bytes.readUInt32LE(24);
  const byteRate = bytes.readUInt32LE(28);
  const duration = (bytes.length - 44) / byteRate;
  const timeline = INTRO_SHOTS.reduce((total, shot) => total + shot.duration, 0);
  const spokenShots = INTRO_SHOTS.filter((shot) => shot.ml.trim());
  assert.equal(sampleRate, 48000);
  assert.equal(spokenShots.length, 4);
  assert.ok(Math.abs(duration - timeline) < 0.03, `voice ${duration}s != cutscene ${timeline}s`);
});

await run('Auto graphics sheds GPU passes under load and recovers with hysteresis', () => {
  assert.equal(chooseAutoQualityTier(19, 'high'), 'low');
  assert.equal(chooseAutoQualityTier(24, 'low'), 'low');
  assert.equal(chooseAutoQualityTier(28, 'low'), 'med');
  assert.equal(chooseAutoQualityTier(34, 'med'), 'med');
  assert.equal(chooseAutoQualityTier(40, 'med'), 'high');
  assert.equal(chooseAutoQualityTier(29, 'high'), 'med');
});

console.log(checks.join('\n'));
