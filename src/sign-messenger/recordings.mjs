import { normalizeQuestion } from '../shoko/shoko-site-guide.mjs';

// English meanings for complete turns used in the messenger. Keep clip IDs stable.
// Reviewed FSL clips can be registered below after checking each turn with a fluent signer.
export const conversationLines = {
  // Short learner replies that work across topics.
  'reply-about-you': 'How about you?',
  'reply-tell-more': 'Can you tell me more?',
  'reply-unsure': 'I’m not sure yet.',
  'reply-correct': 'I meant something else.',
  'reply-why': 'Why is that?',
  'reply-like-about': 'What do you like about it?',
  'reply-agree': 'That works for me.',
  'reply-lunchtime': 'At lunchtime.',
  'reply-like-learning': 'I like learning.',
  'photo-opening': 'I found an old family photo today.',
  'photo-where': 'Where I found it, or where the photo was taken?',
  'photo-found': 'I found it tucked inside my notebook.',
  'photo-home': 'It looks like it was taken at home.',
  'photo-who': 'Who’s in the photo?',
  'photo-sister': 'That’s my sister.',
  'photo-siblings': 'Do you have any siblings?',
  'photo-together': 'What do you two like doing together?',
  'photo-when': 'When did you last do that together?',
  'photo-reading': 'What did you read together?',
  'family-school': 'Do you two usually go to school together?',
  'family-see': 'When do you usually see each other?',
  'pet-cat': 'I think I’d choose a cat.',
  'pet-choose': 'What pet would you choose?',
  'pet-dog': 'A dog would be nice, too.',
  'pet-still-cat': 'I think I’d still choose a cat.',
  'pet-dogs': 'What do you like about dogs?',
  'pet-have': 'Do you have a pet?',
  'pet-kind': 'What kind of pet do you have?',
  'pet-watch': 'Did you get to watch it for long?',
  'water-offer': 'Would you like some water?',
  'water-here': 'Here you go!',
  'lunch-bring': 'What did you bring for lunch?',
  'lunch-rice': 'I’d bring rice for lunch.',
  'lunch-water': 'Would you like some water with it?',
  'lunch-drink': 'What do you usually like to drink with lunch?',
  'lunch-eat': 'What would you like to eat instead?',
  'school-interest': 'What do you like doing at school?',
  'school-reading': 'I’d like to read with you.',
  'school-book': 'What kind of book would you choose?',
  'school-notes': 'Would you rather read quietly or write notes about the book?',
  'school-homework': 'Do you help each other with homework?',
  'school-understand': 'Which part was hard to understand?',
  'school-together': 'Do you usually do that on your own or with a classmate?',
  'feeling-glad': 'I’m glad to hear that!',
  'feeling-listen': 'I’m listening.',
  'feeling-break': 'Would you like to talk about what happened, or take a short break?',
  'time-tomorrow': 'What are you doing tomorrow?',
  'time-meet': 'Where would you like to meet?',
  'time-morning': 'Would morning work for you, or would later be better?',
  'time-later': 'Later is fine.',
  'time-ask': 'What time would work for you?',
  'everyday-wait': 'Okay, I’ll wait here.',
  'everyday-return': 'Will you be back soon?',
  'holiday-visit': 'A family visit sounds nice.',
  'holiday-gift': 'Would you bring a gift?',
  'holiday-invite': 'Who would you invite?',
  'care-bottle': 'Let’s get the bottle ready.',
  'care-hold': 'Could you hold the baby?',
  'care-sleep': 'We can let the baby sleep.',
  'count-start': 'Let’s start with one, then two.',
  'count-next': 'What number comes next?',
  'count-four': 'What comes after three?',
  'repair-repeat': 'Of course. I can repeat the last message.',
  'repair-detail': 'Which part would you like me to explain?',
  'repair-okay': 'It’s okay.',
  'repair-ready': 'Take your time.',
  'leave': 'See you next time!',
  'hello': 'Hi, Shoko.',
  'ask-question': 'May I ask you something?',
  'ask-again': 'Could you sign that again?',
  'ask-slowly': 'Could you sign more slowly?',
  'ask-example': 'Can I see another example?',
  'ask-what': 'What do you mean?',
  'ask-signs': 'Show me the signs.',
  'did-not-understand': 'I didn’t understand that.',
  'understood': 'I understand now.',
  'please-wait': 'Please wait for me.',
  'yes-please': 'Yes, please.',
  'no-thanks': 'No, thank you.',
  'apology': 'I’m sorry.',
  'topic-family': 'Can we talk about family?',
  'topic-school': 'Can we talk about school?',
  'topic-food': 'Let’s switch to food.',
  'topic-pets': 'Can we talk about pets?',
  'topic-holiday': 'Can we talk about holidays?',
  'topic-new': 'Can we talk about something else?',
  'photo-next-to-you': 'Who’s standing next to you?',
  'family-sister-answer': 'That’s my sister in the photo.',
  'family-reading': 'We read books together.',
  'family-school-answer': 'My brother goes to my school.',
  'ask-dog-instead': 'Would you rather get a dog?',
  'pet-dog-answer': 'I’d choose a dog.',
  'pet-rabbit-answer': 'I like rabbits.',
  'pet-friendly': 'They’re friendly.',
  'pet-compare': 'Can we compare them?',
  'lunch-answer': 'I brought rice for lunch.',
  'school-help-request': 'Can you help me with my homework?',
  'school-reading-answer': 'I enjoy reading at school.',
  'feelings-happy-answer': 'I feel happy.',
  'feelings-tired-answer': 'I feel tired.',
  'time-meet-request': 'Can we meet tomorrow?',
  'time-morning-answer': 'Tomorrow morning works.',
  'everyday-home-answer': 'I’m going home.',
  'holiday-visit-answer': 'I’d rather visit family.',
  'care-milk-answer': 'I think the baby needs milk.',
  'count-request': 'Let’s count together.',
  // Shared conversation, repair, and turn-taking.
  'your-turn': 'You can go first.',
  'my-turn': 'Okay, I’ll go first.',
  'take-a-break': 'I’d like a short break.',
  'wait-ready': 'I’ll wait until you’re ready.',
  // Time & Routines.
  'time-late': 'What should we do if one of us is late?',
  'time-let-me-know': 'Tell me if you’re late.',
  'time-same-place': 'Shall we meet in the same place as usual?',
  // Daily life.
  'care-nap-reply': 'I think it’s time for a nap.',
  'care-hold-offer': 'Would you like me to hold them for a minute?',
  'school-reading-help': 'Let’s look at the book together.',
  'school-writing-help': 'Let’s start with a short note.',
  // Holidays.
  'holiday-recipient': 'I’d give it to my sister.',
  'holiday-gift-timing': 'Would you give it to them before or after the celebration?',
  'holiday-gift-message': 'What would you like to say when you give it?',
  // Animals.
  'pet-sighting-place': 'I saw it at the park.',
  'pet-sighting-count': 'Did you see just one, or were there more?',
  'pet-sighting-activity': 'They were hopping around.',
};

