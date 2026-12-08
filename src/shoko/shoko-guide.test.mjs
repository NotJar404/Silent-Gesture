import assert from 'node:assert/strict';
import test from 'node:test';
import { replyToShoko } from './shoko-guide.mjs';
import { isSiteDestination } from './shoko-site-guide.mjs';
import { catalog, entriesForBrowseTopic, browseTopics, examplesFor } from '../library/sign-examples.mjs';
import { dailyScenes } from '../library/conversation-scenes.mjs';

test('the guide recognizes learning intent across English, Filipino and Taglish', () => {
  for (const input of ['I love studying', 'I enjoy discovering new knowledge', 'Mahilig akong mag-aral',
    'I’m interested in gaining knowledge', 'I love studing', 'I’m keen on acquiring new knowledge']) {
    assert.match(replyToShoko(input)[0], /enjoy learning new things/, input);
  }
  for (const input of ['I wanna learn coding', 'Gusto kong matuto ng programming', 'Gusto ko matuto mag-code']) {
    assert.match(replyToShoko(input)[0], /Which programming language/, input);
  }
  for (const input of ['Interested ako mag-aral ng coding', 'Trip ko matuto mag-code']) {
    assert.match(replyToShoko(input)[0], /enjoy learning about programming/, input);
  }
  const intents = [
    ['Can you help me study?', /Which part would you like help with/],
    ['Teach me programming pls.', /practice asking for help with programming/],
    ['I’m having trouble with physics', /need help with in physics/],
    ['I don’t understand coding', /practice asking for help with programming/],
    ['Ayaw kong mag-aral', /talk about something else/],
    ['I don’t want to study', /talk about something else/],
    ['I used to like studying', /used to interest you/],
    ['I wish I liked studying', /find something you enjoy learning/],
    ['Do you like studying?', /I enjoy learning new signs/],
    ['Not sure if I should learn coding', /still deciding/],
    ['I’d like to learn math and physics', /math and physics/],
    ['I’m into learning about astronomy', /astronomy/],
  ];
  for (const [input, expected] of intents) assert.match(replyToShoko(input)[0], expected, input);
  assert.equal(replyToShoko('Paano ko i-sign ang pusa?')[2], '/word?id=cat');
  assert.equal(replyToShoko('Saan ako puwedeng mag-practice?')[2], '/practice');
  assert.match(replyToShoko('Pagod ako')[0], /take a short break/);
  assert.doesNotMatch(replyToShoko('I love stealing')[0], /enjoy learning/);
});

test('the guide resolves a short learning follow-up from chat history and drops it when the topic changes', () => {
  const history = [];
  const ask = question => {
    const [answer, label, section] = replyToShoko(question, { history });
    history.push({ question, answer, label, section });
    return answer;
  };
  assert.match(ask('I want to learn coding'), /Which programming language/);
  assert.match(ask('Maybe Python or JavaScript?'), /Which one would you like to start with/);
  assert.match(ask('Python'), /Python is the language/);
  assert.match(ask('Actually, I meant Java'), /You meant Java/);
  assert.equal(replyToShoko('How about JavaScript?', { history })[0].startsWith('JavaScript is the language'), true);
  assert.match(ask('Nasaan ang Sign Library?'), /Search the Sign Library/);
  assert.doesNotMatch(ask('Rust'), /is the language you have in mind/);
  assert.match(ask('I like mathematics'), /like most about math/);
  assert.match(ask('Ibig kong sabihin, physics'), /You meant physics/);
});

test('Ask Shoko distinguishes a request for the sign Why from a question about the last reply', () => {
  const question = 'Do you still hold a grudge against Shoya?';
  const [answer] = replyToShoko(question);
  const history = [{ question, answer }];
  for (const wording of ['Why?', 'How come?', 'Why is that?', 'Why though?', 'Bakit?']) {
    const [reason, , path] = replyToShoko(wording, { history });
    assert.match(reason, /trying to make amends.*my choice/i);
    assert.equal(path, undefined);
  }
  for (const wording of ['How to sign why', 'How do I sign Why?', 'Show me the sign for Why', 'Paano mag-sign ng why?']) {
    assert.equal(replyToShoko(wording, { history })[2], '/word?id=why', wording);
  }
  assert.match(replyToShoko('Why did you forgive Shoya?')[0], /trying to make amends/);
  assert.match(replyToShoko('Why did you forgive him?', { history })[0], /trying to make amends/);
  assert.match(replyToShoko('Why?')[0], /What would you like me to explain/);
  const ungrounded = [{ question: 'Unknown question', answer: 'Information unavailable', outside: true }];
  assert.deepEqual(replyToShoko('Why?', { history: ungrounded }), ['Which part of my last reply would you like me to explain?']);
});

