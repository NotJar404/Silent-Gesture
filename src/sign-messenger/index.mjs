import { catalog, examplesFor, meanings, topicLabel } from '../library/sign-examples.mjs';
import { dailyScenes } from '../library/conversation-scenes.mjs';
import { hasReviewedRecording } from '../library/sign-library.mjs';
import { asksForSign, findSiteReply, isSiteDestination, normalizeQuestion } from '../shoko/shoko-site-guide.mjs';
import { shokoStoryReply } from '../shoko/shoko-guide.mjs';
import { conversationWording, learningFollowUp, learningIntent, learningReply } from '../shoko/conversation-language.mjs';
import { conversationDrafts, draftForLine } from './clips.mjs';
import { conversationRecordings, exampleRequest, matchConversationReply, photoCompanionQuestion, recordingLines, recordingScripts, shoyaReplyId } from './recordings.mjs';
import { connectedReply, conversationDeparture, expectedReply, formatClockTimes, messengerTopicLabel, messengerTopics, startCategoryExchange, topicFollowUps, topicForQuestion, topicRequest, topicScope } from './exchanges.mjs';

const entries = new Map(catalog.map(entry => [entry.id, entry]));
const words = new Map(catalog.map(entry => [normalizeQuestion(entry.word), entry]));
const numberNames = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
for (const [number, name] of numberNames.entries()) words.set(name, entries.get('number-' + number));
const signInText = new RegExp('\\b(?:' + [...words.keys()].sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g');
const storageKey = 'sg-sign-messenger-v1';
const historyLimit = 40;
export const openingTurn = { topic: 'People', scene: 'photo', answer: 'I found an old family photo today.', showPhoto: true };

// Match a whole short reply so a word clip never stands in for a longer sentence.
function userTurnSign({ sentId, fromLibrary }, text) {
  if (fromLibrary) return entries.get(sentId);
  const phrase = text.match(/^(?:(?:thats|that is|this is|its|it is|shes|she is|hes|he is|theyre|they are) )?(?:my|your|his|her|our|their|the|a|an|this|that|some) (.+)$/);
  return words.get(text) ?? words.get(phrase?.[1]) ?? words.get(conversationWording(text));
}

const wordLink = entry => '/word?' + new URLSearchParams({ id: entry.id });
const coerceIndex = (index, length) => Number.isInteger(index) && index >= 0 && index < length ? index : 0;
const unknownReply = 'Could you tell me a little more about what you mean?';

function fslClip(recording) {
  return hasReviewedRecording(recording) && /\b(?:fsl|filipino sign language)\b/i.test(recording.language)
    ? recording.video : null;
}

const sentenceClips = new Map();
for (const entry of catalog) {
  for (const [sentence, recording] of Object.entries(entry.sentenceRecordings ?? {})) {
    const clip = fslClip(recording);
    if (clip) sentenceClips.set(normalizeQuestion(sentence), clip);
  }
}
const librarySentences = new Map(catalog.flatMap(entry =>
  examplesFor(entry).map((sentence, index) => [normalizeQuestion(sentence), { word: sentence, entry, index }])));
const wordClips = catalog.filter(fslClip).sort((a, b) => b.word.length - a.word.length);
const approvedShoyaPhrases = Object.entries(recordingScripts.Shoya).flatMap(([id, word]) => {
  const clip = fslClip(conversationRecordings[id]);
  return clip ? [{ word, clip }] : [];
});
const approvedShoyaLabels = new Set(approvedShoyaPhrases.map(({ word }) => normalizeQuestion(word)));
const chatPhrases = [...approvedShoyaPhrases, ...conversationDrafts.filter(draft => {
  const label = normalizeQuestion(draft.label);
  return draft.signer === 'Shoya' && !approvedShoyaLabels.has(label) && !words.has(label) && !librarySentences.has(label);
}).map(draft => ({ word: draft.label }))];
const searchablePhrases = chatPhrases.map(({ word }) => ({ text: word, kind: 'Chat phrase', key: normalizeQuestion(word) }));
const searchableSigns = catalog.map(entry => ({ text: entry.word, kind: 'Sign Library word', key: normalizeQuestion(entry.word), topic: entry.topic }));
const searchableSentences = [...librarySentences].map(([key, { word, entry }]) => ({ text: word, kind: 'Sign Library sentence', key, topic: entry.topic }));

function signsInText(text) {
  return [...new Set((text.match(signInText) ?? []).map(word => words.get(word)))];
}

export function userTurnMedia(turn, previous, recordings = conversationRecordings) {
  const text = normalizeQuestion(turn.question);
  const entry = userTurnSign(turn, text);
  if (turn.fromLibrary && !turn.sentSentence) return { entry };

  const sentenceClip = sentenceClips.get(text);
  if (sentenceClip) return { parts: [{ text: turn.question, clip: sentenceClip }] };
  if (entry && words.get(conversationWording(text)) === entry && !words.has(text)) return { entry };
  if (/^(?:sure|yeah|yep|of course)$/.test(text) && !/\?\s*$/.test(turn.question)) return { entry: entries.get('yes') };
  if (!turn.sentSentence && entry && (words.has(text) && !librarySentences.has(text) || fslClip(entry))) return { entry };
  if (librarySentences.has(text)) return { parts: [{ text: turn.question, pending: true }],
    signs: words.has(text) ? [] : signsInText(text) };

  const parts = matchConversationReply(turn.question, (recording, line) => {
    const normalized = normalizeQuestion(line);
    if (librarySentences.has(normalized)) return sentenceClips.get(normalized);
    const meaning = normalized === 'launch time' && (turn.conversationContext?.activity === 'lunch'
      || questionWording(line, previous) === 'lunch time') ? 'lunch time' : normalized;
    const id = shoyaReplyId(meaning);
    return fslClip(recording) ?? sentenceClips.get(normalized) ?? fslClip(recordings[id])
      ?? draftForLine('Shoya', line) ?? (id && draftForLine('Shoya', recordingLines[id]));
  }, recordings, 'Shoya');
  if (turn.sentSentence) {
    const clip = parts.length === 1 ? parts[0].clip : draftForLine('Shoya', turn.question);
    return { parts: [{ text: turn.question, clip, pending: !clip }],
      signs: clip || words.has(text) ? [] : signsInText(text) };
  }
  const markedParts = parts.map(part => ({ ...part, pending: !part.clip && librarySentences.has(normalizeQuestion(part.text)) }));
  if (markedParts.some(part => part.clip || part.pending)) {
    const plain = markedParts.filter(part => !part.clip).map(part => part.text).join(' ');
    return { parts: markedParts, signs: signsInText(normalizeQuestion(plain)) };
  }
  return entry ? { entry } : { signs: signsInText(text) };
}

export function shokoReplyParts(answer, recordings = conversationRecordings) {
  return matchConversationReply(answer, (recording, line) =>
    fslClip(recording) ?? sentenceClips.get(normalizeQuestion(line)) ?? draftForLine('Shoko', line), recordings, 'Shoko');
}

function exampleReply(question, entry, index) {
  const sentences = examplesFor(entry);
  const destination = { section: wordLink(entry), label: 'Open ' + entry.word };
  if (!sentences.length) return { question, entryId: entry.id, answer: entry.meaning ?? meanings[entry.id]
    ?? entry.word + ' is in ' + topicLabel(entry.topic) + '.', showSign: true, ...destination };
  return { question, entryId: entry.id, answer: index ? '' : 'Let’s try ' + entry.word + ' in a conversation.',
    example: coerceIndex(index, sentences.length), showSign: true, ...destination };
}

function replySignFor(turn) {
  return turn?.replySign ?? (turn?.showSign ? [turn.entryId, turn.example] : []);
}

const oldExampleClarification = /^Do you mean the sign for .+, or the example we were discussing\?$/i;

function currentPrompt(turn) {
  const [id, index] = replySignFor(turn);
  const entry = entries.get(id);
  const example = entry && examplesFor(entry)[index];
  const question = turn?.answer?.match(/(?:^|[.!?]\s+)([^.!?]+\?)$/)?.[1];
  if (oldExampleClarification.test(turn?.answer ?? '') && (!turn.prompt || oldExampleClarification.test(turn.prompt))) {
    // Older saved clarification turns kept the example index without its question.
    const lastEntry = entries.get(turn.entryId);
    return (lastEntry && examplesFor(lastEntry)[turn.example]) ?? '';
  }
  // Sentence clips are appended after the reply. A question there is the learner’s latest cue.
  return (example?.endsWith('?') ? example : turn?.prompt ?? question ?? example) ?? '';
}

function clarifyPractice(prompt, entry) {
  const text = normalizeQuestion(prompt);
  if (prompt.endsWith('?')) {
    const hint = /^(?:where|wheres)\b/.test(text) ? 'A place name or a short description works.'
      : /^(?:when|whens|what time|what day)\b/.test(text) ? 'You can answer with a day or time.'
      : /^(?:who|whos)\b/.test(text) ? 'A name or relationship works.'
      : 'A short answer in your own words is fine.';
    return 'I didn’t catch your answer. ' + prompt + ' ' + hint;
  }
  if (entry) return 'What would you like to practice with ' + entry.word + '? You can ask for the sign or try another example.';
}

function schoolFollowUp(text, previous) {
  const asksName = /^(?:what|which) (?:is |was )?(?:the |that |this )?school\b|^(?:what(?:s| is| was) )?(?:the )?(?:schools? name|name of (?:the|that|this) school)\b/.test(text);
  const asksLocation = /^(?:where(?:s| is| was) (?:the |that |this |your )?school|where (?:does|did) (?:he|she|your (?:brother|sister)) (?:go|study))\b/.test(text);
  const asksAttendance = /^(?:does|did) (?:he|she|your (?:brother|sister)) (?:go|study) (?:there|at (?:that|this) school)\b/.test(text);
  if (!asksName && !asksLocation && !asksAttendance) return;
  if (previous?.details?.sameSchool && /\b(?:he|she|they|my (?:brother|sister)|what school|which school)\b/.test(text)
    && !/\byour (?:brother|sister)\b/.test(text)) {
    return 'You said your ' + previous.details.sibling + ' goes to your school. You haven’t told me its name yet.';
  }
  const entry = entries.get(previous?.entryId);
  const line = entry && examplesFor(entry)[previous.example];
  if (!/\bschool\b/i.test(line ?? '') && previous?.reference !== 'school-example') return;
  if (asksAttendance && /\bmy brother goes to this school\b/i.test(line ?? '')) {
    return 'In the example, yes. “This school” means the school the signer is talking about. The example leaves its name open.';
  }
  const answer = asksLocation ? 'The example doesn’t say where the school is.' : 'The example doesn’t name the school.';
  return /\bthis school\b/i.test(line ?? '') ? answer + ' “This school” means the school the signer is talking about.' : answer;
}

const yesNoQuestion = /^(?:is|are|am|was|were|do|does|did|can|could|would|will|may|have|has)\b.*\?$/i;
const yesReply = /^(?:yes(?: please| i (?:do|am|did|have|can))?|yeah|yep|sure|of course|(?:that )?works for me|that sounds good to me|im good with that)$/;
const noReply = /^(?:no(?: thanks| thank you| i (?:dont|didnt|cant|havent))?|nope|not really|not now)$/;
const acknowledgment = /^(?:ok(?:ay)?(?: sure)?|alright|all right|got it|(?:i )?see|i understand(?: now)?|i get it|sounds good(?: to me)?|yeah sure)$/;
const shortAgreement = text => yesReply.test(text) || noReply.test(text) || acknowledgment.test(text);
const openQuestion = /^(?:where(?:s)?|when(?:s)?|who(?:s)?|what(?:s)?|which|why|how|whose)\b/;
const needsSpecificAnswer = (prompt, choices) => openQuestion.test(normalizeQuestion(prompt).replace(/^(?:hello|hi) /, ''))
  || (choices?.length >= 2 && /\bor\b/i.test(prompt) && !choices.some(choice => yesReply.test(normalizeQuestion(choice))));
const meetingPrompt = 'Where would you like to meet?';
const practicePrompt = recordingLines['shoko-keep-practicing'];
const nextTopicPrompt = recordingLines['shoko-next-topic'];
const practiceInvitation = /^(?:would you like to (?:try another example|keep practicing|talk about something else)|what would you like to talk about next)\?$/i;
const whyFollowUp = /^(?:why(?: is that| did you ask(?: that)?| do you ask(?: that)?)?|how come)$/;
const petPreferencePrompt = /^what do you like about (?:them|it|your \w+|cats|dogs|rabbits)\?$/i;
const petPreferenceChoices = ['They’re playful', 'They’re calm', 'Why do you ask?'];

function promptExplanation(prompt, topic, animal) {
  if (topic === 'Animals' && petPreferencePrompt.test(prompt)) {
    const subject = /about your \w+\?$/i.test(prompt) || /about (?:it|them)\?$/i.test(prompt)
      ? 'your ' + (animal?.word.toLowerCase() ?? 'pet') : 'that animal';
    return 'I wanted to hear what you like about ' + subject + '. You could tell me how they play or what they’re like.';
  }
  if (/^who is that\?|^is that your\b/i.test(prompt)) return 'I was curious who you meant.';
  if (/\b(?:water|drink)\b/i.test(prompt)) return 'I was checking what you’d like to drink.';
  if (/^where would you like to meet\?/i.test(prompt)) return 'We were making a plan, so I wanted to pick a place that works for you.';
  if (/^what do you (?:like doing at school|enjoy learning about)\?/i.test(prompt)) return 'I wanted to hear what interests you at school.';
  if (/^how are you feeling\b/i.test(prompt)) return 'I wanted to know how you’re doing today.';
}

const phrasesByPrompt = [
  [practiceInvitation, ['shoya-give-it-a-try', 'shoya-let-you-know', 'ask-example']],
  [/\b(?:learn in class|enjoy learning|doing at school|what are you learning)\b/i, ['school-reading-answer', 'reply-like-learning']],
  [/\b(?:homework|reading or the writing|which part was hard)\b/i, ['school-help-request', 'shoya-ask-hint', 'ask-slowly']],
  [/^what.*\b(?:bring|eat|have)\b.*\blunch\b/i, ['lunch-answer']],
  [/^how are you(?: feeling)?\b/i, ['feelings-happy-answer', 'feelings-tired-answer', 'reply-about-you']],
  [/what (?:kind of pet|pet would you choose)|different pet\?/i, ['pet-dog-answer', 'pet-rabbit-answer']],
  [/^what (?:do you like about|makes .* your choice).*\?/i, ['pet-friendly', 'reply-like-about']],
  [/\b(?:one of us is late|running late)\b/i, ['time-let-me-know']],
  [/\b(?:what time|morning work|what day)\b/i, ['time-morning-answer', 'shoya-best-day']],
  [/\bwhere would you like to meet\b/i, ['shoya-pick-place']],
  [/\b(?:holiday|visit (?:someone|family)|have a party)\b/i, ['holiday-visit-answer']],
  [/\bwho would the gift be for\b/i, ['holiday-recipient']],
  [/\bmilk\b.*\bnap\b/i, ['care-milk-answer', 'care-nap-reply']],
  [/\b(?:heading home|go home|wait for you)\b/i, ['everyday-home-answer', 'please-wait']],
  [/\b(?:repeat|one sign at a time|make it easier)\b/i, ['ask-slowly', 'shoya-ask-hint']],
  [/\b(?:would you like some|do you want some|may i have)\b/i, ['yes-please', 'no-thanks']],
];

export function replySuggestions(turn, draft = '', limit = 6) {
  const prompt = currentPrompt(turn);
  const topic = turn?.topic ?? openingTurn.topic;
  const scope = topicScope(topic);
  const choosingTopic = turn?.pendingTopic || turn?.chooseTopic || turn?.groupChoice;
  const contextual = turn?.pendingTopic ? ['Yes, let’s switch', 'Keep talking']
    : turn?.choices?.length ? turn.choices
    : !turn ? [recordingLines['photo-next-to-you'], 'Whose photo is it?', 'Where did you find it?']
    : turn.chooseTopic ? messengerTopics.map(messengerTopicLabel)
    : yesNoQuestion.test(prompt) ? ['Yes', 'No']
    : /^who is that\?/i.test(prompt) ? ['My sister', 'A friend', 'Why do you ask?']
    : /^what kind of pet/i.test(prompt) ? ['Cat', 'Dog', 'Rabbit'] : [];
  const ids = choosingTopic ? []
    : phrasesByPrompt.find(([pattern]) => pattern.test(prompt))?.[1] ?? [];
  const label = text => {
    const key = normalizeQuestion(text);
    return { text, key, kind: searchablePhrases.some(phrase => phrase.key === key) ? 'Chat phrase'
      : words.has(key) ? 'Sign Library word' : librarySentences.has(key) ? 'Sign Library sentence' : 'Suggested reply' };
  };
  const direct = contextual.map(label);
  const phrases = ids.map(id => recordingLines[id]).filter(Boolean).map(label);
  const support = [];
  if (!choosingTopic) {
    if (turn?.signIds?.length && turn.question !== 'Show me the signs') support.push(label(recordingLines['ask-signs']));
    support.push(...['reply-tell-more', 'ask-again', 'topic-new'].map(id => label(recordingLines[id])));
  }
  const defaults = practiceInvitation.test(prompt)
    ? [...phrases, ...direct, ...support] : [...direct.slice(0, 2), ...phrases, ...direct.slice(2), ...support];
  const query = normalizeQuestion(draft);
  const matchRank = key => {
    if (key === query) return 4;
    if (key.startsWith(query)) return 3;
    if ((' ' + key).includes(' ' + query)) return 2;
    return 0;
  };
  const contextMatches = new Set(defaults.map(({ key }) => key));
  const relevance = ({ key, topic }) => matchRank(key) * 3 + Number(contextMatches.has(key)) * 2 + Number(scope.includes(topic));
  const matches = query.length >= 2 ? [
    ...defaults, ...(choosingTopic ? [] : [...searchablePhrases, ...searchableSigns, ...searchableSentences]),
  ].filter(({ key }) => matchRank(key)).sort((a, b) => relevance(b) - relevance(a)) : [];
  const seen = new Set();
  const result = [];
  for (const { text, key, kind } of matches.length ? matches : defaults) {
    const phrase = shoyaReplyId(key) ?? key;
    if (seen.has(phrase)) continue;
    seen.add(phrase);
    result.push({ text, kind });
    if (result.length === limit) break;
  }
  return result;
}
const anotherTopic = /^(?:(?:another|new|different) (?:topic|subject)|(?:something|anything) (?:else|different))$/;

function conversationReply(question, text, previous, sentId) {
  const entry = entries.get(previous?.entryId);
  const prompt = currentPrompt(previous);
  const respond = (answer, nextPrompt, topic = entry) => ({
    question, sentId, entryId: topic?.id, answer: nextPrompt ? answer + ' ' + nextPrompt : answer,
    prompt: nextPrompt, example: topic === entry ? previous?.example : undefined,
    section: topic ? wordLink(topic) : undefined,
  });

  if (/^(?:hi|hello|hey)(?: shoko)?$/.test(text)) return respond('Hi! I’m glad you’re here.', 'How are you feeling today?');
  if (/^(?:thanks|thank you)(?: shoko)?$/.test(text) && previous) {
    return respond('You’re welcome!', 'Would you like to keep practicing?', entry ?? entries.get(sentId));
  }
  const relation = text === 'a friend' && /^who is that\?/i.test(prompt) ? 'friend'
    : text.match(/^(?:(?:no|yes) )?(?:(?:thats|that is|this is|its|it is|she is|shes|he is|hes|theyre|they are) )?my (mother|father|sister|brother|friend|child)$/)?.[1];
  if (relation) return respond('Oh, your ' + relation + '!', 'Would you like to practice introducing them?', entries.get(relation));

  const confirms = yesReply.test(text) || /^(?:yes|yeah|yep) \S|^(?:i|we) (?:can|do|did|am|are|have|will)$/.test(text);
  const declines = noReply.test(text) || /^(?:no|nope) \S|^(?:i|we) (?:(?:can|do|did|am|are|have|will) not|cant|dont|didnt|havent|wont|arent)$/.test(text);
  if (yesNoQuestion.test(prompt) && (confirms || declines)) {
    const yes = confirms;
    const requestedSign = entries.get(previous?.discussedAnimal);
    if (requestedSign && /^would you like to practice the sign for\b/i.test(prompt)) {
      if (!yes) return { ...respond('Okay.', nextTopicPrompt), chooseTopic: true };
      return { ...exampleReply(question, requestedSign, 0), sentId };
    }
    if (/\b(?:another example|keep practicing|practice introducing|practice that sign)\b/i.test(prompt)) {
      if (!yes) return { ...respond('Okay.', nextTopicPrompt), chooseTopic: true };
      const index = (previous.example ?? -1) + 1;
      if (entry && index < examplesFor(entry).length) return { ...exampleReply(question, entry, index), sentId };
      const example = nextPracticeEntry(previous, entry);
      if (example) return { ...exampleReply(question, example, 0), sentId };
      return respond('Which sign would you like an example for?');
    }
    if (entry?.topic === 'People' && /^is that your\b/i.test(prompt)) {
      if (yes) return respond('Oh, I see.', 'Would you like to practice introducing them?');
      const nextPrompt = examplesFor(entries.get('who'))[1];
      return { ...respond('Oh, I see.', nextPrompt), answer: 'Oh, I see.', replySign: ['who', 1] };
    }
    if (/^(?:may i have|do you want) (?:some )?water\?/i.test(prompt)) {
      return yes ? respond(/^may i/i.test(prompt) ? 'Thank you!' : 'Of course. Here you go!', 'Would you like to keep practicing?')
        : respond('That’s okay.', 'Would you like to talk about another drink?');
    }
    if (entry?.topic === 'Animals' && /^do you have\b/i.test(prompt)) {
      if (!yes) return respond('I see.', 'Is there an animal you do like?');
      return { ...respond('Oh, you have a ' + entry.word.toLowerCase() + '!', 'What do you like about your ' + entry.word.toLowerCase() + '?'),
        discussedAnimal: entry.id, signIds: [entry.id, 'what'], choices: petPreferenceChoices };
    }
    if (/\bsomething else\?$/i.test(prompt) && yes) {
      return { ...respond('Sure.', nextTopicPrompt), chooseTopic: true };
    }
    if (/\b(?:another drink|something else)\?$/i.test(prompt)) {
      return respond(yes ? 'Sure. What would you like to talk about?' : 'Okay, we can stay here.');
    }
    if (/^is there an animal you do like\?/i.test(prompt)) {
      return respond(yes ? 'Which animal do you like?' : 'Okay, we can try a different sign.');
    }
    return yes
      ? { ...respond('Thanks for telling me. We can try another example.', practicePrompt),
        choices: ['Another example', 'Change topic'] }
      : { ...respond('I understand.', nextTopicPrompt), chooseTopic: true };
  }
  if (prompt && entry && (yesReply.test(text) || noReply.test(text))) {
    return respond(yesReply.test(text) ? 'I see what you mean.' : 'Okay, tell me what you meant.',
      'Would you like to keep practicing?');
  }
  const feeling = text.match(/^(?:im|i am|i feel|feeling) (happy|sad|worried|tired|hungry|sick|scared|confused)(?: today| right now)?$/)?.[1];
  if (feeling) return respond(feeling === 'happy' ? 'I’m glad to hear that!' : 'Thanks for telling me how you feel.',
    'Would you like to practice that sign?', words.get(feeling));
  const animal = words.get(text.match(/^(?:i have|i like|i love) (?:a |an |my )?(.+)$/)?.[1]);
  if (animal?.topic === 'Animals') return respond('Let’s talk about ' + animal.word.toLowerCase() + '.',
    'Would you like to practice that sign?', animal);
  return null;
}

function nextPracticeEntry(previous, excluded) {
  const categories = topicScope(previous?.topic ?? excluded?.topic ?? openingTurn.topic);
  const inTopic = sign => sign && sign !== excluded && categories.includes(sign.topic) && examplesFor(sign).length;
  return previous?.signIds?.map(id => entries.get(id)).find(inTopic) ?? catalog.find(inTopic);
}

function libraryReply(question, previous, selectedId) {
  const text = normalizeQuestion(question);
  const replyWord = yesReply.test(text) ? 'yes' : noReply.test(text) ? 'no' : undefined;
  const selected = entries.get(selectedId) ?? words.get(text) ?? entries.get(replyWord);
  const sentId = selected?.id;
  const conversation = conversationReply(question, text, previous, sentId);
  if (conversation) return conversation;
  if (selected) {
    const size = examplesFor(selected).length;
    const index = previous?.entryId === selected.id && size ? ((previous.example ?? -1) + 1) % size : 0;
    return { ...exampleReply(selected.word, selected, index), sentId: selected.id };
  }
  const entry = entries.get(previous?.entryId);
  const nextWord = words.get(text.match(/^(?:(?:what|how) about|and|(?:lets|can we|i want to) talk about) (?:the sign for )?(.+)$/)?.[1]);
  if (nextWord) return exampleReply(question, nextWord, 0);
  if (entry && exampleRequest.test(text)) {
    const index = /^(?:examples?|sentences?)$|\b(?:another|next|one more)\b/.test(text) ? (previous.example ?? -1) + 1 : 0;
    if (index >= examplesFor(entry).length) {
      return { question, entryId: entry.id, example: previous.example, section: wordLink(entry),
        answer: 'We’ve reached the last example for ' + entry.word + '. You can revisit it or try a related sign.' };
    }
    return exampleReply(question, entry, index);
  }
  if (exampleRequest.test(text)) {
    const sign = nextPracticeEntry(previous);
    if (sign) return exampleReply(question, sign, 0);
    return { question, answer: 'Which sign would you like an example for?' };
  }

  const location = previous?.topic && /\b(?:this|selected|current) (?:category|topic)\b/.test(text)
    ? { pathname: '/library', search: new URLSearchParams({ topic: previous.topic }).toString() } : undefined;
  const [answer, label, section] = findSiteReply(text, location, previous?.section, previous) ?? [];
  if (section?.startsWith('/learn?scene=')) {
    const scene = dailyScenes.find(item => section === '/learn?scene=' + item.id + '#situations');
    const gloss = normalizeQuestion(scene?.turns[0].gloss ?? '').replace(/^help you$/, 'help');
    const sceneEntry = words.get(gloss);
    if (sceneEntry) return exampleReply(question, sceneEntry, 0);
  }
  if (section === '/learn#numbers') {
    const number = words.get(text.match(/(?:\bsign |\bfor )([a-z]+|\d)(?: in (?:asl|fsl|sign language))?$/)?.[1]);
    if (number?.topic === 'Numbers') return exampleReply(question, number, 0);
  }
  if (section && /^\/(?:word|library|sentences)(?:\?|$)/.test(section)) {
    const params = new URLSearchParams(section.split('?')[1]);
    const entryId = params.get('id') ?? undefined;
    const example = params.has('example') ? Number(params.get('example')) - 1 : undefined;
    const missing = /^(?:I don’t have (?:that word|an example|a count)|Would you like me to count)/.test(answer);
    return {
      question, answer, label, section, showSign: Boolean(entryId && (example !== undefined || asksForSign(text))),
      example: missing ? previous?.example : example,
      entryId: missing ? previous?.entryId : entryId,
      ...(missing && previous?.section ? { section: previous.section, label: undefined } : {}),
    };
  }

  return {
    question, entryId: previous?.entryId, example: previous?.example, section: previous?.section,
    answer: unknownReply,
  };
}

const topicPrompts = {
  People: openingTurn.answer,
  School: 'What do you like doing at school?',
  Food: 'Would you like some water?',
  Animals: 'Do you have a pet?',
  Feelings: 'How are you feeling today?',
  Time: 'What are you doing tomorrow?',
};

function startTopic(question, topic, details, badge = topic) {
  const scope = topicScope(topic);
  if (scope.length > 1) {
    const choices = scope.map(messengerTopicLabel);
    const answer = 'What would you like to talk about? We can start with ' + choices.join(', ') + '.';
    return { question, topic: badge, details, answer, choices, groupChoice: true };
  }
  const exchange = !Object.hasOwn(topicPrompts, topic) && startCategoryExchange(topic);
  if (exchange) return { question, topic: badge, details, ...exchange };
  const prompt = topicPrompts[topic];
  if (topic === 'People') return { ...openingTurn, question, topic: badge, details };
  return { question, topic: badge, details, answer: prompt, prompt };
}

const relatedTopics = {
  People: ['School', 'Holidays', 'Animals', 'Feelings'],
  School: ['Food', 'People', 'Feelings', 'Time'],
  Food: ['Time', 'School', 'People', 'Baby & Care'],
  Animals: ['Everyday', 'People', 'Time', 'Numbers'],
  Holidays: ['People', 'Food', 'Time'],
  'Baby & Care': ['Time', 'Food', 'People'],
  Feelings: ['People', 'Needs', 'School'],
  Time: ['Everyday', 'School', 'Holidays'],
  Everyday: ['Time', 'Animals', 'Food'],
  Greetings: ['Feelings', 'People'],
  'Questions & Answers': ['Needs', 'Greetings', 'School'],
  Needs: ['Questions & Answers', 'School'],
  Numbers: ['Time', 'Food', 'Animals'],
};

export function shokoStartsTopic(previous = openingTurn, recentTopics = []) {
  const current = topicScope(previous.topic ?? openingTurn.topic);
  const options = [...new Set([...current.flatMap(topic => relatedTopics[topic] ?? []),
    ...messengerTopics.filter(topic => topicScope(topic).length === 1)])];
  const topic = options.find(topic => !current.includes(topic) && !recentTopics.includes(topic))
    ?? options.find(topic => !current.includes(topic));
  return { ...startTopic('', topic, previous.details), showPhoto: false };
}
const siblingWords = /\bmy (brother|sister|siblings?)\b|\bi have (?:a|an|one|two|three) (brothers?|sisters?|siblings?)\b/;
const people = [
  ['Miyoko Sahara', /\b(?:miyoko|sahara|(?:your|shokos|my) (?:old |school )?friend)\b/, 'A friend I can tell you about is Miyoko Sahara. She made an effort to talk with me when we were classmates.'],
  ['Yuzuru Nishimiya', /\b(?:yuzuru|(?:your|shokos|my) (?:little |younger )?sister)\b/, 'That’s Yuzuru Nishimiya, my younger sister.'],
  ['Yaeko Nishimiya', /\b(?:yaeko|(?:your|shokos|my) (?:mom|mum|mother))\b/, 'My mother is Yaeko Nishimiya.'],
  ['Ito Nishimiya', /\b(?:ito|(?:your|shokos|my) (?:grandmother|grandma))\b/, 'My grandmother is Ito Nishimiya.'],
];
const identityQuestion = /^(?:(?:can|could|would) you (?:please )?(?:tell me|say) )?(?:who(?:s| (?:is|was|are|were))\b|who .+ (?:is|was|are|were)$|what(?:s| (?:is|was))\b.*\bname\b|(?:tell me|what do you know) about\b)/;
const referenceWords = /\b(?:she|he|her|him|they|them|their|it|that person|that friend)\b/;
const storyQuestion = /^(?:(?:and|so|then|but) )?(?:who|whos|what|whats|when|where|why|how|did|does|do|is|was|are|can|could|tell me)\b/;

const photoLocationQuestion = 'Where I found it, or where the photo was taken?';
const photoChoices = ['Who’s in the photo?', 'Where was it taken?'];
const siblingChoices = ['I have a sister', 'I have a brother', 'No siblings'];
const photoScenes = new Set(['photo', 'photo-location', 'photo-people', 'photo-together', 'photo-memory', 'photo-book']);
const learnerSibling = /^(?:(?:yes|yeah|yep) )?(?:(?:i have|ive got|there is|i do) )?(?:a |an |my |one |two )?(?:(?:little|younger|older|big) )?(sister|brother)s?$/;
const photoCompanion = /^(?:(?:who(?:s| is| was)|whom) (?:the (?:person|girl) )?(?:(?:standing|sitting|seated) )?(?:next to|beside|with) you(?: in .+)?|(?:who(?:s| is| was)|who do (?:i|you) see) (?:in|on) (?:it|there|(?:the|this|that|your|our) (?:(?:old|family) )?(?:photo|picture|snapshot|image))|who(?:s| is| was) (?:that|this|it|the girl|the other one|(?:the (?:person|girl) )?(?:on|at) (?:the )?right)(?: in .+)?|(?:is that|is she|is it) (?:your (?:little |younger )?sister|yuzuru)|(?:is that|is she) (?:your|my) sister or (?:mine|yours))$/;

function photoReply(text, previous, details) {
  const scene = previous?.scene;
  if (!photoScenes.has(scene) && !['siblings', 'school-together'].includes(scene)) return;
  const photo = /\b(?:photo|picture|snapshot|image|photograph)\b/.test(text);
  const activePhoto = ['photo', 'photo-location', 'photo-people'].includes(scene);
  const personal = details.sibling ?? details.photoRelative;
  const photoAnswer = (answer, signIds, extra = {}) => ({
    answer, signIds, scene, prompt: previous.prompt, choices: previous.choices ?? photoChoices, ...extra,
  });

  if ((photo || activePhoto) && /\b(?:who took|who snapped|taken by|photographer)\b/.test(text)) {
    return photoAnswer('I don’t remember who took it.', ['who']);
  }
  if ((photo || activePhoto) && /^(?:(?:whos|who is|who was) (?:the (?:girl|person) )?(?:on|at) (?:the )?left\b|is that you\b)/.test(text)) {
    return photoAnswer('Yes, that’s me on the left. My younger sister Yuzuru is on the right.', ['who', 'sister']);
  }
  if ((photo || activePhoto) && /^(?:(?:can|could|may|would) (?:i|you) )?(?:see|open|view|share|send|show)(?:(?: (?:it|me|us|the|your|that|this|a))* (?:family )?(?:photo|picture|snapshot|image|photograph)|(?: me)? (?:it|that|this))(?: again)?$/.test(text)) {
    return photoAnswer('Here you go!', ['family', 'sister'], { showPhoto: true });
  }
  if ((photo || activePhoto) && /^(?:is (?:that|this|it)|are you asking about|is the (?:photo|picture) of).*(?:shoya|me|my family)\b/.test(text) && !/\bsister\b/.test(text)) {
    return photoAnswer('It’s my family photo. I’m on the left and Yuzuru is on the right.', ['family', 'sister'], { showPhoto: true });
  }
  if ((photo || activePhoto) && /\b(?:whose|belongs? to|(?:is|was) it (?:yours|mine)|(?:your|my|shoyas|shokos) (?:family )?(?:photo|picture))\b/.test(text)
      && !/\b(?:where|when|who (?:is|was|took)|who is standing)\b/.test(text)) {
    return photoAnswer('It’s my family photo. I’m on the left and Yuzuru is on the right.', ['family', 'sister'], { showPhoto: true });
  }
  if ((photo || activePhoto) && (/^(?:what|which|whats)(?: (?:is|was|kind of|in|on))* (?:the |that |this |your )?(?:family )?(?:photo|picture|snapshot|image|photograph)(?: (?:do you mean|are you (?:talking|asking) about|was that))?$/.test(text)
    || activePhoto && /^(?:what|whats|what is|what was)(?: (?:it|that|this))?$/.test(text))) {
    return photoAnswer('It’s an old photo of my family. My little sister Yuzuru is beside me.', ['family', 'sister'], { showPhoto: true });
  }
  if (photo && /^(?:what (?:are|were) (?:you|you two|they) doing|how many (?:people|girls)|who (?:are|were) (?:the|those) two)\b/.test(text)) {
    return photoAnswer('It’s just Yuzuru and me. We’re sitting together at home.', ['sister', 'home', 'number-2']);
  }
  if (/^when\b.*\b(?:find|found)\b/.test(text)) return {
    answer: 'I found it today, tucked inside my notebook.', scene, signIds: ['today'],
  };
  if (/^when\b.*\b(?:take|taken)\b/.test(text) || /^how old is (?:it|the (?:photo|picture))$/.test(text)) return {
    answer: 'I don’t remember exactly when it was taken. It’s been in my notebook for a while.',
    scene, signIds: ['when', 'time'],
  };
  const found = /\bwhere\b.*\b(?:find|found)\b/.test(text)
    || (scene === 'photo-location' && /^(?:1|(?:the )?first(?: one)?|(?:where )?(?:you )?(?:found|find)(?: it)?)$/.test(text));
  const taken = /\bwhere\b.*\b(?:taken|take)\b/.test(text)
    || (scene === 'photo-location' && /^(?:2|(?:the )?second(?: one)?|taken)$/.test(text));
  if (found !== taken) return {
    answer: found ? 'I found it tucked inside my notebook.' : 'It looks like it was taken at home.',
    scene: 'photo-people', signIds: [found ? 'where' : 'home', 'who'],
    choices: found ? photoChoices : ['Who’s in the photo?', 'Show me the photo'],
  };
  if (found && taken) return {
    answer: 'I found it tucked inside my notebook. It looks like it was taken at home.',
    scene: 'photo-people', signIds: ['where', 'home', 'who'], choices: ['Who’s in the photo?', 'Show me the photo'],
  };
  if (personal && /\bwhere\b.*\b(?:we|i|my)\b.*\b(?:were|did|read|go|ate|went)\b/.test(text)) return {
    answer: 'You told me about your ' + personal + ', but I haven’t heard where you were. Where was it?',
    scene, signIds: ['where'],
  };
  if (/^(?:where(?: exactly| at)?|where(?:s| (?:was|is)) (?:it|that|the (?:photo|picture))|where did (?:it|that|the (?:photo|picture)) come from)$/.test(text)) return {
    ...(['photo-together', 'photo-memory', 'photo-book'].includes(scene) && !/\b(?:photo|picture)\b/.test(text)
      ? { answer: 'Do you mean where you were together, or where the photo was taken?',
        scene, prompt: previous.prompt, signIds: ['where'] }
      : { answer: photoLocationQuestion, prompt: photoLocationQuestion, scene: 'photo-location', signIds: ['where'],
        choices: ['Where you found it', 'Where the photo was taken'] }),
  };

  if ((photo || activePhoto) && (photoCompanion.test(text) || /^(?:(?:your|little|younger) )?sister$/.test(text)
    || /^(?:whos|who is) (?:the (?:one|girl|person) )?(?:in|wearing) (?:the )?(?:red|hoodie|red hoodie)\b/.test(text))) {
    return photoAnswer('That’s my sister. Her name is Yuzuru. Do you have any siblings?', ['sister', 'who'],
      { scene: 'siblings', person: 'Yuzuru Nishimiya', prompt: 'Do you have any siblings?', choices: siblingChoices });
  }
  const relative = text.match(learnerSibling)?.[1];
  if (relative && (scene === 'siblings' || /\b(?:my|i have|ive got)\b/.test(text))) return {
    answer: 'Oh, your ' + relative + '! What do you two like doing together?',
    prompt: 'What do you two like doing together?', scene: 'photo-together',
    details: { ...details, sibling: relative, photoRelative: relative }, signIds: [relative, 'what'], sentId: relative, person: undefined,
  };
  if (scene === 'siblings' && /^(?:no(?: siblings)?|im an only child|i dont have (?:any )?(?:siblings|brothers or sisters))$/.test(text)) {
    return photoAnswer('I see. Who do you usually spend time with?', ['child', 'who'],
      { prompt: 'Who do you usually spend time with?', choices: ['My friends', 'My family'], person: undefined, showPhoto: false });
  }
  const person = personal;
  if (!person) return;
  if (photo && photoCompanion.test(text)) {
    return photoAnswer('That’s my sister. Her name is Yuzuru.', ['family', 'sister']);
  }
  if (/^what did i (?:say|tell you) about (?:my (?:sister|brother|family)|my siblings)$/.test(text)) {
    return photoAnswer('You told me about your ' + person + '.', [person]);
  }
  const activity = text.match(/^(?:(?:we|i and my \w+) (?:like to |usually |often |sometimes )?)?(?:read(?:ing)?(?: books?)?|eat(?:ing)?(?: lunch)?|go to school|visit family|walk(?:ing)?|play(?:ing)?)(?: together)?$/)?.[0];
  if (scene === 'photo-together' && activity) {
    const school = /\bschool\b/.test(activity);
    const question = school ? 'Do you go to the same school?' : 'When did you last do that together?';
    return { answer: 'That sounds like a nice memory with your ' + person + '. ' + question,
      prompt: question, scene: 'photo-memory',
      details: { ...details, photoActivity: activity.replace(/^we /, '').replace(/ together$/, '') },
      signIds: [person, school ? 'school' : 'when'] };
  }
  if (scene === 'photo-memory' && /^(?:(?:we did|it was|just) )?(?:yesterday|today|this morning|last (?:week|night|weekend)|yes(?: we do)?|no(?: we dont)?)$/.test(text)) {
    const reading = /\bread\b/.test(details.photoActivity ?? '');
    const question = reading ? 'What did you read together?' : 'What do you remember most about it?';
    return { answer: 'I’m glad you told me about your ' + person + '. ' + question,
      prompt: question, scene: reading ? 'photo-book' : 'photo-memory', signIds: [person, 'what'] };
  }
  if (scene === 'photo-book' && /\b(?:book|story|comic|manga|novel)\b/.test(text) && !storyQuestion.test(text)) {
    return { answer: 'That sounds nice. What part of it did you and your ' + person + ' like best?',
      prompt: 'What part did you like best?', scene: 'photo-memory', signIds: ['book', person, 'what'] };
  }
}

function personInContext(text, previous) {
  const explicit = people.find(([, clue]) => clue.test(text.replace(/\bmy\b/g, '')));
  if (explicit) return explicit;
  if (!referenceWords.test(text) && !/^(?:who|where|when|why|how)(?: else| exactly)?$/.test(text)) return undefined;
  const remembered = people.find(([name]) => name === previous?.person);
  if (remembered) return remembered;
  const entry = entries.get(previous?.entryId);
  const example = entry && examplesFor(entry)[previous.example];
  if (!example) return undefined;
  const mentioned = people.filter(([, clue]) => clue.test(normalizeQuestion(example)));
  return mentioned.length === 1 && /\bmy\b/i.test(example) ? mentioned[0] : undefined;
}

function expandLibraryFollowUp(text, previous) {
  const entry = entries.get(previous?.entryId);
  const action = /\b(?:sign|fingerspell|spell|say|use|mean|meaning|recording|video|examples?|sentences?|show|demonstrate)\b/;
  if (entry && action.test(text)) {
    const name = normalizeQuestion(entry.word);
    return text.replace(/\b(?:it|that sign|this sign|that word|this word|the same sign)\b/g, name);
  }
  const category = previous?.section?.match(/^\/(library|sentences)\?/)?.[1];
  if (category && /^(?:(?:can|could|would) (?:i|you) )?(?:see|show(?: me)?|list|name|give me) (?:some |all |a few )?(?:of )?(?:them|those|ones|the (?:words|signs|examples))$/.test(text)) {
    const id = new URLSearchParams(previous.section.split('?')[1]).get('topic');
    if (id) return category === 'sentences' ? 'show examples under ' + id : 'what words are under ' + id;
  }
  return text;
}

function questionWording(question, previous) {
  const wording = normalizeQuestion(question)
    .replace(/^(?:(?:hey |hi )?shoko |(?:and|so|then|but|please|pls|um|uh) )+/, '')
    .replace(/ (?:please|pls)$/, '')
    .replace(/^(?:(?:can|could|would) you (?:please )?)?(?:tell me|explain|say) (?=(?:what|whats|which|who|whos|when|where|how|why)\b)/, '')
    .replace(/^what (it|that|this) (is|was)$/, 'what $2 $1')
    .replace(/^where you (found|find) (.+)$/, 'where did you $1 $2');
  const lunchContext = previous?.conversationContext?.activity === 'lunch'
    || /\b(?:lunch|like doing at school)\b/i.test(previous?.prompt ?? '');
  return wording === 'launch time' && lunchContext ? 'lunch time' : wording;
}

const correctionLead = /^(?:(?:shoko|actually|well|no|sorry)[\s,]+)*(?:i (?:mean|meant)|what i meant (?:is|was)|let me rephrase|to clarify)[\s,:—-]+(?=\S)/i;

const phraseFollowUps = {
  'shoya-which-one': 'Which two things are you choosing between?',
  'shoya-caught-first': 'Which part would you like me to repeat?',
  'shoya-rephrase': 'Sure. What would you like to say next?',
  'shoya-check-understanding': 'What do you think it means?',
  'shoya-what-next': 'Which part of the story would you like to continue?',
  'shoya-happened-before': 'Which moment are you asking about?',
  'shoya-how-feel': 'Which part are you asking how I felt about?',
  'shoya-why-choose': 'Which choice would you like me to explain?',
  'shoya-what-would-do': 'What situation would you like us to try?',
  'shoya-anything-else': 'What would you like to tell me about it?',
  'shoya-how-often': 'Which activity are you asking about?',
  'shoya-how-started': 'Which activity would you like to talk about?',
  'shoya-first-notice': 'Are you asking about what we just saw or a different example?',
  'shoya-first-option': 'Which choices did you have in mind?',
  'shoya-either-option': 'Let’s try one together. Which would you like to start with?',
  'shoya-like-both': 'What do you like about each one?',
  'shoya-other-option': 'Which one would you rather choose?',
  'shoya-never-tried': 'Would you like to try one sign at a time?',
  'shoya-depends': 'What situation are you thinking of?',
  'shoya-changed-mind': 'What would you choose now?',
  'shoya-prefer-together': 'I’d like that. What would you like to do together?',
  'shoya-give-it-a-try': 'Go ahead. I’m here when you’re ready.',
  'shoya-how-long': 'We can set aside a little time to practice. What time works for you?',
  'shoya-decide-later': 'Of course. We can decide when you’re ready.',
  'shoya-before-or-after': 'Before or after what?',
  'shoya-brought-anything': 'Just bring a sign you’d like to practice. Which one should we start with?',
  'shoya-let-you-know': 'Okay. Take your time.',
  'shoya-reminder': 'What does it remind you of?',
  'shoya-go-back': 'Which part would you like me to repeat?',
  'shoya-ask-difference': 'Which two signs or choices would you like to compare?',
  'shoya-related': 'Which two things would you like to connect?',
  'shoya-different-question': 'Of course. What would you like to ask?',
  'shoya-start-easier': 'Sure. Would you like to see one sign at a time?',
  'shoya-ask-more-first': 'Of course. What would you like to ask?',
  'shoya-leave-for-later': 'Of course. What would you like to talk about next?',
  'shoya-same-situation': 'I’m listening. What happened?',
  'shoya-take-turns': 'I’d like that. What would you like to ask me first?',
  'shoya-different-situation': 'Which sign would you like to use in another example?',
  'shoya-last-question': 'Of course. What would you like to ask?',
  'shoya-practice-later': 'Okay. We can come back to it when you’re ready.',
  'shoya-known-part': 'Good. Which part would you like to go over?',
  'shoya-try-without-meaning': 'Go ahead. You can open the meaning whenever you need it.',
  'shoya-resume-here': 'Of course. We can pick up here next time.',
  'understood': 'I’m glad it makes sense. Would you like to keep practicing?',
  'ask-signs': 'Which sign would you like to practice?',
  'pet-compare': 'Which two animals would you like to compare?',
  'pet-dog-answer': 'Dogs can be lovely companions. What do you like about dogs?',
  'pet-rabbit-answer': 'Oh, a rabbit! What do you like about rabbits?',
  'ask-dog-instead': 'A dog would be nice, too. What do you like about dogs?',
  'pet-friendly': 'That sounds nice. Which animal are you describing?',
  'pet-sighting-place': 'What animal did you see there?',
  'pet-sighting-activity': 'Which animal was hopping?',
};

function reusableFollowUp(id, previous, scope) {
  if (id === 'shoya-keep-topic') return 'Of course. We can stay with this topic.';
  if (id === 'shoya-try-first') return 'Of course. Take your time.';
  if (id === 'shoya-thanks-practice') return 'I’m glad we get to practice together.';
  if (id === 'shoya-missed-end') return 'Of course. I can repeat the last message. Would you like to see one sign at a time?';
  if (id === 'shoya-which-part') return previous?.prompt ?? 'What would you like me to explain?';
  if (id === 'shoya-ask-hint') {
    const entry = entries.get(previous?.entryId);
    const meaning = entry?.meaning ?? meanings[entry?.id];
    return meaning ? 'Here’s a hint. ' + meaning : 'Which sign would you like a hint for?';
  }
  if (id === 'shoya-best-day' || id === 'shoya-another-day') {
    return id === 'shoya-another-day' ? 'Of course. What day would work better for you?'
      : 'We can try tomorrow. Would morning work for you, or would later be better?';
  }
  if (id === 'shoya-step-by-step') return 'Of course. Which sign would you like to look at first?';
  if (id === 'shoya-pick-place') return 'Sure. Where would you like to meet?';
  if (id === 'shoya-meet-there') return 'Okay. What time would work for you?';
  if (id === 'time-late') return 'I can wait. Would you let me know if you’re running late?';
  if (id === 'time-same-place') return 'That works for me. What time would work for you?';
  if (id === 'please-wait') return 'Of course. Take your time.';
  if (id === 'care-milk-answer') return 'Let’s get the bottle ready. Could you hold the baby?';
  if (id === 'holiday-visit-answer') return 'A family visit sounds nice. When would you go?';
  if (id === 'time-morning-answer') return 'Morning works. Where would you like to meet?';
  if (id === 'reply-lunchtime') return 'What do you usually eat at lunch?';
  if (id === 'reply-correct') {
    const prompt = currentPrompt(previous);
    return prompt.endsWith('?') ? 'Go ahead. ' + prompt : 'Thanks for clarifying. What did you mean?';
  }
  if (id === 'reply-unsure') return 'Take your time. We can think about it together.';
  if (id === 'reply-like-learning') return 'I like learning new things, too. What are you learning about?';
  if (id === 'reply-tell-more' || id === 'reply-why') {
    if (photoScenes.has(previous?.scene) && !previous?.exchange) {
      return id === 'reply-tell-more' ? 'It’s an old photo of my family. Yuzuru is right beside me.'
        : 'I was curious what you noticed in my family photo.';
    }
    if (previous?.discussedAnimal || previous?.pet) return 'I was wondering what you like about that animal.';
    if (id === 'reply-tell-more') return 'Which part would you like me to tell you more about?';
  }
  if (id !== 'reply-about-you' && id !== 'reply-like-about') return phraseFollowUps[id];
  const topic = previous?.discussedAnimal || previous?.pet ? 'Animals'
    : previous?.conversationContext?.activity === 'lunch' ? 'Food' : scope[0];
  if (id === 'reply-like-about' && topic === 'Animals') {
    const animal = previous?.discussedAnimal ?? previous?.pet;
    return { cat: 'I like how quietly cats move.', dog: 'I like how excited dogs get when it’s time for a walk.',
      rabbit: 'I like watching rabbits move their noses.' }[animal]
      ?? 'What caught your eye about that animal?';
  }
  return {
    Animals: 'I think I’d choose a cat. I like how quietly cats move.',
    People: photoScenes.has(previous?.scene) ? 'I like that the photo has Yuzuru beside me.' : 'I like spending time with my sister.',
    School: 'I’d pick reading. I like taking my time with a book.',
    Food: 'I’d bring rice and water. I like a simple lunch.',
    Time: 'Morning would work for me. Would you rather meet later?',
    Everyday: 'I’d like some quiet time at home. What do you like to do after you get home?',
    Holidays: 'I’d keep it small and visit family. Who would you invite?',
  }[topic] ?? 'Which part would you like to ask me about?';
}

function linkedPractice(text, previous) {
  const match = text.match(/^(?:(?:can|could) we )?(?:practice|use) (.+?) (?:with|and) (.+?)(?: together)?$/);
  if (!match) return;
  const first = /^(?:it|that|this|that sign)$/.test(match[1]) ? entries.get(previous?.entryId) : words.get(match[1]);
  const second = words.get(match[2]);
  if (!first || !second || first === second) return;
  const contains = (line, entry) => (' ' + normalizeQuestion(line) + ' ').includes(' ' + normalizeQuestion(entry.word) + ' ');
  const example = [...examplesFor(first), ...examplesFor(second)].find(line => contains(line, first) && contains(line, second));
  const names = first.word + ' and ' + second.word;
  const answer = example
    ? 'We can practice ' + names + ' in this example. “' + example + '”'
    : 'Let’s practice ' + names + ' one at a time. Which would you like to start with?';
  return { answer, signIds: [first.id, second.id], choices: [first.word, second.word] };
}

const practiceRequests = [
  ['example', /\b(?:example(?: sentence)?|sentence|dialogue) (?:for|with|using) (.+)$/],
  ['example', /\buse (.+?) in (?:a |an |the )?(?:conversation|dialogue|sentence|example)$/],
  ['usage', /\b(?:when|where|(?:what|which) (?:is |are )?(?:a |some )?situations?).*?\buse (.+)$/],
  ['meaning', /\bwhat (?:does|would) (.+?) mean(?: (?:here|in (?:this|that) (?:context|sentence|example)))?$/],
];

function groundedPractice(question, text, previous) {
  const forms = new Set([text, normalizeQuestion(question)]);
  for (const [kind, pattern] of practiceRequests) {
    for (const wording of forms) {
      const target = wording.match(pattern)?.[1]?.replace(/^(?:the )?(?:(?:word|sign) (?:for )?)/, '');
      if (!target) continue;
      const entry = /^(?:it|this|that|(?:this|that) (?:sign|word))$/.test(target)
        ? entries.get(previous?.entryId) : words.get(target);
      if (!entry) continue;
      const meaning = entry.meaning ?? meanings[entry.id];
      if (kind === 'meaning' && meaning) {
        return { question, answer: meaning, entryId: entry.id, section: wordLink(entry),
          example: previous?.entryId === entry.id ? previous.example : undefined, label: 'Open ' + entry.word };
      }
      if (!examplesFor(entry).length) {
        return { question, answer: 'The library lists ' + entry.word + ' under ' + topicLabel(entry.topic) + '.',
          entryId: entry.id, section: wordLink(entry), label: 'Open ' + entry.word };
      }
      const next = previous?.entryId === entry.id && /\b(?:another|one more)\b/.test(text) ? (previous.example ?? -1) + 1 : 0;
      if (next >= examplesFor(entry).length) continue;
      const answer = kind === 'meaning' ? 'The library shows how ' + entry.word + ' is used in this example.'
        : 'Here’s how ' + entry.word + ' can fit into a conversation.';
      return { ...exampleReply(question, entry, next), answer, signIds: [entry.id] };
    }
  }
}

const recallQuestion = /^(?:do you remember|can you remind me|remind me|what did i|what (?:was|were) (?:my|our|the)|what (?:subject|topic|drink|food|time|day|place|animal|pet) did i|when did i|where did i|who did i)\b/;
const recallFields = [
  [/\b(?:drink|drank|beverage)\b/, 'lunchDrink', 'drink'],
  [/\b(?:lunch|meal|food|snack|biscuits?|ate|eat)\b/, 'lunchFood', 'meal'],
  [/\b(?:holiday|christmas|party|birthday)\b/, 'holidayPlan'],
  [/\b(?:animal|pet|rabbit|dog|cat|duck|bird)\b/, 'animalSeen'],
  [/\b(?:meet|meeting|practice)\b/, 'meetingPlace'],
];

function recallStudyCompanion(studyCompanion) {
  const company = studyCompanion === 'on my own' ? 'on your own'
    : studyCompanion.replace(/^with my /, 'with your ');
  return 'You said you usually study ' + company + '.';
}

function recallDetail(text, details, context) {
  if (!recallQuestion.test(text)) return;
  if (details.meetingLatePlan && /\b(?:late|running late)\b/.test(text)) {
    return 'For our practice, you suggested: “' + details.meetingLatePlan + '.”';
  }
  if (/\b(?:study|studying|learn|learning)\b/.test(text) && /\b(?:who|with|alone|classmate|partner|on my own|by myself)\b/.test(text)
      && details.studyCompanion) {
    return recallStudyCompanion(details.studyCompanion);
  }
  let key, field;
  if (/\b(?:lunch|meal)\b/.test(text) && /^(?:who|.*\bwith whom)\b/.test(text)) [key, field] = ['lunchCompanion', 'companion'];
  else if (/\b(?:lunch|meal)\b/.test(text) && /^(?:when|.*\btime)\b/.test(text)) [key, field] = ['lunchTime', 'time'];
  else if (/\b(?:lunch|meal)\b/.test(text) && /^where\b/.test(text)) [key, field] = ['lunchPlace', 'place'];
  else if (/\b(?:meet|meeting|practice)\b/.test(text) && /^(?:when|.*\b(?:time|day))\b/.test(text)) key = 'meetingTime';
  else if (/\b(?:who|recipient)\b/.test(text) && /\bgift\b/.test(text)) key = 'giftRecipient';
  else if (/\bdoing\b/.test(text) && /\b(?:animal|rabbit|dog|cat|duck|bird)s?\b/.test(text)) key = 'animalAction';
  else if (/\b(?:like|liked|enjoy|enjoyed) about\b/.test(text)) {
    const animal = catalog.find(sign => sign.topic === 'Animals' && text.split(' ').some(word =>
      word === normalizeQuestion(sign.word) || word === normalizeQuestion(sign.word) + 's'));
    if (animal) key = 'animalPreference-' + animal.id;
  }
  else if (context?.activity === 'lunch' && /^what did i (?:say i )?(?:bring|brought|have|had)\b/.test(text)) [key, field] = ['lunchFood', 'meal'];
  if (!key) [, key, field] = recallFields.find(([matches]) => matches.test(text)) ?? [];
  const value = details[key] ?? (field && context?.activity === 'lunch' ? context[field] : undefined);
  return value ? 'You mentioned ' + value + '.' : undefined;
}

// Match the detail a question is asking for, even when two scripts phrase it differently.
const followUpQuestions = [
  ['lunchFood', /^(?:what (?:did you (?:bring|eat|have)|will you eat|would you like to bring) for lunch|what do you usually eat with it)$/],
  ['lunchDrink', /^what (?:do you usually like to drink with lunch|would you like to drink with it|do you (?:want|like) to drink)$/],
  ['lunchPlace', /^(?:where do you (?:usually )?(?:eat|have lunch)|do you usually have lunch at home or at school)$/],
  ['lunchCompanion', /^who do you (?:usually )?eat with(?: at school)?$/],
  ['lunchTime', /^(?:when (?:is lunch|do you usually have lunch)|what time do you usually have lunch)$/],
  ['afterLunch', /^what do you usually do after lunch$/],
  ['school', /^where is your school$/],
  ['schoolActivity', /^what do you like doing at school$/],
  ['learningSubject', /^what (?:are you learning about|did you learn|do you (?:like|enjoy) learning(?: about| in class)?)$/],
  ['studyCompanion', /^do you usually do that on your own or with a classmate$/],
  ['learningProject', /^what are you working on$/],
  ['homeworkDifficulty', /^what part of homework do you find hardest$/],
  ['meetingTime', /^what time would work for you$/],
  ['meetingDay', /^what day would work better for you$/],
  ['meetingPreference', /^would morning work for you or would later be better$/],
  ['meetingPlace', /^where would you like to meet$/],
  ['holidayPlan', /^(?:what do you like to do for a holiday|would you rather visit (?:someone|family) or have a party)$/],
  ['giftRecipient', /^who would the gift be for$/],
  ['animalAction', /^what (?:was it doing(?: when you saw it)?|were they doing|did the animal do)$/],
  ['animalTime', /^when did you see (?:it|them)$/],
  ['petKind', /^what kind of pet do you have$/],
  ['petChoice', /^what pet would you choose$/],
  ['petPriority', /^what matters most to you when you choose a pet$/],
  ['animalPreference', /^what (?:do you like about \w+|makes \w+(?: \w+)* your choice)$/],
  ['familyActivity', /^what do you (?:two )?(?:like|enjoy) doing together$/],
  ['familyActivityTime', /^when did you last do that together$/],
  ['practiceName', /^what(?:s| is) your name$/],
  ['feelingToday', /^how are you(?: feeling)? today$/],
  ['feelingNow', /^how are you feeling about it now$/],
  ['helpPreference', /^what would make it easier for you$/],
  ['returnTime', /^(?:will you be (?:coming )?back (?:soon|later)|will you be coming back later)$/],
  ['careChoice', /^(?:should we get some milk ready or let the baby nap|do you think (?:its time for milk or a nap|the baby needs milk or is it time for a nap))$/],
];

const lunchPrompts = [
  ['lunchDrink', 'What do you usually like to drink with lunch?', ['lunch', 'drink'], 'lunch-drinks', ['Water', 'Milk']],
  ['lunchCompanion', 'Who do you eat with?', ['lunch', 'who'], 'lunch-company', ['With my friend', 'By myself']],
  ['lunchTime', 'What time do you usually have lunch?', ['lunch', 'time'], 'lunch-time', ['At noon', 'After class']],
  ['afterLunch', 'What do you usually do after lunch?', ['lunch', 'what'], 'lunch-after', ['I read a book', 'I go back to class']],
];

const promptKey = (prompt, turn) => {
  const text = normalizeQuestion(prompt);
  if (!text || !prompt.endsWith('?') || turn?.exchange === 'shared-lunch-time') return;
  const key = followUpQuestions.find(([, pattern]) => pattern.test(text))?.[0];
  if (key?.startsWith('lunch') && turn?.conversationContext?.place === 'party') return;
  if (['animalTime', 'animalAction', 'animalPreference'].includes(key) && turn?.discussedAnimal) return key + '-' + turn.discussedAnimal;
  return key;
};

const intentionalRepeat = /^(?:repeat\b|(?:can|could|would) you (?:repeat\b|(?:say|sign) (?:that|it) again)|(?:say|sign) (?:that|it) again|please repeat\b)/;
const unsureAnswer = /^(?:idk|i dont know|im not sure(?: yet)?|not sure(?: yet)?|no idea|maybe)$/;

function rememberAnswer(previous, turn) {
  const prompt = currentPrompt(previous);
  const key = promptKey(prompt, previous);
  const text = questionWording(turn.question.trim().replace(correctionLead, ''), previous);
  const questionForShoko = /^(?:dont|didnt|wouldnt|couldnt|arent|havent|werent|wont|cant|shouldnt) you\b/.test(text)
    || /\?$/.test(turn.question.trim()) && /^(?:you|shoko)\b/.test(text);
  if (!key || !text || turn.learning || previous.pendingTopic || turn.pendingTopic || turn.chooseTopic || turn.groupChoice || turn.topic !== previous.topic
      || turn.exchange === 'shared-lunch-time'
      || turn.showSign || turn.replySign || turn.meetingSuggestion || asksForSign(text) || storyQuestion.test(text) || questionForShoko || recallQuestion.test(text)
      || exampleRequest.test(text) || intentionalRepeat.test(text) || unsureAnswer.test(text)
      || (needsSpecificAnswer(prompt, previous.choices) && shortAgreement(text))
      || /^(?:I didn’t catch|Are you (?:asking|still talking)|What do you mean|That’s outside|I’m not sure how)/i.test(turn.answer)) return;
  if (key === 'careChoice' && !/\b(?:milk|nap)\b/.test(text)) return;
  if (key === 'meetingPreference' && !/\b(?:morning|later)\b/.test(text)) return;
  if (key.startsWith('animalPreference') && turn.discussedAnimal && previous.discussedAnimal !== turn.discussedAnimal) return;
  const next = currentPrompt(turn);
  if (next === prompt || !next && !turn.exchange && !turn.details?.[key]) return;
  return { [key]: turn.details?.[key] ?? turn.question.trim().slice(0, 120) };
}

const afterKnownQuestion = {
  school: ['What do you like doing at school?', ['school', 'learn'], 'school-activity', ['Reading', 'Writing']],
  schoolActivity: ['What do you enjoy learning about?', ['school', 'learn'], 'school-subject', ['Reading', 'Writing']],
  learningSubject: ['Do you usually do that on your own or with a classmate?', ['learn', 'student'], 'school-partner', ['On my own', 'With a classmate']],
  studyCompanion: ['Do you help each other with homework?', ['student', 'homework', 'help']],
  meetingPreference: ['Where would you like to meet?', ['where', 'time'], 'time-place'],
  meetingTime: ['Where would you like to meet?', ['where', 'time'], 'time-place'],
  holidayPlan: ['Who would you spend it with?', ['family', 'who']],
  familyActivity: ['When did you last do that together?', ['family', 'when']],
  feelingToday: ['What happened today?', ['today', 'what'], 'feelings-listen'],
  helpPreference: ['Which sign would you like to look at first?', ['which', 'slow', 'help']],
};

function advanceKnownQuestion(turn, previous, details) {
  const prompt = currentPrompt(turn);
  const key = promptKey(prompt, turn);
  const question = questionWording(turn.question, previous);
  if (!key || !details[key] || turn.showSign || turn.replySign || turn.chooseTopic || turn.pendingTopic
      || intentionalRepeat.test(question) || exampleRequest.test(question) || /\b(?:another|a different|a new) (?:day|time|place|meal|pet)\b/.test(question)
      || !turn.answer.endsWith(prompt) || /^(?:I didn’t catch|Are you (?:asking|still talking)|I’m not sure how)/i.test(turn.answer)) return turn;
  const lunch = lunchPrompts.some(([name]) => name === key) || /^lunch(?:Food|Place)$/.test(key);
  const nextLunch = lunch && lunchPrompts.slice(lunchPrompts.findIndex(([name]) => name === key) + 1)
    .find(([name]) => !details[name])?.slice(1);
  const nextQuestion = name => name === 'studyCompanion' && details.studyCompanion === 'on my own'
    ? ['What are you working on?', ['learn', 'what']]
    : afterKnownQuestion[name];
  let next = nextLunch || nextQuestion(key);
  while (next) {
    const nextKey = promptKey(next[0], turn);
    if (!details[nextKey]) break;
    next = nextQuestion(nextKey);
  }
  const answer = turn.answer.slice(0, -prompt.length).trim();
  const known = details[key].replace(/[.!?]+$/, '');
  const reminder = key === 'studyCompanion' ? recallStudyCompanion(known)
    : /^(?:i|im|i’m|they|we|it)\b/i.test(known)
    ? 'Earlier you said, “' + known + '.”' : 'You mentioned ' + known + ' earlier.';
  if (!next) return { ...turn, answer: [answer, reminder, practicePrompt].filter(Boolean).join(' '),
    prompt: practicePrompt, exchange: undefined, choices: ['Another example', 'Change topic'] };
  const [nextPrompt, signIds, exchange, choices] = next;
  const revised = { ...turn, answer: [answer, reminder, nextPrompt].filter(Boolean).join(' '), prompt: nextPrompt, exchange, choices, signIds };
  if (!lunch) return revised;
  const old = turn.conversationContext?.activity === 'lunch' ? turn.conversationContext : { activity: 'lunch' };
  return { ...revised, conversationContext: { ...old, meal: old.meal ?? details.lunchFood, drink: old.drink ?? details.lunchDrink,
    companion: old.companion ?? details.lunchCompanion, time: old.time ?? details.lunchTime, place: old.place ?? details.lunchPlace } };
}

export function messengerReply(question, previous, selectedId) {
  const turn = nextMessengerTurn(question, previous, selectedId);
  const details = { ...previous?.details, ...rememberAnswer(previous, turn), ...turn.details };
  return { ...advanceKnownQuestion(turn, previous, details), details };
}

function nextMessengerTurn(question, previous, selectedId) {
  const wording = questionWording(question, previous);
  const phraseId = !selectedId && (shoyaReplyId(normalizeQuestion(question)) ?? shoyaReplyId(wording));
  const corrected = selectedId || phraseId === 'reply-correct' ? question : formatClockTimes(question.trim().replace(correctionLead, ''));
  const correctedWording = corrected === question ? wording : questionWording(corrected, previous);
  const ordinal = !selectedId && (phraseId === 'shoya-first-option' ? 'first'
    : phraseId === 'shoya-other-option' && previous?.choices?.length === 2 ? 'second'
    : correctedWording.match(/^(?:ill take )?(?:the )?(first|second|third)(?: (?:one|option))?$/)?.[1]);
  const choice = ordinal && previous?.choices?.[['first', 'second', 'third'].indexOf(ordinal)];
  const prompt = currentPrompt(previous);
  const clockProposal = /^(?:what|how) about\s+(?=(?:around\s+|at\s+)?\d{1,2}:\d{2}\s+[ap]m\b)/i;
  const proposingTime = /^(?:when|what time|what day)\b/i.test(prompt) || previous?.exchange === 'time-plans';
  const input = choice || (proposingTime ? corrected.replace(clockProposal, '') : corrected);
  const text = conversationWording(choice || input !== corrected ? questionWording(input, previous) : correctedWording);
  const topic = previous?.topic ?? openingTurn.topic;
  const details = previous?.details ?? {};
  const openTopic = previous?.chooseTopic || practiceInvitation.test(prompt);
  if (!selectedId && (prompt !== meetingPrompt || /\b(?:topic|subject)\b/.test(text))
      && /^(?:(?:can|could|would) you (?:pick|choose|suggest)(?: (?:a|the|another|new))* (?:topic|subject)|(?:(?:you|shoko) (?:can )?)?(?:pick|choose) (?:a |the |our )?(?:topic|subject)|you (?:pick|choose)|(?:your|shokos) choice|whatever you (?:want|like))$/.test(text)) {
    return { ...shokoStartsTopic(previous), question };
  }
  if (previous?.pendingTopic && !selectedId) {
    const next = previous.pendingTopic;
    if (yesReply.test(text) || /^(?:yes )?(?:switch topics?|lets switch|go ahead)$/.test(text)) {
      const switched = startTopic(question, next, details);
      const earlierQuestion = previous.question && questionWording(previous.question);
      if (earlierQuestion && storyQuestion.test(earlierQuestion) && !topicRequest(earlierQuestion, switched, words)) {
        const followUp = connectedReply(earlierQuestion, switched, topicScope(next));
        if (followUp) return { ...switched, ...followUp };
      }
      return switched;
    }
    if (noReply.test(text) || phraseId === 'shoya-keep-topic' || /^(?:keep talking|stay here|keep going|stay on this topic|keep the current topic)$/.test(text)) {
      const { pendingTopic, sentId, sentSentence, fromLibrary, ...context } = previous;
      return { ...context, question, answer: ['Sure, we can keep going.', previous.prompt].filter(Boolean).join(' ') };
    }
  }
  if (previous && /^(?:repeat(?: (?:that|it|the last message))?|say (?:that|it) again|(?:can|could|would) you (?:repeat (?:that|it)|(?:say|sign) (?:that|it) again))$/.test(text)) {
    const { signed, sentId, sentSentence, ...reply } = previous;
    return { ...reply, question };
  }
  const change = !selectedId && (openTopic && anotherTopic.test(text) ? { choose: true } : topicRequest(text, previous, words));
  if (change?.choose || change?.unsupported) {
    const { sentId, sentSentence, fromLibrary, showPhoto, pendingTopic, ...context } = previous ?? openingTurn;
    const choices = messengerTopics.map(messengerTopicLabel);
    const answer = change.unsupported
      ? 'That topic isn’t in our Sign Library. Which would you like to try?'
      : nextTopicPrompt;
    return { ...context, question, topic, details, chooseTopic: true, groupChoice: false, choices, answer, prompt: nextTopicPrompt };
  }
  if (change?.word) return { ...exampleReply(question, change.word, 0), topic: change.topic, details };
  const tentativeDeparture = change?.tentative && conversationDeparture(text, previous, words, change.topic);
  if (change?.topic && !tentativeDeparture) return startTopic(question, change.topic, details, change.fromGroup ? topic : change.topic);
  const scope = topicScope(topic);
  const familyContext = topic === 'People' || (scope.includes('People') && Boolean(previous?.scene));
  const activeExchange = {
    exchange: previous?.exchange, pet: previous?.pet, discussedAnimal: previous?.discussedAnimal,
    chooseTopic: previous?.chooseTopic, groupChoice: previous?.groupChoice, choices: previous?.choices,
    conversationContext: previous?.conversationContext,
  };

  const respond = (answer, prompt, nextDetails = details, scene = previous?.scene) => ({
    question, answer: [answer, prompt].filter(Boolean).join(' '), prompt, topic, details: nextDetails, scene,
    person: previous?.person, entryId: previous?.entryId ?? selectedId ?? words.get(text)?.id,
    example: previous?.example, section: previous?.section,
    sentId: selectedId ?? words.get(text)?.id ?? (yesReply.test(text) ? 'yes' : noReply.test(text) ? 'no' : undefined),
  });
  const keepQuestion = (answer, nextPrompt = prompt, choices = previous?.choices) => ({
    ...respond(answer, nextPrompt), ...activeExchange, choices, signIds: previous?.signIds,
  });
  const asking = normalizeQuestion(prompt).replace(/^(?:hello|hi) /, '');
  if (whyFollowUp.test(text) && !previous?.pendingTopic) {
    const entry = entries.get(previous?.discussedAnimal ?? previous?.entryId);
    const animal = entry?.topic === 'Animals' ? entry : undefined;
    const explanation = promptExplanation(prompt, scope.includes('Animals') ? 'Animals' : topic, animal);
    if (explanation) {
      const next = scope.includes('Animals') && petPreferencePrompt.test(prompt) && /about (?:it|them)\?$/i.test(prompt)
        ? 'What do you like about your ' + (animal?.word.toLowerCase() ?? 'pet') + '?' : prompt;
      const relatedAnimal = animal && petPreferencePrompt.test(next);
      return { ...keepQuestion(explanation, next, relatedAnimal ? petPreferenceChoices.slice(0, 2) : previous?.choices), entryId: previous?.entryId,
        discussedAnimal: relatedAnimal ? animal.id : previous?.discussedAnimal };
    }
  }
  if (!previous?.pendingTopic && !openTopic && prompt.endsWith('?') && needsSpecificAnswer(prompt, previous?.choices) && shortAgreement(text)) {
    const place = /^(?:where|wheres)\b/.test(asking);
    const hint = place ? 'A short place name is fine.' : previous?.choices?.length >= 2 ? 'Which option works for you?' : 'A short answer is fine.';
    return { ...keepQuestion('Okay.', prompt, prompt === meetingPrompt ? ['Library', 'Park'] : previous?.choices),
      answer: 'Okay. ' + prompt + ' ' + hint };
  }
  if (previous?.meetingSuggestion && !previous.pendingTopic) {
    if (yesReply.test(text) || acknowledgment.test(text)) {
      return { ...respond('Let’s use ' + previous.meetingSuggestion + ' for our practice.', 'What should we do if one of us is late?',
        { ...details, meetingPlace: previous.meetingSuggestion }), exchange: 'time-late', signIds: ['where', 'time', 'wait'] };
    }
    if (noReply.test(text) || /^somewhere else$/.test(text)) {
      return { ...keepQuestion('That’s fine.', meetingPrompt, ['Park', 'At school']), exchange: 'time-place' };
    }
  }
  if (!selectedId && !previous?.pendingTopic && prompt === meetingPrompt
      && /^(?:(?:where|wheres that)(?: exactly| then)?|where (?:should|could|can|do|will|would) we (?:meet|go)|where (?:would you (?:like|prefer) to|do you want to) meet|(?:you|shoko) (?:pick|choose)(?: (?:where|the place))?|anywhere|(?:your|shokos) choice|whatever you (?:want|like))$/.test(text)) {
    return { ...keepQuestion('We could meet at the library in our practice chat.', 'Does the library work for you?', ['Yes', 'Somewhere else']),
      exchange: 'time-place', meetingSuggestion: 'the library', signIds: ['where', 'book', 'time'] };
  }
  if (!selectedId && !previous?.pendingTopic && prompt.endsWith('?') && /^(?:what|where|when|who|how|which)$/.test(text)
      && asking.startsWith(text + ' ') && !previous?.showSign && !previous?.replySign) {
    return keepQuestion('I meant,', prompt);
  }
  if (!selectedId && /^(?:id like a (?:short )?break|i (?:need|want) a (?:short )?break)$/.test(text)) {
    return respond('I’ll wait until you’re ready.');
  }
  if (!selectedId && /^(?:can|could|would) you go first$|^you can go first$/.test(text)) {
    return { ...respond('Okay, I’ll go first.'), choices: ['Can I see another example?'], signIds: previous?.signIds };
  }
  if (/^(?:im|i am|really) sorry$/.test(text)) {
    return { ...respond('It’s okay.'), signIds: ['okay'] };
  }
  if (scope.includes('Food') && /^(?:would you like|do you want) (?:some )?water$/.test(text)) {
    return { ...respond('Yes, I would.', 'What did you bring for lunch?'), signIds: ['yes', 'lunch'] };
  }
  if (!selectedId && /^(?:bye|goodbye|see you later|see you next time)$/.test(text)) {
    return { ...respond('Bye!'), signIds: ['goodbye'] };
  }
  const practice = !selectedId && groundedPractice(question, text, previous);
  if (practice) return { ...respond(practice.answer), ...activeExchange, prompt: previous?.prompt, ...practice };
  if (!selectedId && /^(?:what (?:were we|are we) (?:talking|chatting) about|what was our (?:last |current )?topic)$/.test(text)) {
    return { ...respond('We were talking about ' + messengerTopicLabel(topic) + '.', prompt), ...activeExchange,
      signIds: previous?.signIds, pendingTopic: previous?.pendingTopic };
  }
  const recalled = !selectedId && recallDetail(text, details, previous?.conversationContext);
  if (recalled) return { ...respond(recalled, prompt), ...activeExchange, signIds: previous?.signIds };
  if (details.learningSubject && /^(?:what did i (?:say|tell you) i (?:was |am )?(?:learning|studying)(?: about)?|what (?:subject|topic) did i (?:say|mention)|do you remember what i (?:am|was) (?:learning|studying)(?: about)?)$/.test(text)) {
    return { ...respond('You mentioned ' + details.learningSubject + '.', prompt), ...activeExchange, signIds: previous?.signIds };
  }
  const learningContext = previous?.learning ?? (details.learningSubject && previous?.exchange?.startsWith('school-')
    ? { subject: details.learningSubject, coding: /\b(?:programming|coding)\b/i.test(details.learningSubject) } : undefined);
  const learning = !selectedId && !previous?.pendingTopic && !previous?.chooseTopic && !previous?.groupChoice
    && (learningIntent(conversationWording(wording), learningContext) ?? learningFollowUp(text, previous?.learning, prompt));
  const followLearning = () => {
    const [answer, next] = learningReply(learning);
    const rememberSubject = learning.subject && ['interest', 'goal', 'follow-up', 'correction'].includes(learning.act);
    const activeLearning = ['interest', 'goal', 'help', 'difficulty', 'follow-up', 'correction', 'continue', 'unsure'].includes(learning.act);
    const nextDetails = rememberSubject ? { ...details, learningSubject: learning.subject,
      ...(learning.act === 'correction' && learning.subject !== details.learningSubject
        ? { learningProject: null } : {}) }
      : learning.act === 'continue' && /^what would you like to make/i.test(prompt)
        ? { ...details, learningProject: input.trim().replace(/[.!?]+$/, '') } : details;
    return { ...respond(answer, next, nextDetails),
      topic: 'School', scene: undefined, entryId: undefined, example: undefined, section: undefined,
      learning: learning.act === 'clarify' ? learningContext : activeLearning ? { subject: learning.subject, coding: learning.coding } : undefined,
      chooseTopic: learning.act === 'negative' || undefined,
      signIds: learning.act === 'help' || learning.act === 'difficulty' ? ['learn', 'help', 'what'] : ['learn', 'what'] };
  };
  if (learning && !['interest', 'continue'].includes(learning.act)) return followLearning();
  const context = previous && !previous.pendingTopic && prompt !== previous.prompt ? { ...previous, prompt } : previous;
  const connected = connectedReply(text, context, scope, input) ?? linkedPractice(text, previous);
  if (connected) {
    if (previous?.learning && connected.exchange === 'feelings-tired') {
      return { ...respond(connected.answer), ...connected, topic: 'Feelings', scene: undefined };
    }
    const nextTopic = connected.conversationContext?.activity === 'lunch' ? 'Food' : topicForQuestion(text);
    if (openTopic && nextTopic && !scope.includes(nextTopic)) {
      return { ...startTopic(question, nextTopic, details), ...connected, topic: nextTopic };
    }
    return { ...respond(connected.answer), ...connected };
  }
  if (!selectedId && details.school && /^(?:(?:do you remember|what did i (?:say|tell you))(?: .*)?\b(?:my school|school name|where i (?:go to school|study))|(?:what|which|where)\b.*\b(?:school|study)\b.*\b(?:did i say|did i tell you)|(?:what|which|where)\b.*\bdid i say\b.*\b(?:school|study))\b/.test(text)) {
    return { ...respond('You mentioned ' + details.school + ' when we talked about your school.', prompt), ...activeExchange,
      signIds: previous?.signIds };
  }
  const followUpId = phraseId ?? shoyaReplyId(text);
  if (followUpId === 'school-reading-answer') {
    return { ...respond('I like reading, too.', 'Do you usually do that on your own or with a classmate?'),
      exchange: 'school-partner', signIds: ['read', 'school', 'student'], choices: ['On my own', 'With a classmate'] };
  }
  const followUp = !selectedId && !choice && followUpId !== 'ask-signs' && reusableFollowUp(followUpId, previous, scope);
  if (followUp) {
    const nextPrompt = followUp.match(/(?:^|[.!?]\s+)([^.!?]+\?)$/)?.[1] ?? prompt;
    return { ...respond(followUp), ...activeExchange, signIds: previous?.signIds,
      prompt: nextPrompt, choices: nextPrompt === prompt ? previous?.choices : undefined };
  }
  if (learning) return followLearning();
  if (previous && whyFollowUp.test(text) && (prompt || previous.entryId)) {
    return { ...keepQuestion('Which part would you like me to explain?', prompt), entryId: previous.entryId,
      answer: 'Which part would you like me to explain?' };
  }
  if (!asksForSign(text)) {
    const schoolAnswer = schoolFollowUp(text, previous);
    if (schoolAnswer) return { ...respond(schoolAnswer), reference: 'school-example', signIds: ['school'] };
    const previousEntry = entries.get(previous?.entryId);
    const lastExample = previousEntry && examplesFor(previousEntry)[previous.example];
    const oldClarification = oldExampleClarification.test(previous?.answer ?? '');
    if (oldClarification && text === 'the sign' && previousEntry) {
      return { ...respond(fslClip(previousEntry) ? 'Here’s the FSL sign.' : 'The FSL recording for ' + previousEntry.word + ' is still pending.'),
        replySign: [previousEntry.id], label: 'Open ' + previousEntry.word };
    }
    if ((oldClarification || previous?.exampleQuestion) && /^(?:the )?example$/.test(text) && lastExample) {
      return { ...respond('Let’s go back to the example.'), showSign: true };
    }
    if (/^(?:what|where|when|who|how)$/.test(text) && lastExample) {
      const asked = words.get(text);
      return { ...respond('Are you asking about the last example, or would you like to practice the sign for ' + asked.word + '?'),
        prompt: lastExample, choices: ['Explain the example', 'Show the sign for ' + asked.word],
        exampleQuestion: true,
        sentId: asked.id };
    }
    if (text === 'explain the example' && previous?.entryId) {
      const active = entries.get(previous.entryId);
      const example = active && examplesFor(active)[previous.example];
      if (example) return respond('The example was “' + example + '” Which part would you like me to explain?');
    }
  }
  if (previous?.exampleQuestion && text.startsWith('show the sign for ')) {
    const entry = words.get(text.slice('show the sign for '.length));
    if (entry) return { ...respond(fslClip(entry) ? 'Here’s the FSL sign.' : 'The FSL recording for ' + entry.word + ' is still pending.'),
      entryId: entry.id, example: undefined, replySign: [entry.id], section: wordLink(entry), label: 'Open ' + entry.word };
  }
  const refersToPhoto = /\b(?:photo|picture|snapshot|image|photograph)\b/.test(text);
  const photo = familyContext && (!previous?.exchange || refersToPhoto) && !asksForSign(text)
    && (!previous?.showSign || refersToPhoto) && photoReply(text, previous ?? openingTurn, details);
  if (photo) {
    const turn = { ...respond(photo.answer), ...photo };
    return { ...turn, ...(selectedId ? { sentId: selectedId } : {}) };
  }
  if (photoCompanionQuestion.test(text) || /^(?:in )?(?:your|the) family photo$/.test(text)) {
    if (refersToPhoto) {
      return { ...respond('In my family photo, my little sister Yuzuru is beside me.', previous?.prompt),
        ...activeExchange, showPhoto: true };
    }
    return { ...respond('Do you mean who’s beside me in the family photo?'),
      ...activeExchange, prompt: previous?.prompt, choices: ['In your family photo'] };
  }
  if (previous?.signIds?.length && /^(?:(?:can|could|would) you )?(?:show me (?:the |those )?(?:signs?|words)|(?:what|which) signs? (?:did you use|are in (?:that|your) (?:reply|message))|how (?:do|can) i sign (?:that|it|your reply))$/.test(text)) {
    const signs = [...new Set(previous.signIds)].map(id => entries.get(id)).filter(Boolean);
    if (signs.length) {
      const available = signs.filter(fslClip);
      const status = !available.length ? ' The FSL recordings for these signs are still pending.'
        : available.length < signs.length ? ' Some recordings are still pending.' : '';
      return { ...respond('The key signs to practice here are ' + signs.map(sign => sign.word).join(', ') + '.' + status),
        ...activeExchange, prompt: previous.prompt, signIds: previous.signIds };
    }
  }
  if (followUpId === 'ask-signs') return { ...respond(phraseFollowUps[followUpId]), ...activeExchange, prompt: phraseFollowUps[followUpId] };
  const lookingUp = asksForSign(text) || /\b(?:sign library|meaning|examples?|recording|video|vocabulary|how many)\b/.test(text)
    || /^(?:what|whats|does|do)\b.*\bmean\b/.test(text);
  const [replyEntryId, replyExample] = replySignFor(previous);
  const entry = entries.get(replyEntryId ?? previous?.entryId);
  const expected = !lookingUp && !previous?.chooseTopic && !previous?.groupChoice && !previous?.pendingTopic
    && expectedReply({ text, input, prompt, previous, entry, scope, sign: words.get(text) });
  if (expected) return { ...respond(expected.answer, expected.prompt), ...activeExchange, ...expected,
    answer: [expected.answer, expected.prompt].filter(Boolean).join(' '),
    details: { ...details, ...expected.details },
  };
  const nextTopic = openTopic && !selectedId && !lookingUp && topicForQuestion(text);
  if (nextTopic && !scope.includes(nextTopic)) {
    const switched = startTopic(question, nextTopic, details);
    const answer = connectedReply(text, switched, topicScope(nextTopic));
    if (answer) return { ...switched, ...answer };
  }
  const departure = !lookingUp && (tentativeDeparture || conversationDeparture(text, previous, words));
  if (departure) {
    return { ...respond('We were talking about ' + departure.subject + '. We can switch to '
      + messengerTopicLabel(departure.topic) + ' if you’d like.', nextTopicPrompt),
      ...activeExchange, prompt, pendingTopic: departure.topic, signIds: previous.signIds };
  }
  if (!selectedId && !asksForSign(text) && (storyQuestion.test(text) || identityQuestion.test(text))) {
    const person = personInContext(text, previous);
    if (person) {
      const [name, clue, introduction] = person;
      const alreadyNamed = previous?.person === name;
      const nameInReply = name.split(' ')[0].toLowerCase();
      const resolved = text.replace(/\b(?:her|his|their) (?=name|age|school|hobbies|family|job)/g, nameInReply + 's ')
        .replace(/\b(?:she|he|her|him|they|them|that person|that friend)\b/g, nameInReply)
        .replace(clue, nameInReply).replace(/\b(?:for fun|free time)\b/, 'as a hobby');
      const identity = identityQuestion.test(text) && !/\b(?:how|when|where|why)\b/.test(text);
      const answer = identity ? (alreadyNamed ? shokoStoryReply(nameInReply) : introduction)
        : shokoStoryReply(resolved);
      if (answer) return { ...respond(answer), person: name };
    }
    if ((scope.includes('People') && /\b(?:your|you|shokos?)\b/.test(text)) || /^(?:who are you|what(?:s| is) your name)$/.test(text)) {
      const answer = shokoStoryReply(text);
      if (answer) return respond(answer);
    }
  }
  const sibling = text.match(siblingWords);
  if (scope.includes('People') && sibling && !/^(?:what|how|why|is|does|can|where|when|who)\b/.test(text)) {
    const person = sibling[1] ?? sibling[2];
    const school = /\b(?:go(?:es)? to my school|go to the same school|at my school|in my class|we go to school together)\b/.test(text);
    const sameSchool = school || (details.sibling === person && details.sameSchool === true);
    const nextDetails = { ...details, sibling: person, sameSchool };
    if (sameSchool) return respond('', 'Do you two usually go to school together?', nextDetails, 'school-together');
    const sign = words.get(person);
    return { ...respond('Oh, your ' + person + '!', 'What do you like doing together?', nextDetails, 'siblings'),
      entryId: sign?.id, sentId: selectedId ?? sign?.id };
  }
  if (familyContext && previous?.scene === 'school-together') {
    if (/^(?:yes|yeah|usually|we (?:do|go|walk|ride))\b/.test(text)) {
      return respond('That sounds like a nice way to start the day together.', 'What do you two talk about on the way?', details, 'siblings');
    }
    if (/^(?:no|nope|not usually|not really|we dont)\b/.test(text)) {
      return respond('I see. You said your ' + details.sibling + ' goes to your school.', 'When do you usually see each other?', details, 'siblings');
    }
  }
  if (familyContext && previous?.scene === 'siblings' && yesReply.test(text) && !details.sibling) {
    return { ...respond('Oh!', 'Tell me about one of them.'), sentId: 'yes' };
  }
  if (familyContext && previous?.scene === 'siblings' && noReply.test(text) && !details.sibling) {
    return { ...respond('I see.', 'Who do you usually spend time with?'), sentId: 'no' };
  }
  if (/^(?:do you remember|what did i (?:say|tell you))(?: .*\b(?:brother|sister|siblings?|family|school))?$/.test(text) && details.sibling) {
    return respond(details.sameSchool ? 'You told me your ' + details.sibling + ' goes to your school.'
      : 'You told me about your ' + details.sibling + '.');
  }
  if (/^(?:(?:whats|what is) your favou?rite (?:pet|animal)|do you have a (?:favou?rite )?pet)$/.test(text)) {
    return respond('I haven’t shared a favorite pet in this notebook.', 'Do you have a pet you’d like to tell me about?');
  }
  if (/^do you have a pet\?$/i.test(currentPrompt(previous)) && (yesReply.test(text) || noReply.test(text))) {
    const yes = yesReply.test(text);
    return { ...respond(yes ? 'Oh, nice!' : 'I see.', yes ? 'What kind of pet do you have?' : 'Is there an animal you like?'),
      exchange: 'pet-have' };
  }
  if (scope.includes('Food') && /^would you like some water\?$/i.test(currentPrompt(previous)) && (yesReply.test(text) || noReply.test(text))) {
    const yes = yesReply.test(text);
    return { ...respond(yes ? 'Here you go!' : 'That’s okay.', yes ? 'What did you bring for lunch?' : 'Would you like something else?'),
      sentId: yes ? 'yes' : 'no' };
  }
  if (scope.includes('School') && /^(?:(?:i (?:like|enjoy)(?: to)?|my favou?rite thing is) )?(?:read(?:ing)?|writ(?:e|ing)|study(?:ing)?)(?: at school| in class)?$/.test(text)) {
    return { ...respond('That sounds nice.', 'Do you usually do that on your own or with a classmate?'),
      exchange: 'school-partner', signIds: ['school', 'student'], choices: ['On my own', 'With a classmate'] };
  }

  const expanded = selectedId || exampleRequest.test(text) ? text : expandLibraryFollowUp(text, previous);
  const activeSign = entries.get(previous?.entryId);
  if (expanded !== text && activeSign && /\b(?:how (?:do|can|should|would) (?:i|you)|how to|show me|teach me)\b.*\b(?:sign|fingerspell)\b/.test(text)
    && !/\b(?:asl|jsl|fingerspell)\b/.test(text)) {
    return { ...respond(fslClip(activeSign) ? 'Here’s the FSL sign for ' + activeSign.word + '.'
      : 'The FSL recording for ' + activeSign.word + ' is still pending.'), ...activeExchange, prompt: previous.prompt,
    replySign: [activeSign.id], label: 'Open ' + activeSign.word };
  }
  const reply = { ...libraryReply(expanded, previous, selectedId), question };
  const continuing = !reply.entryId || reply.entryId === previous?.entryId;
  const unclear = reply.answer === unknownReply;
  const sentence = unclear && (librarySentences.get(text) ?? librarySentences.get(normalizeQuestion(corrected)));
  if (sentence) {
    const { entry: source } = sentence;
    const [next, signs, exchange] = topicFollowUps[source.topic];
    const condition = /^(?:where|when|who|what|why|how)\b/i.test(sentence.word);
    const answer = condition ? 'Let’s use that question to practice ' + source.word + '.' : 'I see. Let’s keep practicing with ' + source.word + '.';
    return { ...respond(answer, next), entryId: source.id, section: wordLink(source), example: sentence.index,
      exchange, signIds: [source.id, ...signs], topic };
  }
  const subjectSigns = unclear ? signsInText(text).filter(sign => !['Greetings', 'Questions & Answers', 'Needs', 'Time', 'Numbers'].includes(sign.topic)) : [];
  const [subject] = subjectSigns;
  if (subject && storyQuestion.test(text) && !lookingUp && subjectSigns.every(sign => sign.topic === subject.topic)
    && !/\b(?:photo|picture|example|she|he|they|him|her|them)\b/.test(text)) {
    const sign = subject.word;
    return { ...respond('I can help you practice ' + sign + '. Would you like an example or to talk about ' + messengerTopicLabel(subject.topic) + '?'),
      ...activeExchange, prompt: previous?.prompt, signIds: [subject.id],
      choices: ['Show me an example using ' + sign, 'Let’s talk about ' + messengerTopicLabel(subject.topic)] };
  }
  const unrelatedQuestion = unclear && storyQuestion.test(text) && text.split(' ').length >= 4 && !subject
    && !/\b(?:it|that|this|they|he|she|him|her|them|photo|picture|signs?|learn|practice|examples?)\b/.test(text);
  const studyAside = reply.section && !reply.sentId && !reply.prompt && (previous?.exchange || previous?.chooseTopic || previous?.groupChoice);
  return { ...reply, topic, details, scene: previous?.scene ?? (topic === 'People' ? 'photo' : undefined),
    ...(continuing ? { person: previous?.person } : {}),
    ...(studyAside && !reply.chooseTopic && !reply.choices ? { ...activeExchange, prompt: previous.prompt } : {}),
    ...(unclear ? { ...activeExchange, signIds: previous?.signIds,
      entryId: replyEntryId ?? reply.entryId, example: replyEntryId && replyEntryId !== reply.entryId ? replyExample : replyExample ?? reply.example } : {}),
    ...(unclear ? { prompt,
      answer: unrelatedQuestion ? 'That’s outside the topics I have in the Sign Library. We can keep talking about ' + messengerTopicLabel(topic) + ', or you can ask me to pick another topic.'
        : previous?.chooseTopic ? 'Which topic would you like? You can try Daily life, Conversation, or Animals.'
        : previous?.groupChoice ? 'Would you like to start with ' + topicScope(topic).map(messengerTopicLabel).join(', ') + '?'
        : previous?.person ? 'What would you like to know about ' + previous.person.split(' ')[0] + '?'
        : previous?.discussedAnimal && entries.has(previous.discussedAnimal)
          ? 'Are you still talking about the ' + entries.get(previous.discussedAnimal).word.toLowerCase() + '?'
          : previous?.pet ? 'I’m not sure how that connects to pets. ' + (previous.prompt || 'What pet would you choose?')
          : clarifyPractice(prompt, entry) ?? (photoScenes.has(previous?.scene) ? 'Are you asking about the photo, or someone in it?'
            : previous?.choices?.length ? 'Could you say a little more? We were talking about ' + messengerTopicLabel(topic) + '.'
              : 'What do you mean? I want to make sure I follow.') } : {}) };
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function makeButton(label, action, className) {
  const button = element('button', className, label);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function recordingPlayer(label, src, onError) {
  const video = element('video', 'clip');
  video.controls = true;
  video.playsInline = true;
  video.src = src;
  video.setAttribute('aria-label', label);
  video.addEventListener('error', () => {
    video.replaceWith(element('p', 'status', 'Recording unavailable'));
    onError?.();
  }, { once: true });
  return video;
}

function clipButton(label, src, onError) {
  return makeButton(label, event => {
    const video = recordingPlayer(label.replace(/^Play /, ''), src, onError);
    event.currentTarget.replaceWith(video);
    video.play().catch(() => {});
  }, 'clip clip-preview');
}

function addSignedMessage(container, text, clip, label, showClipMeaning = false) {
  const available = clip && !clip.withheld;
  const figure = element('figure', showClipMeaning ? 'signed-message signed-message-part' : 'signed-message');
  const caption = element('figcaption');
  const meaning = showMeaning(caption, text, !available || showClipMeaning);
  const onError = () => { meaning.open = true; };
  const media = available ? (clip.file ? createConversationAnimation(clip, onError) : clipButton(label, clip, onError))
    : element('p', 'status', 'FSL recording pending');
  figure.append(media, caption);
  container.append(figure);
}

function addMessageParts(container, parts, label) {
  let paragraph;
  for (const { text, clip, pending } of parts) {
    if (clip || pending) {
      addSignedMessage(container, text, clip, label, parts.length > 1);
      paragraph = undefined;
    } else if (paragraph) {
      paragraph.append(' ' + text);
    } else {
      paragraph = element('p', 'message-text', text);
      container.append(paragraph);
    }
  }
}

function createConversationAnimation({ file, signer }, onError) {
  const clip = element('div', 'conversation-clip');
  const frame = element('div', 'conversation-frame');
  const image = element('img');
  const source = '/assets/' + file;
  image.width = 360;
  image.height = 270;
  image.alt = signer + ' in a draft animation';
  image.decoding = 'async';
  image.loading = 'lazy';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function start() {
    image.hidden = false;
    image.loading = 'eager';
    image.src = source;
    play.textContent = 'Replay';
    play.setAttribute('aria-label', 'Replay draft animation');
  }
  const play = makeButton('Play', start, 'animation-play');
  play.setAttribute('aria-label', 'Play draft animation');
  if (reducedMotion) image.hidden = true;
  else {
    image.src = source;
    play.textContent = 'Replay';
    play.setAttribute('aria-label', 'Replay draft animation');
  }
  const status = element('span', 'status', 'Illustration only · FSL review pending');
  image.addEventListener('error', () => {
    frame.hidden = true;
    play.hidden = true;
    status.textContent = 'Illustration unavailable';
    onError();
  }, { once: true });
  frame.append(image);
  const controls = element('div', 'animation-controls');
  controls.append(status, play);
  clip.append(frame, controls);
  return clip;
}

function showMeaning(container, text, open = false) {
  const details = element('details', 'meaning');
  details.open = open;
  const summary = element('summary', '', open ? 'Hide meaning' : 'Show meaning');
  details.append(summary, element('p', '', text));
  details.addEventListener('toggle', () => { summary.textContent = details.open ? 'Hide meaning' : 'Show meaning'; });
  container.append(details);
  return details;
}

function legacyAcknowledgment(turn, previous) {
  if (!turn || !previous || turn.topic !== previous.topic || !shortAgreement(questionWording(turn.question, previous))
      || !needsSpecificAnswer(currentPrompt(previous), previous.choices)) return false;
  return turn.showSign && ['yes', 'no'].includes(turn.entryId)
    || turn.prompt === practicePrompt && /^(?:I see what you mean|Okay, tell me what you meant)\./.test(turn.answer);
}

function activeTurn(history) {
  const last = history.at(-1);
  if (!last) return openingTurn;
  let index = history.length - 1;
  // Old chats may have opened a vocabulary example in response to an acknowledgment and a repair.
  if (index > 1 && last.showSign && legacyAcknowledgment(history[index - 1], history[index - 2])) {
    const word = questionWording(last.question.trim().replace(correctionLead, ''), history[index - 1]);
    if (/^(?:what|where|when|who|how)$/.test(word) && last.entryId === word) index--;
  }
  if (legacyAcknowledgment(history[index], history[index - 1])) index--;
  return index === history.length - 1 ? last : { ...history[index], details: last.details };
}

function loadChat() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.history)) {
      const history = saved.history.filter(turn => typeof turn?.question === 'string' && typeof turn.answer === 'string')
        .slice(-historyLimit);
      const details = {};
      for (const [index, turn] of history.entries()) {
        const previous = history[index - 1];
        Object.assign(details, rememberAnswer(previous, turn));
        const context = turn.conversationContext;
        if (context?.activity === 'lunch') {
          const fields = { meal: 'lunchFood', drink: 'lunchDrink', companion: 'lunchCompanion', time: 'lunchTime', place: 'lunchPlace' };
          for (const [field, key] of Object.entries(fields)) {
            if (typeof context[field] === 'string') details[key] = context[field];
          }
        }
        Object.assign(details, turn.details);
        if (legacyAcknowledgment(turn, previous)) {
          const key = promptKey(currentPrompt(previous), previous);
          if (key && shortAgreement(normalizeQuestion(details[key] ?? ''))) delete details[key];
        }
      }
      for (const [key, value] of Object.entries(details)) {
        if (['meetingPlace', 'meetingTime', 'meetingDay', 'lunchPlace', 'lunchTime'].includes(key)
            && typeof value === 'string' && shortAgreement(normalizeQuestion(value))) delete details[key];
      }
      if (history.length) history.at(-1).details = details;
      return { ended: saved.ended === true, history };
    }
  } catch { /* Storage is optional for the file preview. */ }
  return { history: [], ended: false };
}

