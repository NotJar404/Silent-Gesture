import { signs, numberSigns } from './sign-library.mjs';
import { browseVocabulary } from './browse-vocabulary.mjs';

const addedEntries = Object.entries(browseVocabulary).flatMap(([topic, rows]) =>
  rows.map(([id, word, examples, recordings]) => ({ id, word, topic, examples, ...recordings })));

export const meanings = {
  hello: 'A greeting when you meet someone.',
  name: 'A phrase used to introduce yourself.',
  thanks: 'A way to show appreciation.',
  teacher: 'Someone who teaches a class.',
  help: 'Assistance with something you need.',
  again: 'One more time.',
  water: 'Water as a drink.',
  food: 'Something to eat.',
  please: 'Use it to make a polite request.',
  goodbye: 'Say farewell when leaving or ending a conversation.',
  understand: 'Know what someone means.',
  'dont-understand': 'Tell someone the meaning is still unclear.',
  bathroom: 'A restroom or toilet.',
  slow: 'Move or sign at a lower speed.',
  hungry: 'Feel that you need food.',
  baby: 'A very young child.',
  who: 'Ask which person is being talked about.',
  what: 'Ask for information about a thing or an action.',
  where: 'Ask about a place or location.',
  when: 'Ask about a time or date.',
  why: 'Ask for a reason.',
  how: 'Ask how something is done.',
  yes: 'Answer in the affirmative.',
  no: 'Answer in the negative.',
  morning: 'The early part of the day.',
  night: 'The late part of the day, when it is usually dark.',
  go: 'Move away from here or travel somewhere.',
  come: 'Move toward the speaker or the place being discussed.',
  wait: 'Stay until something happens or someone is ready.',
  rabbit: 'A small animal with long ears.',
  chicken: 'The farm bird.',
  duck: 'A bird often seen swimming in water.',
  cow: 'A farm animal commonly kept for milk.',
  horse: 'A large animal people may ride.',
  goat: 'A farm animal often kept for milk or meat.',
  birthday: 'The yearly celebration of the day someone was born.',
  holiday: 'A special day of celebration or observance.',
  celebrate: 'Do something to mark a special occasion.',
  gift: 'Something given to another person.',
  party: 'A gathering to celebrate or spend time together.',
  visit: 'Go to see someone or spend time at a place.',
  'school-break': 'A period when regular classes pause.',
};