test('Ask Shoko explains the site’s purpose, guidance, and navigation and answers story questions', () => {
  const cases = [
    ['Where is Sign Messenger?', /Open Practice.*simulated chat/, '/sign-messenger'],
    ['How do I use Sign Messenger?', /suggested phrase|choose a sign/, '/sign-messenger'],
    ['What is the purpose and objective of our website?', /individual signs.*everyday conversations.*Filipino Sign Language/, '/#approach'],
    ['What is Silent Gesture all about?', /everyday conversations/, '/#approach'],
    ['What are the rules?', /keep your hands and face visible.*reviewed recordings/, '/#approach'],
    ['Why do clips in Sign Messenger say pending?', /awaiting FSL review/, '/sign-messenger'],
    ['Where are my chats stored?', /saved in this browser.*separate histories/, '/sign-messenger'],
    ['How do I clear my conversation?', /three-dot menu.*gear menu/, '/sign-messenger'],
  ];
  for (const [question, expected, destination] of cases) {
    const [answer, label, path] = replyToShoko(question);
    assert.match(answer, expected, question);
    assert.ok(label);
    assert.equal(path, destination, question);
  }
  const [answer] = replyToShoko('What is your story?');
  assert.match(answer, /A Silent Voice.*Deaf student.*tries to make amends/);
  assert.match(replyToShoko('Tell me about your story')[0], /rebuild trust/);
  assert.match(replyToShoko('What happens at the end of the film?')[0], /school festival/);
  const question = 'Where is Sign Messenger?';
  const [messenger, label, section] = replyToShoko(question);
  const [why, , path] = replyToShoko('Why?', { history: [{ question, answer: messenger, label, section }] });
  assert.match(why, /respond, ask a follow-up/);
  assert.equal(path, '/sign-messenger');
});

test('Ask Shoko resolves website objectives and related questions from the last reply', () => {
  const history = [];
  const ask = question => {
    const [answer, label, section] = replyToShoko(question, { history });
    history.push({ question, answer, label, section });
    return [answer, section];
  };
  assert.match(ask('What is the website purpose?')[0], /everyday conversations/);
  for (const question of ['How about its main objectives?', 'And the learning goals?', 'Could you tell me its primary aims?']) {
    const [answer, path] = ask(question);
    assert.match(answer, /recognize everyday.*understand when.*practice short conversations/, question);
    assert.equal(path, '/#curriculum');
  }
  assert.match(ask('Who is it for?')[0], /designed for beginners/);
  assert.match(ask('Which language does it teach?')[0], /focuses on Filipino Sign Language/);
  assert.match(ask('And its guidelines?')[0], /ask how they prefer to communicate/);
  assert.match(ask('Where should I start?')[0], /First Hello/);
  assert.match(ask('What are the objectives of Silent Gesture?')[0], /main objectives/);
  const combined = ask('What is the website purpose? How about its main objectives?')[0];
  assert.match(combined, /2\. The main objectives/);
  assert.match(ask('Who is it designed for?')[0], /designed for beginners/);
});

test('feature follow-ups use the current subject and preserve sign lookups', () => {
  const history = [];
  const ask = question => {
    const [answer, label, section] = replyToShoko(question, { history });
    history.push({ question, answer, label, section });
    return [answer, section];
  };
  assert.equal(ask('Where is Sign Messenger?')[1], '/sign-messenger');
  assert.match(ask('How does it work?')[0], /suggested phrase/);
  assert.match(ask('Can I use it without recordings?')[0], /still read the meaning/);
  assert.match(ask('And privacy?')[0], /saved in this browser/);
  assert.match(ask('How do I clear it?')[0], /Clear conversation/);
  assert.equal(ask('How do I sign why?')[1], '/word?id=why');
  assert.doesNotMatch(ask('How about its main objectives?')[0], /recognize everyday/);
  assert.equal(ask('First Hello')[1], '/learn#first-hello');
  assert.match(ask('And its quiz?')[0], /recognition quiz/);
  assert.equal(ask('Practice Notebook')[1], '/practice');
  assert.match(ask('What can I try there?')[0], /Flashcards/);
  assert.match(ask('Can I practice without clips?')[0], /text activities work/);
  assert.match(replyToShoko('How about its goals?')[0], /What are you referring to/);
});

