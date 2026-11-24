import { stat } from 'node:fs/promises';
import { firstHelloClips, hasReviewedRecording, numberSigns, signs } from './sign-library.mjs';
import { catalog, examplesFor } from './sign-examples.mjs';

const entries = [...signs, ...numberSigns, firstHelloClips.at(-1), ...catalog];
for (const entry of catalog) {
  for (const sentence of examplesFor(entry)) {
    const recording = entry.sentenceRecordings?.[sentence];
    if (recording) entries.push({ ...recording, id: `${entry.id}: ${sentence}` });
  }
}
for (const entry of entries) {
  if (entry.reviewed !== true) continue;
  if (!hasReviewedRecording(entry)) {
    throw new Error(`Recording "${entry.id}" needs a language and a /media/*.mp4 or /media/*.webm path.`);
  }
  const file = new URL('../public' + entry.video, import.meta.url);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile() || info.size === 0) {
    throw new Error(`Reviewed recording "${entry.id}" is missing or empty: public${entry.video}`);
  }
}