const sentenceExamples = {
  who: ['Who is coming with us?', 'Who is that?', 'Who can help me?', 'Who called you?', 'Who is your teacher?'],
  what: ['What happened?', 'What do you need?', 'What do you want to eat?', 'What does that sign mean?', 'What are you doing?'],
  where: ['Where is the bathroom?', 'Where are you going?', 'Where is your bag?', 'Where should we meet?', 'Where do you live?'],
  when: ['When does class start?', 'When can we meet?', 'When is your birthday?', 'When are you leaving?', 'When do you finish work?'],
  why: ['Why are you leaving?', 'Why is the door closed?', 'Why are you waiting?', 'Why is class cancelled?', 'Why are you tired?'],
  how: ['How do I get there?', 'How do you sign that?', 'How did you find it?', 'How do I pay?', 'How can I help?'],
  yes: ['Yes, I understand.', 'Yes, I can come.', 'Yes, that’s my bag.', 'Yes, I need help.', 'Yes, I’m ready.'],
  no: ['No, I’m busy today.', 'No, I haven’t seen it.', 'No, that isn’t mine.', 'No, I don’t need help.', 'No, I’m not ready.'],
  morning: ['I have class in the morning.', 'Can we meet tomorrow morning?', 'I work in the morning.', 'The bus leaves early in the morning.', 'What did you do this morning?'],
  night: ['I work at night.', 'Are you free tonight?', 'I went home late last night.', 'We can talk tonight.', 'I’ll see you tomorrow night.'],
  go: ['I need to go home.', 'Are you going to school?', 'Can we go now?', 'Let’s go together.', 'Where did you go yesterday?'],
  come: ['Can you come tomorrow?', 'Please come here.', 'Who is coming with you?', 'I can come after class.', 'Come with me if you want.'],
  wait: ['Please wait here.', 'I’ll wait outside.', 'Can you wait a minute?', 'We’re waiting for the bus.', 'Who are you waiting for?'],
  rabbit: ['Did you see the rabbit?', 'The rabbit is hiding.', 'Can I feed the rabbit?', 'My friend has a rabbit.', 'What does the rabbit eat?'],
  chicken: ['The chicken is in the yard.', 'Who feeds the chickens?', 'The chicken laid an egg.', 'Did the chicken get out?', 'Please close the gate so the chickens stay inside.'],
  duck: ['Look at the ducks in the pond.', 'Where did the duck go?', 'The duck is swimming.', 'How many ducks can you see?', 'Can we watch the ducks?'],
  cow: ['There’s a cow by the fence.', 'Where are the cows?', 'The cow is eating grass.', 'Is that cow yours?', 'We saw cows on the way home.'],
  horse: ['The horse is in the field.', 'Have you ever ridden a horse?', 'Who takes care of the horse?', 'The horse is drinking water.', 'Can we go see the horse?'],
  goat: ['The goat is behind the gate.', 'What do goats eat?', 'Who owns that goat?', 'The goat got out of the yard.', 'Did you see the baby goat?'],
  birthday: ['When is your birthday?', 'Happy birthday!', 'My birthday is tomorrow.', 'Are we having a birthday party?', 'Who is coming to your birthday?'],
  holiday: ['Is tomorrow a holiday?', 'We don’t have class on the holiday.', 'Are you working during the holiday?', 'What are your holiday plans?', 'We’re staying home for the holiday.'],
  celebrate: ['What are we celebrating?', 'How do you celebrate New Year?', 'We’re celebrating at home.', 'Do you want to celebrate together?', 'My family celebrates with a meal.'],
  gift: ['This gift is for you.', 'Who gave you that gift?', 'Did you bring a gift?', 'I want to buy a gift for my friend.', 'Thank you for the gift.'],
  party: ['What time does the party start?', 'Are you coming to the party?', 'The party is at my house.', 'Can I bring a friend to the party?', 'I need to leave the party early.'],
  visit: ['Are you visiting family this holiday?', 'We’re visiting friends tomorrow.', 'When can I visit you?', 'Who is coming to visit?', 'Thanks for visiting us.'],
  'school-break': ['When does school break start?', 'What are you doing during school break?', 'We’re visiting family over school break.', 'School break ends tomorrow.', 'Do you have plans for school break?'],
  cat: ['My cat is asleep.', 'Do you have a cat?', 'The cat is under the table.', 'I fed the cat.', 'The cat wants to go outside.'],
  dog: ['I walked the dog.', 'Is that your dog?', 'The dog is friendly.', 'The dog needs water.', 'Can I pet your dog?'],
  bird: ['A bird landed outside.', 'Look at that bird.', 'What kind of bird is it?', 'The bird flew away.', 'I saw a bird by the window.'],
  fish: ['We saw a fish in the pond.', 'The fish is swimming.', 'I feed the fish every morning.', 'That fish is orange.', 'There’s a fish near the rocks.'],
  christmas: ['What are your plans for Christmas?', 'We put up a Christmas tree.', 'I’m visiting my family at Christmas.', 'Christmas is next week.', 'I made a Christmas card.'],
  'new-year': ['Happy New Year!', 'What are you doing for New Year?', 'We watched fireworks for New Year.', 'I’ll see you in the new year.', 'Our family celebrated New Year together.'],
  halloween: ['Are you dressing up for Halloween?', 'I made a Halloween costume.', 'We stayed home on Halloween.', 'Halloween is this weekend.', 'There’s a Halloween party at school.'],
  diaper: ['The baby needs a clean diaper.', 'Where are the diapers?', 'I put a diaper in the bag.', 'Can you bring me a diaper?', 'We need to buy more diapers.'],
  blanket: ['Could you bring a blanket?', 'The blanket is in the bag.', 'I washed the blanket.', 'Do you want another blanket?', 'The baby has a soft blanket.'],
  nap: ['The baby is taking a nap.', 'It’s almost time for a nap.', 'Did you take a nap?', 'I’m going to take a nap.', 'She feels better after her nap.'],
  hello: ['I said hello to my new classmate.', "Hello, how are you?", "Come say hello.", "I wanted to say hello.", "Say hello to your brother for me."],
  name: ['My name is Ana.', "What’s your name?", "My name is Sam.", "Could you spell your name?", "I didn’t catch your name."],
  thanks: ['Thank you for waiting.', "Thank you for helping me.", "Thank you for coming.", "Thanks for the ride.", "Thanks for letting me know."],
  please: ['Please sit beside me.', "Please wait here.", "Please come in.", "Please show me again.", "Please pass the water."],
  goodbye: ['I said goodbye before leaving.', "Goodbye! See you tomorrow.", "I need to say goodbye.", "Come say goodbye before we leave.", "We said goodbye at the door."],
  sorry: ['I’m sorry I arrived late.', "I’m sorry I forgot.", "Sorry, I didn’t understand.", "I’m sorry about that.", "Sorry to keep you waiting."],
  'how-are-you': ['How are you feeling today?', "How are you today?", "Hi, how are you?", "How are you doing?", "How are you this morning?"],
  family: ["My family eats together on Sundays.","This is a photo of my family.","I’m visiting my family this weekend.","My family is making dinner.","My family lives nearby."],
  baby: ['The baby is asleep.', "The baby is hungry.", "Can you hold the baby?", "The baby just woke up.", "The baby is smiling."],
  friend: ['My friend sat beside me.', "This is my friend.", "I’m meeting a friend later.", "My friend is coming over.", "Can I bring a friend?"],
  happy: ['I’m happy to see you.', "I’m happy for you.", "That makes me happy.", "She looks happy today.", "I’m happy you came."],
  sad: ['He felt sad when his friend left.', "I feel sad today.", "Why are you sad?", "She looked sad after class.", "I’m sad that you’re leaving."],
  tired: ['I’m tired after class.', "Are you tired?", "I’m too tired to go out.", "You look tired.", "I was tired this morning."],
  water: ['May I have some water?', "I need some water.", "Do you want water?", "The water is cold.", "Can you bring me water?"],
  food: ['The food is ready.', "Do you have any food?", "I brought some food.", "The food smells good.", "Let’s get some food."],
  hungry: ['I’m hungry after school.', "Are you hungry?", "I’m getting hungry.", "She’s hungry, too.", "I was hungry before lunch."],
  drink: ['Would you like a drink?', "What do you want to drink?", "I need a drink.", "I’ll drink some water.", "Let’s get something to drink."],
  school: ['I walk to school with my cousin.', "Where is your school?", "I’m going to school now.", "See you after school.", "We have school tomorrow."],
  teacher: ['My teacher showed us a new exercise.', "Where is the teacher?", "I asked my teacher a question.", "Our teacher is here.", "Can you tell the teacher?"],
  student: ['The new student joined our group.', "I’m a student here.", "Are you a new student?", "The student asked for help.", "I’m meeting another student."],
  learn: ['I want to learn a new sign.', "What did you learn?", "I’m learning to sign.", "Can we learn together?", "I want to learn more."],
  help: ['Could you help me carry this box?', "Do you need help?", "I need your help.", "Can I help you?", "Thanks for your help."],
  bathroom: ['Where is the bathroom?', "I need to use the bathroom.", "Is the bathroom open?", "The bathroom is over there.", "I’ll be back after I use the bathroom."],
  again: ['Could you show me again?', "Can you say that again?", "Let’s try again.", "I’ll do it again.", "Could we watch that again?"],
  understand: ['I understand the question now.', "Do you understand?", "I don’t understand yet.", "Now I understand.", "Did you understand me?"],
  today: ['We have class today.', "Are you free today?", "I’m busy today.", "What are we doing today?", "I’ll see you later today."],
  tomorrow: ['See you tomorrow.', "Are you coming tomorrow?", "I’ll call you tomorrow.", "We can finish it tomorrow.", "I have work tomorrow."],
  time: ['What time does class start?', "Do you have time to talk?", "What time is it?", "I don’t have time right now.", "Is it time to go?"],
  home: ['I’m going home after lunch.', "Are you going home?", "I’m at home now.", "What time will you get home?", "I left my bag at home."],
  work: ['I take the bus to work.', "Are you at work?", "I have work today.", "What time do you finish work?", "I’ll call you after work."],
};
const numberExamples = ['There are 0 seats left.', 'I have 1 notebook.', 'We need 2 chairs.', 'She brought 3 apples.',
  'There are 4 cups on the table.', 'I found 5 pencils.', 'We planted 6 seeds.',
  'There are 7 days in a week.', 'He counted 8 shells.', 'We have 9 books to return.'];

