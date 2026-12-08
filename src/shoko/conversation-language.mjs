// Shared by the site guide and Sign Messenger. Interpret text for routing only.
const replacements = [
  [/\b(?:pls|plz)\b/g, 'please'],
  [/\b(?:wanna|gonna|gotta)\b/g, word => ({ wanna: 'want to', gonna: 'going to', gotta: 'have to' })[word]],
  [/\b(?:paki\s*(?:ulit|uulit)|paulit(?: nga)?|ulitin(?: mo)?)\b/g, 'repeat that'],
  [/\b(?:di|hindi) ko (?:na )?(?:gets|intindihan|naiintindihan)\b/g, 'i dont understand'],
  [/\bsaan (?:ako |ko )?(?:pwede(?:ng)? |puwede(?:ng)? )?(?=(?:mag )?practi[cs]e\b)/g, 'where can i '],
  [/\b(?:nasaan|saan) (?:ang |yung |ko makikita )?/g, 'where is '],
  [/\b(?:paano|papaano) (?:ko |ba )?(?=(?:sign|practice|mag sign|mag practice|i sign|isign)\b)/g, 'how can i '],
  [/\b(how can i) i sign\b/g, '$1 sign'],
  [/\b(?:mag sign|isign)\b/g, 'sign'],
  [/\b(?:mag practice|magpraktis)\b/g, 'practice'],
  [/\b(?:sign ng|sign para sa)\b/g, 'sign for'],
  [/\b(?:tulungan mo (?:ako|ko)|patulong|pahingi ng tulong)\b/g, 'help me'],
  [/\b(?:turuan mo (?:ako|ko)|paturo|paturuan)\b/g, 'teach me'],
  [/\b(?:ang ibig kong sabihin(?: ay)?|ibig kong sabihin(?: ay)?|ang tinutukoy ko(?: ay)?)\b/g, 'i mean'],
  [/\b(?:hindi|di|ayoko|ayaw) (?:ko(?:ng)? )?(?:gusto(?:ng)? )?(?=(?:matuto|mag aral|mag code|coding|programming)\b)/g, 'i dont want to '],
  [/\b(?:gusto ko(?:ng)?|nais ko(?:ng)?)\b/g, 'i want to'],
  [/\b(?:interested ako|curious ako|trip ko|mahilig ako(?:ng)?|hilig ko|enjoy ko)\b/g, 'im interested in'],
  [/\b(?:mag aral|nag aaral|pag aaral|magaral)\b/g, 'study'],
  [/\b(?:matuto|matutunan|pagkatuto)\b/g, 'learn'],
  [/\b(?:mag code|mag coding|mag program)\b/g, 'coding'],
  [/\b(?:mga bagong (?:bagay|paksa)|bagong kaalaman)\b/g, 'new things'],
  [/\b(?:pagkain at inumin|pagkain|alagang hayop|mga hayop|araw araw na buhay|pamilya|paaralan|damdamin|bakasyon)\b/g, word => ({
    'pagkain at inumin': 'food and drink', pagkain: 'food', 'alagang hayop': 'pets', 'mga hayop': 'animals',
    'araw araw na buhay': 'daily life', pamilya: 'family', paaralan: 'school', damdamin: 'feelings', bakasyon: 'holidays',
  })[word]],
  [/^(?:pwede|puwede) ba (?:tayong |tayo mag )?mag usap tungkol sa /, 'can we talk about '],
  [/^(?:oo|opo)(?: naman)?$/, 'yes'],
  [/^(?:hindi|hinde|ayoko)$/, 'no'],
  [/^salamat(?: po)?$/, 'thank you'],
  [/^kamusta(?: ka)?$|^kumusta(?: ka)?$/, 'how are you'],
  [/^pagod(?: na)? ako(?: ngayong araw)?$/, 'i feel tired'],
  [/^masaya ako$/, 'i feel happy'],
  [/^nalulungkot ako$/, 'i feel sad'],
  [/^(?:gusto kong pag usapan|pag usapan natin)(?: (?:ito|iyan|yan))?$/, 'talk about it'],
  [/^(?:pahinga muna|pahinga lang muna|magpahinga muna(?: ako)?)$/, 'take a break'],
  [/^mag isa lang ako$|^mag isa lang$|^ako lang$/, 'by myself'],
  [/\b(?:pusa|aso|tubig)\b/g, word => ({ pusa: 'cat', aso: 'dog', tubig: 'water' })[word]],
  [/^mamaya$/, 'later'],
  [/^bukas(?: ng umaga)?$/, word => word.includes('umaga') ? 'tomorrow morning' : 'tomorrow'],
];

