import { catalog, examplesFor, meanings, examplePreviewLimit, sentenceCompletion, topicLabel } from './sign-examples.mjs';
import { firstHelloClips, hasReviewedRecording, numberSigns } from './sign-library.mjs';

export function normalizeQuestion(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const topics = [
  ['Greetings', /\b(greetings?|introductions?)\b/],
  ['People', /\b(people|family(?: and friends)?|relatives)\b/],
  ['Feelings', /\b(feelings?|emotions?|moods?)\b/],
  ['Food', /\b(food(?: and drink)?|meals?|drinks?)\b/],
  ['School', /\b(school|classroom)\b/],
  ['Needs', /\b(asking for help|emergency|needs)\b/],
  ['Time', /\b(time|dates)\b/],
  ['Everyday', /\b(everyday|daily life)\b/],
  ['Numbers', /\b(numbers?|counting)\b/],
  ['Animals', /\b(animals?|pets?)\b/],
  ['Holidays', /\b(holidays?|celebrations?)\b/],
  ['Baby & Care', /\b(baby care|baby and care|childcare)\b/],
];

const byWord = new Map(catalog.map(entry => [normalizeQuestion(entry.word), entry]));
const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
numberSigns.forEach(entry => byWord.set(numberWords[Number(entry.word)], entry));
for (const [alias, word] of Object.entries({ hi: 'hello', thanks: 'thank you', restroom: 'bathroom', toilet: 'bathroom',
  'my name': 'my name is', 'new years': 'new year', cats: 'cat', dogs: 'dog', birds: 'bird', babies: 'baby', diapers: 'diaper' })) {
  byWord.set(alias, byWord.get(word));
}

function wordTarget(entry, example) {
  const params = new URLSearchParams({ id: entry.id });
  if (example !== undefined) {
    params.set('example', example + 1);
    params.set('from', 'sentences');
  }
  return `/word?${params}`;
}

const examples = new Map();
const examplePaths = [];
for (const entry of catalog) {
  examplesFor(entry).forEach((sentence, index) => {
    const key = normalizeQuestion(sentence);
    if (!examples.has(key)) examples.set(key, { entry, sentence, index });
    examplePaths.push(wordTarget(entry, index));
  });
}

const round = '/practice#round';
const sheet = '/practice#handout';
const catalogTopics = [...new Set(catalog.map(entry => entry.topic))];
const readyClips = firstHelloClips.filter(hasReviewedRecording);
const quizReady = [firstHelloClips[0], firstHelloClips[2]].every(hasReviewedRecording);
const siteReplies = {
  overview: ['Start with First Hello, look up vocabulary in the Sign Library, browse example sentences, or try flashcards and quizzes in the Practice Notebook.', 'Explore Learn', '/learn'],
  practice: ['In the Practice Notebook, choose Fingerspelling, Sign Library words, or Conversation sentences. Each has its own activities.', 'Open Practice Notebook', '/practice'],
  letters: ['In Practice challenge, choose Fingerspelling. Pick Flashcards, Multiple choice, or Type the letter, then set the round length to 3, 5, or 10 letters.', 'Practice fingerspelling', round],
  retry: ['After a multiple choice or typing round, choose Retry missed letters to try the ones you missed again.', 'Open Practice challenge', round],
  words: ['In Practice challenge, select Sign Library words, then Match the meaning. Choose Start practice to begin.', 'Practice vocabulary', round],
  sentencePractice: ['In Practice challenge, select Conversation sentences, then Complete the sentence. Pick the word that fills the blank.', 'Practice sentences', round],
  videoPractice: ['Choose Sign Library words or Conversation sentences, then Watch and identify or Read and match. Each needs two reviewed clips in that collection. The text activities work while recordings are pending.', 'See practice activities', round],
  worksheet: ['In the Practice Notebook, open the Practice sheet. Choose Try another set for new prompts or Print or save as PDF to keep a copy.', 'Open the practice sheet', sheet],
  sentences: ['Search or filter the Sentences page for everyday English examples. Open one to see its ASL fingerspelling or a reviewed signed recording when available.', 'Browse Sentences', '/sentences'],
  library: ['Search the Sign Library by word or meaning, or choose a topic. Open an entry to see examples, fingerspelling, and any reviewed recording.', 'Open the Sign Library', '/library'],
  topics: [`The Sign Library has ${catalogTopics.length} categories: ${catalogTopics.map(topicLabel).join(', ')}.`, 'See all topics', '/library'],
  viewer: ['Open a word or example in the Sign Library or Sentences. Choose Word sign or Sentence sign for any reviewed recording, or ASL fingerspelling to go through the letters one by one.', 'Browse the Sign Library', '/library'],
  alphabet: ['Choose any letter from A to Z in the Alphabet reference to see its ASL handshape. J and Z include arrows to show movement.', 'Open the ASL alphabet', '/learn#alphabet'],
  numbers: ['The ASL numbers reference covers 0 through 9. Choose a number to view its handshape and movement notes.', 'Open ASL Numbers 0–9', '/learn#numbers'],
  progress: ['First Hello saves your current step in this browser. Use Continue First Hello on the home page or open the lesson again to pick up where you left off.', 'Resume First Hello', '/learn#first-hello'],
  lesson: ['First Hello covers Hello, My name is, Thank you, and a short exchange, followed by a recognition quiz. Use Back and Next to move through the lesson.', 'Open First Hello', '/learn#first-hello'],
  quiz: [quizReady ? 'First Hello’s recognition quiz lets you watch two clips and pick what each sign means.' : 'First Hello’s recognition quiz needs reviewed Hello and Thank you clips. You can try the text activities in the Practice Notebook while those clips are pending.', quizReady ? 'Open the recognition quiz' : 'Open Practice challenge', quizReady ? '/learn#hello-quiz' : round],
  recordings: [readyClips.length ? `First Hello has reviewed recordings for ${readyClips.map(entry => entry.word).join(', ')}. The lesson labels any clips that are still pending.` : 'The First Hello recordings are still pending. The Sign Library has example sentences and ASL fingerspelling, and the Practice Notebook has text activities.', 'Check First Hello recordings', '/learn#first-hello'],
  language: ['The alphabet, fingerspelling, and numbers references teach American Sign Language (ASL). Reviewed recordings show their own language label.', 'Open the ASL alphabet', '/learn#alphabet'],
  courtyard: ['On the home page, choose Shoko, Shoya, or Yuzuru under Before you start signing. They share tips on getting someone’s attention, keeping your face visible, and asking how they prefer to communicate.', 'See the character tips', '/#sg-courtyard-heading'],
  communication: ['Get the other person’s attention, face them in good light, and ask how they prefer to communicate. The Learn page has a short question to check what you’d do.', 'Try communication practice', '/learn#mini-lesson'],
  saved: ['On Learn, tap Save on a vocabulary card. Open Saved words to find it again or remove it. Your list stays in the same browser.', 'Open Saved words', '/learn#review'],
  curriculum: ['The lesson outline on the home page shows the learning path, with links to activities you can open now.', 'Open the lesson outline', '/#curriculum'],
  topicPractice: ['On Learn, choose a vocabulary topic to see its practice controls. A video round needs reviewed recordings for that topic. For text practice, use Practice challenge in the Practice Notebook.', 'Open vocabulary on Learn', '/learn#signs'],
};

const featureRules = [
  ['worksheet', /^(?:print|pdf)$|\b(worksheets?|handouts?|practice sheets?|print (?:this|it|the page)|save as pdf|paper exercises?|try another set)\b/],
  ['retry', /\b(retry|try again|go over|redo|review|practi[cs]e)\b/, /\b(missed letters|wrong letters|letters i (?:missed|got wrong))\b/],
  ['videoPractice', /\b(watch and identify|read and match|video (?:matching|rounds?)|match (?:a |the )?(?:video|clip)\b)/],
  ['quiz', /\b(recognition quiz|quiz in first hello|first hello quiz)\b/],
  ['letters', /\b(flash ?cards?|type the letter|multiple choice|letter quiz|letter (?:round|game)|test my (?:letters|alphabet))\b/],
  ['letters', /\b(practi[cs]e|test|quiz|memorize)\b/, /\b(fingerspelling|letters|alphabet)\b/],
  ['sentencePractice', /\b(complete the sentence|fill in the (?:blank|missing word)|sentence (?:quiz|challenge|game))\b/],
  ['words', /\b(match the meaning|meaning match|word (?:quiz|challenge|game)|vocabulary (?:quiz|challenge|game))\b/],
  ['sentencePractice', /\b(practi[cs]e|test|quiz)\b/, /\b(sentences|phrases)\b/],
  ['words', /\b(practi[cs]e|test|quiz)\b/, /\b(vocabulary|library words|signs i know)\b/],
  ['topicPractice', /\b(topic practice|practi[cs]e (?:by|a) topic|practice this topic)\b/],
  ['practice', /\b(practice notebook|practice challenge|practice page|practice round)\b|^(?:(?:i want to )?practice|quiz|games)$/],
  ['practice', /\b(practi[cs]e|quizzes?|games?|exercises?|test myself)\b/, /\b(here|site|can i |do i |activity|activities)\b/],
  ['progress', /\b(resume|pick up where|left off|lesson progress|continue first hello|first hello progress)\b/],
  ['recordings', /\b(recordings? pending|pending recordings?|clips? (?:are |still )?(?:pending|missing)|(?:videos?|clips?|recordings?) (?:available|ready))\b/],
  ['recordings', /\b(videos?|clips?|recordings?)\b/, /\b(not (?:playing|loading|working)|cant (?:watch|play)|no videos?)\b/],
  ['recordings', /\b(first hello|lesson|signs?|signing)\b/, /\b(videos?|recordings?|demonstrations?|clips?)\b/],
  ['courtyard', /\b(courtyard|character tips|before (?:you|i) start signing|tips (?:on|from) the home page)\b/],
  ['communication', /\b(facing (?:each other|the other person)|keep (?:my|your) face visible|get (?:their|someones) attention|communication quiz|preferred way to communicate)\b/],
  ['saved', /\b(saved (?:words?|signs?|vocabulary)|bookmarks?|favorite signs|save (?:a |the |my )?(?:words?|signs?|vocabulary)|unsave)\b/],
  ['curriculum', /\b(curriculum|lesson outline|course outline|outline of (?:the )?lessons|lesson plan|course roadmap)\b/],
  ['language', /\b(asl|fsl|jsl|american sign language|filipino sign language|which sign language|what sign language)\b/, /\b(here|teach\w*|used|using|website|site|silent gesture)\b/],
  ['overview', /\b(what can i (?:do|learn) here|what (?:can|does) (?:the|this) (?:site|website) (?:offer|do)|how (?:do|can) i use (?:the|this) (?:site|website)|what should i (?:learn|do) next|what comes after first hello)\b/],
  ['lesson', /\bfirst hello\b/],
  ['viewer', /\b(word sign|sentence sign|sign viewer|letter by letter|next letter|spell (?:it|this|the word) out)\b/],
  ['sentences', /^(?:sentences?|phrases?)$|\b(example sentences?|sample phrases?|sample dialogue|example conversations?|browse sentences?|sentences? (?:page|about|using|with|for)|phrases? (?:for|using|about))\b/],
  ['sentences', /\b(sentences?|phrases?)\b/, /\b(here|examples?|sign language|asl|how (?:do|can) i say|where (?:do|can) i (?:see|find)|show me)\b/],
  ['numbers', /\b(asl numbers?|number handshapes?|sign(?:ing)? numbers|count\w* (?:in asl|in sign language|from 0 to 9)|numbers? (?:0 to 9|0 9))\b|^(?:counting|numbers?)$/],
  ['alphabet', /\b(alphabet|sign(?:ing)? letters|handshapes? for (?:letter|letters)|(?:letter|letters) [a-z] (?:in asl|in sign language)|fingerspell\w*)\b/],
  ['topics', /\b(what (?:are the )?(?:topics|categories)|(?:what|which) (?:topics|categories) (?:are|can|do)|all (?:topics|categories))\b/],
  ['library', /\b(sign library|vocabulary (?:list|page|cards?)|word lookup|search (?:for )?(?:words|signs|meanings)|browse (?:signs|words|vocabulary))\b|^(?:library|dictionary|vocabulary)$/],
];

function answerEntry(entry) {
  const meaning = entry.meaning ?? meanings[entry.id];
  const available = hasReviewedRecording(entry);
  const description = available ? `There’s a reviewed ${entry.language} recording in the word viewer.` : entry.topic === 'Numbers'
    ? 'Use the ASL numbers reference for the handshape. A signed recording is still pending.'
    : 'The signed recording is still pending. You can open ASL fingerspelling or see example sentences in the viewer.';
  const message = `${entry.word} is in the Sign Library. ${meaning ? `${meaning} ` : ''}${description}`;
  if (entry.topic === 'Numbers' && !available) return [message, 'Open ASL Numbers 0–9', '/learn#numbers'];
  return [message, `Open ${entry.word}`, wordTarget(entry)];
}

function answerExample(example) {
  const { entry, sentence, index } = example;
  const recording = entry.sentenceRecordings?.[sentence];
  const description = hasReviewedRecording(recording) ? `A reviewed ${recording.language} recording is available.`
    : 'You can open it to explore ASL fingerspelling. The signed sentence recording is still pending.';
  return [`Here’s an example from the site: “${sentence}” ${description}`, 'Open the example sentence', wordTarget(entry, index)];
}

function answerTopicExamples(topic, text) {
  const entries = catalog.filter(entry => entry.topic === topic && examplesFor(entry).length);
  const count = entries.reduce((total, entry) => total + examplesFor(entry).length, 0);
  const showAll = /\ball\b/.test(text) && count <= 20;
  const lines = entries.map(entry => {
    const sentences = examplesFor(entry);
    return `${entry.word}: ${showAll ? sentences.join(' ') : sentences[0]}`;
  });
  const intro = showAll ? `Here are all ${count} examples under ${topic}.` : `Here’s one example for each word under ${topic}.`;
  return [[intro, ...lines].join('\n'), `Browse ${topic} sentences`, `/sentences?${new URLSearchParams({ topic })}`];
}

function answerInventory(text, location) {
  const count = /\b(how many|(?:total|number|count) of|total (?:words?|signs?|entries|examples?|sentences?|categories|topics))\b/.test(text);
  const category = /\b(categor(?:y|ies)|topics?)\b/.test(text);
  if (!count && !(category && /\b(what|which|list|show|available|all)\b/.test(text))) return null;

  const currentPage = location?.pathname?.replace(/\/$/, '');
  const selectedTopic = /\b(this|selected|current) (?:category|topic)\b/.test(text) && ['/library', '/sentences'].includes(currentPage)
    ? new URLSearchParams(location.search).get('topic') : null;
  const topic = topics.find(([, clue]) => clue.test(text))?.[0] ?? catalogTopics.find(name => name === selectedTopic);
  const example = /\b(examples?|sentences?|phrases?)\b/.test(text);
  const words = /\b(words?|signs?|entries|vocabulary)\b/.test(text);
  const library = /\b(sign library|library|dictionary)\b/.test(text);
  const sentencePage = /\b(sentences page|on sentences)\b/.test(text);
  const practice = /\b(practice|flash ?cards?|worksheets?|practice sheets?)\b/.test(text)
    || (!library && !sentencePage && currentPage === '/practice');
  const sentences = !library && /\b(sentences?|phrases?)\b/.test(text)
    || (!library && currentPage === '/sentences');
  if (!practice && !library && /\b(prison|jail|court)\b/.test(text)) return null;

  if (practice) {
    if (category) return ['Practice challenge has 3 categories: Fingerspelling, Sign Library words, and Conversation sentences.', 'Open Practice challenge', round];
    if (/\b(round length|letters?.*round|round.*letters?)\b/.test(text)) return siteReplies.letters;
    const entries = topic ? catalog.filter(entry => entry.topic === topic) : catalog;
    const qualifier = topic ? ` under ${topicLabel(topic)}` : '';
    if (example) {
      const available = entries.flatMap(examplesFor).filter(sentenceCompletion).length;
      return [`Complete the sentence can draw from ${available} example prompts${qualifier}. It shows one question at a time.`, 'Practice sentences', round];
    }
    if (words) {
      const available = entries.filter(entry => entry.meaning || meanings[entry.id]).length;
      return [`Match the meaning can draw from ${available} word entries with definitions${qualifier}. It shows one question at a time.`, 'Practice vocabulary', round];
    }
    if (/\b(activities|modes|formats|ways|options|games)\b/.test(text)) {
      return ['Each of the 3 practice categories has 3 activity options. The video options in Words and Sentences need reviewed clips.', 'See practice activities', round];
    }
    return siteReplies.practice;
  }

  const page = sentences ? '/sentences' : '/library';
  if (category && !topic && (!count || (!words && !example) || /\bhow many (?:different )?(?:categories|topics)\b/.test(text))) {
    const pageName = sentences ? 'Sentences' : 'The Sign Library';
    return [`${pageName} has ${catalogTopics.length} categories: ${catalogTopics.map(topicLabel).join(', ')}.`, 'See all categories', page];
  }
  if (!count || (!words && !example && !topic)) return null;

  const entryName = text.match(/\b(?:for|with|under|about) (?:the word )?(.+)$/)?.[1];
  const entry = !topic && !category && byWord.get(entryName);
  const entries = entry ? [entry] : topic ? catalog.filter(item => item.topic === topic) : catalog;
  const label = entry?.word ?? (topic ? topicLabel(topic) : null);
  const path = entry ? wordTarget(entry) : topic ? `${page}?${new URLSearchParams({ topic })}` : page;
  const group = label ? ` under ${label}` : ' across all categories';
  const total = entries.reduce((sum, item) => sum + examplesFor(item).length, 0);
  const entryCount = `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`;
  const exampleCount = `${total} example ${total === 1 ? 'sentence' : 'sentences'}`;
  const prompt = category && !topic ? ' Name a category for its own count.' : '';
  if (example) {
    const preview = ` The ${sentences ? 'Sentences page' : 'Sign Library topic preview'} shows up to ${examplePreviewLimit} at once. Open a word entry to see all its examples.`;
    return [`There are ${exampleCount}${group}.${entry ? '' : preview}${prompt}`, label ? `Open ${label}` : 'Browse examples', path];
  }
  const digits = !label ? ` That’s ${catalog.length - numberSigns.length} words or phrases and ${numberSigns.length} digits.` : '';
  return [`The Sign Library has ${entryCount}${group}.${digits}${prompt}`, label ? `Open ${label}` : 'Open the Sign Library', path];
}

function lookupTarget(text) {
  return text.match(/\b(?:sign for|meaning of|video for|recording for|fingerspell|(?:how (?:do|can|should) (?:you|i|we)|how to|(?:show|teach|tell) me how to) (?:sign|say|spell)|learn (?:to sign|the sign for)|look up|show me (?:the word|the sign for))\s+(.+)/)?.[1]
    ?? text.match(/\bwhat does (?:the word |the sign for )?(.+) mean$/)?.[1]
    ?? text.match(/^(.+) (?:in asl|in sign language|sign|handshape)$/)?.[1];
}

const topicPaths = new Set(topics.flatMap(([topic]) => ['/library', '/sentences'].map(path => `${path}?${new URLSearchParams({ topic })}`)));
const allowedPaths = new Set([
  ...Object.values(siteReplies).map(([, , target]) => target), ...topicPaths,
  ...catalog.map(entry => wordTarget(entry)),
  ...examplePaths,
]);

export function isSiteDestination(path) {
  return allowedPaths.has(path);
}

export function findSiteReply(text, location) {
  if (!text) return null;
  const onWord = /^\/word\/?$/.test(location?.pathname ?? '');
  const exactExample = examples.get(text);
  if (exactExample) return answerExample(exactExample);
  const inventory = answerInventory(text, location);
  if (inventory) return inventory;

  const target = lookupTarget(text)?.replace(/\b(?:here|on (?:this|the) (?:site|website)|in (?:asl|sign language))\b/g, '')
    .replace(/^(?:(?:the )?(?:word|number) )/, '').trim();
  if (target && examples.has(target)) return answerExample(examples.get(target));
  const exampleQuestion = /\b(?:sentences?|examples?|phrases?)\b/.test(text);
  const word = target && (byWord.get(target) ?? byWord.get(target.replace(/ please$/, '')));
  if (word) return answerEntry(word);
  if (target && /^(?:(?:the )?letter )?[a-z]$/.test(target)) return siteReplies.alphabet;
  if (target && /^(?:the )?number \d+$/.test(target)) return siteReplies.numbers;

  if (onWord && /\b(this (?:word|sign|example|sentence)|the sign on this page)\b/.test(text)) {
    const params = new URLSearchParams(location.search);
    const entry = catalog.find(item => item.id === params.get('id'));
    if (entry) {
      const index = Number(params.get('example')) - 1;
      const sentence = examplesFor(entry)[index];
      return sentence ? answerExample({ entry, sentence, index }) : answerEntry(entry);
    }
  }

  const feature = featureRules.find(([, ...clues]) => clues.every(clue => clue.test(text)))?.[0];
  if (exampleQuestion && (!feature || feature === 'sentences')) {
    const targets = [...byWord].filter(([name]) => ` ${text} `.includes(` ${name} `));
    targets.sort((first, second) => second[0].length - first[0].length);
    const entry = targets[0]?.[1];
    const sentence = entry && examplesFor(entry)[0];
    if (sentence) return answerExample({ entry, sentence, index: 0 });
  }

  const topic = topics.find(([, clue]) => clue.test(text))?.[0];
  const askingToBrowse = /\b(signs? for|vocabulary|topics?|categories|browse|words? (?:for|about))\b/.test(text);
  if (topic && exampleQuestion && (feature === 'sentences' || (!feature && /\bexamples?\b/.test(text)))) {
    return answerTopicExamples(topic, text);
  }
  if (topic && (askingToBrowse || feature === 'sentences') && (!feature || ['library', 'sentences'].includes(feature))) {
    const path = exampleQuestion ? '/sentences' : '/library';
    return [`You can browse ${topic.toLowerCase()} ${exampleQuestion ? 'examples' : 'signs'} by topic.`, `Open ${topic}`, `${path}?${new URLSearchParams({ topic })}`];
  }
  if (feature) return siteReplies[feature];
  const standalone = byWord.get(text);
  if (standalone && !/^(?:family|friend|again|home|work|learn|help|sorry)$/.test(text)) return answerEntry(standalone);
  if (target && !/^(?:a |the )?(?:sign language|sign|word|words|letter|sentence)$/.test(target)) {
    return ['I couldn’t match that to a word or example in the site’s catalog. Try searching for a single word or choose a topic.', 'Search the Sign Library', '/library'];
  }
  if (/\b(silent gesture|(?:this|your) (?:website|site))\b/.test(text)) {
    return ['Which part of Silent Gesture do you mean? I can help with First Hello, the Sign Library, Sentences, or the Practice Notebook.', 'Explore Learn', '/learn'];
  }
  return null;
}