export function examplesFor(entry) {
  if (entry.topic !== 'Numbers') return (sentenceExamples[entry.id] ?? entry.examples ?? []).slice(0, 3);
  const number = Number(entry.word);
  const quantity = noun => number + ' ' + noun + (number === 1 ? '' : 's');
  return [numberExamples[number], 'We need ' + quantity('ticket') + '.', 'Could I have ' + quantity('cup') + '?'];
}

export const additionalSigns = [
  { id: 'who', word: 'Who', topic: 'Questions & Answers' },
  { id: 'what', word: 'What', topic: 'Questions & Answers' },
  { id: 'where', word: 'Where', topic: 'Questions & Answers' },
  { id: 'when', word: 'When', topic: 'Questions & Answers' },
  { id: 'why', word: 'Why', topic: 'Questions & Answers' },
  { id: 'how', word: 'How', topic: 'Questions & Answers' },
  { id: 'yes', word: 'Yes', topic: 'Questions & Answers' },
  { id: 'no', word: 'No', topic: 'Questions & Answers' },
  {"id":"baby","word":"Baby","topic":"People"},
  {"id":"cat","word":"Cat","topic":"Animals"},
  {"id":"dog","word":"Dog","topic":"Animals"},
  {"id":"bird","word":"Bird","topic":"Animals"},
  {"id":"fish","word":"Fish","topic":"Animals"},
  {"id":"christmas","word":"Christmas","topic":"Holidays"},
  {"id":"new-year","word":"New Year","topic":"Holidays"},
  {"id":"halloween","word":"Halloween","topic":"Holidays"},
  {"id":"diaper","word":"Diaper","topic":"Baby & Care"},
  {"id":"blanket","word":"Blanket","topic":"Baby & Care"},
  {"id":"nap","word":"Nap","topic":"Baby & Care"},
  { id: 'morning', word: 'Morning', topic: 'Time' },
  { id: 'night', word: 'Night', topic: 'Time' },
  { id: 'go', word: 'Go', topic: 'Everyday' },
  { id: 'come', word: 'Come', topic: 'Everyday' },
  { id: 'wait', word: 'Wait', topic: 'Everyday' },
  { id: 'rabbit', word: 'Rabbit', topic: 'Animals' },
  { id: 'chicken', word: 'Chicken', topic: 'Animals' },
  { id: 'duck', word: 'Duck', topic: 'Animals' },
  { id: 'cow', word: 'Cow', topic: 'Animals' },
  { id: 'horse', word: 'Horse', topic: 'Animals' },
  { id: 'goat', word: 'Goat', topic: 'Animals' },
  { id: 'birthday', word: 'Birthday', topic: 'Holidays' },
  { id: 'holiday', word: 'Holiday', topic: 'Holidays' },
  { id: 'celebrate', word: 'Celebrate', topic: 'Holidays' },
  { id: 'gift', word: 'Gift', topic: 'Holidays' },
  { id: 'party', word: 'Party', topic: 'Holidays' },
  { id: 'visit', word: 'Visit', topic: 'Holidays' },
  { id: 'school-break', word: 'School break', topic: 'Holidays' },
];