const concepts = {
  learn: ['learn', 'study', 'discover', 'explore', 'knowledge', 'education'],
  code: ['programming', 'coding', 'code', 'software development'],
};
const verbForms = {
  learning: 'learn', learned: 'learn', studying: 'study', studied: 'study', studies: 'study',
  discovering: 'discover', discovery: 'discover', exploring: 'explore', gained: 'gain', gaining: 'gain',
};
const learningWords = [...concepts.learn, ...Object.keys(verbForms)];
const programmingLanguages = {
  python: 'Python', javascript: 'JavaScript', java: 'Java', typescript: 'TypeScript', ruby: 'Ruby',
  swift: 'Swift', kotlin: 'Kotlin', rust: 'Rust', php: 'PHP',
};
const subjects = {
  ...programmingLanguages,
  programming: 'programming', coding: 'programming', code: 'programming', math: 'math', maths: 'math',
  mathematics: 'math', physics: 'physics', chemistry: 'chemistry', science: 'science', history: 'history',
  reading: 'reading', writing: 'writing', english: 'English', filipino: 'Filipino',
};
const subjectPattern = new RegExp('\\b(?:' + Object.keys(subjects).join('|') + ')\\b', 'g');
const siteSubject = /\b(?:signs?|signing|fsl|asl|jsl|fingerspell\w*|silent gesture|sign language|sign library|sign messenger|practice notebook|first hello|(?:the |this )website)\b/;
const clearChange = /\b(?:switch (?:to|topics?)|change (?:the )?topic|talk about something else|move on to)\b/;
const namedQuestion = /^(?:how|where|what|which|when|why|who|do|did|does|are|is|would|could|can)\b/;

export function conversationalWording(text) {
  return replacements.reduce((wording, [pattern, replacement]) => wording.replace(pattern, replacement), text)
    .replace(/\b((?:how can i|teach me to) sign) (?:for|ang) /g, '$1 ')
    .replace(/\b(learn|study) ng\b/g, '$1 about')
    .replace(/\b(?:po|nga)\b/g, '').replace(/\s+/g, ' ').trim();
}

export function conversationWording(normalized) {
  return conversationalWording(normalized).replace(/^(?:hi |hello |hey )?(?:shoko|shouko) /, '');
}

function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i] && i < a.length) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1)
    || a[i] === b[i + 1] && b[i] === a[i + 1] && a.slice(i + 2) === b.slice(i + 2);
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  return shorter.slice(i) === longer.slice(i + 1);
}

function hasConcept(text, concept, allowTypo) {
  const spelling = concept === 'learn' ? learningWords : concepts.code;
  return text.split(' ').some(token => {
    const word = verbForms[token] ?? token;
    return concepts[concept].includes(word) || allowTypo && word.length >= 5
      && spelling.some(term => term.length >= 5 && oneEdit(word, term));
  });
}

// Match the speech act separately from the subject. A similar topic must never override “don’t”, a question, or a correction.
export function learningIntent(text, previous) {
  if (siteSubject.test(text) || clearChange.test(text) || /\b(?:homework|assignment)\b/.test(text) && !/\b(?:learning|studying|programming|coding)\b/.test(text)) return;
  const correction = text.match(/^(?:actually )?(?:i (?:mean|meant)|what i meant was|in other words|not exactly) (.+)$/);
  const wording = (correction?.[1] ?? text).replace(/^(?:actually|honestly|well|personally) /, '').replace(/ (?:please|now)$/, '');
  const suggestion = /^(?:how about|what about|what if|why not|maybe|perhaps|instead|we could)\b/.test(wording);
  const mentions = [...new Set([...wording.matchAll(subjectPattern)].map(([term]) => subjects[term]))];
  const specific = mentions.filter(subject => subject !== 'programming');
  const coding = /\bsoftware development\b/.test(wording) || hasConcept(wording, 'code', false) || specific.some(subject =>
    Object.hasOwn(programmingLanguages, subject.toLowerCase()));
  const interest = /^(?:i (?:really |quite )?(?:like|love|enjoy|prefer)|(?:im|i am) (?:into|interested in|passionate about|a fan of|curious about|keen on))\b/.test(wording);
  const goal = /^(?:i (?:really )?(?:want to|wish to|hope to|need to|plan to|intend to|aim to|would like to|am trying to)|id like to|im (?:trying to|looking to))\b/.test(wording);
  const request = /^(?:(?:can|could|would|will) you (?:please )?|please )?(?:help (?:me|us)|teach (?:me|us)|show (?:me|us) how|explain|walk me through|i (?:need|want|could use) (?:some )?help)\b/.test(wording);
  const difficulty = /^(?:im (?:struggling|confused|having trouble)|i (?:have trouble|dont understand|dont know how|am struggling)|its? (?:hard|difficult) for me)\b/.test(wording);
  const negative = /^(?:i (?:really )?(?:dont|do not|dislike|hate|no longer)|im not (?:into|interested in)|i am not (?:into|interested in))\b/.test(wording);
  const past = /^(?:i used to|i (?:liked|loved|enjoyed|wanted)|i was (?:interested in|into))\b/.test(wording);
  const hypothetical = /^(?:i wish (?!to\b)|if i (?:could|wanted|liked)\b|suppose i\b)/.test(wording);
  const uncertain = /^(?:i (?:think|believe|guess|suppose)|in my opinion|probably|maybe|perhaps|(?:im |i am )?not sure|it seems)\b/.test(wording);
  const question = !request && namedQuestion.test(wording);
  const act = (difficulty && 'difficulty') || (negative && 'negative') || (past && 'past') || (hypothetical && 'hypothetical')
    || (request && 'help') || (question && 'question') || (interest && 'interest') || (goal && 'goal') || (uncertain && 'uncertain');
  const learning = hasConcept(wording, 'learn', Boolean(act) && !question);
  if (!coding && !learning && !specific.length && !(act && hasConcept(wording, 'code', !question))) return;
  const unlisted = wording.match(/\b(?:learn(?:ing)?|study|studying) (?:more )?about ([a-z]+(?: [a-z]+){0,4})$/)?.[1];
  const subject = specific.join(' and ') || (coding || hasConcept(wording, 'code', Boolean(act) && !question) ? 'programming'
    : unlisted && !/^(?:new |it$|this$|that$|things?\b)/.test(unlisted) ? unlisted : '');
  const language = specific.length === 1 && Object.hasOwn(programmingLanguages, specific[0].toLowerCase());
  const base = { subject, coding: coding || subject === 'programming', language, act };
  if (correction && previous?.subject !== undefined && subject) return { ...base, act: 'correction' };
  if (previous?.coding && specific.length > 1 && /\bor\b/.test(wording) && (suggestion || !act)) return { ...base, act: 'clarify' };
  if (previous?.coding && subject && language && (suggestion || wording === subject.toLowerCase())) return { ...base, act: 'follow-up' };
  if (specific.length && language && !learning && !act) return;
  if (question) {
    if (/^(?:do|did|would) you .*\b(?:like|learn|study|prefer)\b/.test(wording)) return base;
    if (/^(?:how (?:can|could|do|should) (?:i|we) (?:(?:start|begin) )?(?:learn(?:ing)?|study|cod(?:e|ing))|(?:what|which).*\b(?:should i learn|can i learn|learn first))\b/.test(wording)) return { ...base, act: 'help' };
    return;
  }
  if (!act || !learning && !subject) return;
  return base;
}