export function initMessenger(root) {
  const get = id => root.querySelector('#' + id);
  const thread = get('thread');
  const form = get('composer');
  const input = get('question');
  const signReply = get('sign-reply');
  const sendReply = get('send-reply');
  const suggestions = get('suggestions');
  const followUps = get('follow-ups');
  const suggestionStrip = get('reply-suggestions');
  const replyChips = get('reply-chips');
  const library = get('library');
  const photoViewer = get('photo-viewer');
  const photoShortcut = get('open-photo');
  const intro = get('messenger-intro');
  get('open-intro').addEventListener('click', () => intro.showModal());
  const search = get('search');
  const signType = get('sign-type');
  const results = get('results');
  const resultCount = get('result-count');
  const resume = get('resume');
  const settings = root.querySelector('.settings');
  const listeners = new AbortController();
  let { history, ended } = loadChat();
  let timer;
  let sent, latestReply;
  const pickTopic = get('shoko-topic');

  const openPhoto = () => photoViewer.showModal();
  photoShortcut.addEventListener('click', openPhoto);

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({ history, ended })); } catch { /* Keep the in-page chat. */ }
  }

  function appendMessage(text, mine) {
    const row = element('article', mine ? 'row mine' : 'row');
    const message = element('div', 'message');
    const bubble = element('div', 'bubble');
    if (text) bubble.append(element('p', '', text));
    const avatar = element('span', mine ? 'avatar shoya' : 'avatar');
    avatar.setAttribute('aria-hidden', 'true');
    row.append(avatar);
    message.append(element('strong', 'sender', mine ? 'Shoya' : 'Shoko'));
    message.append(bubble);
    row.append(message);
    if (mine) {
      sent?.remove();
      sent = element('span', 'sent', 'Sent');
      row.append(sent);
    }
    thread.append(row);
    return bubble;
  }

  function showReply(turn) {
    const [clipId, example] = replySignFor(turn);
    const entry = entries.get(clipId);
    const sentence = entry && examplesFor(entry)[example];
    const sentenceClip = sentence && (sentenceClips.get(normalizeQuestion(sentence)) ?? draftForLine('Shoko', sentence));
    const parts = shokoReplyParts(turn.answer);
    const hasReplyClip = parts.some(part => part.clip);
    const wordClip = entry && !sentence && turn.replySign?.length === 1 ? fslClip(entry) : null;
    const isExampleLead = sentenceClip && turn.answer === 'Let’s try ' + entry.word + ' in a conversation.';
    const bubble = appendMessage(hasReplyClip || wordClip || isExampleLead ? '' : turn.answer, false);
    if (turn.showPhoto && !turn.chooseTopic) {
      const attachment = element('div', 'photo-attachment');
      const button = makeButton('', openPhoto);
      button.setAttribute('aria-label', 'Open Shoko’s family photo');
      button.setAttribute('aria-haspopup', 'dialog');
      const image = photoViewer.querySelector('img').cloneNode();
      const label = element('span', 'photo-card-label');
      const arrow = element('span', '', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      label.append(element('strong', '', 'My family photo'), arrow);
      button.append(image, label);
      attachment.append(button);
      bubble.append(attachment);
    }
    if (hasReplyClip) addMessageParts(bubble, parts, 'Play FSL reply');
    if (wordClip) addSignedMessage(bubble, entry.word, wordClip, 'Play FSL sign');
    if (sentence && !parts.some(part => normalizeQuestion(part.text) === normalizeQuestion(sentence))) {
      addSignedMessage(bubble, sentence, sentenceClip, 'Play FSL sentence', Boolean(turn.answer && !isExampleLead));
    }
    if (!hasReplyClip && !turn.pendingTopic) {
      const text = ' ' + normalizeQuestion([turn.answer, sentence].filter(Boolean).join(' ')) + ' ';
      const suggested = (turn.signIds ?? []).map(id => entries.get(id));
      const relevant = [...suggested, entry, ...wordClips.filter(item => text.includes(' ' + normalizeQuestion(item.word) + ' '))];
      const matches = [...new Set(relevant)].filter(item => item && !(wordClip && item === entry) && fslClip(item)).slice(0, 4);
      if (matches.length) {
        const help = element('details', 'meaning');
        help.append(element('summary', '', 'Practice key signs'), element('p', 'status', 'These clips cover key signs from the reply.'));
        for (const item of matches) help.append(clipButton('Play FSL · ' + item.word, fslClip(item)));
        bubble.append(help);
      }
    }
    latestReply = bubble;
    if (turn.label && isSiteDestination(turn.section)) {
      const link = element('a', 'destination', turn.label + ' →');
      link.href = turn.section;
      bubble.append(link);
    }
  }

  function scrollToLatest() {
    thread.scrollTop = thread.scrollHeight;
  }

  function showControls() {
    const turn = history.length ? activeTurn(history) : undefined;
    get('context').textContent = ended ? 'Chat ended' : messengerTopicLabel(turn?.topic ?? openingTurn.topic);
    const scene = (turn ?? openingTurn).scene;
    photoShortcut.hidden = ended || Boolean(turn?.chooseTopic)
      || (!photoScenes.has(scene) && !['siblings', 'school-together'].includes(scene));
    form.hidden = ended;
    resume.hidden = !ended;
    get('end-chat').disabled = ended;
    pickTopic.disabled = ended || Boolean(timer);
    signReply.disabled = ended || Boolean(timer);
    sendReply.disabled = ended || Boolean(timer) || !input.value.trim();
    showReplySuggestions(turn);
  }

  function showReplySuggestions(turn) {
    const atEnd = thread.scrollHeight - thread.clientHeight - thread.scrollTop < 24;
    const drafts = ended ? [] : replySuggestions(turn, input.value, turn?.chooseTopic ? messengerTopics.length : 6);
    suggestionStrip.hidden = drafts.length === 0;
    suggestions.hidden = drafts.length <= 2;
    suggestions.open = false;
    suggestionStrip.classList.toggle('has-more', drafts.length > 3);
    suggestionStrip.classList.toggle('has-mobile-more', drafts.length === 3);
    const button = ({ text, kind }) => {
      const chip = makeButton('', () => {
        input.value = text;
        input.focus({ preventScroll: true });
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, 'reply-chip');
      chip.dataset.kind = kind;
      chip.title = kind + ' · ' + text;
      chip.disabled = Boolean(timer);
      const arrow = element('span', 'reply-insert', '↳');
      arrow.setAttribute('aria-hidden', 'true');
      chip.append(element('span', '', text), arrow);
      return chip;
    };
    replyChips.replaceChildren(...drafts.slice(0, 3).map(button));
    followUps.replaceChildren(...drafts.slice(2).map(button));
    if (atEnd) thread.scrollTop = thread.scrollHeight;
  }

  function record(turn) {
    history.push(turn);
    if (history.length > historyLimit) {
      const oldest = history.shift();
      if (oldest.question) thread.children[1]?.remove();
      thread.children[1]?.remove();
    }
    save();
  }

  function send(question, selectedId, isSentence = false, fromLibrary = false, initiatedTurn) {
    if ((!question && !initiatedTurn) || timer || ended) return false;
    const previous = activeTurn(history);
    const turn = initiatedTurn ?? messengerReply(question, previous, selectedId);
    if (isSentence) turn.sentSentence = true;
    if (fromLibrary) turn.fromLibrary = true;
    if (question) showUserTurn(turn, previous);
    const indicator = element('div', 'row');
    const dots = element('div', 'bubble typing');
    dots.setAttribute('aria-label', 'Shoko is replying');
    for (let i = 0; i < 3; i++) dots.append(element('span'));
    indicator.append(dots);
    thread.append(indicator);
    scrollToLatest();
    input.value = '';
    if (form.contains(document.activeElement)) input.focus({ preventScroll: true });
    timer = setTimeout(() => {
      timer = undefined;
      indicator.remove();
      showReply(turn);
      record(turn);
      showControls();
      scrollToLatest();
    }, 380);
    showControls();
    return true;
  }

  function showUserTurn(turn, previous) {
    const { entry, parts, signs } = userTurnMedia(turn, previous);
    const isClipOnly = entry && normalizeQuestion(turn.question) === normalizeQuestion(entry.word);
    const bubble = appendMessage(parts || isClipOnly ? '' : turn.question, true);
    if (parts) {
      addMessageParts(bubble, parts, 'Play FSL message');
    } else if (entry) {
      addSignedMessage(bubble, entry.word, fslClip(entry), 'Play FSL sign');
    }
    if (signs?.length) {
      const help = element('details', 'meaning');
      const list = element('ul', 'message-signs');
      help.append(element('summary', '', 'Signs in your message'), list);
      for (const sign of signs) {
        const item = element('li');
        const clip = fslClip(sign);
        if (clip) item.append(clipButton('Play FSL · ' + sign.word, clip));
        else item.append(element('span', '', sign.word), element('span', 'status', 'FSL recording pending'));
        list.append(item);
      }
      bubble.append(help);
    }
  }

  function renderLibrary() {
    const query = normalizeQuestion(search.value);
    const type = signType.querySelector('input:checked').value;
    const isPhrase = type === 'phrase';
    const isSentence = type !== 'word';
    const resultLabel = isPhrase ? 'chat phrase' : type;
    search.placeholder = { word: 'Search words, e.g. sorry', sentence: 'Search sentences, e.g. school',
      phrase: 'Search chat phrases, e.g. example' }[type];
    const matches = isPhrase
      ? chatPhrases.filter(({ word }) => normalizeQuestion(word).includes(query))
      : isSentence
      ? Array.from(librarySentences).filter(([key]) => key.includes(query)).map(([, sentence]) => sentence)
      : catalog.filter(entry =>
        normalizeQuestion([entry.word, entry.topic, topicLabel(entry.topic), entry.meaning ?? meanings[entry.id] ?? ''].join(' ')).includes(query));
    resultCount.textContent = matches.length + ' ' + resultLabel + (matches.length === 1 ? '' : 's');
    results.replaceChildren();
    results.parentElement.scrollTop = 0;
    if (!matches.length) {
      results.append(element('li', 'picker-empty', 'No matches. Try a different search or choose another category above.'));
    }
    let closePreview;
    for (const [index, entry] of matches.entries()) {
      const row = element('li', 'picker-entry');
      const label = element('div', 'picker-label');
      const src = entry.clip ?? (isSentence ? sentenceClips.get(normalizeQuestion(entry.word)) : fslClip(entry));
      const draft = isSentence && draftForLine('Shoya', entry.word);
      const illustration = draft && !draft.withheld ? draft : null;
      const hasClip = Boolean(src || illustration);
      const metadata = element('div', 'picker-meta');
      metadata.append(element('span', hasClip ? 'picker-availability has-clip' : 'picker-availability',
        src ? 'FSL recording' : illustration ? 'Draft animation' : 'Meaning only'));
      if (!isSentence) metadata.append(element('span', '', topicLabel(entry.topic)));
      label.append(element('p', 'picker-word', entry.word), metadata);

      const actions = element('div', 'picker-actions');
      const button = makeButton('Send', () => {
        library.close();
        send(entry.word, entry.id, isSentence, !isPhrase);
      }, 'primary picker-send');
      button.setAttribute('aria-label', 'Send ' + entry.word);
      row.append(label, actions);
      if (hasClip) {
        const panel = element('div', 'picker-preview');
        panel.id = 'picker-preview-' + index;
        panel.hidden = true;
        const hide = () => {
          panel.hidden = true;
          panel.replaceChildren();
          preview.textContent = 'Preview';
          preview.setAttribute('aria-label', 'Preview ' + entry.word);
          preview.setAttribute('aria-expanded', 'false');
          closePreview = undefined;
        };
        const preview = makeButton('Preview', () => {
          if (!panel.hidden) return hide();
          closePreview?.();
          panel.hidden = false;
          const media = src ? recordingPlayer('FSL recording for ' + entry.word, src)
            : createConversationAnimation(illustration, () => {
              panel.replaceChildren(element('p', 'status', 'Draft animation unavailable'));
            });
          panel.append(media);
          if (src) media.play().catch(() => {});
          preview.textContent = 'Hide preview';
          preview.setAttribute('aria-label', 'Hide preview for ' + entry.word);
          preview.setAttribute('aria-expanded', 'true');
          closePreview = hide;
        }, 'picker-preview-action');
        preview.setAttribute('aria-label', 'Preview ' + entry.word);
        preview.setAttribute('aria-controls', panel.id);
        preview.setAttribute('aria-expanded', 'false');
        actions.append(preview);
        row.append(panel);
      }
      actions.append(button);
      results.append(row);
    }
  }

  function renderHistory() {
    thread.replaceChildren();
    latestReply = null;
    showReply(openingTurn);
    for (const [index, turn] of history.entries()) {
      if (turn.question) showUserTurn(turn, history[index - 1] ?? openingTurn);
      showReply(turn);
    }
    showControls();
    scrollToLatest();
  }

  search.addEventListener('input', renderLibrary);
  signType.addEventListener('change', renderLibrary);
  library.addEventListener('close', () => results.replaceChildren());
  signReply.addEventListener('click', () => {
    if (ended || timer) return;
    suggestions.open = false;
    search.value = '';
    renderLibrary();
    library.showModal();
  });
  input.disabled = false;
  input.addEventListener('input', () => {
    sendReply.disabled = ended || Boolean(timer) || !input.value.trim();
    showReplySuggestions(history.length ? activeTurn(history) : undefined);
  });
  suggestionStrip.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !suggestions.open) return;
    suggestions.open = false;
    suggestions.querySelector('summary').focus();
  });
  document.addEventListener('pointerdown', event => {
    if (!suggestions.contains(event.target)) suggestions.open = false;
  }, { signal: listeners.signal });
  form.addEventListener('submit', event => {
    event.preventDefault();
    send(input.value.trim());
  });
  get('repeat').addEventListener('click', () => {
    settings.open = false;
    const video = latestReply?.querySelector('video');
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      const play = [...(latestReply?.querySelectorAll('.animation-play, button.clip') ?? [])].find(button => button.getClientRects().length);
      if (play) play.click();
      else if (history.length) send('Please repeat');
    }
    scrollToLatest();
  });
  get('end-chat').addEventListener('click', () => {
    if (timer || ended) return;
    settings.open = false;
    const { topic, details } = history.at(-1) ?? openingTurn;
    const turn = { question: 'Goodbye', answer: 'See you next time!', topic, details };
    showUserTurn(turn);
    showReply(turn);
    ended = true;
    record(turn);
    showControls();
    scrollToLatest();
    resume.focus();
  });
  pickTopic.addEventListener('click', () => {
    settings.open = false;
    const recent = history.slice(-5).map(turn => turn.topic);
    if (send('', undefined, false, false, shokoStartsTopic(history.at(-1), recent))) input.focus({ preventScroll: true });
  });
  resume.addEventListener('click', () => {
    ended = false;
    save();
    showControls();
    input.focus();
  });
  get('clear').addEventListener('click', () => {
    settings.open = false;
    if (timer || !history.length || !window.confirm('Clear this conversation?')) return;
    history = [];
    ended = false;
    save();
    renderHistory();
    input.focus();
  });
  get('setup').hidden = true;
  renderHistory();
  return () => {
    clearTimeout(timer);
    listeners.abort();
  };
}
