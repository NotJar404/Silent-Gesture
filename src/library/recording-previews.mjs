import { examplesFor } from './sign-examples.mjs';

let pendingPreviews;

export function loadRecordingPreviews() {
  pendingPreviews ??= fetch('/recording-previews/index.json')
    .then(response => response.ok ? response.json() : null)
    .catch(() => null);
  return pendingPreviews;
}

function previewUrl(filename) {
  if (typeof filename !== 'string' || !/^[a-z0-9_-]+\.mp4$/.test(filename)) return undefined;
  return '/recording-previews/' + filename;
}

function previewUrls(files) {
  return (Array.isArray(files) ? files : [files]).map(previewUrl).filter(Boolean);
}

export function wordRecordingPreviews(previews, entry) {
  return previewUrls(previews?.words?.[entry.id]);
}

export function recordingPreview(previews, entry) {
  return wordRecordingPreviews(previews, entry)[0];
}

export function sentenceRecordingPreviews(previews, entry, sentence) {
  const takes = previews?.sentences?.[sentence];
  if (!takes) return [];
  const { [entry.id]: preferred, ...alternates } = takes;
  return [...new Set([preferred, ...Object.values(alternates)].flatMap(previewUrls))];
}

export function examplesWithPreviews(entry, previews) {
  return [...new Set([...examplesFor(entry), ...(previews?.additionalSentences?.[entry.id] ?? [])])];
}