// Keep these entries in the source bank for future lessons.
const deferredWords = new Set([
  'welcome', 'see-you-later', 'which', 'how-many', 'parent', 'neighbor',
  'excited', 'angry', 'ask', 'show',
  'test', 'bread', 'full', 'blanket', 'bathe',
  'early', 'late', 'clean', 'finish',
]);

export const catalog = [...signs, ...additionalSigns, ...addedEntries]
  .filter(entry => !deferredWords.has(entry.id))
  .concat(numberSigns);

export const browseTopics = [
  {
    id: 'conversation', label: 'Conversation', icon: '\u{1F4AC}',
    topics: ['Greetings', 'Questions & Answers', 'People', 'Feelings', 'Needs'],
    cue: 'Spot a familiar sign and watch the other person’s reply. See whether the signer asks for information, offers help, or takes a turn.',
  },
  {
    id: 'daily-life', label: 'Daily life', icon: '\u{1F3EB}',
    topics: ['School', 'Food', 'Baby & Care'],
    cue: 'Use the setting as a clue. A sign about water or class can help you work out what the signer needs or is talking about.',
  },
  {
    id: 'time-routines', label: 'Time & Routines', icon: '\u{1F552}',
    topics: ['Time', 'Everyday'],
    cue: 'Pick out a sign for time or place, then look for the action. The reply may tell you when or where something will happen.',
  },
  {
    id: 'Animals', label: 'Animals', icon: '\u{1F43E}', topics: ['Animals'],
    cue: 'Try to recognize which animal is being discussed. Then watch for a reply about where it is, who owns it, or what it is doing.',
  },
  {
    id: 'Holidays', label: 'Holidays', icon: '\u{1F389}', topics: ['Holidays'],
    cue: 'Spot the occasion first. Watch for a time, place, or person to work out what people are planning.',
  },
];