test('short, inverted, and conversational practice requests reach the Practice Notebook', () => {
  for (const question of [
    'where i can practice my knowledge?',
    'where i can practice?',
    'practice my skills',
    'ASL practice',
    'Where do I go to practice?',
    'Could you please tell me where I can practise?',
    'I finished reading the lesson and want to know where I can practice my skills.',
    'How can I test what I learned?',
  ]) {
    const [answer, , destination] = replyToShoko(question);
    assert.match(answer, /Practice Notebook/, question);
    assert.equal(destination, '/practice', question);
  }
});

test('recognizable fragments keep their more specific meaning', () => {
  const destinations = [
    ['Where can I practice fingerspelling?', '/practice#round'],
    ['where i can find signs?', '/library'],
    ['food words', '/library?topic=Food'],
    ['feelings', '/library?topic=Feelings'],
    ['feelings examples', '/sentences?topic=Feelings'],
    ['water meaning', '/word?id=water'],
    ['word water', '/word?id=water'],
    ['hello sign', '/word?id=hello'],
    ['start', '/learn'],
    ['i dont know where to start', '/learn'],
    ['saved', '/learn#review'],
  ];
  for (const [question, destination] of destinations) {
    assert.equal(replyToShoko(question)[2], destination, question);
  }
  assert.match(replyToShoko('feelings examples count')[0], /24 example sentences under Feelings/);
  assert.match(replyToShoko('dog examples count')[0], /3 example sentences under Dog/);
  assert.match(replyToShoko('what all examples under the feelings in here?')[0], /one example for each word under Feelings[\s\S]*Confused:/);
  assert.match(replyToShoko('name of your mother')[0], /Yaeko Nishimiya/);
  assert.match(replyToShoko('Shoya sister name')[0], /older sister.*unnamed/);
});

test('brief follow-ups use the previous resource or visible category', () => {
  const fromFeelings = { previousDestination: '/sentences?topic=Feelings' };
  assert.match(replyToShoko('how many?', fromFeelings)[0], /24 example sentences under Feelings/);
  const fromDog = { previousDestination: '/word?id=dog' };
  assert.match(replyToShoko('examples?', fromDog)[0], /examples for Dog/);
  const fromSentence = { previousDestination: '/word?id=dog&example=1&from=sentences' };
  assert.match(replyToShoko('where i can practice that?', fromSentence)[0], /Conversation sentences/);
  const onFood = { location: { pathname: '/library', search: '?topic=Food' } };
  assert.match(replyToShoko('how many?', onFood)[0], /8 entries under Food/);
});

test('catalog counts keep their stated category even when chat opens on Practice or Sentences', () => {
  for (const pathname of ['/', '/practice', '/sentences']) {
    const context = { location: { pathname }, previousDestination: '/practice#round' };
    const [holidays, , destination] = replyToShoko('how many word at the category of holidays', context);
    assert.match(holidays, /10 entries under Holidays.*Christmas, New Year/);
    assert.equal(destination, '/library?topic=Holidays');
    const [available, , categories] = replyToShoko('how many word at the category of available', context);
    assert.match(available, /Sign Library entries across \d+ categories[\s\S]*Holidays: 10/);
    assert.equal(categories, '/library');
    assert.equal(replyToShoko('how many words can i practice in Holidays?', context)[2], '/practice#round');
  }
  assert.equal(replyToShoko('what categories are available?', { location: { pathname: '/sentences' } })[2], '/sentences');
});

test('unrelated requests and missing topics do not turn into activity recommendations', () => {
  for (const question of ['Where can I practice piano?', 'Where can I practice law here?', 'What is the capital of France?']) {
    const [answer, , destination] = replyToShoko(question);
    assert.match(answer, /don’t have that information/, question);
    assert.equal(destination, undefined, question);
  }
  assert.match(replyToShoko('How many examples are under Sports?')[0], /don’t have a count/);
});