// English meanings for reviewed recordings. Some lines also have an unreviewed illustration in the chat.
export const recordingScripts = {
  Shoya: {
    // Clarify and recover
    'shoya-which-part': 'Which part do you mean?',
    'shoya-which-one': 'Do you mean this one or the other one?',
    'shoya-step-by-step': 'Can you show me one step at a time?',
    'shoya-caught-first': 'I caught the first part.',
    'shoya-rephrase': 'Let me try saying that another way.',
    'shoya-check-understanding': 'Did I understand you correctly?',
    'shoya-missed-end': 'I missed the last part.',
    'shoya-ask-hint': 'Would you give me a hint?',
    'shoya-ask-difference': 'What’s the difference between those two?',
    // Keep a topic going
    'shoya-what-next': 'What happened after that?',
    'shoya-happened-before': 'Has that happened before?',
    'shoya-how-feel': 'How did you feel about it?',
    'shoya-why-choose': 'What made you choose that?',
    'shoya-what-would-do': 'What would you do next?',
    'shoya-anything-else': 'Is there anything else about it?',
    'shoya-how-often': 'How often do you do that?',
    'shoya-how-started': 'How did you get started?',
    'shoya-first-notice': 'What did you notice first?',
    // Express a preference or answer
    'shoya-first-option': 'I’d go with the first one.',
    'shoya-either-option': 'Either choice works for me.',
    'shoya-like-both': 'I like both for different reasons.',
    'shoya-other-option': 'I prefer the other one.',
    'shoya-never-tried': 'I’ve never tried that before.',
    'shoya-depends': 'It depends on the situation.',
    'shoya-changed-mind': 'I’ve changed my mind.',
    'shoya-prefer-together': 'I’d rather do it together.',
    'shoya-give-it-a-try': 'I’d like to give it a try.',
    // Plan and coordinate
    'shoya-best-day': 'What day is best for you?',
    'shoya-how-long': 'How long will you be there?',
    'shoya-another-day': 'Can we do it another day?',
    'shoya-meet-there': 'I’ll meet you there.',
    'shoya-pick-place': 'Let’s pick a place together.',
    'shoya-decide-later': 'Can I decide later?',
    'shoya-before-or-after': 'Would you rather do it before or after?',
    'shoya-brought-anything': 'Should I bring anything?',
    'shoya-let-you-know': 'I’ll let you know when I’m ready.',
    // Connect or change a topic
    'shoya-reminder': 'That reminds me of something.',
    'shoya-go-back': 'Can we go back to what you said earlier?',
    'shoya-related': 'Are those two things related?',
    'shoya-different-question': 'I have a different question about this.',
    'shoya-keep-topic': 'Can we keep talking about this?',
    'shoya-start-easier': 'Shall we start with something easier?',
    'shoya-ask-more-first': 'Before we switch, can I ask one more thing?',
    'shoya-leave-for-later': 'Can we leave that for another time?',
    'shoya-same-situation': 'Something similar happened to me.',
    // Practice and finish a chat
    'shoya-try-first': 'Can I try it first?',
    'shoya-take-turns': 'Let’s take turns answering.',
    'shoya-different-situation': 'Could you use it in a different situation?',
    'shoya-last-question': 'Can we do one last question?',
    'shoya-thanks-practice': 'Thanks for practicing with me.',
    'shoya-practice-later': 'I’ll practice that again later.',
    'shoya-known-part': 'I remember that part.',
    'shoya-try-without-meaning': 'Let me try before I look at the meaning.',
    'shoya-resume-here': 'Can we pick this up here next time?',
  },
  Shoko: {
    // Across topics
    'shoko-welcome': 'I’m glad you’re here.',
    'shoko-invite-question': 'What would you like to ask?',
    'shoko-ask-meaning': 'What did you mean?',
    'shoko-think-together': 'We can think about it together.',
    'shoko-next-topic': 'What would you like to talk about next?',
    'shoko-one-sign': 'Would you like to see one sign at a time?',
    'shoko-choose-sign': 'Which sign would you like to look at first?',
    'shoko-keep-practicing': 'Would you like to keep practicing?',
    // Family and friends
    'shoko-photo-or-person': 'Are you asking about the photo, or someone in it?',
    'shoko-yuzuru-name': 'Her name is Yuzuru.',
    'shoko-tell-about-sibling': 'Tell me about one of them.',
    'shoko-photo-when-unknown': 'I don’t remember exactly when it was taken.',
    'shoko-photo-owner': 'It’s my family photo.',
    'shoko-photo-positions': 'I’m on the left and Yuzuru is on the right.',
    'shoko-photo-photographer': 'I don’t remember who took it.',
    // School
    'shoko-learning-interest': 'What do you enjoy learning about?',
    'shoko-choose-homework-help': 'Is it the reading or the writing that you need help with?',
    'shoko-note-content': 'What do you want it to say?',
    'shoko-choose-person': 'Who would you like to tell me about?',
    'shoko-enjoy-together': 'What do you enjoy doing together?',
    'shoko-current-work': 'What are you working on?',
    // Food and drink
    'shoko-food-pairing': 'What do you usually eat with it?',
    'shoko-meal-location': 'Do you usually have lunch at home or at school?',
    'shoko-school-lunch-company': 'Who do you eat with at school?',
    'shoko-quiet-lunch': 'A quiet lunch can be nice, too.',
    'shoko-usual-lunch-time': 'What time do you usually have lunch?',
    'shoko-after-lunch': 'What do you usually do after lunch?',
    // Time and everyday routines
    'shoko-work-start': 'What time do you start?',
    'shoko-available-time': 'When would you be free to talk?',
    'shoko-today-plans': 'What are you doing today?',
    'shoko-routine-choice': 'Shall we talk about heading home, or about waiting for someone?',
    'shoko-return-later': 'Will you be coming back later?',
    'shoko-see-you-return': 'See you when you get back.',
    // Animals
    'shoko-quiet-companion': 'I’d like a quiet companion.',
    'shoko-like-dogs': 'I like how excited dogs get when it’s time for a walk.',
    'shoko-animal-interest': 'Is there an animal you like?',
    'shoko-animal-action': 'What were they doing?',
    'shoko-sighting-time': 'When did you see them?',
    'shoko-animal-notice': 'What caught your eye about that animal?',
    // Holidays
    'shoko-holiday-activity': 'What do you like to do for a holiday?',
    'shoko-gift-for-whom': 'Who would the gift be for?',
    'shoko-practice-greeting': 'Would you like to practice saying it?',
    'shoko-party-activity': 'What would you like to do together at the party?',
    'shoko-birthday-activity': 'What do you like to do for your birthday?',
    // Baby and care
    'shoko-imagine-care': 'Let’s imagine we’re looking after a baby.',
    'shoko-milk-or-nap': 'Do you think it’s time for milk or a nap?',
    'shoko-let-baby-rest': 'Okay, we’ll let the baby rest then.',
    'shoko-sister-help': 'That’s kind of your sister to help.',
    'shoko-baby-quiet-minute': 'Let’s give the baby a quiet minute.',
    // Feelings
    'shoko-thanks-for-sharing': 'Thank you for telling me.',
    'shoko-here-when-ready': 'I’ll be here when you’re ready.',
    'shoko-thanks-for-sharing-feeling': 'Thanks for telling me how you feel.',
    // Numbers
    'shoko-count-together': 'Let’s count something together.',
    'shoko-count-objects': 'We could count books or cups.',
    'shoko-three-next': 'Yes, three comes next.',
    'shoko-count-something-else': 'Would you like to count something else?',
  },
};

