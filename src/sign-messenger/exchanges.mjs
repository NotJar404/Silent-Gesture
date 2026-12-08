import { browseTopics, catalog, topicLabel } from '../library/sign-examples.mjs';
import { normalizeQuestion } from '../shoko/shoko-site-guide.mjs';
import { changeTopicRequest, exampleRequest, shoyaReplyId } from './recordings.mjs';

const categories = [...new Set(catalog.map(entry => entry.topic))];
const browseGroups = new Map(browseTopics.filter(group => !categories.includes(group.id)).map(group => [group.id, group]));
export const messengerTopics = [...browseGroups.keys(), ...categories];
export const messengerTopicLabel = topic => browseGroups.get(topic)?.label ?? topicLabel(topic);
export const topicScope = topic => browseGroups.get(topic)?.topics ?? [topic];

const topicNames = new Map(messengerTopics.flatMap(id => [id, messengerTopicLabel(id)].map(name => [normalizeQuestion(name), id])));
for (const [name, id] of Object.entries({
  conversations: 'conversation', 'daily living': 'daily-life', 'daily activities': 'daily-life',
  'time and routines': 'time-routines', 'time and routine': 'time-routines', routine: 'time-routines', routines: 'time-routines',
  'daily routine': 'time-routines', 'daily routines': 'time-routines',
  'everyday life': 'daily-life', 'everyday activities': 'Everyday',
  family: 'People', friends: 'People', 'family and friends': 'People', relatives: 'People',
  'food and drink': 'Food', 'food and drinks': 'Food', meals: 'Food', lunchtime: 'Food', 'lunch time': 'Food', classroom: 'School',
  introductions: 'Greetings', emotions: 'Feelings', moods: 'Feelings', pets: 'Animals', counting: 'Numbers',
  'questions and answers': 'Questions & Answers', questions: 'Questions & Answers',
  'baby and care': 'Baby & Care', 'baby care': 'Baby & Care', childcare: 'Baby & Care', celebrations: 'Holidays',
})) topicNames.set(name, id);

const change = /^(?:(?:okay|actually|now|instead) )*(?:(?:(?:can|could|may|should|shall) we|(?:can|could|would) you|lets|i (?:want|would like|would love|prefer)|id (?:like|rather|love)) (?:please )?(?:to )?)?(?:(?:talk|chat|learn|have a conversation) about|(?:switch|change)(?: the (?:topic|subject)| topics?)? to|move on to|(?:go|switch) back to) (.+)$/;
const preference = /^(?:i (?:want|would like|prefer)|id (?:like|rather|prefer)|lets do) (?:to )?(?:about )?(.+)$/;
const alternative = /^(?:what about|how about|instead lets do) (.+)$/;
const availableTopicsRequest = /^(?:what|which) (?:other )?(?:topics?|categories) (?:can we (?:talk|chat) about|(?:are|do you have) (?:available|there))$/;
const currentSubject = /^(?:it|that|this|what (?:happened|you said)|how (?:i|we) (?:feel|felt))$/;

function tidyTopic(text) {
  return text.replace(/^(?:the |a )?(?:topic (?:of|about|on) |category (?:of|about|for) )?(?:the |our )?/, '')
    .replace(/(?: (?:instead|now|next|please|pls|this time|for a bit|if thats okay))+$/, '')
    .replace(/ (?:topic|category)$/, '');
}

export function topicRequest(text, previous, words) {
  if (changeTopicRequest.test(text) || availableTopicsRequest.test(text)) return { choose: true };

  const name = tidyTopic(text);
  const named = topicNames.get(name);
  if (named && (previous?.chooseTopic || previous?.groupChoice || !words.has(name))) {
    return { topic: named, fromGroup: previous?.groupChoice && topicScope(previous.topic).includes(named),
      tentative: !browseGroups.has(named) && !previous?.chooseTopic && !previous?.groupChoice };
  }

  const requested = text.match(change)?.[1];
  const suggested = text.match(preference)?.[1] ?? text.match(alternative)?.[1];
  const target = tidyTopic(requested ?? suggested ?? '');
  const next = topicNames.get(target);
  if (next) return { topic: next, tentative: !requested && alternative.test(text) };
  if (!requested || currentSubject.test(target)) return;
  const word = words.get(target);
  return word ? { topic: word.topic, word } : /\blearn about\b/.test(text) ? undefined : { unsupported: true };
}

const categoryCues = [
  ['Holidays', /\b(?:holidays?|christmas|new year|halloween|birthdays?|celebration)\b/],
  ['Animals', /\b(?:animals?|pets?|cats?|dogs?|rabbits?|birds?|fish)\b/],
  ['People', /\b(?:family|siblings?|parents?|mother|father|sister|brother|relatives)\b/],
  ['School', /\b(?:teachers?|students?|school|classroom|classmates?|homework|assignment|classes)\b/],
  ['Baby & Care', /\b(?:babies|baby|childcare|diapers?)\b/],
  ['Food', /\b(?:meals?|foods?|lunch|breakfast|dinner|rice|drinks?)\b/],
  ['Feelings', /\b(?:feelings?|emotions?|worried|scared|sad|happy)\b/],
  ['Numbers', /\b(?:numbers?|counting|count to)\b/],
  ['Needs', /\b(?:asking for help|asking someone to slow down|help with signing)\b/],
  ['Greetings', /\b(?:greetings?|introductions?|introduce (?:myself|yourself))\b/],
  ['Everyday', /\b(?:work|job|commute)\b/],
  ['Time', /\b(?:time (?:to meet|for practice)|schedule|meeting time)\b/],
];

export function topicForQuestion(text) {
  if (!/^(?:what|whats|when|where|who|why|how|do|does|did|is|are|can|could|would|have|should|tell me)\b/.test(text)) return;
  const matches = categoryCues.filter(([, cue]) => cue.test(text));
  return matches.length === 1 ? matches[0][0] : undefined;
}

export function conversationDeparture(text, previous, words, suggested) {
  if (!previous || previous.chooseTopic || previous.groupChoice || (previous.showSign && !previous.prompt)) return;
  const scope = previous.pet || previous.discussedAnimal || previous.exchange === 'pet-have' ? ['Animals']
    : previous.conversationContext?.activity === 'lunch' ? ['Food', 'School', 'People', 'Time', 'Everyday', ...topicScope(previous.topic)]
    : topicScope(previous.topic);
  const entry = words.get(text.replace(/^(?:what|how) about /, ''));
  if (!suggested && ['Greetings', 'Questions & Answers', 'Needs', 'Numbers', 'Time'].includes(entry?.topic)) return;
  const next = suggested ?? entry?.topic ?? topicForQuestion(text);
  if (!next || topicScope(next).some(topic => scope.includes(topic))) return;
  const foregrounded = previous.exchange || previous.conversationContext || previous.prompt;
  if (!foregrounded) return;
  // A standalone sign can be an answer to an open question. Only intercept it when the active exchange points elsewhere.
  if (entry && !suggested && !previous.pet && !previous.discussedAnimal && !previous.exchange && !previous.conversationContext) return;
  return { topic: next, subject: scope[0] === 'Animals' ? 'pets' : messengerTopicLabel(previous.topic) };
}

const lunchCheck = /^(?:(?:did (?:you|we)|have you|you (?:already|did)) )?(?:already )?(?:eat|eaten|ate|have|had|take|taken|took|finish|finished)(?: (?:your|some|a|the|anything for|anything at|for|at))? lunch$/;
const mealCheck = /^(?:did you|have you|you already) (?:already )?(?:eat|eaten)$/;