export function entriesForBrowseTopic(topic) {
  return topic.topics.flatMap(name => catalog.filter(entry => entry.topic === name));
}

const topicLabels = { People: 'Family & Friends', Food: 'Food & Drink', Needs: 'Asking for Help', Numbers: 'Numbers 0–9' };
export const topicLabel = topic => topicLabels[topic] ?? topic;
export const examplePreviewLimit = 5;

export const conversationExamples = [
  { id: 'hello', index: 1, intent: 'Greeting', cue: 'Watch the greeting and the reply as a pair. Notice when the other signer takes a turn.' },
  { id: 'name', index: 1, intent: 'Information question', cue: 'Look for the sign about a name, then watch how the other person responds.' },
  { id: 'name', index: 0, intent: 'Introduction', cue: 'Watch how the signer moves from introducing themselves to giving their name. A name may be fingerspelled.' },
  { id: 'help', index: 1, intent: 'Yes/no question', cue: 'Look for the sign for Help and watch the face for signs that a response is expected.' },
  { id: 'where', index: 0, intent: 'Location question', cue: 'Look for the signs about place and the bathroom. In the reply, notice which direction the signer indicates.' },
  { id: 'class', index: 0, intent: 'Time question', cue: 'Look for the signs about time and class. Watch for a time or number in the reply.' },
  { id: 'again', index: 0, intent: 'Request to repeat', cue: 'Look for Again. The other person may repeat the sign or phrase you missed.' },
  { id: 'understand', index: 1, intent: 'Yes/no question', cue: 'Compare this with “I understand the question now.” Watch the face and head as well as the sign for Understand.' },
  { id: 'understand', index: 0, intent: 'Statement', cue: 'Compare this with “Do you understand?” and notice how the two turns invite different responses.' },
  { id: 'thanks', index: 1, intent: 'Thanks', cue: 'Look for Thank you and notice what the previous signer did or offered.' },
];

export function sentenceCompletion(text) {
  const ending = text.match(/([A-Za-z]{2,})([^A-Za-z]*)$/);
  return ending ? {
    text: ending[1].toLowerCase(),
    prompt: text.slice(0, ending.index) + '____' + ending[2],
  } : null;
}