export const exampleRequest = /^(?:(?:(?:can|could|may|would) (?:you|i) )?(?:(?:show|give|tell) (?:me|us)|see|have|hear) )?(?:(?:an?|some|another|next|one more) )?(?:examples?|sentences?)(?: (?:of|for|with|using) (?:it|that|this|that sign|this word))?(?: please)?$/;
export const photoCompanionQuestion = /^(?:who(?:s| is| was)|whom) (?:the (?:person|girl|boy) )?(?:(?:standing|sitting|seated) )?(?:next to|beside|with) you(?: in (?:it|(?:that|the|this|your) (?:family )?(?:photo|picture|image)))?$/;
export const changeTopicRequest = /^(?:(?:can|could|may|should|shall) we |lets |i (?:want|would like) to |id (?:like to|rather) )?(?:(?:talk|chat) about (?:something|anything) (?:else|different)|(?:switch|change)(?: the)? (?:topics?|subjects?)|(?:pick|choose|start) (?:a )?(?:new|different|another) topic|switch to (?:a different|another|a new) topic)$/;

const shoyaReplyForms = {
  'topic-new': changeTopicRequest,
  'ask-example': exampleRequest,
  'photo-next-to-you': photoCompanionQuestion,
  'ask-again': /^(?:(?:can|could|would) you )?(?:please )?(?:repeat(?: (?:it|that|the last message))?|(?:sign|say) (?:that|it) again)(?: please)?$/,
  'ask-slowly': /^(?:(?:can|could|would) you )?(?:please )?(?:sign (?:that |it )?(?:(?:a bit |a little )?(?:more )?slowly|slower)|slow down)(?: please)?$/,
  'did-not-understand': /^(?:i (?:dont|didnt|couldnt) (?:understand|catch|get) (?:that|it)|i missed that)(?: sign| part)?$/,
  'understood': /^(?:i (?:understand|get it) now|now i (?:understand|get it))$/,
  'reply-about-you': /^(?:what|how) about you(?: then)?$|^and you$/,
  'reply-tell-more': /^(?:(?:can|could|would) you )?(?:please )?tell me (?:a (?:bit|little) )?more(?: about (?:it|that|this))?(?: please)?$/,
  'reply-unsure': /^(?:(?:i am|im) not (?:really )?sure(?: yet)?|not sure(?: yet)?|i dont know yet)$/,
  'reply-correct': /^(?:i (?:mean|meant) something (?:else|different)|thats not what i meant)$/,
  'reply-why': /^(?:why is that|why (?:is|was) (?:it|this) (?:like that|that way)|how come)$/,
  'reply-like-about': /^(?:what do you (?:like|enjoy|love) about (?:it|that|this)|what is it you like about (?:it|that))$/,
  'reply-lunchtime': /^(?:at |during |around )?(?:lunch time|lunchtime)$/,
  'reply-like-learning': /^(?:i (?:like|love|enjoy) (?:about )?learning|i like to learn|(?:what i like|my favorite part) is learning)$/,
  'reply-agree': /^(?:that works for me|works for me|that sounds good to me|im good with that)$/,
};