test('apology questions use the illustrated ASL activity and answer how or when', () => {
  const destination = '/learn?scene=apologize#situations';
  for (const question of [
    'How can i sign to say sorry',
    'What sign language to use when i feel bad for what i did',
    'How do I apologize in ASL?',
    'What’s the sign to say I’m sorry?',
    'I want to sign sorry to my friend.',
  ]) {
    const [answer, , path] = replyToShoko(question, { location: { pathname: '/practice' } });
    assert.match(answer, /in ASL, sign Sorry.*fist to the chest.*small circle/, question);
    assert.equal(path, destination, question);
    assert.ok(isSiteDestination(path));
  }
  const [answer, , path] = replyToShoko('When is the right time to sign to say sorry');
  assert.match(answer, /when you want to apologize.*pencil cup/);
  assert.equal(path, destination);
  assert.match(replyToShoko('When should I use it?', { previousDestination: destination })[0], /when you want to apologize/);
  assert.match(replyToShoko('examples?', { previousDestination: destination })[0], /I’m sorry I arrived late/);
  assert.match(replyToShoko('How do I sign sorry in FSL?')[0], /doesn’t have a FSL demonstration.*scene for this sign uses ASL/);
  assert.equal(replyToShoko('Did Shoya say sorry?')[2], undefined);
});

test('sign questions work for the full catalog and for other everyday situations', () => {
  for (const entry of catalog) {
    const [answer, , path] = replyToShoko(`How do I sign ${entry.word}?`);
    assert.ok(isSiteDestination(path), entry.word);
    if (path.startsWith('/learn?scene=')) {
      const scene = dailyScenes.find(scene => path === `/learn?scene=${scene.id}#situations`);
      assert.ok(scene?.turns[0].gloss.toLowerCase().startsWith(entry.word.toLowerCase()), entry.word);
    } else if (entry.topic === 'Numbers') {
      assert.equal(path, '/learn#numbers');
    } else {
      const url = new URL(path, 'https://silent-gesture.invalid');
      assert.equal(url.pathname, '/word', entry.word);
      assert.equal(url.searchParams.get('id'), entry.id, entry.word);
    }
  }
  const destinations = [
    ['How do I show gratitude in sign language?', '/word?id=thanks'],
    ['How can I sign to introduce myself?', '/word?id=name'],
    ['What sign should I use to ask someone to repeat?', '/learn?scene=ask-to-repeat#situations'],
    ['What sign do I use if someone is signing too fast?', '/learn?scene=ask-to-slow-down#situations'],
    ['Where can I find Deaf educators?', '/learn#resources'],
    ['Show me Daily situations', '/learn#situations'],
    ['Which sign language do you teach here?', '/#approach'],
  ];
  for (const [question, destination] of destinations) {
    assert.equal(replyToShoko(question)[2], destination, question);
  }
  assert.match(replyToShoko('What sign should I use when I feel bad?')[0], /feeling sad, or saying Sorry/);
  assert.match(replyToShoko('What sign language do you use when you travel to outer space?')[0], /don’t have that word or sign/);
});

test('conversational wording opens the closest available resource', () => {
  const requests = [
    ['Where do I go if I want to learn how to apologize?', /sign Sorry/, '/learn?scene=apologize#situations'],
    ['How can I tell someone I need water with my hands?', /I need some water/, '/word?id=water&example=2&from=sentences'],
    ['How do I ask where the bathroom is in sign language?', /Where is the bathroom/, '/word?id=bathroom&example=1&from=sentences'],
    ['What are the different activities I can do in practice?', /Flashcards.*Match the meaning.*Complete the sentence/, '/practice#round'],
    ['I want to see how people sign in everyday situations', /illustrated ASL frames/, '/learn#situations'],
    ['Where do I go to see the stuff I bookmarked?', /Saved words/, '/learn#review'],
    ['How do I figure out if someone is asking me a question while signing?', /raised brows/, '/sentences'],
    ['How do I ask someone to sign that again?', /asks him to repeat it/, '/learn?scene=ask-to-repeat#situations'],
    ['What are some signs I can use when I don’t understand?', /Don’t understand/, '/word?id=dont-understand'],
  ];
  for (const [question, expectedAnswer, expectedPath] of requests) {
    const [answer, , path] = replyToShoko(question);
    assert.match(answer, expectedAnswer, question);
    assert.equal(path, expectedPath, question);
    assert.ok(isSiteDestination(path));
  }
  assert.match(replyToShoko('How do I say not enough water in ASL?')[0], /don’t have that word or sign/);
});

