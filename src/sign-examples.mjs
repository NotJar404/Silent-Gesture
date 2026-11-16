import { signs, numberSigns } from './sign-library.mjs';

export const meanings = {
  hello: 'A greeting when you meet someone.',
  name: 'A phrase used to introduce yourself.',
  thanks: 'A way to show appreciation.',
  teacher: 'Someone who teaches a class.',
  help: 'Assistance with something you need.',
  again: 'One more time.',
  water: 'Water as a drink.',
  food: 'Something to eat.',
  baby: 'A very young child.',
};

const sentenceExamples = {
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
  if (entry.topic !== 'Numbers') return sentenceExamples[entry.id] ?? [];
  const number = Number(entry.word);
  const quantity = noun => number + ' ' + noun + (number === 1 ? '' : 's');
  return [numberExamples[number], 'We need ' + quantity('ticket') + '.',
    'Could I have ' + quantity('cup') + '?', 'I brought ' + quantity('apple') + '.',
    'There ' + (number === 1 ? 'is ' : 'are ') + quantity('seat') + ' left.'];
}

export const additionalSigns = [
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
];

export const catalog = [...signs, ...numberSigns, ...additionalSigns];

const topicLabels = { People: 'Family & Friends', Food: 'Food & Drink', Needs: 'Asking for Help', Numbers: 'Numbers 0–9' };
export const topicLabel = topic => topicLabels[topic] ?? topic;
export const examplePreviewLimit = 5;

export function sentenceCompletion(text) {
  const ending = text.match(/([A-Za-z]{2,})([^A-Za-z]*)$/);
  return ending ? {
    text: ending[1].toLowerCase(),
    prompt: text.slice(0, ending.index) + '____' + ending[2],
  } : null;
}