const recordingPhraseForms = {
  'shoya-which-part': /^(?:(?:can|could) you (?:tell me|show me) )?(?:which|what) part (?:do you mean|you mean)$/,
  'shoya-missed-end': /^(?:i missed|i (?:didnt|couldnt) (?:catch|get)) the (?:last|final) part$/,
  'shoya-ask-hint': /^(?:(?:can|could|would) you give me|(?:can|could|may) i (?:get|have)) (?:a |one )?hint$/,
  'shoya-what-next': /^what happened (?:after (?:that|this)|next)$/,
  'shoya-why-choose': /^(?:what made you (?:choose|pick)|why did you (?:choose|pick)) (?:that|that one)$/,
  'shoya-first-option': /^(?:id (?:go with|choose|pick)|i (?:would choose|choose|pick)|ill (?:take|pick)) the first (?:one|option)$/,
  'shoya-best-day': /^what day (?:is best|works best|would work best) for you$/,
  'shoya-another-day': /^(?:can|could) we (?:do it|move it to) (?:another|a different) day$/,
  'shoya-keep-topic': /^(?:can|could) we (?:keep|continue) talking about (?:this|the same topic)$/,
  'shoya-try-first': /^(?:can|could|may) i (?:try (?:it|that)|give it a try) first$/,
  'shoya-thanks-practice': /^(?:thanks|thank you) for practi[cs]ing with me$/,
};

