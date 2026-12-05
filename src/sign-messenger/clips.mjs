import { normalizeQuestion } from '../shoko/shoko-site-guide.mjs';
import { conversationSigner, recordingLines } from './recordings.mjs';

// These drafts need replacement before they can be shown even as previews.
const withheldDrafts = new Set([
  'pet-sighting-activity',
  'ask-question', 'ask-slowly', 'ask-what', 'repair-ready', 'school-understand',
]);

export const conversationDrafts = Object.entries(recordingLines).map(([id, label]) => {
  const signer = conversationSigner(id);
  return { file: 'messenger-drafts/' + id + '.webp', signer, label,
    key: signer + ':' + normalizeQuestion(label), withheld: withheldDrafts.has(id) };
});

const draftsByLine = new Map(conversationDrafts.map(draft => [draft.key, draft]));

export const draftForLine = (signer, line) => draftsByLine.get(signer + ':' + normalizeQuestion(line));