test('counts reuse browse groups and match the Sentences page’s unique examples', () => {
  const group = browseTopics.find(group => group.id === 'daily-life');
  const [count, , path] = replyToShoko('How many words are in the Daily Life group?');
  assert.match(count, new RegExp(`${entriesForBrowseTopic(group).length} entries under Daily life`));
  assert.equal(path, '/library?topic=daily-life');
  assert.equal(replyToShoko('What words are under Time and Routines in the library?')[2], '/library?topic=time-routines');
  assert.equal(replyToShoko('What examples are under Time & Routines?')[2], '/sentences?topic=time-routines');
  const total = new Set(catalog.flatMap(examplesFor)).size;
  assert.match(replyToShoko('How many example sentences are on the Sentences page?')[0], new RegExp(`There are ${total} example sentences`));
  assert.match(replyToShoko('How many examples are in the Sign Library?')[0], new RegExp(`There are ${catalog.flatMap(examplesFor).length} example sentences`));
});

test('Shoko understands both answers to the Sad or Sorry question, including from saved chats', () => {
  const question = 'What sign should I use when I feel bad from what I did from my friend?';
  const clarification = {
    question,
    answer: 'Do you mean feeling sad, or saying Sorry for something you did? I can show you either one.',
    section: '/library?topic=Feelings',
    outside: false,
  };
  const history = [clarification,
    { question: 'saying sorry rather', answer: 'Information unavailable', outside: true }];

  assert.equal(replyToShoko(question)[2], '/learn?scene=apologize#situations');
  for (const followUp of ['saying sorry rather', 'I meant about saying sorry', 'Sorry', 'the second one']) {
    const [answer, , section] = replyToShoko(followUp, { history });
    assert.match(answer, /To apologize in ASL, sign Sorry/, followUp);
    assert.equal(section, '/learn?scene=apologize#situations', followUp);
  }
  assert.equal(replyToShoko('the first one', { history })[2], '/word?id=sad');
  assert.equal(replyToShoko('feeling sad', { history })[2], '/word?id=sad');
  assert.match(replyToShoko('yes', { history })[0], /Do you mean feeling sad/);
  assert.equal(replyToShoko('I meant about saying sorry')[2], undefined);

  const fslQuestion = 'What sign should I use when I feel bad in FSL?';
  const [answer, , section] = replyToShoko(fslQuestion);
  const next = replyToShoko('saying sorry', { history: [{ question: fslQuestion, answer, section }] });
  assert.match(next[0], /doesn’t have a FSL demonstration/);
  assert.match(replyToShoko('I meant about saying sorry in FSL', { history })[0], /doesn’t have a FSL demonstration/);
});

test('a conversation carries the sign or character forward and accepts a new topic', () => {
  const history = [];
  function ask(question) {
    const reply = replyToShoko(question, { history });
    const [answer, , section] = reply;
    history.push({ question, answer, section, outside: answer.startsWith('I don’t have that information') });
    return reply;
  }

  assert.match(ask('What sign should I use when I feel bad?')[0], /Do you mean feeling sad/);
  assert.equal(ask('I meant about saying sorry')[2], '/learn?scene=apologize#situations');
  assert.match(ask('When is a good time to use it?')[0], /when you want to apologize/);
  assert.match(ask('Can you show me how to do it?')[0], /fist to the chest/);
  assert.match(ask('Can you give me an example?')[0], /I’m sorry I arrived late/);
  assert.match(ask('Another example, please.')[0], /I’m sorry I forgot/);
  assert.match(ask('How many examples does it have?')[0], /3 example sentences for Sorry/);
  assert.equal(ask('Where can I practice it?')[2], '/learn?scene=apologize#situations');
  assert.equal(ask('How many words are under Holidays?')[2], '/library?topic=Holidays');
  assert.match(ask('How many in that category?')[0], /10 entries under Holidays/);
  assert.equal(ask('I meant about saying sorry')[2], undefined);
  assert.match(ask('Who is your little sister?')[0], /Yuzuru/);
  assert.match(ask('How old is she?')[0], /middle school/);
  assert.match(ask('Does she like photography?')[0], /likes photography/);
});