// Format clock times before punctuation is removed for intent matching.
export function formatClockTimes(text) {
  return text.replace(/(?<!:)\b(\d{1,2})(?:\s*:\s*(\d+))?\s*([ap])\.?\s*m\b\.?|(?<!:)\b(\d{1,2}):(\d{2})\b(?!\s*[ap]m\b|:)/gi,
    (match, hour12, minutes12, period, hour24, minutes24) => {
      const hour = Number(hour12 ?? hour24);
      const minutes = minutes12 ?? minutes24 ?? '00';
      if (minutes.length !== 2 || Number(minutes) > 59 || (hour12 ? hour < 1 || hour > 12 : hour > 23)) return match;
      if (hour12) return `${hour}:${minutes} ${period.toLowerCase()}m`;
      return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'am' : 'pm'}`;
    });
}

const animals = catalog.filter(entry => entry.topic === 'Animals');
const animalNames = new Map(animals.flatMap(entry => {
  const name = normalizeQuestion(entry.word);
  return [[name, entry], [name + 's', entry], ...(name === 'fish' ? [['fishes', entry]] : [])];
}));
const animalSighting = /^(?:i|we) (?:saw|met|spotted) (?:(a|an|one|two|three|four|five|some|\d+) )?([a-z]+)(?: (?:at|in|near|by) (?:the |my |our )?(home|school|park|garden|yard|farm|house))?$/;
const animalLiking = /^(?:(?:do|dont|would|wouldnt|did|didnt) you |you (?:(?:dont|do) )?)(?:(?:actually|also|still|really|not) )?(?:like|love) (?:a |an |the )?([a-z]+)(?: (?:too|as well|at all))?$/;
const animalTraits = [
  ['cute', /\b(?:cute|cuteness|adorable|adorable faces?)\b/],
  ['friendly', /\b(?:friendly|friendliness|affectionate|affection)\b/],
  ['playful', /\b(?:playful|playfulness|playing|energetic)\b/],
  ['quiet', /\b(?:quiet|calm|gentle|quietness|calmness)\b/],
  ['loyal', /\b(?:loyal|loyalty)\b/],
];

const exchanges = [
  ['food-lunch', 'Food', /\b(?:what (?:did|do|would|should) (?:you|we) (?:usually |normally )?(?:bring|have|eat)|(?:i|we) (?:usually |normally )?(?:brought|bring|had|have|ate|eat|want|would like))\b.*\b(?:lunch|rice|food)\b|\bwhat(?:s| is) for lunch\b/,
    'I’d bring rice for lunch. Would you like some water with it?', ['rice', 'lunch', 'water'], ['Yes, please', 'No thanks']],
  ['food-drink', 'Food', /\bwhat (?:do|would) you (?:usually |normally )?(?:like to )?drink\b.*\b(?:food|meal|lunch|rice)\b/,
    'I’d have water with lunch. What do you usually like to drink with lunch?', ['water', 'drink', 'lunch'], ['Water', 'Milk']],
  ['school-book', 'School', /\b(?:what (?:are|do|did) you (?:read|reading)|(?:i|we) (?:like to read|am reading|read|brought a book)|(?:which|what) book)\b/,
    'I’d like to read with you. Would you rather read quietly or write notes about the book?', ['read', 'write', 'book'], ['Read quietly', 'Write notes']],
  ['school-help', 'School', /\b(?:need|want|could use|looking for) (?:some )?(?:help|a hand)\b.*\b(?:homework|assignment|school|class)\b|\b(?:can|could|would) you (?:please )?(?:help (?:me|us)|give (?:me|us) a hand) (?:with|do) (?:my |our |the )?(?:homework|assignment)\b/,
    'Of course. Is it the reading or the writing that you need help with?', ['help', 'homework', 'read', 'write'], ['Reading', 'Writing']],
  ['feelings-tired', 'Feelings', /\b(?:i am|im|i feel|feeling) (?:really |a little )?(?:tired|worried|sad)\b/,
    'Thank you for telling me. Would you like to talk about what happened, or take a short break?', ['thanks', 'tired', 'wait'], ['Talk about it', 'Take a break']],
  ['time-plans', 'Time', /\b(?:can|should|could|shall) we (?:meet|talk|visit)\b.*\b(?:tomorrow|today|later|morning|night)\b|\bwhat (?:are|do) you (?:doing|do) tomorrow\b/,
    'We could talk tomorrow. Would morning work for you, or would later be better?', ['tomorrow', 'morning', 'later'], ['Morning', 'Later']],
  ['everyday-home', 'Everyday', /\b(?:im|i am|were|we are) (?:going|heading|leaving for) home\b|\b(?:want to|need to|have to|shall we|can we) (?:go|head|get) home\b/,
    'Okay. Would you like me to wait, or should I say goodbye here?', ['go', 'home', 'wait', 'goodbye'], ['Please wait', 'Goodbye']],
  ['holiday-plans', 'Holidays', /\b(?:what (?:are|do|did|would|will) (?:you|we)|how (?:do|will|would) (?:you|we)|do you celebrate|(?:i|we) (?:want|plan|are going))\b.*\b(?:christmas|new year|halloween|birthday|holidays?|celebrate)\b/,
    'I’d keep it small, maybe a visit with family. Would you rather visit someone or have a party?', ['visit', 'family', 'party'], ['Visit family', 'Have a party']],
  ['care-baby', 'Baby & Care', /\b(?:the|my) baby (?:is|has started|started) (?:crying|sleeping)\b|\b(?:can|could) (?:you|we) (?:hold|feed) the baby\b/,
    'I can help. Do you think the baby needs milk, or is it time for a nap?', ['help', 'baby', 'milk', 'nap'], ['Needs milk', 'Time for a nap']],
  ['needs-repeat', 'Needs', /\b(?:i (?:dont|didnt|couldnt) (?:understand|catch|get) (?:that|it)|(?:can|could|would) you (?:sign|say) (?:that |it )?(?:again|more slowly)|(?:(?:can|could|would) you |please )(?:sign|go) (?:a bit |a little |more )?(?:slower|slowly)|slow down)\b/,
    'Of course. I can repeat the last message. Would you like to see one sign at a time?', ['again', 'slow', 'understand'], ['One sign at a time', 'Show me another example']],
  ['numbers-count', 'Numbers', /\b(?:lets|can we|could we|i want to) (?:practice )?count(?:ing)?\b/,
    'Let’s count something together. We could count books or cups. Which would you choose?', ['number-1', 'number-2', 'book'], ['Books', 'Cups']],
  ['questions-help', 'Questions & Answers', /^(?:(?:can|could|may) i|i (?:want(?:ed)?|would like) to|id like to) ask (?:you )?(?:something|(?:a |one )?question)$/,
    'Of course. Take your time. What would you like to ask?', ['yes', 'what'], []],
  ['greet', 'Greetings', /^(?:hello|hi|hey)(?: there| shoko)?$|^(?:how are you|howre you)(?: doing| today)?$/,
    'Hi. I’m glad you’re here. How are you feeling today?', ['hello', 'how-are-you'], ['I feel happy', 'I feel tired']],
];

export function startCategoryExchange(topic) {
  const exchange = exchanges.find(([, category]) => category === topic);
  if (!exchange) return;
  const [id, , , answer, signs, choices] = exchange;
  if (topic === 'Needs') return makeTurn('If you need help following a sign, you can ask me to repeat it. Would you like one sign at a time?',
    signs, ['One sign at a time'], id);
  if (topic === 'Everyday') return makeTurn('Shall we talk about heading home, or about waiting for someone?',
    signs, ['Go home', 'Please wait'], id);
  if (topic === 'Holidays') return makeTurn('What do you like to do for a holiday? Would you rather visit family or have a party?',
    signs, choices, id);
  if (topic === 'Baby & Care') return makeTurn('Let’s imagine we’re looking after a baby. Do you think it’s time for milk or a nap?',
    signs, choices, id);
  return makeTurn(answer, signs, choices, id);
}

const continuations = {
  'food-lunch': [[/^(?:yes(?: please)?|yeah(?: please)?|sure|id like (?:some )?water|water)$/, 'Here you go. What do you usually like to drink with lunch?', ['yes', 'water', 'drink'], 'food-drink'],
    [/^(?:no(?: thanks| thank you)?|nope|not right now|im fine)$/, 'That’s okay. What would you like to eat instead?', ['no', 'eat'], 'food-meal'],
    [/^(?:i|we) (?:usually |often |normally )?(?:have|eat) rice(?: for lunch)?$/, 'We both like rice with lunch. What do you usually like to drink with lunch?', ['rice', 'drink', 'lunch'], 'food-drink']],
  'food-drink': [[/^(?:i (?:like|usually drink|prefer) )?(?:some )?(?:water|milk)(?: with lunch)?$/, 'That sounds good with lunch. What do you usually eat with it?', ['drink', 'lunch', 'eat'], 'food-meal']],
  'food-meal': [[/^(?:i (?:like|eat|want|would like) |id like )?(?:some )?rice(?: for lunch)?$/, 'Rice sounds nice. Do you usually have lunch at home or at school?', ['rice', 'lunch', 'home', 'school']]],
  'school-book': [[/^(?:id (?:rather|prefer to) |i prefer to )?(?:read(?:ing)?(?: quietly)?|on my own)$/, 'Quiet reading sounds nice. What kind of book would you choose?', ['read', 'book'], 'school-book'],
    [/^(?:(?:i (?:like|read|would choose)|id (?:choose|read)) )?(?:a |some )?(?:comic(?: books?)?|manga|(?:a )?novel|mystery(?: (?:book|story))?|(?:a )?story(?: book)?|picture books?)$/, 'That sounds fun to read. Do you usually do that on your own or with a classmate?', ['book', 'read', 'friend'], 'school-partner'],
    [/^(?:id (?:rather|prefer to) )?(?:write(?: notes)?|writing|notes)$/, 'We could each write down a favorite part and share it. What would you write first?', ['write', 'read']]],
  'school-help': [[/^(?:(?:im stuck on|i need help with) )?(?:the )?(?:reading|read)(?: part| assignment)?$/, 'Let’s look at the book together. Which part was hard to understand?', ['read', 'book', 'understand']],
    [/^(?:(?:im stuck on|i need help with) )?(?:the )?(?:writing|write)(?: part| assignment)?$/, 'Let’s start with a short note. What do you want it to say?', ['write', 'help'], 'school-writing']],
  'school-writing': [[/\b(?:write|note|say|about)\b.*\b(?:family|friend|school|teacher|class)\b/, 'You could introduce the people in your note first. Who would you like to tell me about?', ['write', 'who', 'family'], 'school-note-person']],
  'school-note-person': [[/^(?:(?:id like to write|i want to write) about )?(?:(?:my|a|the) )?(?:friend|brother|sister|mom|dad|mother|father|teacher|classmate)$/, 'You could start by saying who they are. What do you enjoy doing together?', ['write', 'who', 'what']]],
  'feelings-tired': [[/^(?:(?:id rather|i (?:want|need) to) )?(?:take a (?:short )?break|a break|rest)$/, 'Okay. Take your time. I’ll be here when you’re ready.', ['okay', 'wait']],
    [/^(?:(?:id (?:like to|rather)|i (?:want|would like) to|lets|(?:can|could) we) )?(?:talk(?: about (?:it|that|this|what happened|how i feel)| it (?:through|over))?|(?:tell you|share) what happened)$/, 'I’m listening. What happened?', ['what'], 'feelings-listen']],
  'feelings-listen': [[/\b(?:argument|argued|fight|fought|disagreement)\b/, 'That sounds upsetting. How are you feeling about it now?', ['sad', 'worried', 'now'], 'feelings-listen']],
  'time-plans': [[/^(?:in the |tomorrow )?morning(?: works(?: for me)?| is better| would be (?:good|better|fine))?$/, 'Tomorrow morning works for our practice. Where would you like to meet?', ['tomorrow', 'morning', 'where'], 'time-place'],
    [/^later(?: is better| works(?: for me)?| would be (?:good|better|fine))?$/, 'Later is fine. What time would work for you?', ['later', 'time', 'when'], 'time-hour']],
  'time-hour': [[/^(?:at |about |around )?(?:[0-9]{1,2}(?: [0-9]{2})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon)(?: oclock| am| pm| in the morning)?$/, 'That time works for our practice. Where would you like to meet?', ['time', 'where'], 'time-place']],
  'time-place': [[/^(?:(?:lets|we could|we can) meet )?(?:at |in |near )?(?:my |your |the )?(?:home|house|school|classroom|library|park)(?: works)?$/, 'Okay, we have a place and a time for our practice. What should we do if one of us is late?', ['okay', 'time', 'when'], 'time-late']],
  'time-confirm': [[/^(?:yes(?: same place)?|same place|sure|that works)$/, 'Okay. See you next time!', ['time', 'goodbye']],
    [/^(?:no(?: thanks)?|somewhere else|a different place)$/, 'Where would you like to meet?', ['where', 'time'], 'time-place']],
  'everyday-home': [[/^(?:(?:can|could|would) you )?(?:please )?wait(?: (?:here|for me))?$/, 'Okay, I’ll wait here. Will you be back soon?', ['okay', 'wait', 'come'], 'everyday-return'],
    [/^(?:(?:i want to|lets) )?go home$/, 'Okay. Will you be coming back later?', ['go', 'home', 'later'], 'everyday-return'],
    [/^(?:goodbye|bye)$/, 'Goodbye. I enjoyed talking with you.', ['goodbye']]],
  'everyday-return': [[/^(?:yes(?: soon)?|(?:ill|i will) be back (?:soon|in a (?:bit|while)|later)|later|soon|in a (?:bit|while))$/, 'Okay. See you when you get back.', ['okay', 'come', 'goodbye']],
    [/^(?:no(?: not today)?|not today|i wont be back today)$/, 'Okay. See you next time!', ['okay', 'goodbye']]],
  'holiday-plans': [[/^(?:(?:id|i would) (?:(?:rather|like to|love to) )?|i (?:want|plan) to )?visit(?:ing)?(?: (?:my |our )?(?:family|parents|grandparents|cousins|relatives|friends)| someone)?$/, 'A family visit sounds nice. Would you bring a gift?', ['visit', 'family', 'gift'], 'holiday-gift'],
    [/^(?:(?:id|i would) (?:rather )?)?(?:have a |a )?party$/, 'A small party would be nice. Who would you invite?', ['party', 'who'], 'holiday-invite']],
  'holiday-invite': [[/^(?:(?:id|i would) invite )?(?:my |our )?(?:friends?|family|parents|sister|brother|classmates?|cousins)$/, 'It would be nice to see them there. What would you like to do together at the party?', ['party', 'friend', 'what']]],
  'holiday-gift': [[/^(?:yes(?: i would)?|(?:id|i (?:would|will)) bring (?:a |some )?(?:little |small )?(?:gift|present)|a gift)$/, 'That’s thoughtful. Who would the gift be for?', ['gift', 'who'], 'holiday-recipient'],
    [/^(?:no(?: i wouldnt)?|no gift)$/, 'That’s okay. A visit gives you time together. When would you go?', ['visit', 'when']]],
  'holiday-recipient': [[/^(?:for |its for |id give it to )?(?:my )?(?:mother|mom|father|dad|sister|brother|friend|teacher)$/, 'I think they’d appreciate that. Would you give it to them before or after the celebration?', ['gift', 'celebrate', 'when'], 'holiday-timing']],
  'holiday-timing': [[/\b(?:before|after)(?: (?:the )?(?:celebration|party|holiday))?$/, 'That sounds like a nice time to give it to them. What would you like to say when you give it?', ['gift', 'when', 'what'], 'holiday-message']],
  'care-baby': [[/\bmilk\b/, 'Let’s get the bottle ready. Could you hold the baby?', ['milk', 'bottle', 'hold'], 'care-hold'],
    [/\b(?:nap|sleep)\b/, 'We can let the baby sleep. Would you like me to hold them for a minute?', ['nap', 'sleep', 'hold'], 'care-hold']],
  'care-hold': [[/^(?:yes(?: please| i can)?|sure|okay|i can hold (?:them|the baby))$/, 'We can do that. Let’s give the baby a quiet minute.', ['hold', 'sleep']],
    [/^(?:no(?: thanks| thank you)?|nope|not right now)$/, 'That’s okay. We can wait and let the baby rest.', ['wait', 'nap']]],
  'needs-repeat': [[/^(?:just )?(?:one (?:sign )?at a time|yes(?: please)?)$/, 'Of course. Which sign would you like to look at first?', ['yes', 'which', 'slow']]],
  'numbers-count': [[/^(?:(?:lets|can we|could we) count (?:the |some )?)?(?:books|cups)$/, 'Let’s start with one, then two. What number comes next?', ['number-1', 'number-2']]],
  'count-next': [[/^(?:three|3)$/, 'Yes, three comes next. What comes after three?', ['yes', 'number-3', 'number-4']]],
  'count-four': [[/^(?:four|4)$/, 'That’s four. Would you like to count something else?', ['number-4', 'what']]],
  greet: [[/^(?:(?:im|i am|doing) )?(?:doing )?(?:well|good|fine)(?: today)? (?:and you|how about you|what about you)$/, 'I’m doing well. I’m glad we get to practice together. What’s going well for you today?', ['okay', 'today', 'what']]],
};

function makeTurn(answer, signIds, choices = [], exchange, extra = {}) {
  const prompt = answer.match(/(?:^|[.!?]\s+)([^.!?]+\?)$/)?.[1];
  return { answer, prompt, signIds, choices, exchange, ...extra };
}

const clockValue = /\b(?:[1-9]|1[0-2]):[0-5]\d [ap]m\b/i;
const invalidClock = /\b\d{1,2}\s*:\s*\d+\b|\b\d{1,2}\s*[ap]\.?\s*m\b/i;
const timePrompt = /^(?:when|what time|what day)\b/i;

const mealActivity = /^(?:(?:i (?:really |usually )?(?:like|enjoy|love|prefer)|(?:what i like|my favou?rite (?:thing(?: to do)?|part)) is|i would say) (?:to )?)?(?:eat(?:ing)?(?: (?:food|lunch|rice|with (?:my )?friends?))?|lunch(?: break| ?time)?|hav(?:e|ing) lunch|food)(?: (?:at school|in school|during (?:the )?break|in the (?:cafeteria|canteen)))?$/;
const mealAnswer = /^(?:(?:i|we) (?:usually |normally |often )?(?:bring|brought|had|have|eat|ate|like|packed|pack|would bring|would eat) )?(?:some |a bowl of |a )?(rice|chicken(?: and rice)?|pizza|bread|sandwich(?:es)?|fruit|noodles|food|lunch|water|milk)(?: for lunch| at school| with lunch)?$/;
const drinkAnswer = /^(?:(?:i|we) (?:usually |normally )?(?:drink|like|have|had|brought|prefer) )?(?:some |a bottle of |a glass of )?(water|milk)(?: (?:please|with lunch|at school))?$/;
const companionAnswer = /^(?:(?:i|we) (?:usually |often )?(?:sit|eat|have lunch|go) )?(?:(?:with |next to )?(?:my |our |a )?(friends?|classmates?|brother|sister|family|mother|father)|(?:by myself|alone|on my own))$/;
const scheduleAnswer = /^(?:(?:i|we) (?:usually |often )?(?:eat|have lunch|meet|go|leave) )?(?:at |in the |around |about )?(?:[0-9]{1,2}(?: [0-9]{2})?(?: am| pm)?|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: oclock)?|noon|lunch ?time|tomorrow(?: morning)?|today|yesterday|morning|night|later|after (?:school|class|lunch)|before (?:school|class|lunch)|during (?:our |the )?break)$/;
const mealPrefix = /^(?:(?:i|we) (?:(?:only|just|usually|often|normally) )?(?:brought|bring|packed|pack|ate|eat|had|have|prefer|like|want|(?:would|will) (?:eat|bring)|would like)|id (?:like|bring|eat)|it was|its) /;
const drinkPrefix = /^(?:(?:i|we) (?:(?:usually|often|normally) )?(?:drink|drank|prefer|like|had|have|would drink|would like)|id (?:like|drink)) /;
const mealSuffix = / (?:for lunch|at school|with lunch|as a snack|please|only)$/;
const foodAnswer = /\b(?:rice|chicken|pizza|bread|sandwich(?:es)?|fruit|noodles|biscuits?|cookies?|crackers?|pasta|salad|soup|fish|eggs?|meat|vegetables?|adobo|pancit|apples?|bananas?|snacks?)\b/;
const basicDrink = /^(?:(?:a (?:bottle|cup|glass) of|some) )?(?:(?:cold|hot|iced|sparkling|warm) )?(?:water|milk|tea|coffee|(?:[a-z]+ )?juice|soda|lemonade|hot chocolate)$/;
const invitationLead = /^(?:want to|wanna|do you (?:want to|wanna)|would you (?:like to|want to)|(?:can|could|shall|should) (?:we|i|you)|will you|lets|we (?:can|could)) /;
const inviteToEat = /^(?:(?:eat(?: lunch)?|have (?:lunch|a meal)) (?:together|with me)|join me for (?:lunch|a meal))$/;
const inviteToShare = /^(?:share|split)(?: (?:some|it|(?:(?:my|your|our|the|some) )?(?:lunch|food|a meal|rice|adobo|pancit)))?(?: (?:with (?:me|you)|together|for lunch))?(?: so we (?:can(?: both)?|both can) eat(?: together)?)?$/;
const sharedLunchPrompt = 'What time would work for you?';
const foodStage = [
  ['lunch-food', /^what (?:did you (?:bring|eat|have)|will you eat|would you like to bring) for lunch$|^what (?:food would you bring|would you like to eat instead|do you like to eat together)$/],
  ['lunch-drinks', /^what (?:do you usually like to drink with lunch|would you like to drink (?:at the party|with it))$/],
  ['lunch-company', /^who do you eat with(?: at (?:school|the party))?$/],
  ['lunch-time', /^what time do you usually have lunch$/],
  ['lunch-after', /^what do you usually do after lunch$/],
  ['food-pairing', /^what do you usually eat with it$/],
  ['food-place', /^do you usually have lunch at home or at school$/],
];

function foodValue(text, prefix) {
  return text.replace(prefix, '').replace(/^(?:(?:only|just|some) )+/, '').replace(mealSuffix, '');
}
const planCues = /\b(?:tomorrow|when (?:do|can|will)|what time|what are you doing)\b/i;
const plansQuestion = /^(?:what(?:s| are) (?:your|the) plans?(?: for)?|what (?:are you doing|will you do|do you want to do)) (?:tomorrow|later|today)$/;
const workPlan = /^(?:work(?:ing)?(?: (?:tomorrow|today|later|in the morning))?|(?:(?:i (?:have|start|go to|will be at|am going to|am at|work at|have to)|im (?:at|going to)|ill (?:be at|go to|have to)) )work(?: (?:tomorrow|today|later|in the morning))?|i work (?:tomorrow|today|later|in the morning))$/;
const runningTime = /^(?:this (?:morning|afternoon|evening)|after work|before work|after (?:the )?party)$/;

const questionStart = /^(?:who(?:s)?|where(?:s)?|when(?:s)?|what(?:s)?|which|why|how|do|does|did|is|are|am|was|were|can|could|would|will|shall|should|may|have|has|(?:tell|show|teach|give) me|explain|lets|please)\b/;
const placeAnswer = /^(?:(?:its|it is|theyre|they are|shes|hes|youll find (?:it|them)|i (?:go|study|am|live|put it|got it)) )?(?:at|in|on|near|by|under|next to|inside|outside|to|from|behind) (?:\S+)(?: \S+){0,12}$|^(?:home|school|there|here|upstairs|downstairs|outside|inside|(?:the )?(?:park|library|classroom|canteen|farm|market|kitchen|table|hallway|bathroom|cafeteria|office|store|living room))$/;
const knownPlace = /\b(?:university|college|campus|school|academy|classroom|library|room|street|city|park|market|store|mall|farm|church|cafeteria|canteen)\b/;
const personLead = /^(?:with|from|for|i invited|i asked|id invite|im bringing|i brought|its|it is|it was|thats|that is) /;
const personAnswer = /^(?:(?:my|our|a|the) )?(?:(?:best|older|younger|little) )?(?:me|you|i am|i did|i can|nobody|no one|everyone|friends?|mother|mom|father|dad|sisters?|brothers?|siblings?|parents?|cousins?|family|classmates?|teacher|grandma|grandmother|grandpa|grandfather|neighbors?)\b/;
const timeAnswer = /^(?:at|around|about|by|after|before|during|on|in) \S+(?: \S+){0,9}$|\b(?:today|tonight|tomorrow|yesterday|later|soon|noon|midnight|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|january|february|march|april|may|june|july|august|september|october|november|december|next week|next month)\b/;
const quantityAnswer = /^(?:(?:about|almost|just|only|hes|shes|theyre|i count(?:ed)?|there (?:is|are)) )?(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: (?:years?(?: old)?|months?(?: old)?|cups?|books?|of them))?$/;
const feelingAnswer = /^(?:(?:im|i am|i feel|feeling|doing|pretty|really|a little|kind of) )*(?:okay|ok|good|great|well|fine|happy|sad|tired|worried|scared|sick|hungry|confused|nervous|excited|upset|better|not (?:great|bad|good|well|okay))(?: today| right now)?$/;
const reasonAnswer = /^(?:because|i|im|my|we|it|its|the|there|someone|they|he|she)\b.+/;
const yesAnswer = /^(?:yes|yeah|yep|sure|of course|i (?:can|do|did|am|have|will)|we (?:can|do|did|are|have|will))\b/;
const noAnswer = /^(?:no|nope|not really|not yet|(?:i|we) (?:dont|didnt|cant|wont|arent|havent))\b/;
const schoolPlaceLead = /^(?:(?:it['’]?s|it is|my school is|i (?:go|study|studied|attend)(?: to school)?|i['’]?m studying)(?: (?:at|in|to))?|at|in|to) +/i;
const answerLead = /^(?:(?:well|actually|i mean|i meant|i think) )+/;
const frequencyAside = /^(?:usually|normally|mostly|often|sometimes|most of the time) | (?:usually|normally|mostly|often|sometimes|most of the time)$/gi;
const withoutFrequencyAside = text => text.replace(frequencyAside, '');
const soloAnswer = /^(?:(?:i|we) (?:(?:usually|often|mostly|normally|sometimes|prefer to|like to) )?(?:do (?:it|that)|(?:work|study|learn|read)(?: on it)?|eat|have lunch|go|went|am|are) )?(?:alone|by myself|on my own|independently)$/;
const classmateAnswer = /^(?:(?:i|we) (?:(?:usually|often|mostly|normally|sometimes|prefer to|like to) )?(?:do (?:it|that)|(?:work|study|learn|read)(?: on it)?) )?(?:together|(?:with |alongside )?((?:(?:a|an|my|our|some|the) )?(?:classmates?|friends?|study partner))|with (\S.*))$/;
const displayValue = input => input.trim().replace(/[.!?]+$/, '');
const shortName = input => /^(?:\p{Lu}[\p{L}\p{N}'’-]*)(?: (?:of |the |de |del )?\p{Lu}[\p{L}\p{N}'’-]*){0,5}$/u.test(input);
const learningPrompt = /^(?:what (?:are you learning about|did you learn|are you working on)|what do you (?:like|enjoy) learning(?: about| in class)?)$/;
const schoolActivityPrompt = /^what do you like doing at school$/;
const answerFragment = /^[a-z0-9]+(?: [a-z0-9]+){0,9}$/;
const unknownAnswer = /^(?:idk|i (?:dont know|have no idea)|no idea|(?:im )?not sure(?: yet)?|maybe|yep|yeah|nope|yes|no)$/;
const studyPartnerPrompt = 'Do you usually do that on your own or with a classmate?';
const workPrompt = 'What are you working on?';
const latePrompt = 'What should we do if one of us is late?';
const soloCompanion = /^(?:(?:only|just) )?(?:myself|me|no one|nobody)$|^(?:(?:ill|i will|i would) (?:go|be) )?(?:alone|on my own|by myself)(?: (?:this time|today|tomorrow))?$/;
const classroomRoutine = /^(?:(?:i|we) )?(?:(?:usually|normally|often) )?(?:(?:go|head|return|walk)(?: back)? to |back to )?(?:(?:the|my|our) )?(?:class|classroom|school)(?: after lunch)?$/;
const bothOptions = /^(?:both(?: of (?:them|those))?|either(?: one)?|both are fine)$/;
const continuePractice = ['Would you like to keep practicing?', ['again', 'what']];

function freeAnswer(text) {
  return !questionStart.test(text) && !unknownAnswer.test(text)
    && (reasonAnswer.test(text) || answerFragment.test(text));
}

function studyDetail(input) {
  return displayValue(input).replace(/^(?:i(?:['’]m| am) (?:learning|studying|working on)|i (?:learned|learnt|study|like|enjoy)|we (?:learned|learnt|studied|are learning))\s+(?:about\s+)?/i, '');
}

export const topicFollowUps = {
  Greetings: ['How are you feeling today?', ['how-are-you', 'happy'], 'greet'],
  People: ['What do you like doing together?', ['who', 'family', 'what']],
  Feelings: ['How are you feeling about it now?', ['sad', 'worried', 'now'], 'feelings-listen'],
  Food: ['What do you usually like to drink with lunch?', ['lunch', 'drink', 'water'], 'food-drink'],
  School: ['What do you like doing at school?', ['school', 'student', 'learn'], 'school-activity'],
  Needs: ['What would make it easier for you?', ['help', 'need', 'what']],
  Time: ['Where would you like to meet?', ['time', 'where'], 'time-place'],
  Everyday: ['Will you be coming back later?', ['go', 'come', 'later'], 'everyday-return'],
  'Questions & Answers': ['What would you like to ask next?', ['what', 'who', 'where']],
  Animals: ['What did the animal do?', ['what', 'who']],
  Holidays: ['What do you like to do for a holiday?', ['holiday', 'celebrate'], 'holiday-plans'],
  'Baby & Care': ['Should we get some milk ready or let the baby nap?', ['milk', 'bottle', 'nap'], 'care-baby'],
  Numbers: ['What would you like to count next?', ['number-1', 'number-2', 'what'], 'numbers-count'],
};

export function expectedReply({ text, input, prompt, previous, entry, scope, sign }) {
  if (!/\?$/.test(prompt) || !text) return;
  const asks = normalizeQuestion(prompt).replace(/^(?:hi|hello) /, '');
  const reply = withoutFrequencyAside(text.replace(answerLead, ''));
  if (questionStart.test(reply)) return;
  if (/^(?:idk|i (?:dont know|have no idea)|no idea|(?:im )?not sure)$/.test(reply)) return;
  const value = displayValue(input);
  const clock = clockValue.exec(value)?.[0];
  const knownTopic = entry?.topic ?? scope[0];
  const school = value.replace(schoolPlaceLead, '');
  const place = placeAnswer.test(reply) || (knownPlace.test(reply) && !/^(?:i|im|we|my|it|its|he|she|they|there) /.test(reply)
    && reply.split(' ').length <= 8);
  const acceptedPlace = place || (!sign && (shortName(value) || /^[a-z]{2,6}$/.test(reply) && /\b(?:school|class)\b/.test(asks)));
  const person = reply.replace(personLead, '');
  let answer;
  let next;
  let details;

  if (/^where (?:is|s) your school$/.test(asks) && (acceptedPlace || shortName(school))) {
    answer = 'Got it. ' + school + '.';
    details = { school };
    next = topicFollowUps.School;
  } else if (/^where(?:s)?\b/.test(asks) && acceptedPlace) {
    answer = /\b(?:sister|brother|father|mother)\b/.test(asks) ? 'Oh, I see. Thanks for telling me where they are.'
      : 'Okay, I know where you mean.';
    if (/^where would you (?:like to )?meet\b/.test(asks)) {
      next = ['What should we do if one of us is late?', ['wait', 'time'], 'time-late'];
      details = { meetingPlace: value };
    } else if (knownTopic === 'Animals') {
      next = ['What was it doing when you saw it?', [entry?.id ?? 'what', 'what']];
    }
  } else if (/^(?:when(?:s)?|what time|what day)\b/.test(asks)
      && (clock || !invalidClock.test(value) && (scheduleAnswer.test(reply) || timeAnswer.test(reply) || quantityAnswer.test(reply)))) {
    answer = /\blunch\b/.test(asks) ? 'Got it. I know when we’ll have lunch.' : 'Thanks, I’ll keep that time in mind for our practice.';
    if (/\blunch\b/.test(asks)) {
      if (clock) answer = 'Got it. Lunch is at ' + clock + '.';
      details = { lunchTime: value };
      next = ['What will you eat for lunch?', ['eat', 'lunch', 'food'], 'lunch-food'];
    }
    else if (knownTopic === 'Animals' && /^when did you see\b/.test(asks)) {
      answer = 'I’d like to see that someday.';
      next = ['Do you have a pet?', ['who', 'cat', 'dog'], 'pet-have'];
    }
  } else if (/^who (?:did you go|will you do that|would you spend it|do you usually spend time|did you go there) with$/.test(asks)
      && (soloAnswer.test(reply) || soloCompanion.test(reply))) {
    answer = 'A little time on your own can be nice.';
    next = continuePractice;
  } else if (/^who(?:s)?\b/.test(asks) && (personAnswer.test(person) || (!sign && shortName(value)) ||
      (!sign && !unknownAnswer.test(person) && /^[a-z]{2,20}(?: [a-z]{2,20})?$/.test(person) && !timeAnswer.test(person) && !placeAnswer.test(person)))) {
    answer = 'Oh, I see who you mean.';
    if (/\bgave you (?:that |the )?gift\b/.test(asks)) {
      answer = 'That was thoughtful of them.';
      next = ['What did they give you?', ['gift', 'who', 'what'], 'holiday-gift-detail'];
    } else if (/\b(?:feeds?|care of|owns)\b/.test(asks)) {
      next = ['When do they usually feed the animals?', ['feed', 'when', 'time']];
    } else if (/\b(?:invite|gift be for)\b/.test(asks)) {
      next = ['What would you like to do together at the celebration?', ['party', 'celebrate', 'what']];
      if (/\bgift\b/.test(asks)) details = { giftRecipient: value };
    }
  } else if (/^what(?:s| is) your name$/.test(asks) && (/^(?:my name is|im|i am|call me) \S/.test(reply) || !sign && shortName(value))) {
    answer = 'Nice to meet you!';
    next = topicFollowUps.Greetings;
  } else if (/^(?:how old|how many|what number|what comes after)\b/.test(asks) && quantityAnswer.test(reply)) {
    if (/^what (?:number comes next|comes after three)$/.test(asks)) {
      return { answer: 'Try counting one more from the last number.', prompt, signIds: previous?.signIds, choices: previous?.choices };
    }
    answer = 'I see.';
    if (/^how old\b/.test(asks)) next = ['What does your child like doing?', ['child', 'what']];
  } else if (/^how (?:are you|do you feel)\b/.test(asks) && feelingAnswer.test(reply)) {
    if (!/\bnow$/.test(asks) && /^(?:im|i am|i feel) (?:worried|tired|scared|sick|sad|happy|confused|hungry)(?: today| right now)?$/.test(reply)) return;
    answer = /\b(?:good|great|happy|excited|well|fine)\b/.test(reply) && !/^not\b/.test(reply)
      ? 'I’m glad to hear that.' : 'Thank you for telling me how you feel.';
    next = /\bnow$/.test(asks) ? ['Would you like to keep talking about it?', ['how-are-you', 'now']]
      : ['What happened today?', ['today', 'how-are-you', 'what'], 'feelings-listen'];
  } else if (/^why\b|^what are you worried about\b/.test(asks) && reasonAnswer.test(reply)) {
    answer = /\b(?:sad|worried|scared|upset)\b/.test(asks) ? 'I’m listening. Thank you for telling me what happened.' : 'Oh, that explains it.';
  } else if (prompt === workPrompt && previous?.details?.studyCompanion === 'on my own' && freeAnswer(reply)) {
    answer = 'Thanks for telling me what you’re working on.';
    next = ['Would you like to keep practicing?', ['learn', 'school', 'help']];
    details = { learningProject: studyDetail(input) };
  } else if (learningPrompt.test(asks) && freeAnswer(reply)) {
    const subject = studyDetail(input);
    const recognizedSchoolSubject = /^(?:reading|writing|science|maths?|english|filipino|history)\b|^we studied\b/.test(reply);
    answer = recognizedSchoolSubject ? 'That sounds interesting.' : 'I see. You’re learning about ' + subject + '.';
    next = ['Do you usually do that on your own or with a classmate?', ['learn', 'school', 'student'], 'school-partner'];
    details = { learningSubject: subject };
  } else if (/^what (?:part of homework|was hard about|did you find hard)|^which part was hard/.test(asks)
      && freeAnswer(reply)) {
    answer = 'I see. We can start with one part at a time.';
    next = ['Would reading or writing it down help?', ['read', 'write', 'help'], 'school-help'];
  } else if (schoolActivityPrompt.test(asks) && freeAnswer(reply)) {
    const activity = studyDetail(input);
    answer = 'Thanks for telling me what you like doing at school.';
    next = ['Do you usually do that on your own or with a classmate?', ['school', 'student', 'friend'], 'school-partner'];
    details = { schoolActivity: activity };
  } else if (/^what\b.*\b(?:drink|eat|learn|doing at school|homework)\b/.test(asks)
      && (mealAnswer.test(reply) || drinkAnswer.test(reply)
        || /^(?:maths?|science|english|filipino|history|reading|writing|drawing|(?:i|we) (?:learned|studied|like|enjoy|read|wrote|drink|eat|would like))\b/.test(reply))) {
    answer = /\b(?:eat|drink)\b/.test(asks) ? 'That sounds good.' : 'That sounds interesting.';
    if (/\bhomework\b/.test(asks)) {
      answer = 'I see. We can start with one part at a time.';
      next = ['Which part would you like help with first?', ['homework', 'help', 'what'], 'school-help'];
    } else if (/\b(?:eat|drink)\b/.test(asks)) next = topicFollowUps.Food;
    else next = ['Do you usually do that on your own or with a classmate?', ['school', 'student'], 'school-partner'];
  } else if (/^do you help each other with homework$/.test(asks) && (yesAnswer.test(reply) || noAnswer.test(reply))) {
    answer = noAnswer.test(reply) ? 'I see. Sometimes it’s easier to work on your own.'
      : 'It’s nice to have someone you can ask when you get stuck.';
    next = ['What part of homework do you find hardest?', ['homework', 'help', 'what'], 'school-help'];
  } else if (previous?.exchange === 'holiday-gift-detail' && (/^(?:a|an|some|the) \S|^(?:they|she|he) gave me \S/.test(reply) || sign)) {
    answer = 'That sounds like a thoughtful gift.';
    next = ['Did you get to celebrate together?', ['gift', 'celebrate', 'who']];
  } else if ((knownTopic === 'Animals' || previous?.discussedAnimal) && /^what (?:was it|were they|did the animal) do/.test(asks)
      && freeAnswer(reply) && /^(?:(?:it|they) \S|(?:[a-z]+ing|[a-z]+ed)\b)/.test(reply)) {
    answer = 'I can picture that.';
    next = ['When did you see it?', ['when', previous?.discussedAnimal ?? entry?.id ?? 'what']];
    details = { animalAction: value };
  } else if (/^what would make it easier\b/.test(asks) && /\b(?:slower|one (?:sign )?at a time|slowing down|more slowly)\b/.test(reply)) {
    answer = 'Of course. We can go one sign at a time.';
    next = ['Which sign should we start with?', ['slow', 'help']];
  } else if (/^what (?:do you (?:two )?(?:enjoy|like) doing together|would you like to do together|did you read together)\b/.test(asks) && freeAnswer(reply)) {
    answer = 'It’s nice to have something you can do together.';
    next = ['When did you last do that together?', ['when', 'time', 'friend']];
  } else if (/^what\b.*\b(?:holiday|birthday|christmas|new year|school break|celebrating)\b|^how do you celebrate\b/.test(asks) && freeAnswer(reply)) {
    answer = 'That sounds like a nice way to spend the day.';
    next = ['Who would you spend it with?', ['who', 'family', 'friend']];
    details = { holidayPlan: value };
  } else if (/^what (?:are you doing (?:today|tomorrow|later)|do you like to do after you get home|did you do yesterday)$/.test(asks)
      && freeAnswer(reply)) {
    answer = /yesterday$/.test(asks) ? 'Oh, I see what you did yesterday.' : 'I see. Thanks for telling me.';
    next = /\b(?:class|classroom|homework|school)\b/.test(reply) ? topicFollowUps.School : continuePractice;
  } else if (/^what (?:kind of (?:bird|pet|animal)|do you like about (?:dogs|cats|rabbits)|caught your eye about that animal|makes .* your choice|matters most to you when you choose a pet)\b/.test(asks)
      && freeAnswer(reply)) {
    answer = 'I see what you mean.';
    next = ['Have you seen one before?', ['who', 'what', 'when']];
  } else if (asks === 'what kind of book would you choose' && freeAnswer(reply)) {
    answer = 'I’d like to hear more about that book.';
    next = ['Would you rather read quietly or write notes about the book?', ['read', 'write', 'book'], 'school-book'];
  } else if (/^what do goats eat$/.test(asks) && freeAnswer(reply)) {
    answer = 'We can use Eat to talk about the goat’s food.';
    next = ['Who feeds the goat?', ['goat', 'eat', 'who']];
  } else if (/^what (?:happened|are you worried about|did you notice first)\b/.test(asks) && freeAnswer(reply)) {
    answer = 'I’m listening.';
    next = topicFollowUps.Feelings;
  } else if (/^how (?:long|often)\b/.test(asks)
      && (/\b(?:minutes?|hours?|days?|weeks?|often|never|always|sometimes|every|twice|once)\b/.test(reply) || scheduleAnswer.test(reply))) {
    answer = 'I see. Thanks for telling me.';
    next = ['When do you usually have time for that?', ['when', 'time']];
  } else if (/^what (?:will|would) you (?:like to )?(?:eat|drink|say|bring)\b|^what do you (?:want to eat|want to drink|usually eat)\b/.test(asks)
      && freeAnswer(reply)) {
    answer = 'I see what you have in mind.';
    next = /\bsay\b/.test(asks) ? ['Would you like to practice saying it?', ['what', 'again']]
      : ['What would you like to drink with it?', ['food', 'drink', 'what'], 'food-drink'];
  } else if (/^(?:what would you like to tell me about it|what part would you like to go over|what would you like to say next|which part would you like me to (?:repeat|explain))$/.test(asks)
      && freeAnswer(reply)) {
    answer = 'Let’s go over that part together.';
    next = ['Would you like to see one sign at a time?', ['help', 'slow', 'again'], 'needs-repeat'];
  } else if (/^(?:what do you think it means|what does it remind you of|what situation (?:are you thinking of|would you like us to try))$/.test(asks)
      && freeAnswer(reply)) {
    answer = 'I can see what you have in mind.';
    next = ['Would you like to use it in another example?', ['what', 'again']];
  } else if (/^what (?:would (?:make|you like)|do(?:es)? (?:you|your) (?:need|like|find)|did|happened|will|are|was|kind)\b|^how (?:did you|do you (?:celebrate|sign)|do i get|should i)\b/.test(asks)
      && (reasonAnswer.test(reply) || /^(?:by|with|for|about|on|look|go|turn|take|visit|read|write|play|work|like)(?: \S+)+$/.test(reply)
        || (/\b(?:need|easier)\b/.test(asks) && /\b(?:help|more time|a little time|a break|slower|one at a time)\b/.test(reply))
        || (sign && (scope.includes(sign.topic) || knownTopic === sign.topic) && !/^(?:yes|no)$/.test(reply)))) {
    answer = /\b(?:happened|worried)\b/.test(asks) ? 'I’m listening.' : 'Oh, I see.';
  }
  if (!answer) return;

  next ??= topicFollowUps[knownTopic];
  if (!next || normalizeQuestion(next[0]) === asks) {
    next = ['Would you like to practice the signs we just used?', [entry?.id ?? 'what', 'again']];
  }
  const [nextPrompt, signIds, exchange] = next;
  const choices = nextPrompt === topicFollowUps.School[0] ? ['Reading', 'Writing', 'Lunch break']
    : nextPrompt === topicFollowUps.Food[0] ? ['Water', 'Milk'] : [];
  return { answer, prompt: nextPrompt, signIds, exchange, choices, details };
}

function routineFollowUp(text, previous, scope) {
  if (previous?.exchange === 'work-time' && (scheduleAnswer.test(text) || runningTime.test(text))) {
    return makeTurn('Thanks for telling me. When would you be free to talk?', ['work', 'time', 'later'], ['After work', 'Later'], 'work-free');
  }
  if (previous?.exchange === 'work-free' && (scheduleAnswer.test(text) || runningTime.test(text))) {
    return makeTurn('Later is fine. Where would you like to meet?', ['work', 'later', 'where'], ['At home', 'At school'], 'time-place');
  }
  const relatedPlan = planCues.test(previous?.prompt ?? '') || /^(?:today|tomorrow|later)[.!?]?$/i.test(previous?.answer ?? '')
    || (previous?.entryId === 'tomorrow' && previous?.showSign);
  if (workPlan.test(text) && (relatedPlan || scope.includes('Everyday') || scope.includes('Time'))) {
    const suggestedTime = /\bin the morning\b/.test(text);
    return makeTurn(suggestedTime ? 'You work in the morning. When would you be free to talk?'
      : 'You’ll be working. What time do you start?', ['work', 'time', 'when'], suggestedTime ? ['After work', 'Later'] : ['In the morning', 'At noon'],
    suggestedTime ? 'work-free' : 'work-time');
  }
  if (relatedPlan && /^(?:(?:i (?:have|go to|am going to)|ill (?:have|go to)|im going to|we have) )?(?:school|class|class at school)(?: tomorrow)?$/.test(text)) {
    return makeTurn('You’ll be at school. What do you like doing at school?', ['school', 'time', 'class'], ['Reading', 'Lunch break']);
  }
  if (plansQuestion.test(text)) {
    return makeTurn('I’d like to read for a little while. What are you doing ' + text.split(' ').at(-1) + '?',
      ['read', text.split(' ').at(-1), 'what'], ['Work', 'School'], 'daily-plans');
  }
}

function lunchFollowUp(text, previous, input, scope) {
  const prompt = previous?.prompt ?? '';
  const current = normalizeQuestion(prompt);
  const stage = foodStage.find(([, matches]) => matches.test(current))?.[0];
  const saved = previous?.conversationContext;
  const activeLunch = Boolean(stage || saved?.activity === 'lunch');
  const proposal = text.replace(invitationLead, '');
  const invitation = inviteToEat.test(proposal) || (proposal === 'have lunch' && proposal !== text) || inviteToShare.test(proposal)
    && (activeLunch || scope.includes('Food') || /\b(?:lunch|food|meal|rice|eat)\b/.test(text));
  if (!invitation && !activeLunch) return;
  const context = saved?.activity === 'lunch' ? saved : { activity: 'lunch',
    drink: previous?.details?.lunchDrink ?? (current === 'what do you usually eat with it'
      ? drinkAnswer.exec(normalizeQuestion(previous.question ?? ''))?.[1] : undefined),
    meal: previous?.details?.lunchFood ?? (current === 'what would you like to drink with it' && /^I see what you have in mind\./.test(previous.answer ?? '')
      ? foodValue(normalizeQuestion(previous.question ?? ''), mealPrefix) : undefined) };
  const exchange = stage ?? previous?.exchange;
  const { place, meal } = context;
  const setting = place === 'school' ? ' at school' : place === 'party' ? ' at the party' : '';
  const foodQuestion = place === 'party' ? 'What food would you bring?'
    : context.plan ? 'What would you like to bring for lunch?' : 'What did you bring for lunch?';
  const drinkQuestion = place === 'party' ? 'What would you like to drink at the party?' : 'What do you usually like to drink with lunch?';
  const follow = (answer, signs, choices, next, update) => makeTurn(answer, signs, choices, next,
    { conversationContext: { ...context, ...update }, details: {
      ...(update?.meal ? { lunchFood: update.meal } : {}),
      ...(update?.drink ? { lunchDrink: update.drink } : {}),
      ...(update?.companion ? { lunchCompanion: update.companion } : {}),
      ...(update?.time ? { lunchTime: update.time } : {}),
      ...(update?.place ? { lunchPlace: update.place } : {}),
    } });

  const eating = foodValue(text, mealPrefix);
  const drink = foodValue(text, drinkPrefix);
  const question = questionStart.test(text);
  const planTime = (answer, details) => ({ ...follow(answer + ' ' + sharedLunchPrompt, ['eat', 'lunch', 'time'],
    ['At noon', 'After class'], 'shared-lunch-time'), details });
  const { sharedLunchTime, sharedLunchPlace } = previous?.details ?? {};
  if (invitation) {
    return planTime('Sure, let’s eat together.');
  }
  if (sharedLunchTime && exchange !== 'shared-lunch-time'
      && /^(?:when|what time) (?:are we (?:eating|having lunch)|(?:do|will|should) we (?:eat|have lunch))(?: together)?$/.test(text)) {
    const time = sharedLunchTime.replace(/^at /i, '').replace(/^(?:after|before|around|about|tomorrow|today|noon)\b/i, word => word.toLowerCase());
    return follow('We picked ' + time + ' for lunch together.', ['when', 'lunch', 'time'], [], 'lunch-after');
  }
  if (exchange === 'shared-lunch-time') {
    if (/^where(?: (?:can|could|should|will|do|would) we (?:meet|eat|have lunch))?$/.test(text)) {
      return planTime(sharedLunchPlace ? 'We picked ' + sharedLunchPlace + '.' : 'We could meet at the canteen.');
    }
    if (!question && (clockValue.test(input) || !invalidClock.test(input) && (scheduleAnswer.test(text) || timeAnswer.test(text) && !placeAnswer.test(text)))) {
      return { ...follow('That works for me. What do you usually do after lunch?', ['lunch', 'time', 'what'],
        ['I read a book', 'I go back to class'], 'lunch-after'), details: { sharedLunchTime: displayValue(input) } };
    }
    if (!question && placeAnswer.test(text)) {
      return planTime('That sounds like a good place to meet.', { sharedLunchPlace: displayValue(input).replace(/^(?:at|in|by) /i, '') });
    }
  }
  if (/^(?:(?:so )?(?:you (?:had|ate|brought) )?(?:only|just) rice|(?:was|is) (?:it|that) (?:only|just) rice|(?:what|anything) else|what (?:else )?did you (?:eat|have|bring) (?:with (?:it|the rice)|for lunch))$/.test(text)
      && (/(?:^|[.!?]\s+)(?:yes, )?i(?: had| ate|’d bring| would bring) rice\b/i.test(previous.answer ?? '') || context.shokoMeal === 'rice')
      && (question || /\?$/.test(input.trim()))) {
    return follow('I mentioned rice. ' + (prompt || foodQuestion), previous.signIds ?? ['rice', 'lunch'], previous.choices ?? ['Rice', 'Chicken and rice'],
      exchange, { shokoMeal: 'rice' });
  }
  if (exchange === 'food-pairing' && /^(?:none|nothing|nothing else|just (?:the )?drink)$/.test(text)) {
    return follow('I see. Do you usually have lunch at home or at school?', ['lunch', 'home', 'school'],
      ['At home', 'At school'], 'food-place');
  }
  if (exchange === 'lunch-food' && /^(?:no(?: i havent)?|not yet|none|nothing(?: yet)?|i havent (?:eaten|had lunch)(?: yet)?)$/.test(text)) {
    return follow('I see. What would you like to eat instead?', ['eat', 'food', 'lunch'], ['Rice', 'Chicken and rice'],
      'lunch-food', { plan: true });
  }
  if (['lunch-food', 'food-pairing'].includes(exchange) && !question && freeAnswer(eating)
      && (foodAnswer.test(eating) || mealPrefix.test(text) || !placeAnswer.test(eating) && !timeAnswer.test(eating)
        && !personAnswer.test(eating) && !companionAnswer.test(eating) && !basicDrink.test(eating) && answerFragment.test(eating))
      && !/^(?:food|lunch|eat|eating|lunch ?time|lunch break)$/.test(eating)) {
    const signs = [eating.includes('rice') ? 'rice' : 'food', 'lunch', 'drink'];
    if (context.drink) return follow('So you have ' + eating + ' with ' + context.drink + '. Do you usually have lunch at home or at school?',
      [...signs, 'home', 'school'], ['At home', 'At school'], 'food-place', { meal: eating });
    return follow('That sounds nice. ' + drinkQuestion, signs, ['Water', 'Milk'], 'lunch-drinks', { meal: eating });
  }
  if (!question && (basicDrink.test(drink) || (exchange === 'lunch-drinks' && drinkPrefix.test(text) && freeAnswer(drink)))
      && ['lunch-food', 'lunch-drinks'].includes(exchange)) {
    const drinkId = ['water', 'milk'].includes(drink) ? drink : 'drink';
    if (!meal && (previous.exchange === 'food-drink' || previous.exchange === 'food-meal')) {
      return follow('That sounds good with lunch. What do you usually eat with it?', [drinkId, 'lunch', 'eat'], [],
        'food-pairing', { drink });
    }
    const drinkLabel = drink[0].toUpperCase() + drink.slice(1);
    const response = /\bwith\b/.test(meal ?? '') ? 'Your ' + meal + ' sounds good. ' + drinkLabel + ' goes well with that.'
      : drinkLabel + (meal ? ' with your ' + meal : ' with lunch') + ' sounds good.';
    return context.companion
      ? follow(response + ' What time do you usually have lunch?', [drinkId, 'lunch', 'time'], ['At noon', 'After class'], 'lunch-time', { drink })
      : follow(response + ' Who do you eat with' + setting + '?', [drinkId, 'eat', 'who', 'friend'], ['With my friend', 'By myself'], 'lunch-company', { drink });
  }
  if (exchange === 'food-place') {
    const location = /(?:^|\b(?:at|in) )(home|school|(?:the )?(?:canteen|cafeteria))$/.exec(text)?.[1];
    if (!question && location) return follow('I see. Who do you eat with?', ['lunch', 'where', 'who'], ['With my friend', 'By myself'],
      'lunch-company', { place: /canteen|cafeteria/.test(location) ? 'school' : location });
  }
  const companion = companionAnswer.exec(text)?.[1];
  const alone = soloAnswer.test(text) || soloCompanion.test(text);
  const company = text.replace(/^(?:(?:i|we) (?:usually |often )?(?:eat|have lunch|sit) )?(?:with|next to) /, '')
    .replace(/^(?:she is|he is|shes|hes|its|it is) /, '');
  if (['lunch-food', 'lunch-drinks', 'lunch-company'].includes(exchange) &&
      (companion || alone || exchange === 'lunch-company' && !question && freeAnswer(company)
        && (company !== text || personAnswer.test(text) || !basicDrink.test(text) && !foodAnswer.test(text) && /^[a-z]+$/.test(text)))) {
    const person = alone ? 'alone' : companion ?? (shortName(displayValue(input)) ? displayValue(input) : company);
    const reply = alone ? 'A quiet lunch can be nice, too.' : companion ? 'It’s nice to share lunch with your ' + companion + '.'
      : 'It’s nice to have someone to eat with.';
    return follow(reply + ' What time do you usually have lunch?', ['lunch', 'who', 'time'],
      ['At noon', 'After class'], 'lunch-time', { companion: person });
  }
  if ((exchange === 'lunch-food' || exchange === 'lunch-drinks') && /^(?:at school|in (?:the |our )?(?:cafeteria|canteen))$/.test(text)) {
    return follow('Oh, you eat at school. ' + prompt, previous.signIds, previous.choices, exchange, { place: 'school' });
  }
  if (exchange === 'lunch-time' && !question && (clockValue.test(input) || !invalidClock.test(input) && (scheduleAnswer.test(text) || timeAnswer.test(text)))) {
    const time = text.replace(/^(?:(?:i|we) (?:usually |often )?(?:eat|have lunch|meet) )?(?:at |around |about )?/, '');
    const clock = clockValue.exec(input)?.[0];
    const reply = clock ? 'Got it. You usually have lunch at ' + clock + '.'
      : /^(?:before|after|during)\b/.test(time) ? 'Lunch ' + time + ' sounds good.' : 'That sounds like a good time for lunch.';
    return follow(reply + ' What do you usually do after lunch?', ['lunch', 'time', 'what'],
      place === 'school' ? ['I go back to class', 'I read a book'] : ['I go home', 'I read a book'], 'lunch-after',
      { time: /\d:\d{2}/.test(input) ? displayValue(input) : time });
  }
  if (exchange === 'lunch-after') {
    if (/^(?:(?:i|we) (?:usually |often )?(?:like to )?)?(?:read(?:ing)?(?: (?:a |my )?books?)?|(?:a |my )?book)$/.test(text)) {
      return makeTurn('Reading after lunch sounds nice. What kind of book would you choose?', ['lunch', 'read', 'book'], [], 'school-book');
    }
    if (classroomRoutine.test(text)) {
      return makeTurn('Back to class after lunch. What do you enjoy learning about?', ['lunch', 'class', 'learn'],
        ['Reading', 'Writing'], 'school-subject', { details: { afterLunch: 'go back to class' } });
    }
    if (/^(?:(?:i|we) (?:usually )?(?:go|head|am going) )?(?:back )?home$/.test(text)) {
      return makeTurn('Heading home after lunch sounds nice. Will you be back soon?', ['lunch', 'home', 'later'], ['Yes', 'Not today'], 'everyday-return');
    }
    if (freeAnswer(text) && /^(?:(?:i|we|ill|im) |(?:[a-z]+ing|[a-z]+ed)\b|(?:walk|rest|play|hang out|chat|relax|study|sleep|nap|go|sit|take|listen|check)\b)/.test(text)) {
      return makeTurn('I see. That’s part of your after-lunch routine. ' + continuePractice[0], ['lunch', 'later', 'again'],
        ['Another example', 'Change topic'], undefined, { details: { afterLunch: displayValue(input) } });
    }
  }
  if (exchange === 'lunch-food' && mealActivity.test(text)) {
    return follow('I see, you like eating' + setting + '. ' + foodQuestion, ['eat', 'lunch', 'food'], ['Rice', 'Water'], 'lunch-food');
  }
}

function flexibleReply(text, previous, input) {
  const prompt = previous?.prompt;
  const exchange = previous?.exchange;
  const value = displayValue(input);
  const clock = clockValue.exec(value)?.[0];
  const askingForTime = timePrompt.test(prompt ?? '') || exchange === 'time-plans';
  if (askingForTime && !clock && invalidClock.test(value) && !questionStart.test(text)) {
    return { answer: 'What time did you mean? You can write it like 9:00 am.', prompt,
      exchange, signIds: previous?.signIds, choices: previous?.choices, conversationContext: previous?.conversationContext };
  }
  if (['time-plans', 'time-hour'].includes(exchange) && clock && !questionStart.test(text)) {
    return makeTurn('We can meet at ' + clock + ' for our practice. Where would you like to meet?', ['time', 'where'],
      [], 'time-place', { details: { meetingTime: value } });
  }
  if ((exchange === 'needs-repeat' || /^What would make it easier\b/i.test(prompt ?? '')) && freeAnswer(text)
      && /\b(?:written|picture|examples?|subtitles?|captions?|text|video|demonstration)\b/.test(text)) {
    return makeTurn('We can look at the meaning and examples in the Sign Library. Which sign would you like to look at first?',
      ['help', 'what'], [], 'needs-repeat');
  }
  if (prompt === latePrompt || (!prompt && exchange === 'time-late')) {
    const reply = text.replace(/^(?:(?:please|lets|we (?:can|could|should|will)) |(?:can|could|would) you (?=(?:text|message|call|tell|wait)\b))/, '');
    if (!freeAnswer(reply) && !/^tell me\b/.test(reply)) return;
    let acknowledgment, signs;
    if (/\b(?:pay(?:s|ing)? for|buy(?:s|ing)?|treat(?:s|ing)? (?:us|you|me))\b.*\b(?:lunch|food|meal|snacks?|dinner)\b/.test(reply)
        || /\b(?:the )?(?:late|last) (?:one|person) pays\b/.test(reply)) {
      acknowledgment = /\b(?:i|ill|you|youll|we|well|dont|wont|shouldnt)\b/.test(reply)
        ? 'We can use that lunch idea in our practice.'
        : 'Okay, whoever’s late can buy lunch in our practice chat.';
      signs = ['lunch', 'time'];
    } else if (/\b(?:text|message|call|tell|notify|let (?:me|you|each other) know)\b/.test(reply)) {
      acknowledgment = 'Good idea. We can let each other know if we’re running late.';
      signs = ['late', 'time'];
    } else if (/\b(?:reschedule|cancel|another (?:day|time)|a different (?:day|time))\b/.test(reply)) {
      acknowledgment = 'Okay, we can pick another time if we need to.';
      signs = ['later', 'time'];
    } else if (/\b(?:dont|wont|shouldnt) wait\b/.test(reply)) {
      acknowledgment = 'Okay, whoever gets there first can go ahead.';
      signs = ['go', 'late'];
    } else if (/\b(?:wait|stay|give .* minutes?)\b/.test(reply)) {
      acknowledgment = 'Okay, we can wait a little if one of us is late.';
      signs = ['wait', 'time'];
    } else if (/\b(?:start|go ahead|begin|go without|carry on)\b/.test(reply)) {
      acknowledgment = 'Okay, whoever gets there first can start.';
      signs = ['go', 'time'];
    } else if (/^(?:i|ill|if|the person|whoever|take|ask|leave|meet|stay|come)\b/.test(reply)) {
      acknowledgment = 'We can use that as our plan if one of us is late.';
      signs = ['late', 'time'];
    }
    if (acknowledgment) return makeTurn(acknowledgment + ' ' + continuePractice[0], [...signs, 'again'],
      ['Another example', 'Change topic'], undefined, { details: { meetingLatePlan: value } });
    return;
  }

  if (exchange === 'school-help' && /^Is it the reading or the writing/i.test(prompt ?? '')) {
    if (bothOptions.test(text) || /\breading and writing\b|\bwriting and reading\b/.test(text)) {
      return makeTurn('We can work on both. Which part was hard to understand?', ['read', 'write', 'help']);
    }
    if (/\b(?:neither|maths?|science|homework|assignment)\b/.test(text) && freeAnswer(text) && !/\b(?:reading|writing)\b/.test(text)) {
      return makeTurn('We can start with the part you need help with. Which part was hard to understand?', ['homework', 'help']);
    }
    if (/^(?:it (?:is|was)|its) (?:mostly|mainly|the) /.test(text)) {
      if (/\bwriting\b/.test(text)) return makeTurn('Let’s start with a short note. What do you want it to say?', ['write', 'help'], [], 'school-writing');
      if (/\breading\b/.test(text)) return makeTurn('Let’s look at the book together. Which part was hard to understand?', ['read', 'book', 'understand']);
    }
  }
  if (exchange === 'holiday-plans' && /^Would you rather visit /i.test(prompt ?? '')
      && (freeAnswer(text) || /^have a (?:quiet |small )?(?:picnic|meal|party)\b/.test(text))) {
    if (bothOptions.test(text) || /\bvisit\b.*\bparty\b|\bparty\b.*\bvisit\b/.test(text)) {
      return makeTurn('You could visit family and have a celebration. When would you go?', ['visit', 'celebrate', 'when'],
        [], 'holiday-plan-time', { details: { holidayPlan: 'a family visit and a celebration' } });
    }
    if (/\b(?:stay(?:ing)? (?:at )?home|at home|picnic|travel(?:ing)?|watch(?:ing)?|rest(?:ing)?|go out|cook(?:ing)?)\b/.test(text)) {
      return makeTurn('That sounds like a nice way to spend the holiday. When would you do that?', ['holiday', 'when'],
        [], 'holiday-plan-time', { details: { holidayPlan: value } });
    }
  }
  if (exchange === 'holiday-plan-time' && (scheduleAnswer.test(text) || timeAnswer.test(text) && !placeAnswer.test(text))) {
    return makeTurn('That time works for the holiday plan. ' + continuePractice[0], ['holiday', 'when', 'again'],
      ['Another example', 'Change topic'], undefined, { details: { holidayPlanTime: value } });
  }
  if (exchange === 'care-baby' && /\bmilk\b.*\bnap\b/i.test(prompt ?? '')) {
    if (/\b(?:diaper|nappy|diapers)\b/.test(text) && !questionStart.test(text)) {
      return makeTurn('We can check the diaper first. Could you hold the baby?', ['baby', 'hold'], [], 'care-hold',
        { details: { careChoice: 'check the diaper first' } });
    }
    if (bothOptions.test(text) || /\bmilk\b.*\b(?:then|and)\b.*\b(?:nap|sleep)\b/.test(text)) {
      return makeTurn('We can start with milk and then let the baby nap. Could you hold the baby?', ['milk', 'nap', 'hold'], [], 'care-hold',
        { details: { careChoice: 'milk, then a nap' } });
    }
    if (/\b(?:nap|sleep)\b.*\b(?:then|and)\b.*\bmilk\b/.test(text)) {
      return makeTurn('We can let the baby nap first and get the milk ready later. Could you hold the baby?', ['nap', 'milk', 'hold'], [], 'care-hold',
        { details: { careChoice: 'a nap, then milk' } });
    }
    if (/\b(?:no|not|skip|dont need) (?:the )?milk\b.*\b(?:nap|sleep)\b/.test(text)) {
      return makeTurn('We can let the baby sleep. Would you like me to hold them for a minute?', ['nap', 'sleep', 'hold'], [], 'care-hold',
        { details: { careChoice: 'a nap' } });
    }
  }
  if (exchange === 'numbers-count' && /^Which would you choose\?$/i.test(prompt ?? '')
      && (bothOptions.test(text) || /^(?:the (?:books|cups)|books and cups|cups and books|(?:a few |some )?(?:pencils?|pens?|chairs?|tables?|apples?|bottles?))$/.test(text))) {
    const label = bothOptions.test(text) ? 'books and cups' : value.toLowerCase().replace(/^the /, '');
    return makeTurn('Let’s count ' + label + '. One, then two. What number comes next?', ['number-1', 'number-2'], [], 'count-next');
  }
}

const reciprocalQuestion = /^(?:and you|(?:what|how) about you|what do you (?:think|like|prefer)(?: (?:about it|then))?)$/;

function reciprocalReply(text, previous, scope) {
  if (!reciprocalQuestion.test(text)) return;
  const prompt = normalizeQuestion(previous?.prompt ?? '');
  if (prompt && (previous?.exchange === 'lunch-drinks' || /^what .*\bdrink\b.*\blunch\b/.test(prompt))) {
    return makeTurn('I’d have water with lunch. ' + previous.prompt, ['water', 'drink', 'lunch'], previous.choices,
      previous.exchange, { conversationContext: previous.conversationContext });
  }
  if (prompt && (previous?.exchange === 'lunch-food' || /^what .*\b(?:bring|eat|have)\b.*\blunch\b/.test(prompt))) {
    return makeTurn('I’d bring rice. ' + previous.prompt, ['rice', 'eat', 'lunch'], previous.choices,
      previous.exchange, { conversationContext: previous.conversationContext });
  }
  if (previous?.exchange === 'school-activity' && schoolActivityPrompt.test(prompt)) {
    return makeTurn('I like reading at school. ' + previous.prompt, ['read', 'school'], previous.choices, previous.exchange);
  }
  if (scope.includes('Holidays') && previous?.exchange === 'holiday-plans' && /\b(?:holiday|party|visit)\b/.test(prompt)) {
    return makeTurn('I’d visit my family. ' + previous.prompt, ['visit', 'family', 'holiday'], previous.choices, previous.exchange);
  }
}

function categoryBridge(text, previous, scope, input) {
  const reciprocal = reciprocalReply(text, previous, scope);
  if (reciprocal) return reciprocal;
  if (previous?.prompt === studyPartnerPrompt || (!previous?.prompt && previous?.exchange === 'school-partner')) {
    if (soloAnswer.test(text) || soloCompanion.test(text) || /^with (?:no one|nobody)$/.test(text)) {
      return makeTurn('I like a little quiet when I’m learning, too. ' + workPrompt, ['learn', 'what'], [], undefined,
        { details: { studyCompanion: 'on my own' } });
    }
    const companion = classmateAnswer.exec(text);
    if (companion) {
      const [, relation, name] = companion;
      const original = displayValue(input).split(/\bwith\s+/i).at(-1);
      const namedCompanion = withoutFrequencyAside(original.replace(/,\s*/g, ' ')).trim();
      const person = relation ?? (normalizeQuestion(namedCompanion) === name ? namedCompanion : name);
      const studyCompanion = 'with ' + (person ?? 'someone else');
      return makeTurn('It can be nice to study together. Do you help each other with homework?',
        ['student', 'help', 'homework'], [], undefined, { details: { studyCompanion } });
    }
  }
  const contextual = flexibleReply(text, previous, input);
  if (contextual) return contextual;
  const lunch = lunchFollowUp(text, previous, input, scope);
  if (lunch) return lunch;
  const mealQuestion = text.replace(/(?: (?:yet|already|today|at school))+$/, '');
  if (lunchCheck.test(mealQuestion) || (mealCheck.test(mealQuestion)
      && (scope.includes('Food') || previous?.conversationContext?.activity === 'lunch'))) {
    const place = /\bat school\b/.test(text) || previous?.exchange?.startsWith('school-')
      || scope.includes('School') ? 'school' : previous?.conversationContext?.place;
    return makeTurn('Yes, I had rice. What did you bring for lunch?', ['yes', 'rice', 'lunch', 'food'], ['Rice', 'Chicken and rice', 'Not yet'],
      'lunch-food', { conversationContext: { activity: 'lunch', place, shokoMeal: 'rice' } });
  }
  const routine = routineFollowUp(text, previous, scope);
  if (routine) return routine;
  if (/^(?:(?:can|could|may) i have|(?:can|could|would) you (?:get|give) me|id like|i would like) (?:another |some |a cup of |a glass of |another glass of |a bottle of )?water$/.test(text)) {
    return makeTurn('Here you go! Would you like to talk about what you’d eat with it?', ['water', 'drink', 'food'], ['Rice', 'No thanks'], 'food-meal');
  }
  if (/^(?:is there|do you have) (?:a |any )?books? (?:i|we) (?:can|could) read(?: together)?$/.test(text)) {
    return makeTurn('I’d like to read with you. What kind of book would you choose?', ['book', 'read', 'school'], ['Manga', 'A story book'], 'school-book');
  }
  if (scope.includes('Holidays') && /^(?:when (?:is|was)|whens|what day is) your birthday$/.test(text)) {
    return makeTurn('I don’t have my birthday in this notebook. What do you like to do for your birthday?',
      ['birthday', 'when', 'celebrate'], ['Visit family', 'Have a party'], 'holiday-plans');
  }

  const schoolActivity = /^(?:what do you like doing at school|what do you like learning in class)\?$/i.test(previous?.prompt ?? '');
  if (/^(?:do you (?:still |also )?(?:(?:go|walk|travel) (?:to|at) |attend )?(?:a )?school(?: (?:too|today|every day|with shoya))?|are you (?:still )?(?:a student|(?:in|at) school))$/.test(text)) {
    return makeTurn('I went to elementary school with Shoya when we were younger. What do you like doing at school?',
      ['school', 'student', 'learn'], ['Reading', 'Writing', 'Lunch break'], 'school-activity');
  }
  if (previous?.exchange === 'school-activity' && /^(?:(?:what|which) school(?: did you (?:go to|attend))?|whats (?:the name of )?your school|where did you go to school)$/.test(text)) {
    return makeTurn('I don’t have the school’s name in this notebook. We can talk about what we do in class. What do you like learning about?',
      ['school', 'class', 'learn'], ['Reading', 'Writing'], 'school-activity');
  }
  if ((schoolActivity || previous?.exchange === 'school-activity')
    && /^(?:(?:i (?:like|love|enjoy)(?: to)?|my favou?rite thing is) )?(?:read(?:ing)?|writ(?:e|ing)|study(?:ing)?)(?: at school| in class)?$/.test(text)) {
    return makeTurn('That sounds nice. Do you usually do that on your own or with a classmate?',
      ['school', 'student'], ['On my own', 'With a classmate'], 'school-partner');
  }
  if ((schoolActivity || scope.includes('School') || previous?.exchange === 'school-activity') && !learningPrompt.test(normalizeQuestion(previous?.prompt ?? ''))
      && (/^(?:learn|learning|studying new things)$/.test(text) || shoyaReplyId(text) === 'reply-like-learning')) {
    return makeTurn('I like learning at my own pace, too. What do you enjoy learning about?', ['learn', 'school', 'what'], ['Reading', 'Writing'], 'school-subject');
  }
  const sharedActivity = /^(?:what do you (?:two )?like doing together|what do you enjoy doing together|what do you two talk about on the way)\?$/i.test(previous?.prompt ?? '');
  const partyActivity = previous?.exchange === 'holiday-invite' || /\bdo together at the party\?$/i.test(previous?.prompt ?? '');
  const schoolMeal = scope.includes('School') && /\b(?:lunch|eat|eating)\b.*\b(?:at|in) school\b/.test(text);
  const meal = mealAnswer.exec(text)?.[1];
  if ((schoolActivity || sharedActivity || partyActivity || schoolMeal) && (mealActivity.test(text) || meal === 'rice'
    || shoyaReplyId(text) === 'reply-lunchtime')) {
    const place = schoolActivity || schoolMeal ? 'school' : partyActivity ? 'party' : 'together';
    const context = { activity: 'lunch', place };
    if (/\bwith (?:my )?friends?\b/.test(text)) context.companion = 'friend';
    if (meal === 'rice' || /\beat(?:ing)? rice\b/.test(text)) {
      return makeTurn('Rice sounds nice for lunch. What do you usually like to drink with lunch?', ['rice', 'lunch', 'drink'], ['Water', 'Milk'],
        'lunch-drinks', { conversationContext: { ...context, meal: 'rice' } });
    }
    const answer = place === 'school' ? 'Lunch at school can be a nice break. What did you bring for lunch?'
      : place === 'party' ? 'Sharing food at a party sounds nice. What food would you bring?'
        : 'It’s nice to share a meal together. What do you like to eat together?';
    return makeTurn(answer, ['lunch', 'eat', 'food'], ['Rice', 'Water'],
      'lunch-food', { conversationContext: context });
  }

  if (previous?.exchange === 'time-place' && /^(?:(?:lets|we can|we could) meet )?(?:at |in |by )?(?:the |our |my )?(?:school )?(?:cafeteria|canteen|lunchroom)$/.test(text)) {
    return makeTurn('We can meet where we eat at school. What would you like to bring for lunch?', ['school', 'where', 'lunch'], ['Rice', 'Water'],
      'lunch-food', { conversationContext: { activity: 'lunch', place: 'school', plan: true } });
  }
  if ((scope.includes('Baby & Care') || previous?.exchange === 'care-hold') && /\b(?:the baby|my baby|our baby)\b.*\b(?:sleep|nap|naps)\b.*\b(?:after|before|at|in)\b/.test(text)) {
    return makeTurn('We can let the baby sleep. What time would work for you?', ['baby', 'nap', 'time'], ['After lunch', 'In the morning'], 'care-time');
  }
  if (previous?.exchange === 'care-time' && scheduleAnswer.test(text)) {
    return makeTurn('Okay, we’ll let the baby rest then. Would you like me to hold them for a minute?', ['nap', 'time', 'hold'], ['Yes, please', 'No, thanks'], 'care-hold');
  }
  if ((scope.includes('Baby & Care') || previous?.exchange === 'care-hold')
    && /^(?:my|our) (?:sister|brother|mother|father|mom|dad) (?:can|will) (?:hold|feed|watch) (?:them|the baby)$/.test(text)) {
    const relation = text.split(' ')[1];
    const sign = { mom: 'mother', dad: 'father' }[relation] ?? relation;
    return makeTurn('That’s kind of your ' + relation + ' to help. What time would work for you?', [sign, 'baby', 'time'],
      ['After lunch', 'In the morning'], 'care-time');
  }
  if ((scope.includes('School') || scope.includes('Feelings') || ['greet', 'school-activity', 'school-partner'].includes(previous?.exchange))
      && /^(?:im|i am|i feel|feeling) (?:really |a bit )?(?:tired|worried) (?:after|because of|from) (?:school|class|homework|my assignment)$/.test(text)) {
    return makeTurn('Schoolwork can be tiring. Would you like to talk about what happened, or take a short break?',
      ['school', 'tired', 'wait'], ['Talk about it', 'Take a break'], 'feelings-tired');
  }
  if ((scope.includes('School') || schoolActivity || previous?.exchange === 'school-activity') && /^(?:(?:i|we) (?:like|enjoy|look forward to) )?(?:(?:the |our )?(?:christmas|school|holiday) break|the holidays at school)$/.test(text)) {
    return makeTurn('A school break sounds nice. Would you rather visit family or have a party?', ['school-break', 'visit', 'family', 'party'],
      ['Visit family', 'Have a party'], 'holiday-plans');
  }
  if (previous?.exchange === 'holiday-invite' && /^(?:(?:id|i would|ill) invite )?(?:my |our )?(?:teacher|cousin|neighbor|classmates? from school)$/.test(text)) {
    return makeTurn('It would be nice to see them there. What would you like to do together at the party?', ['party', 'friend', 'what']);
  }
  if (previous?.exchange === 'holiday-message' && /^(?:(?:id|i would|i want to) say )?(?:thank you|thanks|happy birthday|merry christmas|happy new year)$/.test(text)) {
    return makeTurn('That’s a kind thing to say when you give it to them. Would you like to practice saying it?', ['gift', 'thanks'], ['Show me the signs']);
  }
}

export function connectedReply(text, previous, scope, input = text) {
  if (exampleRequest.test(text) || /\b(?:sign for|how (?:do|can|should) i sign|in (?:fsl|asl|sign language)|fingerspell)\b/.test(text)) return;
  const shortAnswer = text.replace(/^(?:well |actually |i mean |i meant |i think (?:its |it is )?|it (?:should|might|would) be )+/, '');
  const answer = withoutFrequencyAside(shortAnswer);
  const bridge = categoryBridge(answer, previous, scope, input);
  if (bridge) return bridge;
  const petPrompt = /\b(?:favou?rite (?:animal|pet)|(?:what|which|kind of) (?:animal|pet) (?:would|do|did|might) you (?:want|choose|pick|like|get|adopt)|what would you (?:want to )?(?:get|adopt) as a pet|if you could have any pet what would you (?:choose|pick|get))\b/;
  const alternative = text.match(/^(?:(?:(?:wouldnt|dont|didnt|would|do|did) you|you (?:dont|wouldnt|would)) (?:rather )?(?:(?:want|like|choose|prefer) )?(?:(?:to )?(?:get|have|adopt) )?|(?:what|how) about |(?:why )?not |or )(?:(?:a|an|the) )?([a-z]+)(?: (?:instead|better|more|then))?$/)?.[1];
  const seen = animalSighting.exec(shortAnswer);
  const own = seen?.[2] ?? text.match(/^(?:i (?:have|want|like|prefer|love|would get|would choose)|id (?:get|choose|like|want)) (?:a |an |my )?([a-z]+)(?: instead)?$/)?.[1];
  const animal = animalNames.get(alternative ?? own ?? text);
  const pet = previous?.pet;
  const askedAnimal = animalNames.get(animalLiking.exec(text)?.[1]);
  if (askedAnimal && (pet || scope.includes('Animals') || !previous?.prompt)) {
    const label = askedAnimal.word.toLowerCase();
    const plural = label === 'fish' ? label : label + 's';
    const answer = 'I do like ' + plural + '.' + (pet === 'cat' && askedAnimal.id !== pet ? ' I’d still choose a cat as a pet.' : '');
    const next = previous?.details?.['animalPreference-' + askedAnimal.id]
      ? 'Would you like to practice the sign for ' + label + '?' : 'What do you like about ' + plural + '?';
    return makeTurn(answer + ' ' + next, [askedAnimal.id, 'what'], [], 'pets',
      { topic: 'Animals', scene: undefined, pet, discussedAnimal: askedAnimal.id });
  }
  const giftAnimal = animalNames.get(text.match(/\b(cat|dog|rabbit)\b/)?.[1]);
  if ((scope.includes('Animals') || pet || previous?.discussedAnimal) && (giftAnimal || /\bpet\b/.test(text))
    && /\bgift\b/.test(text) && /\b(?:christmas|birthday|holiday)\b/.test(text)) {
    return makeTurn('A pet is a big responsibility. Would the person getting the gift want to care for an animal?',
      ['gift', giftAnimal?.id ?? pet ?? 'help', 'who'], ['Yes', 'I’m not sure'], 'pet-gift', { pet, discussedAnimal: giftAnimal?.id });
  }
  if (previous?.exchange === 'pet-gift' && /^(?:yes(?: they do)?|no|sure|im not sure|maybe)$/.test(text)) {
    return makeTurn('I’d ask them what they’d like first. What pet would you choose?', ['gift', 'what', previous.discussedAnimal ?? 'who'],
      [], 'pets', { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (petPrompt.test(text)) {
    const answer = pet === 'cat' ? 'I think I’d still choose a cat. Would you choose a different pet?'
      : 'I think I’d choose a cat. I’d like a quiet companion. What pet would you choose?';
    return makeTurn(answer, ['cat', 'what'], ['What about a dog?', 'Why a cat?'], 'pets', { pet: 'cat' });
  }
  if ((pet || previous?.discussedAnimal) && /^(?:what would you (?:feed (?:it|them|the pet|your pet)|give (?:it|them) to eat)|how would you care for (?:it|them))$/.test(text)) {
    return makeTurn('I’d make sure it had food and fresh water. Who would help you care for yours?', ['food', 'water', 'help', 'who'],
      ['My family', 'I’d do it myself'], 'pet-care', { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (previous?.exchange === 'pet-care' && /^(?:(?:with )?(?:my )?(?:family|parents|sister|brother|mom|dad)|id do it myself|i would do it myself|by myself)$/.test(text)) {
    return makeTurn('Pets need care every day. When would you have time to look after yours?', ['help', 'time', 'when'],
      ['In the morning', 'After school'], 'pet-care-time', { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (previous?.exchange === 'pet-care-time' && scheduleAnswer.test(text)) {
    return makeTurn('That sounds like a time you could set aside. Would you like to practice the signs for that plan?', ['time', 'help', 'food', 'water'],
      ['Show me the signs'], 'pets', { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (pet && /^(?:why(?: (?:a |the )?cat| is that| would you choose (?:a cat|it))?|how come)$/.test(text)) {
    return makeTurn('I like the idea of a quiet cat keeping me company. What matters most to you when you choose a pet?',
      ['cat', 'what'], ['I’d choose a dog', 'I like rabbits'], 'pets', { pet });
  }
  const sighting = Boolean(seen);
  const askingAboutPets = previous?.exchange === 'pet-have' || /\b(?:pet|animal)\b/i.test(previous?.prompt ?? '');
  if ((pet || scope.includes('Animals') || sighting || askingAboutPets) && animal && (alternative || own || pet || askingAboutPets)) {
    const label = animal.word.toLowerCase();
    const plural = label === 'fish' ? label : label + 's';
    let answer = 'Oh, a ' + label + '! What do you like about ' + plural + '?';
    if (sighting) {
      const count = seen[1];
      const place = seen[3];
      const many = count ? !/^(?:a|an|one|1)$/.test(count) : seen[2] !== label;
      const subject = many ? (count ? count + ' ' : '') + plural : (/^[aeiou]/.test(label) ? 'an ' : 'a ') + label;
      const location = place === 'school' || place === 'home' ? ' at ' + place : place ? ' near the ' + place : '';
      return makeTurn('Oh, ' + subject + location + '! ' + (many ? 'What were they doing?' : 'What was it doing?'),
        [animal.id, 'what'], [], 'pets', { pet: pet ?? 'cat', discussedAnimal: animal.id,
          conversationContext: { activity: 'animal-sighting', place, count, many }, details: { animalSeen: subject } });
    }
    if (alternative && pet && animal.id !== pet) {
      answer = animal.id === 'dog'
        ? 'A dog would be nice, too. I think I’d still choose a cat. What do you like about dogs?'
        : 'I’m still leaning toward a cat. What makes a ' + label + ' your choice?';
    }
    const choices = animal.id === 'dog' ? ['They’re friendly', 'Can we compare them?'] : ['What about a dog?'];
    return makeTurn(answer, alternative && pet ? [animal.id, pet, 'what'] : [animal.id, 'what'],
      choices, 'pets', { pet: pet ?? 'cat', discussedAnimal: animal.id });
  }
  const observedAction = /^(?:(?:it was|they were|i (?:saw|watched) (?:it|them)) )?(hopp?ing|jumping|running|playing|eating|drinking|sleeping|flying|swimming)\b/.exec(shortAnswer)?.[1];
  const asksAnimalAction = /^what (?:was it|were they) doing\?$/.test(previous?.prompt?.toLowerCase() ?? '');
  if (previous?.discussedAnimal && observedAction && (asksAnimalAction || /^(?:it was|they were|i (?:saw|watched) (?:it|them))\b/.test(shortAnswer))) {
    const animal = animalNames.get(previous.discussedAnimal);
    const sighting = previous.conversationContext;
    if (animal && sighting?.activity === 'animal-sighting' && sighting.place) {
      const object = sighting.many ? 'them' : 'it';
      return makeTurn('That sounds lively! When did you see ' + object + '?', [animal.id, 'when'], ['Yesterday', 'This morning'],
        'animal-time', { pet, discussedAnimal: animal.id, conversationContext: sighting, details: { animalAction: observedAction } });
    }
    if (animal) return makeTurn('That sounds lively! Where did you see the ' + animal.word.toLowerCase() + '?',
      [animal.id, 'where'], [], 'animal-sighting', { pet, discussedAnimal: animal.id, details: { animalAction: observedAction } });
  }
  if (previous?.discussedAnimal && previous.exchange === 'animal-sighting' && /^(?:where|where exactly)$/.test(text)) {
    return makeTurn('I meant where you saw it. Was it near your home, or somewhere else?',
      [previous.discussedAnimal, 'where', 'home'], [], 'animal-sighting', { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (previous?.exchange === 'animal-sighting' && /^(?:i (?:saw|watched) (?:it|them) )?(?:at|in|near|by) (?:the |my |our )?(?:home|house|park|garden|school|yard|farm)$/.test(text)) {
    const place = text.split(' ').at(-1);
    return makeTurn('I can picture it ' + (place === 'home' ? 'at home' : 'there') + '. Did you see just one, or were there more?',
      [previous.discussedAnimal, 'where', 'number-1'], ['Just one', 'More than one'], 'animal-count',
      { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (previous?.exchange === 'animal-count' && /^(?:just one|only one|one|1|more(?: than one)?|a few|two|2)$/.test(text)) {
    const one = /\b(?:just one|only one)\b|^(?:one|1)$/.test(text);
    const animal = animalNames.get(previous.discussedAnimal);
    return makeTurn(one ? 'Just one. Did you get to watch it for long?' : 'I’d have stopped to watch them, too. Did you get to stay for long?',
      [animal.id, 'when'], [], 'pets', { pet, discussedAnimal: animal.id });
  }
  if (previous?.exchange === 'animal-time' && (/^(?:this morning|this afternoon|during lunch)$/.test(text) || scheduleAnswer.test(text))) {
    const many = previous.conversationContext?.many;
    return makeTurn(many ? 'I’d have stopped to watch them, too. Did you get to stay for long?'
      : 'Did you get to watch it for long?', [previous.discussedAnimal, 'time', 'when'],
    ['A little while', 'Not long'], 'animal-duration', { pet, discussedAnimal: previous.discussedAnimal });
  }
  if (previous?.exchange === 'animal-duration' && /^(?:yes|no|not long|a (?:little )?while|(?:about |around )?[0-9]+ minutes?)$/.test(text)) {
    return makeTurn('I’d like to see that someday. Do you have a pet?', [previous.discussedAnimal, 'when'], ['Yes', 'No'], 'pet-have');
  }
  const discussed = animalNames.get(previous?.discussedAnimal);
  const likesPrompt = /^what (?:do you like about|makes .* your choice|matters most to you when you choose)\b/.test(normalizeQuestion(previous?.prompt ?? ''));
  if (discussed && likesPrompt && reciprocalQuestion.test(text)) {
    const answer = discussed.id === 'cat' ? 'I like how quiet cats can be.' : discussed.id === 'dog'
      ? 'I like how excited dogs get when it’s time for a walk.' : 'I like watching animals play.';
    return makeTurn(answer + ' ' + previous.prompt, [discussed.id, 'what'], previous.choices, 'pets',
      { pet, discussedAnimal: discussed.id });
  }
  if (discussed && likesPrompt && !questionStart.test(text) && !reciprocalQuestion.test(text) && freeAnswer(text)) {
    const label = discussed.word.toLowerCase();
    const trait = animalTraits.find(([, matches]) => matches.test(text))?.[0];
    const canDescribeTrait = trait && !/\b(?:not|dont|arent|isnt|never|cant)\b/.test(text);
    const acknowledgment = canDescribeTrait ? 'A ' + label + ' that’s ' + trait + ' sounds like good company.'
      : 'I see what you like about ' + (label === 'fish' ? label : label + 's') + '.';
    const compare = pet && pet !== discussed.id;
    const next = compare ? 'Would you like to practice the two animal signs together?' :
      'Would you like to practice the sign for ' + label + '?';
    return makeTurn(acknowledgment + ' ' + next, compare ? [discussed.id, pet] : [discussed.id],
      compare ? ['Can we compare them?', 'Why a cat?'] : ['Show me the signs'], 'pets',
      { pet, discussedAnimal: discussed.id, details: { ['animalPreference-' + discussed.id]: displayValue(input) } });
  }
  if (pet && previous?.discussedAnimal && previous.discussedAnimal !== pet
      && /\b(?:compare|difference between|practice (?:them|(?:the )?two))\b/.test(text)) {
    return makeTurn('Let’s practice both signs. Try ' + animalNames.get(pet).word + ' first, then '
      + animalNames.get(previous.discussedAnimal).word + '. Which one would you like to try again?',
    [pet, previous.discussedAnimal, 'again'], ['Why a cat?', 'What about a dog?'], 'pets', { pet, discussedAnimal: previous.discussedAnimal });
  }

  const next = continuations[previous?.exchange]?.find(([pattern]) => pattern.test(text) || pattern.test(answer));
  if (next) {
    const [, answer, signs, after] = next;
    const exchange = after ?? { 'numbers-count': 'count-next', 'count-next': 'count-four' }[previous.exchange];
    const field = { 'time-plans': exchange === 'time-place' ? 'meetingTime' : 'meetingPreference',
      'time-hour': 'meetingTime', 'time-place': 'meetingPlace',
      'holiday-plans': 'holidayPlan', 'holiday-recipient': 'giftRecipient' }[previous.exchange];
    return makeTurn(answer, signs, exchange === 'count-next' ? ['Three'] : exchange === 'count-four' ? ['Four'] : [], exchange,
      field ? { details: { [field]: displayValue(input) } } : undefined);
  }
  const openConversation = !previous?.exchange && !previous?.conversationContext && !previous?.prompt
    && !previous?.showSign && !previous?.replySign;
  const active = exchanges.find(([, category, pattern]) => (openConversation || scope.includes(category)
    || category === 'Feelings' && /^(?:i feel|im feeling|i am feeling)\b/.test(text)
    || ['Greetings', 'Needs', 'Questions & Answers'].includes(category)) && pattern.test(text));
  if (active) {
    const [id, category, , answer, signs, choices] = active;
    return makeTurn(answer, signs, choices, id, openConversation && !scope.includes(category)
      && !['Greetings', 'Needs', 'Questions & Answers'].includes(category) ? { topic: category, scene: undefined } : undefined);
  }
}
