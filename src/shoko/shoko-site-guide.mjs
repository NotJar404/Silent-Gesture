import { browseTopics, catalog, entriesForBrowseTopic, examplesFor, meanings, examplePreviewLimit, sentenceCompletion, topicLabel } from '../library/sign-examples.mjs';
import { firstHelloClips, hasReviewedRecording, numberSigns } from '../library/sign-library.mjs';
import { dailyScenes } from '../library/conversation-scenes.mjs';

export function normalizeQuestion(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const topics = [
  ['Greetings', /\b(greetings?|introductions?)\b/],
  ['Questions & Answers', /\bquestions (?:and )?answers\b/],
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

function exactTopic(text) {
  return topics.find(([name, clue]) => catalogTopics.includes(name) && clue.exec(text)?.[0] === text)?.[0];
}

const byWord = new Map(catalog.map(entry => [normalizeQuestion(entry.word), entry]));
const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
numberSigns.forEach(entry => byWord.set(numberWords[Number(entry.word)], entry));
for (const [alias, word] of Object.entries({ hi: 'hello', thanks: 'thank you', restroom: 'bathroom', toilet: 'bathroom',
  bye: 'goodbye', 'im sorry': 'sorry', apologize: 'sorry', apologise: 'sorry',
  'my name': 'my name is', 'new years': 'new year', cats: 'cat', dogs: 'dog', birds: 'bird', babies: 'baby', diapers: 'diaper' })) {
  byWord.set(alias, byWord.get(word));
}

const sceneTarget = scene => `/learn?scene=${scene.id}#situations`;
const sceneEntries = new Map(dailyScenes.map(scene => {
  const word = normalizeQuestion(scene.turns[0].gloss).replace(/^help you$/, 'help');
  return [scene, byWord.get(word)];
}));
const signScenes = new Map([...sceneEntries].map(([scene, entry]) => [entry, scene]));
const situationWords = [
  ['sorry', /\b(?:apolog\w+|(?:feel|felt) (?:bad|guilty) (?:for|about|from) (?:what i did|(?:a|my) mistake|something i did)|regret what i did|say sorry)\b/],
  ['thank you', /\b(?:thank (?:someone|them|a friend|my teacher)|show (?:my )?(?:appreciation|gratitude))\b/],
  ['my name is', /\b(?:introduce (?:myself|ourselves)|(?:tell|give) (?:someone|them) my name)\b/],
  ['hello', /\b(?:greet (?:someone|them|a classmate|a friend)|say hi)\b/],
  ['goodbye', /\b(?:say bye|end (?:a|the) conversation)\b/],
  ['again', /\b(?:ask (?:someone|them) to repeat|repeat (?:a|that|the) sign|sign (?:it|that) again|miss(?:ed)? (?:a|that|the) sign)\b/],
  ['slow', /\b(?:sign (?:more slowly|slower)|slow down|signing too fast)\b/],
  ['help', /\b(?:ask(?:ing)? for help|need help|offer help)\b/],
  ['dont understand', /\b(?:dont understand|didnt understand|didnt get what (?:someone|they) signed)\b/],
  ['bathroom', /\b(?:(?:need to use|ask where) (?:the )?(?:bathroom|restroom|toilet))\b/],
];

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
const topicTarget = (topic, page = '/library') => `${page}?${new URLSearchParams({ topic })}`;
const browseGroups = browseTopics.filter(group => !catalogTopics.includes(group.id));
const groupByLabel = new Map(browseGroups.map(group => [normalizeQuestion(group.label), group]));

function namedBrowseGroup(text) {
  const subject = text.replace(/ and routines\b/, ' routines').replace(/ (?:in|on) (?:the )?(?:(?:sign )?library|sentences page)$/, '')
    .match(/\b(?:in|under|for|of) (?:the )?(.+?)(?: (?:section|group|category|topic)(?: .*)?| here)?$/)?.[1];
  return groupByLabel.get(subject);
}
const readyClips = firstHelloClips.filter(hasReviewedRecording);
const quizReady = [firstHelloClips[0], firstHelloClips[2]].every(hasReviewedRecording);
const siteReplies = {
  objectives: ['The main objectives are to help beginners recognize everyday Filipino Sign Language (FSL) vocabulary, understand when to use signs, and practice short conversations. First Hello introduces basic exchanges. The Sign Library and Practice Notebook help you review, and Sign Messenger lets you try responding in context.', 'See the learning path', '/#curriculum'],
  audience: ['Silent Gesture is designed for beginners who want to learn everyday Filipino Sign Language (FSL). If you’re just starting, try a short introduction in First Hello and review at your own pace.', 'Open First Hello', '/learn#first-hello'],
  purpose: ['Silent Gesture helps beginners move from looking up individual signs to using them in everyday conversations. The Sign Library focuses on Filipino Sign Language (FSL). You can start with First Hello, try a practice activity, then use Sign Messenger for a simulated conversation.', 'See our approach', '/#approach'],
  guidelines: ['Start at your own pace. When practicing with someone, get their attention, keep your hands and face visible, and ask how they prefer to communicate. Follow the language label on each clip. Use reviewed recordings for sign demonstrations and learn from Deaf educators.', 'See our approach', '/#approach'],
  messenger: ['Open Practice and choose Sign Messenger, or use the link below. It’s a simulated chat for practicing everyday FSL conversations with Shoko. Type a reply, use a suggested phrase, or tap + to choose a sign.', 'Open Sign Messenger', '/sign-messenger'],
  messengerClips: ['Use Replay to watch a clip again and Show meaning to read the line. Draft illustrations are awaiting FSL review. When a recording is pending, you can still read the meaning and use the available Sign Library examples.', 'Open Sign Messenger', '/sign-messenger'],
  privacy: ['Your chat history is saved in this browser. You can clear it from the chat’s settings. The two chats keep separate histories, so clear each one you’ve used if you want to remove both.', 'Open Sign Messenger', '/sign-messenger'],
  clearMessenger: ['In Sign Messenger, open the three-dot menu in the header, choose Clear conversation, and confirm. To clear this Ask Shoko chat, use the gear menu here.', 'Open Sign Messenger', '/sign-messenger'],
  overview: ['If you’re just getting started, I’d suggest First Hello. You can also look up a sign, read example sentences, or try flashcards and quizzes in the Practice Notebook.', 'Explore Learn', '/learn'],
  practice: ['You can practice in the Practice Notebook. Choose Fingerspelling, Sign Library words, or Conversation sentences to get started.', 'Open Practice Notebook', '/practice'],
  activities: ['Practice challenge has three sets. For Fingerspelling, try Flashcards, Multiple choice, or Type the letter. For words, try Match the meaning. For sentences, try Complete the sentence. Words and sentences also have video matching activities when there are enough reviewed clips.', 'See practice activities', round],
  letters: ['In Practice challenge, choose Fingerspelling. Pick Flashcards, Multiple choice, or Type the letter, then set the round length to 3, 5, or 10 letters.', 'Practice fingerspelling', round],
  retry: ['After a multiple choice or typing round, choose Retry missed letters to try the ones you missed again.', 'Open Practice challenge', round],
  words: ['In Practice challenge, select Sign Library words, then Match the meaning. Choose Start practice to begin.', 'Practice vocabulary', round],
  sentencePractice: ['In Practice challenge, select Conversation sentences, then Complete the sentence. Pick the word that fills the blank.', 'Practice sentences', round],
  videoPractice: ['Choose Sign Library words or Conversation sentences, then Watch and identify or Read and match. Each needs two reviewed clips in that collection. The text activities work while recordings are pending.', 'See practice activities', round],
  worksheet: ['In the Practice Notebook, open the Practice sheet. Choose Try another set for new prompts or Print or save as PDF to keep a copy.', 'Open the practice sheet', sheet],
  sentences: ['Search or filter the Sentences page for everyday English examples. Open one to see its ASL fingerspelling or a reviewed signed recording when available.', 'Browse Sentences', '/sentences'],
  questionCues: ['Watch the signer’s face and head as well as their hands. In ASL, raised brows often go with yes/no questions. Lowered brows often go with questions like who, where, and when. Check the signs and the context together.', 'Open Sentences and look for What to watch for', '/sentences'],
  library: ['Search the Sign Library by word or meaning, or choose a topic. Open an entry to see examples, fingerspelling, and any reviewed recording.', 'Open the Sign Library', '/library'],
  missingWord: ['I don’t have that word or sign in the Sign Library. You can search the library or choose a topic to see what’s available.', 'Search the Sign Library', '/library'],
  missingExample: ['I don’t have an example for that in the Sentences collection. I can help you find examples for a word or topic listed there.', 'Browse Sentences', '/sentences'],
  countPrompt: ['Would you like me to count signs, example sentences, or categories? You can also name a topic, such as Greetings.', 'Browse the Sign Library', '/library'],
  unavailable: ['I don’t have information about that in my site guide. I can help you find lessons, signs, examples, or practice activities.', 'Explore Learn', '/learn'],
  clarifyFeeling: ['Do you mean feeling sad, or saying Sorry for something you did? I can show you either one.', 'Open Feelings', '/library?topic=Feelings'],
  topics: [`The Sign Library has ${catalogTopics.length} categories: ${catalogTopics.map(topicLabel).join(', ')}.`, 'See all topics', '/library'],
  viewer: ['Open a word or example in the Sign Library or Sentences. Choose Word sign or Sentence sign for any reviewed recording, or ASL fingerspelling to go through the letters one by one.', 'Browse the Sign Library', '/library'],
  alphabet: ['Choose any letter from A to Z in the Alphabet reference to see its ASL handshape. J and Z include arrows to show movement.', 'Open the ASL alphabet', '/learn#alphabet'],
  numbers: ['The ASL numbers reference covers 0 through 9. Choose a number to view its handshape and movement notes.', 'Open ASL Numbers 0–9', '/learn#numbers'],
  progress: ['First Hello saves your current step in this browser. Use Continue First Hello on the home page or open the lesson again to pick up where you left off.', 'Resume First Hello', '/learn#first-hello'],
  lesson: ['First Hello covers Hello, My name is, Thank you, and a short exchange, followed by a recognition quiz. Use Back and Next to move through the lesson.', 'Open First Hello', '/learn#first-hello'],
  quiz: [quizReady ? 'First Hello’s recognition quiz lets you watch two clips and pick what each sign means.' : 'First Hello’s recognition quiz needs reviewed Hello and Thank you clips. You can try the text activities in the Practice Notebook while those clips are pending.', quizReady ? 'Open the recognition quiz' : 'Open Practice challenge', quizReady ? '/learn#hello-quiz' : round],
  recordings: [readyClips.length ? `First Hello has reviewed recordings for ${readyClips.map(entry => entry.word).join(', ')}. The lesson labels any clips that are still pending.` : 'The First Hello recordings are still pending. The Sign Library has example sentences and ASL fingerspelling, and the Practice Notebook has text activities.', 'Check First Hello recordings', '/learn#first-hello'],
  language: ['Silent Gesture focuses on Filipino Sign Language (FSL) for everyday vocabulary and conversations. The alphabet, numbers, and illustrated Daily situations are in American Sign Language (ASL). Shoya and I use Japanese Sign Language (JSL) in the film.', 'See our approach', '/#approach'],
  resources: ['In Learning resources, you’ll find links to the National Association of the Deaf and ASL University. The Sentences page also links to resources for FSL, ASL, and JSL.', 'Open Learning resources', '/learn#resources'],
  situations: ['In Daily situations, choose a scene to see a signed exchange in illustrated ASL frames. You can step through the movements and try a quick check.', 'Open Daily situations', '/learn#situations'],
  courtyard: ['On the home page, choose Shoko, Shoya, or Yuzuru under Before you start signing. They share tips on getting someone’s attention, keeping your face visible, and asking how they prefer to communicate.', 'See the character tips', '/#sg-courtyard-heading'],
  communication: ['Get the other person’s attention, face them in good light, and ask how they prefer to communicate. The Learn page has a short question to check what you’d do.', 'Try communication practice', '/learn#mini-lesson'],
  saved: ['In the Sign Library, select a word and choose Save word. Open Saved words to find it again or remove it. Your list stays in the same browser.', 'Open Saved words', '/learn#review'],
  curriculum: ['The lesson outline on the home page shows the learning path, with links to activities you can open now.', 'Open the lesson outline', '/#curriculum'],
  topicPractice: ['On Learn, choose a vocabulary topic to see its practice controls. A video round needs reviewed recordings for that topic. For text practice, use Practice challenge in the Practice Notebook.', 'Open vocabulary on Learn', '/learn#signs'],
};

const featureRules = [
  ['objectives', /\b(?:objectives?|learning goals?)\b/, /\b(?:site|website|silent gesture)\b/, /^(?!.*\bpurpose\b)/],
  ['audience', /\b(?:who (?:is|s|was).*\bfor|can beginners use|target audience|intended audience)\b/, /\b(?:site|website|silent gesture)\b/],
  ['privacy', /\b(?:privacy|who can (?:see|read) (?:my |our )?(?:messages|chats)|where (?:is|are) (?:my )?(?:messages|chats|chat history) (?:saved|stored)|(?:save|store) (?:my )?(?:messages|chats|chat history)|is (?:my |this )?(?:chat|conversation) (?:private|saved))\b/],
  ['clearMessenger', /\b(?:clear|delete|erase|reset)\b/, /\b(?:chat|conversation|messages|chat history)\b/],
  ['messengerClips', /\b(?:sign messenger|messenger)\b/, /\b(?:meaning|replay|illustrations?|recordings?|videos?|animations?|clips?|pending)\b/],
  ['messenger', /\b(?:sign messenger|signing (?:chat|messenger)|chat (?:for|to) practice signs?|(?:signs|conversations) (?:through|in) chat)\b|^(?:open |where is )?messenger$/],
  ['guidelines', /^(?:(?:what (?:are|is) (?:the |your )?|tell me (?:about )?(?:the )?)?(?:rules|guidelines|etiquette))(?: (?:of|for|on) (?:silent gesture|(?:this|the) (?:site|website|chat)|using the site|practi[cs]ing|signing))?$|\b(?:site|website|signing|practice) (?:rules|guidelines|etiquette)\b/],
  ['purpose', /\b(?:purpose|objectives?|goals?|mission|aim)s?\b.*\b(?:site|website|silent gesture)\b|\b(?:site|website|silent gesture)s? (?:purpose|objectives?|goals?|mission|aim)\b|^what (?:is|s) (?:this (?:website|site)|silent gesture) (?:for|(?:all )?about)$|^why (?:was|is) (?:this (?:website|site)|silent gesture) (?:built|made|created)\b/],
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
  ['activities', /\bpracti[cs]e\b/, /\b(?:activities|modes|options|formats|ways|types)\b/],
  ['practice', /\bpracti[cs](?:e|ing)\s+(?:(?:my|our|your|some)\s+)?(?:sign language|signing|asl)\b/],
  ['practice', /^(?:(?:can|could) (?:i|we) |(?:i|we) (?:want|would like|need) to )?practi[cs]e(?: more| (?:(?:my|our) )?(?:knowledge|skills|signs))?(?: (?:here|please|pls))?$/],
  ['practice', /\b(?:where|how|what) (?:(?:can|could|should|do) (?:i|we)(?: go to|get to| do to)? |(?:i|we) (?:can|could|should) |to |is (?:the )?)practi[cs]e(?: more| (?:(?:my|our) )?(?:knowledge|skills|signs))?(?: (?:here|on (?:this|the) (?:site|website)|please|pls))?$/],
  ['practice', /^(?:asl|sign language|signing) practi[cs]e$|\b(?:test|check|review|practi[cs]e) (?:what (?:i|we) (?:learned|learnt)|(?:my|our) (?:knowledge|understanding))(?: (?:here|please))?$/],
  ['practice', /\b(practice notebook|practice challenge|practice page|practice round|how practice works)\b|^(?:(?:i want to )?practice|quiz|games)$/],
  ['practice', /\b(practi[cs]e (?:activities|exercises|options|questions)|test myself|can i (?:play a game|take a quiz)|(?:which|what|any) (?:quizzes|games|exercises))\b/],
  ['progress', /\b(resume|pick up where|left off|lesson progress|continue first hello|first hello progress)\b/],
  ['recordings', /^(?:videos?|clips?|recordings?)$|\b(recordings? pending|pending recordings?|clips? (?:are |still )?(?:pending|missing)|(?:videos?|clips?|recordings?) (?:available|ready))\b/],
  ['recordings', /\b(videos?|clips?|recordings?)\b/, /\b(not (?:playing|loading|working)|cant (?:watch|play)|no videos?)\b/],
  ['recordings', /\b(first hello|lesson|signs?|signing)\b/, /\b(videos?|recordings?|demonstrations?|clips?)\b/],
  ['courtyard', /\b(courtyard|character tips|before (?:you|i) start signing|tips (?:on|from) the home page)\b/],
  ['communication', /\b(facing (?:each other|the other person)|keep (?:my|your) face visible|get (?:their|someones) attention|communication quiz|preferred way to communicate)\b/],
  ['saved', /^(?:my )?saved$|\b(saved (?:words?|signs?|vocabulary)|bookmarks?|bookmarked|favou?rite signs|save (?:a |the |my )?(?:words?|signs?|vocabulary)|unsave)\b/],
  ['curriculum', /\b(curriculum|lesson outline|course outline|(?:outline|list) of (?:the )?lessons|lesson plan|course roadmap)\b/],
  ['language', /\b(asl|fsl|jsl|american sign language|filipino sign language|which sign language|what sign language)\b/, /\b(here|teach\w*|used|using|website|site|silent gesture|focus)\b/],
  ['resources', /^(?:resources|references)$|\b(learning resources|deaf (?:culture|educators|community)|asl university|national association of the deaf)\b/],
  ['situations', /\b((?:daily|everyday) situations|illustrated (?:conversations|exchanges)|frame by frame (?:lesson|conversation|signing))\b/],
  ['questionCues', /\b(?:signing|sign language|asl)\b/, /\b(?:asking (?:me )?a question|tell .*question|eyebrows?|question from a statement)\b/],
  ['overview', /^(?:start|getting started|beginner|learn|lessons?)$|\b(what can i (?:do|learn) here|what (?:can|does) (?:the|this) (?:site|website) (?:offer|do)|how (?:do|can) i use (?:the|this) (?:site|website)|what should i (?:learn|do) next|what comes after first hello|im a beginner|new to sign language|(?:summari[sz]e|explain|(?:an )?overview of|summary of) (?:silent gesture|(?:the|this) (?:site|website)))\b/],
  ['overview', /\b(?:where|how) (?:(?:do|can|should) (?:i|we) |to )(?:start|begin|get started)(?: here)?$|^(?:open|show me) (?:the )?lessons?$/],
  ['lesson', /\bfirst hello\b/],
  ['viewer', /\b(word sign|sentence sign|sign viewer|letter by letter|next letter|spell (?:it|this|the word) out)\b/],
  ['sentences', /^(?:sentences?|phrases?)$|\b(example sentences?|sample phrases?|sample dialogue|example conversations?|browse sentences?|sentences? (?:page|about|using|with|for)|phrases? (?:for|using|about))\b/],
  ['sentences', /\b(sentences?|phrases?)\b/, /\b(here|examples?|sign language|asl|how (?:do|can) i say|where (?:do|can) i (?:see|find)|show me)\b/],
  ['numbers', /\b(asl numbers?|number handshapes?|sign(?:ing)? numbers|count\w* (?:in asl|in sign language|from 0 to 9)|numbers? (?:0 to 9|0 9))\b|^(?:counting|numbers?)$/],
  ['alphabet', /\b(alphabet|sign(?:ing)? letters|handshapes? for (?:letter|letters)|(?:letter|letters) [a-z] (?:in asl|in sign language)|fingerspell\w*)\b/],
  ['topics', /\b(what (?:are the )?(?:topics|categories)|(?:what|which) (?:topics|categories) (?:are|can|do)|all (?:topics|categories))\b/],
  ['library', /\b(sign library|vocabulary (?:list|page|cards?)|word lookup|(?:search(?: for)?|find|browse) (?:the )?(?:words|signs|meanings|vocabulary))\b|^(?:library|dictionary|vocabulary|signs|words)$/],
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

const usageQuestion = /\b(?:when (?:to|(?:do|should|can|would) (?:i|we|you)|is (?:the |a )?(?:right|good|best) time)|(?:right|best) time to use)\b/;

function answerScene(scene, text, entry) {
  let answer = scene.context;
  if (entry?.id === 'sorry') {
    answer = usageQuestion.test(text)
      ? `You can sign Sorry when you want to apologize. ${scene.context}`
      : `To apologize in ASL, sign Sorry. ${scene.cues.slice(0, 2).map(cue => cue.description).join(' ')}`;
  }
  return [`${answer} You can watch the illustrated ASL exchange frame by frame.`, `Open ${scene.label}`, sceneTarget(scene)];
}

function requestedLanguage(text = '') {
  if (/\b(?:fsl|filipino sign language)\b/i.test(text)) return 'FSL';
  if (/\b(?:jsl|japanese sign language)\b/i.test(text)) return 'JSL';
  if (/\b(?:asl|american sign language)\b/i.test(text)) return 'ASL';
  return '';
}

function answerSigning(entry, text, languageHint) {
  const scene = signScenes.get(entry);
  const language = requestedLanguage(text) || requestedLanguage(languageHint);
  if (scene && (!language || language === 'ASL')) return answerScene(scene, text, entry);
  const recordingLanguage = normalizeQuestion(entry.language ?? '');
  const matchesLanguage = {
    ASL: /\b(asl|american sign language)\b/,
    FSL: /\b(fsl|filipino sign language)\b/,
    JSL: /\b(jsl|japanese sign language)\b/,
  };
  if (language && (!hasReviewedRecording(entry) || !matchesLanguage[language].test(recordingLanguage))) {
    return [`My guide doesn’t have a ${language} demonstration for ${entry.word}.${scene ? ' The illustrated scene for this sign uses ASL.' : ''} The Sign Library has example sentences.`,
      `Open ${entry.word} in the Sign Library`, wordTarget(entry)];
  }
  const [answer, label, path] = answerEntry(entry);
  const example = usageQuestion.test(text) && examplesFor(entry)[0];
  return [example ? `Here’s when you might use ${entry.word}, from the site’s examples. “${example}” ${answer}` : answer, label, path];
}

function answerExample(example) {
  const { entry, sentence, index } = example;
  const recording = entry.sentenceRecordings?.[sentence];
  const description = hasReviewedRecording(recording) ? `A reviewed ${recording.language} recording is available.`
    : 'You can open it to explore ASL fingerspelling. The signed sentence recording is still pending.';
  return [`Here’s an example from the site: “${sentence}” ${description}`, 'Open the example sentence', wordTarget(entry, index)];
}

function exampleWording(text) {
  return text.replace(/\b(?:some|please)\b/g, '').replace(/\s+/g, ' ').trim();
}

function findExample(text) {
  if (!text) return undefined;
  const exact = examples.get(text);
  if (exact) return exact;
  const wording = exampleWording(text);
  for (const [sentence, example] of examples) {
    if (exampleWording(sentence) === wording) return example;
  }
}

function answerWordExamples(entry, text) {
  const sentences = examplesFor(entry);
  const quantity = text.match(/\b(\d+|one|two|three|four|five) (?:example )?(?:examples?|sentences?|phrases?)\b/)?.[1];
  const defaultCount = /\b(examples|sentences|phrases)\b/.test(text) ? sentences.length : 1;
  const requested = quantity ? Math.max(1, /^\d+$/.test(quantity) ? Number(quantity) : numberWords.indexOf(quantity)) : defaultCount;
  if (requested === 1) return answerExample({ entry, sentence: sentences[0], index: 0 });
  const selection = sentences.slice(0, requested);
  const intro = requested > sentences.length
    ? `I have ${sentences.length} examples for ${entry.word} in the guide.`
    : `Here are ${selection.length} examples for ${entry.word} from the site.`;
  return [[intro, ...selection.map(sentence => `• ${sentence}`)].join('\n'), `Open ${entry.word}`, wordTarget(entry)];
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

function answerTopicWords(topic) {
  const label = topicLabel(topic);
  const words = catalog.filter(entry => entry.topic === topic).map(entry => entry.word);
  return [`Here are the entries under ${label}: ${words.join(', ')}.`, `Open ${label}`, `/library?${new URLSearchParams({ topic })}`];
}

function answerInventory(text, location) {
  const count = /\b(how many|(?:total|number|count) of|total (?:words?|signs?|entries|examples?|sentences?|categories|topics)|(?:words?|signs?|entries|examples?|sentences?|categories|topics) (?:count|total))\b/.test(text);
  const category = /\b(categor(?:y|ies)|topics?)\b/.test(text);
  if (!count && !(category && /\b(what|which|list|show|available|all)\b/.test(text))) return null;

  const currentPage = location?.pathname?.replace(/\/$/, '');
  const selectedTopic = /\b(this|selected|current) (?:category|topic)\b/.test(text) && ['/library', '/sentences'].includes(currentPage)
    ? new URLSearchParams(location.search).get('topic') : null;
  const group = namedBrowseGroup(text) ?? browseGroups.find(item => item.id === selectedTopic);
  const topic = group?.id ?? topics.find(([name, clue]) => catalogTopics.includes(name) && clue.test(text))?.[0]
    ?? catalogTopics.find(name => name === selectedTopic);
  const example = /\b(examples?|sentences?|phrases?)\b/.test(text);
  const words = /\b(words?|signs?|entries|vocabulary)\b/.test(text);
  const library = /\b(sign library|library|dictionary)\b/.test(text);
  const sentencePage = /\b(sentences page|on sentences)\b/.test(text);
  const practice = /\b(practice|flash ?cards?|worksheets?|practice sheets?)\b/.test(text)
    || (!library && !sentencePage && !topic && !category && !words && !example && currentPage === '/practice');
  const sentences = !library && (sentencePage || (example && /\b(sentences?|phrases?)\b/.test(text))
    || (!words && currentPage === '/sentences'));
  if (!practice && !library && /\b(prison|jail|court)\b/.test(text)) return null;

  if (practice) {
    if (category && !topic && (!count || (!words && !example))) return ['Practice challenge has 3 categories: Fingerspelling, Sign Library words, and Conversation sentences.', 'Open Practice challenge', round];
    if (/\b(round length|letters?.*round|round.*letters?)\b/.test(text)) return siteReplies.letters;
    const entries = group ? entriesForBrowseTopic(group) : topic ? catalog.filter(entry => entry.topic === topic) : catalog;
    const qualifier = topic ? ` under ${group?.label ?? topicLabel(topic)}` : '';
    const roundNote = topic ? ' The practice round mixes topics and shows one question at a time.' : ' It shows one question at a time.';
    if (example) {
      const available = entries.flatMap(examplesFor).filter(sentenceCompletion).length;
      return [`Complete the sentence can draw from ${available} example prompts${qualifier}.${roundNote}`, 'Practice sentences', round];
    }
    if (words) {
      const available = entries.filter(entry => entry.meaning || meanings[entry.id]).length;
      return [`Match the meaning can draw from ${available} word entries with definitions${qualifier}.${roundNote}`, 'Practice vocabulary', round];
    }
    if (/\b(activities|modes|formats|ways|options|games)\b/.test(text)) {
      return ['Each of the 3 practice categories has 3 activity options. The video options in Words and Sentences need reviewed clips.', 'See practice activities', round];
    }
    return siteReplies.practice;
  }

  const page = sentences ? '/sentences' : '/library';
  const countExamples = entries => {
    const lines = entries.flatMap(examplesFor);
    return sentences ? new Set(lines).size : lines.length;
  };
  if (count && category && !topic && (words || example) && /\b(?:available|each|every|all)\b/.test(text)) {
    const countFor = entries => example ? countExamples(entries) : entries.length;
    const unit = example ? 'example sentences' : 'Sign Library entries';
    const breakdown = catalogTopics.map(name => `${topicLabel(name)}: ${countFor(catalog.filter(entry => entry.topic === name))}`);
    return [[`There are ${countFor(catalog)} ${unit} across ${catalogTopics.length} categories.`, ...breakdown].join('\n'), 'Browse categories', page];
  }
  if (category && !topic && (!count || (!words && !example) || /\bhow many (?:different )?(?:categories|topics)\b/.test(text))) {
    const pageName = sentences ? 'Sentences' : 'The Sign Library';
    return [`${pageName} has ${catalogTopics.length} categories: ${catalogTopics.map(topicLabel).join(', ')}.`, 'See all categories', page];
  }
  if (!count || (!words && !example && !topic)) return null;

  const entryName = text.match(/\b(?:for|with|under|about) (?:the word )?(.+)$/)?.[1]
    ?? text.match(/^(.+?) (?:examples?|sentences?|phrases?) (?:count|total)$/)?.[1];
  const groupName = entryName?.replace(/ in (?:the )?(?:sign library|library|sentences(?: page)?)$/, '');
  const entry = !topic && byWord.get(groupName);
  if (!topic && !entry && groupName && !/^(?:all (?:categories|topics)|(?:a|each|every|a specific) (?:category|topic))$/.test(groupName)) {
    return ['I don’t have a count for that word or category. Choose a topic in the library or ask me what categories are available.', 'See all categories', page];
  }
  const entries = entry ? [entry] : group ? entriesForBrowseTopic(group) : topic ? catalog.filter(item => item.topic === topic) : catalog;
  const label = entry?.word ?? group?.label ?? (topic ? topicLabel(topic) : null);
  const path = entry ? wordTarget(entry) : topic ? topicTarget(topic, page) : page;
  const qualifier = label ? ` under ${label}` : ' across all categories';
  const total = countExamples(entries);
  const entryCount = `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`;
  const exampleCount = `${total} example ${total === 1 ? 'sentence' : 'sentences'}`;
  const prompt = category && !topic ? ' Name a category for its own count.' : '';
  if (example) {
    const preview = ` The ${sentences ? 'Sentences page' : 'Sign Library topic preview'} shows up to ${examplePreviewLimit} at once. Open a word entry to see all its examples.`;
    return [`There are ${exampleCount}${qualifier}.${entry ? '' : preview}${prompt}`, label ? `Open ${label}` : 'Browse examples', path];
  }
  const wordList = topic && entries.length ? ` ${entries.map(item => item.word).join(', ')}.` : '';
  return [`The Sign Library has ${entryCount}${qualifier}.${wordList}${prompt}`, label ? `Open ${label}` : 'Open the Sign Library', path];
}

const signingAction = /\b(?:sign for|(?:can|could|would|should|do|to|want to) (?:i |we |you )?sign |how (?:to|(?:do|can|could|should|would) (?:i|we|you)) say |(?:asl|fsl|jsl) (?:sign|for) |in (?:asl|fsl|jsl|sign language|(?:american|filipino|japanese) sign language)|with (?:my|your) hands|fingerspell\w*)\b/;
const signChoice = /\b(?:what|which) (?:are some )?(?:asl |fsl |jsl )?signs?(?: language)? (?:(?:i|we)(?: can| could| should)? |(?:can|should|could|would|do) (?:i|we|you) |to )?use\b|\b(?:the|a) sign to\b/;
export const asksForSign = text => signingAction.test(text) || signChoice.test(text)
  || /\b(?:learn how to apolog\w+|(?:what|which) sign means?|(?:ask|tell) (?:someone|them) to sign)\b/.test(text);

const languageWording = /\b(?:in (?:asl|fsl|jsl|sign language|(?:american|filipino|japanese) sign language)|with (?:my|your) hands)\b/g;

function lookupTarget(text) {
  return text.match(/\b(?:sign for|meaning of|video for|recording for|fingerspell|(?:how (?:do|can|should|could|would) (?:you|i|we)|how to|(?:show|teach|tell) me how to) (?:sign|say|spell)|learn (?:to sign|the sign for)|look up|show me (?:the word|the sign for))\s+(.+)/)?.[1]
    ?? text.match(/\b(?:what (?:asl |fsl |jsl )?sign (?:means?|(?:(?:to|(?:should|can|could|do|would) (?:i|we)) use) (?:for|to))|(?:can|could|would|should|do) (?:i|we|you) sign|(?:the |a )sign to|(?:asl|fsl|jsl) for|want to sign) (.+)/)?.[1]
    ?? text.match(/\bwhat does (?:the word |the sign for )?(.+) mean$/)?.[1]
    ?? text.match(/^(.+) (?:in (?:asl|fsl|jsl|sign language|(?:american|filipino|japanese) sign language)|with (?:my|your) hands|sign|handshape)$/)?.[1];
}

function cleanTarget(target) {
  return target?.replace(languageWording, '').replace(/\bon (?:this|the) (?:site|website)\b/g, '').trim()
    .replace(/^(?:how (?:can|do|should|could|would) (?:i|we|you)|how to) (?:tell (?:someone|them)|ask(?: (?:someone|them))?) /, '')
    .replace(/^(where|when) (.+) (is|are)$/, '$1 $3 $2')
    .replace(/^(?:(?:the )?(?:word|number|phrase|sign for) |(?:to )?say )+/, '')
    .replace(/(?: (?:here|please|pls))+$/, '').replace(/ to (?:someone|them|a friend|my friend)$/, '');
}

const topicPaths = [...catalogTopics, ...browseGroups.map(group => group.id)].flatMap(topic => [topicTarget(topic), topicTarget(topic, '/sentences')]);
const allowedPaths = new Set([
  ...Object.values(siteReplies).map(([, , target]) => target), ...topicPaths,
  ...catalog.map(entry => wordTarget(entry)),
  ...dailyScenes.map(sceneTarget),
  ...examplePaths,
]);

export function isSiteDestination(path) {
  return allowedPaths.has(path);
}

const siteReasons = {
    purpose: 'A word lookup teaches a sign on its own. Practicing a short exchange helps you see when you might use it and how to respond.',
    objectives: 'These steps connect recognition to use. First you learn what a sign means, then practice deciding when to use it and how to reply.',
    overview: 'First Hello starts with a few everyday signs and shows where they fit in an introduction. That gives you a small exchange to practice first.',
    guidelines: 'Signing is visual. Clear sight lines help the other person see your hands and expressions, and asking their preference respects how they communicate.',
    messenger: 'A conversation gives you a chance to respond, ask a follow-up, and see how signs fit together in context.',
    messengerClips: 'A draft animation can illustrate the conversation. Handshape, movement, and expression still need FSL review before it can be used as a demonstration.',
    language: 'FSL, ASL, and JSL are distinct languages. The labels tell you which language each activity or recording uses.',
    videoPractice: 'Those activities need at least two reviewed clips so you can compare meaningful options. You can use the text activities while clips are pending.',
    communication: 'The other person needs to see your face, hands, and movement to follow visual communication.',
};

const siteSubjectsByAnswer = new Map(Object.entries(siteReplies).map(([id, [answer]]) => [answer, id]));
for (const [id, reason] of Object.entries(siteReasons)) siteSubjectsByAnswer.set(reason, id);

function lastSiteSubject(answer) {
  const last = answer?.split(/\n\n(?=\d+\. )/).at(-1);
  return siteSubjectsByAnswer.get(last?.replace(/^\d+\. /, ''));
}

export function explainSiteReply(turn) {
  const key = lastSiteSubject(turn.answer);
  if (siteReasons[key] && turn.answer !== siteReasons[key]) return [siteReasons[key], ...siteReplies[key].slice(1)];
  if (turn.section?.startsWith('/word?') && /\bsigned recording is still pending\b/i.test(turn.answer)) {
    return ['The entry is available, but a reviewed signed recording hasn’t been added yet. You can still read the examples and use the ASL fingerspelling reference.',
      turn.label, turn.section];
  }
}

const websiteSubjects = new Set(['purpose', 'objectives', 'overview', 'guidelines', 'audience', 'language', 'curriculum']);
const siteAsides = [
  ['objectives', /^(?:(?:what (?:are|is|s)|(?:(?:can|could|would) you )?tell me(?: about)?|list) )?(?:(?:its|the|your) )?(?:main |primary |learning )?(?:objectives?|goals?|aims?)$/],
  ['purpose', /^(?:(?:what (?:is|s)|tell me) )?(?:(?:its|the|your) )?(?:main )?(?:purpose|mission)$|^why (?:was|is) it (?:made|built|created)$/],
  ['audience', /^who (?:is|s|was) (?:it|this|that) (?:made |meant |designed )?for$|^(?:its |the )?(?:target |intended )?audience$/],
  ['guidelines', /^(?:(?:what (?:are|is)|tell me) )?(?:(?:its|the|your) )?(?:practice |signing )?(?:rules|guidelines|etiquette)$/],
  ['language', /^(?:(?:what|which) )?(?:sign )?languages?(?: (?:does it use|does it teach|are used|are taught))?$/],
  ['overview', /^(?:where (?:do|should|can) i (?:start|begin)|how (?:do|can) i get started|what should i try first)$/],
];

export function replyToSiteAside(text, previous) {
  if (!previous || previous.outside) return;
  const subject = lastSiteSubject(previous.answer);
  // Match an elliptical request only while the matching feature is in focus.
  const detail = text.replace(/^(?:(?:and|so|then) )?(?:(?:what|how) about )?/, '').replace(/ please$/, '');
  if (websiteSubjects.has(subject)) {
    const id = siteAsides.find(([, pattern]) => pattern.test(detail))?.[0];
    if (id) return siteReplies[id];
  }
  if (subject === 'messenger' || subject === 'messengerClips') {
    if (/^(?:how (?:does it work|do i use it)|how to use it|how do i (?:reply|send a (?:sign|message))|what (?:is|s) it for|(?:what (?:is|s) )?its purpose)$/.test(detail)) {
      return siteReplies.messenger;
    }
    if (/^(?:(?:(?:its|the) )?(?:recordings?|clips?|animations?|replay|meaning)|can i (?:use it|practice) without (?:recordings?|clips?))$/.test(detail)) {
      return siteReplies.messengerClips;
    }
    if (/^(?:privacy|(?:where|how) are (?:my )?(?:chats|messages) (?:saved|stored))$/.test(detail)) return siteReplies.privacy;
  }
  if (subject === 'privacy' && /^(?:how (?:do|can) i )?(?:clear|delete|remove) (?:it|them|my history)$/.test(detail)) return siteReplies.clearMessenger;
  if (['lesson', 'progress'].includes(subject)) {
    if (/^(?:its |the )?(?:quiz|recognition quiz)$/.test(detail)) return siteReplies.quiz;
    if (/^(?:can i |how (?:do|can) i )?(?:resume|pick up where i left off|continue (?:it|later))$/.test(detail)) return siteReplies.progress;
  }
  if (['practice', 'activities', 'words', 'sentencePractice', 'videoPractice'].includes(subject)) {
    if (/^(?:(?:what )?(?:activities|modes|options)(?: are there)?|what can i (?:do|try) there)$/.test(detail)) return siteReplies.activities;
    if (/^(?:can i )?(?:use it|practice|try it) without (?:recordings?|clips?|videos?)$/.test(detail)) return siteReplies.videoPractice;
  }
}

function feelingChoice(text, clarifying) {
  if (!clarifying && !/^(?:no |actually |i mean(?:t)? |(?:i want to )?say(?:ing)? )| (?:rather|instead)$/.test(text)) return null;
  const choice = text.replace(languageWording, '').trim()
    .replace(/^(?:(?:no|actually|yes|i mean(?:t)?(?: about)?|i (?:want|meant) to|id rather|the sign for) )+/, '')
    .replace(/ +(?:rather|instead|please)$/, '');
  if (/^(?:the second(?: one)?|second(?: one)?|option (?:2|two))$/.test(choice)) return clarifying ? 'sorry' : null;
  if (/^(?:the first(?: one)?|first(?: one)?|option (?:1|one))$/.test(choice)) return clarifying ? 'sad' : null;
  if (/^(?:sorry|(?:say|saying) (?:im )?sorry|apolog(?:y|ize|ise|izing|ising))$/.test(choice)) return 'sorry';
  if (/^(?:sad(?:ness)?|(?:feel|feeling) sad)$/.test(choice)) return 'sad';
  return null;
}

function answerSiteFollowUp(text, previousDestination, location, previousTurn) {
  const clarification = previousTurn?.answer === siteReplies.clarifyFeeling[0];
  if (clarification && /^(?:yes|yeah|either|both|that one)$/.test(text)) {
    return siteReplies.clarifyFeeling;
  }

  const choice = feelingChoice(text, clarification);
  const count = /^(?:how many(?: (?:are there|do (?:you|we) have))?(?: (?:in|for) (?:it|that|this)(?: (?:category|topic|group))?)?|how many (?:examples?|sentences?) (?:does it have|are there for (?:it|that|this))|(?:and )?(?:the )?(?:total|count))$/.test(text);
  const examplesRequest = /^(?:(?:(?:can|could|would) (?:you|i) )?(?:show(?: me)?|give me|see|have) )?(?:(?:an?|some|another|\d+|one|two|three) )?(?:examples?|sentences?)(?: (?:of|for|with|using) (?:it|that|this|that sign|this word))?(?: please)?$/.test(text);
  const practice = /^(?:where|how) (?:can|should|do) (?:i|we) practi[cs]e (?:it|that|this|that sign|this word)$/.test(text);
  const wordInfo = /^(?:what does (?:it|that|this|that sign|this word) mean|is there (?:a|any) (?:video|recording|clip)(?: for (?:it|that|this))?)$/.test(text);
  const sign = /^(?:(?:(?:when|how) (?:(?:can|should|do|would) (?:i|we)|to)|(?:can|could|would) you (?:show|teach) me (?:how to )?|when is (?:the |a )?(?:right|good|best) time to) (?:use|sign|do) (?:it|that|this|that sign|this word)|(?:what about |how about |and )?in (?:asl|fsl|jsl|(?:american|filipino|japanese) sign language))(?: please)?$/.test(text);
  if (!choice && !count && !examplesRequest && !practice && !sign && !wordInfo) return null;

  const previous = isSiteDestination(previousDestination) ? new URL(previousDestination, 'https://silent-gesture.invalid') : null;
  const page = previous ?? location;
  const params = new URLSearchParams(page?.search);
  const topic = params.get('topic');
  const group = browseGroups.find(item => item.id === topic);
  const category = group || catalogTopics.includes(topic);
  const scene = page?.pathname === '/learn' && dailyScenes.find(item => item.id === params.get('scene'));
  const entry = scene ? sceneEntries.get(scene)
    : page?.pathname === '/word' && catalog.find(item => item.id === params.get('id'));
  if (choice && (clarification || (previous && ['sorry', 'sad'].includes(entry?.id)))) {
    return answerSigning(byWord.get(choice), text, previousTurn?.question);
  }
  if (wordInfo) return entry ? answerEntry(entry) : null;
  if (sign) return entry ? answerSigning(entry, text, previousTurn?.question) : null;
  if (count) {
    if (entry) {
      const count = examplesFor(entry).length;
      return [`I have ${count} example ${count === 1 ? 'sentence' : 'sentences'} for ${entry.word}.`, `Open ${entry.word}`, wordTarget(entry)];
    }
    if (page?.pathname === '/library' || page?.pathname === '/sentences') {
      const unit = page.pathname === '/library' ? 'words' : 'examples';
      return answerInventory(`how many ${unit}${category ? ' in this category' : ''}`, page);
    }
    return siteReplies.countPrompt;
  } else if (examplesRequest) {
    if (entry && examplesFor(entry).length) {
      const index = Number(params.get('example'));
      if (index && /\banother\b/.test(text)) {
        const sentence = examplesFor(entry)[index];
        return sentence ? answerExample({ entry, sentence, index })
          : [`That was the last example I have for ${entry.word}. You can see them together in the Sign Library.`,
            `Open ${entry.word}`, wordTarget(entry)];
      }
      return answerWordExamples(entry, text);
    }
    if (group) return [group.cue, `Open ${group.label} examples`, topicTarget(group.id, '/sentences')];
    if (category) return answerTopicExamples(topic, text);
  } else if (practice && (entry || ['/learn', '/library', '/sentences', '/practice'].includes(page?.pathname))) {
    const practiceScene = !params.has('example') && (scene || signScenes.get(entry));
    if (practiceScene && ['', 'ASL'].includes(requestedLanguage(previousTurn?.question))) {
      return answerScene(practiceScene, text);
    }
    return page.pathname === '/sentences' || params.has('example') ? siteReplies.sentencePractice : siteReplies.practice;
  }
  return null;
}

export function findSiteReply(text, location, previousDestination, previousTurn) {
  if (!text) return null;
  const onWord = /^\/word\/?$/.test(location?.pathname ?? '');
  const exactExample = examples.get(text);
  if (exactExample) return answerExample(exactExample);
  const followUp = answerSiteFollowUp(text, previousDestination, location, previousTurn);
  if (followUp) return followUp;
  const inventory = answerInventory(text, location);
  if (inventory) return inventory;

  const signing = asksForSign(text);
  const target = cleanTarget(lookupTarget(text));
  const requestedExample = signing ? findExample(target) : examples.get(target);
  if (requestedExample) return answerExample(requestedExample);
  const exampleQuestion = /\b(?:sentences?|examples?|phrases?)\b/.test(text);
  const usageTarget = usageQuestion.test(text) && text.match(/\buse (.+)$/)?.[1];
  const word = byWord.get(target) ?? byWord.get(cleanTarget(usageTarget || undefined));
  const wordInfo = /\b(?:meaning of|what does .+ mean|video for|recording for|fingerspell\w*)\b/.test(text);
  if (word) return (signing || usageTarget) && !wordInfo ? answerSigning(word, text) : answerEntry(word);

  const sceneName = text.replace(/^(?:(?:can (?:you|i) )?(?:open|show(?: me)?|watch|find) (?:the )?|(?:where is|where can i find) (?:the )?)/, '')
    .replace(/ (?:scene|activity|lesson)$/, '');
  const scene = dailyScenes.find(item => [item.label, item.title].some(name => normalizeQuestion(name) === sceneName));
  if (scene && scene.id !== 'first-hello') return answerScene(scene, text);
  if (signing && !wordInfo && !exampleQuestion) {
    const contextual = situationWords.find(([, wording]) => wording.test(target || text))?.[0];
    if (contextual) return answerSigning(byWord.get(contextual), text);
    if (/\b(?:feel|felt) bad\b/.test(text)) {
      return siteReplies.clarifyFeeling;
    }
  }

  const fragmentWord = text.match(/^(?:(?:word|meaning|sign) (?:for |of )?(.+)|(.+) (?:word|meaning|sign))$/);
  const namedWord = fragmentWord && byWord.get(fragmentWord[1] ?? fragmentWord[2]);
  if (namedWord) return answerEntry(namedWord);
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
  if (feature && /\b(extra credit|(?:course|school|final) grades?|certificates?|pricing|fees?|refunds?|subscriptions?)\b/.test(text)) return siteReplies.unavailable;
  const topic = topics.find(([name, clue]) => catalogTopics.includes(name) && clue.test(text))?.[0];
  const group = namedBrowseGroup(text);
  if (group && (!feature || ['library', 'sentences'].includes(feature))
      && /\b(?:examples?|sentences?|words?|signs?|vocabulary|browse|open)\b/.test(text)) {
    if (exampleQuestion) return [group.cue, `Open ${group.label} examples`, topicTarget(group.id, '/sentences')];
    const words = entriesForBrowseTopic(group).map(entry => entry.word);
    return [`The ${group.label} group covers ${group.topics.map(topicLabel).join(', ')}. It has ${words.length} entries, including ${words.slice(0, 4).join(', ')}.`,
      `Browse ${group.label}`, topicTarget(group.id)];
  }
  if (exampleQuestion && (!feature || feature === 'sentences')) {
    const exampleSubject = text.match(/\b(?:examples?(?: sentences?)?|sentences?|phrases?) (?:for|with|using|about|under|of) (?:the word )?(.+)$/)?.[1];
    if (exampleSubject) {
      const subject = exampleSubject.replace(/\b(?:please|(?:in )?here|on (?:the |this )?(?:site|website|sentences page))$/g, '').trim();
      const entry = byWord.get(subject);
      if (entry && examplesFor(entry).length) return answerWordExamples(entry, text);
      const category = subject.replace(/^the /, '').replace(/ (?:category|topic|signs)$/, '');
      const selectedTopic = exactTopic(category);
      return selectedTopic ? answerTopicExamples(selectedTopic, text) : siteReplies.missingExample;
    }
    const targets = [...byWord].filter(([name]) => ` ${text} `.includes(` ${name} `));
    targets.sort((first, second) => second[0].length - first[0].length);
    const entry = targets[0]?.[1];
    const sentence = entry && examplesFor(entry)[0];
    if (sentence) return answerWordExamples(entry, text);
  }

  const askingToBrowse = /\b(signs? for|vocabulary|topics?|categories|browse|words? (?:for|about))\b/.test(text);
  if (topic && exampleQuestion && (feature === 'sentences' || (!feature && /\bexamples?\b/.test(text)))) {
    return answerTopicExamples(topic, text);
  }
  if (!exampleQuestion && /\b(?:list|what|which|show)\b.*\b(?:words?|signs?|vocabulary|entries)\b/.test(text) && (!feature || feature === 'library')) {
    if (topic) return answerTopicWords(topic);
    if (/\b(?:all|every) (?:the )?(?:words?|signs?|vocabulary|entries)(?: in (?:the )?(?:sign )?library| here)?$/.test(text)) {
      const groups = catalogTopics.map(name => `${topicLabel(name)}: ${catalog.filter(entry => entry.topic === name).map(entry => entry.word).join(', ')}`);
      return [[`Here are all ${catalog.length} entries in the Sign Library.`, ...groups].join('\n'), 'Open the Sign Library', '/library'];
    }
  }
  const topicFragment = text.replace(/^(?:what about|show me|(?:the )?(?:topic|category|words|signs|vocabulary)(?: for| under)?) /, '')
    .replace(/ (?:topic|category|words|signs|vocabulary)$/, '');
  const namedTopic = exactTopic(topicFragment);
  if (namedTopic && (topicFragment !== text || !byWord.has(text)) && (!feature || feature === 'library')) return answerTopicWords(namedTopic);
  if (topic && (askingToBrowse || feature === 'sentences') && (!feature || ['library', 'sentences'].includes(feature))) {
    const path = exampleQuestion ? '/sentences' : '/library';
    return [`You can browse ${topic.toLowerCase()} ${exampleQuestion ? 'examples' : 'signs'} by topic.`, `Open ${topic}`, `${path}?${new URLSearchParams({ topic })}`];
  }
  if (signChoice.test(text) && /\b(?:if|when|to)\b/.test(text)) return siteReplies.missingWord;
  if (feature) return siteReplies[feature];
  const standalone = byWord.get(text);
  if (standalone && !/^(?:family|friend|again|home|work|learn|help|sorry)$/.test(text)) return answerEntry(standalone);
  if (target && !/^(?:a |the )?(?:sign language|sign|word|words|letter|sentence)$/.test(target)) {
    return siteReplies.missingWord;
  }
  if (/\b(silent gesture|(?:this|your) (?:website|site))\b/.test(text)) {
    return ['Which part of Silent Gesture do you mean? I can help with First Hello, the Sign Library, Sentences, or the Practice Notebook.', 'Explore Learn', '/learn'];
  }
  return null;
}