export function learningFollowUp(text, previous, prompt) {
  if (!previous || namedQuestion.test(text) || siteSubject.test(text) || clearChange.test(text)
      || /\b(?:change|skip|stop|leave|go home|another example|something else|a different topic)\b/.test(text)
      || /^(?:i feel|im feeling|i am feeling|i feel like)\b/.test(text)) return;
  if (/^(?:im not sure|not sure|i dont know|maybe|idk)(?: yet)?$/.test(text)) {
    return { ...previous, act: 'unsure' };
  }
  if (!/^(?:what would you like to (?:make or practice|learn)|which part would you like help with|what part are you stuck on|what do you like most about)\b/i.test(prompt)
      || !/^(?:(?:the |a |an |my )?[a-z][a-z0-9 ]{0,70})$/.test(text)
      || /^(?:yes|no|sure|okay|thanks|bye|hi|hello|help|what about|show |tell |please )\b/.test(text)) return;
  if (/\b(?:school|pet|family|lunch|tomorrow|holiday|yesterday|sorry|water|sister|brother)\b/.test(text)) return;
  return { ...previous, act: 'continue' };
}

export function learningReply(intent) {
  const { act, subject, coding, language } = intent;
  const about = subject ? ' about ' + subject : '';
  switch (act) {
    case 'interest': return [subject ? 'It sounds like you enjoy learning' + about + '.' : 'It sounds like you enjoy learning new things.',
      subject ? 'What do you like most' + about + '?' : 'What do you enjoy learning about?'];
    case 'goal': return [subject ? 'You’d like to learn' + about + '.' : 'You’d like to learn something new.',
      coding && !language ? 'Which programming language would you like to learn?' : 'What would you like to learn first?'];
    case 'help':
    case 'difficulty': return [subject ? 'We can talk about what you need help with in ' + subject + '.' : 'We can take it one step at a time.',
      'Which part would you like help with?'];
    case 'negative': return ['Okay. We can talk about something else.', 'What would you like to talk about next?'];
    case 'past': return ['That used to interest you.', 'What do you enjoy learning about now?'];
    case 'hypothetical': return ['It can take time to find something you enjoy learning.', 'Is there anything you’re curious about?'];
    case 'uncertain': return ['It sounds like you’re still deciding.', 'Would you like to explore that subject or talk about something else?'];
    case 'correction': return ['Got it. You meant ' + subject + '.', 'What would you like to learn' + about + '?'];
    case 'follow-up': return [subject + ' is the language you have in mind.', 'What would you like to make or practice with it?'];
    case 'clarify': return ['You’re considering more than one language.', 'Which one would you like to start with?'];
    case 'unsure': return ['Take your time.', 'Would you like me to suggest a starting point?'];
    case 'continue': return ['Let’s use that as an example.', 'Would you like to practice telling me more about it?'];
    case 'question': return [coding ? 'I’m here to practice signing. We can use programming as a conversation topic.'
      : 'I enjoy learning new signs and practicing them in conversation.', 'What do you enjoy learning about?'];
  }
}