export function shoyaReplyId(text) {
  const wording = text.replace(/^(?:shoko|please) /, '').replace(/ (?:please|pls)$/, '');
  const exact = linesByMeaning.get(text) ?? linesByMeaning.get(wording);
  if (Object.hasOwn(recordingScripts.Shoya, exact)) return exact;
  return Object.entries(recordingPhraseForms).find(([, pattern]) => pattern.test(wording))?.[0]
    ?? Object.entries(shoyaReplyForms).find(([, pattern]) => pattern.test(wording))?.[0]
    ?? (conversationSigner(exact) === 'Shoya' ? exact : undefined);
}

// Shoya's lines are available in the reply picker. Shoko delivers the remaining lines.
const shoyaLines = new Set([
  ...Object.keys(shoyaReplyForms),
  'apology', 'ask-dog-instead', 'ask-question', 'ask-signs',
  'care-milk-answer', 'count-request', 'everyday-home-answer',
  'family-reading', 'family-school-answer', 'family-sister-answer', 'feelings-happy-answer',
  'feelings-tired-answer', 'hello', 'holiday-recipient', 'holiday-visit-answer', 'lunch-answer',
  'no-thanks', 'pet-compare', 'pet-dog-answer', 'pet-friendly', 'pet-rabbit-answer',
  'pet-sighting-activity', 'pet-sighting-place', 'please-wait',
  'school-help-request', 'school-reading-answer', 'take-a-break', 'time-late', 'time-meet-request',
  'time-morning-answer', 'time-same-place', 'topic-family', 'topic-food', 'topic-holiday',
  'topic-pets', 'topic-school', 'yes-please', 'your-turn',
]);
export const conversationSigner = id => shoyaLines.has(id) || Object.hasOwn(recordingScripts.Shoya, id) ? 'Shoya' : 'Shoko';

// Shape: { 'photo-opening': { reviewed: true, language: 'FSL', video: '/media/chat-photo-opening.mp4' } }
export const conversationRecordings = {};

export const recordingLines = { ...conversationLines, ...recordingScripts.Shoya, ...recordingScripts.Shoko };
const linesByMeaning = new Map(Object.entries(recordingLines).map(([id, line]) => [normalizeQuestion(line), id]));
const sentenceParts = text => (text.match(/[^.!?]+(?:[.!?]+|$)/g) ?? []).map(line => line.trim()).filter(Boolean);
const maxClipSentences = Math.max(...Object.values(recordingLines).map(line => sentenceParts(line).length));

export function matchConversationReply(text, lookup, recordings = conversationRecordings, signer) {
  const recordingFor = id => id && (!signer || conversationSigner(id) === signer) ? recordings[id] : undefined;
  const complete = linesByMeaning.get(normalizeQuestion(text));
  if (complete) {
    const clip = lookup(recordingFor(complete), text);
    if (clip) return [{ text, clip }];
  }
  const sentences = sentenceParts(text);
  const parts = [];
  for (let index = 0; index < sentences.length;) {
    // Use the longest exact scripted match before trying each sentence separately.
    let length = Math.min(maxClipSentences, sentences.length - index);
    for (; length > 1; length--) {
      const line = sentences.slice(index, index + length).join(' ');
      const id = linesByMeaning.get(normalizeQuestion(line));
      const clip = id && lookup(recordingFor(id), line);
      if (!clip) continue;
      parts.push({ text: line, clip });
      break;
    }
    if (length === 1) {
      const line = sentences[index];
      const id = linesByMeaning.get(normalizeQuestion(line));
      parts.push({ text: line, clip: lookup(recordingFor(id), line) });
    }
    index += length;
  }
  return parts;
}
