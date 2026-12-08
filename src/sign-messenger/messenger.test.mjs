import assert from 'node:assert/strict';
import test from 'node:test';
import { messengerReply, openingTurn, replySuggestions, shokoReplyParts, shokoStartsTopic, userTurnMedia } from './index.mjs';
import { browseTopics, catalog, examplesFor, topicLabel } from '../library/sign-examples.mjs';
import { conversationDrafts, draftForLine } from './clips.mjs';
import { access, readFile, readdir } from 'node:fs/promises';
import { conversationLines, matchConversationReply, recordingScripts } from './recordings.mjs';
import { normalizeQuestion } from '../shoko/shoko-site-guide.mjs';
import { messengerTopicLabel, messengerTopics } from './exchanges.mjs';

test('messenger drafts match the intended signer and complete line', async () => {
  const question = 'May I ask you something?';
  const reply = messengerReply(question, openingTurn);
  for (const [signer, line] of [['Shoya', question], ['Shoko', 'Take your time.']]) {
    const draft = draftForLine(signer, line);
    assert.ok(draft);
    await access(new URL('../../public/assets/' + draft.file, import.meta.url));
  }
  assert.match(reply.answer, /Take your time\./);
  assert.equal(draftForLine('Shoya', 'Take your time.'), undefined);
  assert.equal(draftForLine('Shoko', 'Take your time with the book.'), undefined);
  const slower = messengerReply('Could you sign more slowly?', openingTurn);
  assert.match(slower.answer, /one sign at a time/);
  assert.equal(slower.topic, openingTurn.topic);
  const directory = new URL('../../public/assets/messenger-drafts/', import.meta.url);
  const files = (await readdir(directory)).filter(file => file.endsWith('.webp'));
  assert.deepEqual(files.sort(), conversationDrafts.map(({ file }) => file.split('/').at(-1)).sort());
  for (const draft of conversationDrafts) {
    assert.equal(draftForLine(draft.signer, draft.label), draft);
    const parts = draft.signer === 'Shoya' ? userTurnMedia({ question: draft.label }).parts
      : matchConversationReply(draft.label, (_, line) => draftForLine('Shoko', line));
    assert.ok(parts?.some(part => part.clip === draft), draft.label);
    const contents = await readFile(new URL('../../public/assets/' + draft.file, import.meta.url));
    assert.equal(contents.subarray(0, 4).toString(), 'RIFF');
    assert.equal(contents.subarray(8, 12).toString(), 'WEBP');
    assert.ok(contents.includes(Buffer.from('ANIM')));
    const frames = contents.toString('latin1').match(/ANMF/g) ?? [];
    assert.ok(frames.length >= 3, draft.file);
  }
});

test('Shoya’s reusable illustrations match typed variations across topics', () => {
  for (const topic of ['People', 'School', 'Food', 'Animals', 'Holidays', 'Everyday', 'Time']) {
    const previous = { topic, prompt: 'What would you like to do?' };
    for (const [text, id] of [
      ['And you?', 'about-you'], ['Could you tell me a bit more about that?', 'tell-more'],
      ['Not sure yet', 'unsure'], ['I mean something different', 'correct'], ['How come?', 'why'],
      ['What do you enjoy about that?', 'like-about'], ['Works for me!', 'agree'],
    ]) {
      const turn = messengerReply(text, previous);
      assert.equal(turn.topic, topic, text);
      assert.equal(turn.question, text);
      assert.equal(userTurnMedia(turn).parts[0].clip.file, 'messenger-drafts/reply-' + id + '.webp');
    }
  }
  const school = messengerReply('Let’s talk about school.', openingTurn);
  const lunch = messengerReply('launch time', school);
  assert.match(lunch.answer, /lunch at school/i);
  assert.equal(userTurnMedia(lunch).parts[0].clip.file, 'messenger-drafts/reply-lunchtime.webp');
  assert.equal(userTurnMedia(lunch).parts[0].clip.withheld, false);
  assert.equal(userTurnMedia({ question: 'launch time' }, school).parts[0].clip.withheld, false);
  assert.equal(userTurnMedia(messengerReply('launch time', openingTurn)).parts, undefined);
  const learning = messengerReply('i like about learning', school);
  assert.match(learning.answer, /what do you enjoy learning about/i);
  assert.equal(userTurnMedia(learning).parts[0].clip.file, 'messenger-drafts/reply-like-learning.webp');
  assert.equal(userTurnMedia(learning).parts[0].clip.withheld, false);
  assert.equal(draftForLine('Shoko', 'Take your time.').withheld, true);
  assert.equal(userTurnMedia({ question: 'My sister' }).entry.id, 'sister');
  assert.equal(userTurnMedia({ question: 'This is my sister.' }).parts[0].pending, true);
  assert.equal(userTurnMedia({ question: 'How about you, and can we switch topics?' }).parts, undefined);
});

test('short requests reuse the green-background draft and keep their contextual reply', () => {
  const brother = messengerReply('Brother');
  for (const phrase of ['example', 'another example', 'next sentence', 'could I see one more example?']) {
    const turn = messengerReply(phrase, brother);
    assert.equal(turn.entryId, 'brother', phrase);
    assert.equal(turn.example, 1, phrase);
    assert.equal(userTurnMedia(turn).parts[0].clip.file, 'messenger-drafts/ask-example.webp', phrase);
  }
  const school = messengerReply('Let’s talk about school.', openingTurn);
  const example = messengerReply('example', school);
  assert.equal(example.topic, 'School');
  assert.equal(catalog.find(entry => entry.id === example.entryId).topic, 'School');
  const photo = messengerReply('who is beside you?', openingTurn);
  assert.match(photo.answer, /Yuzuru/);
  assert.equal(userTurnMedia(photo).parts[0].clip.file, 'messenger-drafts/photo-next-to-you.webp');
  const clarify = messengerReply('who is beside you?', school);
  assert.match(clarify.answer, /family photo/);
  assert.equal(clarify.topic, 'School');
  assert.match(messengerReply('In your family photo', clarify).answer, /Yuzuru/);
});

test('requests to change the subject show both draft clips without sending the old photo again', () => {
  const topicClip = draftForLine('Shoya', 'Can we talk about something else?');
  assert.equal(topicClip.withheld, false);
  const photoReply = messengerReply('Show the family photo', openingTurn);
  assert.equal(photoReply.showPhoto, true);

  for (const previous of [openingTurn, photoReply, { ...photoReply, pendingTopic: 'Food' }]) {
    for (const question of ['can we change topic?', 'Could we change the subject, please?',
      'Let’s switch topics', 'Can we pick another topic?', 'I’d rather switch to a different topic.',
      'Can we talk about something else?']) {
      const choose = messengerReply(question, previous);
      assert.equal(choose.chooseTopic, true, question);
      assert.equal(choose.showPhoto, undefined, question);
      assert.equal(choose.pendingTopic, undefined, question);
      assert.equal(userTurnMedia(choose, previous).parts[0].clip, topicClip);
      assert.equal(shokoReplyParts(choose.answer)[0].clip.file, 'messenger-drafts/shoko-next-topic.webp');
      const animals = messengerReply('Animals', choose);
      assert.equal(animals.topic, 'Animals');
      assert.equal(animals.showPhoto, undefined);
    }
  }
  assert.equal(userTurnMedia({ question: 'What topics are available?' }).parts, undefined);
  assert.equal(userTurnMedia({ question: 'Can we switch to school?' }).parts, undefined);
});

test('What after a clarification keeps the example and offers two concrete next steps', () => {
  const brother = messengerReply('Brother', openingTurn, 'brother');
  const unclear = messengerReply('What connection do you mean?', brother);
  const what = messengerReply('What', unclear, 'what');
  assert.equal(what.entryId, 'brother');
  assert.equal(what.sentId, 'what');
  assert.match(what.answer, /last example/);
  assert.match(messengerReply(what.choices[0], what).answer, /My brother goes to this school/);
  assert.deepEqual(messengerReply(what.choices[1], what).replySign, ['what']);
});

test('messenger recording list has distinct conversational turns and plays only matching clauses', () => {
  for (const scripts of Object.values(recordingScripts)) assert.ok(Object.keys(scripts).length > 50);
  const lines = [...Object.values(conversationLines), ...Object.values(recordingScripts.Shoya), ...Object.values(recordingScripts.Shoko)];
  assert.equal(new Set(lines.map(normalizeQuestion)).size, lines.length);
  const libraryLines = new Set(catalog.flatMap(entry => [entry.word, ...examplesFor(entry), ...(entry.examples ?? [])])
    .map(normalizeQuestion));
  assert.deepEqual(lines.filter(line => libraryLines.has(normalizeQuestion(line))), []);
  const food = messengerReply('Would you like some water?', { topic: 'Food' });
  const parts = matchConversationReply(food.answer, (_, line) => draftForLine('Shoko', line));
  assert.equal(parts[0].text, 'Yes, I would.');
  assert.equal(parts[0].clip, undefined);
  assert.equal(parts[1].text, 'What did you bring for lunch?');
  assert.equal(parts[1].clip, draftForLine('Shoko', parts[1].text));
  assert.equal(matchConversationReply('I need water for the baby.', (_, line) => draftForLine('Shoko', line))[0].clip, undefined);
});

test('recording scripts resolve for the intended signer with a reviewed clip for the full meaning', () => {
  const lookup = clip => clip?.reviewed && clip.video;
  for (const [signer, scripts] of Object.entries(recordingScripts)) {
    const other = signer === 'Shoya' ? 'Shoko' : 'Shoya';
    for (const [id, line] of Object.entries(scripts)) {
      const video = '/media/' + id + '.webm';
      const recordings = { [id]: { reviewed: true, language: 'FSL', video } };
      assert.deepEqual(matchConversationReply(line, lookup, recordings, signer), [{ text: line, clip: video }]);
      assert.equal(matchConversationReply(line, lookup, recordings, other)[0].clip, undefined);
      assert.equal(matchConversationReply(line, lookup, {}, signer)[0].clip, undefined);
    }
  }
  const reply = messengerReply('i like about learning', messengerReply('Let’s talk about school.', openingTurn));
  const video = '/media/shoko-learning-interest.webm';
  const parts = matchConversationReply(reply.answer, lookup,
    { 'shoko-learning-interest': { reviewed: true, language: 'FSL', video } }, 'Shoko');
  assert.deepEqual(parts, [{ text: 'I like learning at my own pace, too.', clip: undefined },
    { text: recordingScripts.Shoko['shoko-learning-interest'], clip: video }]);
});

const reviewedScriptFixtures = Object.fromEntries(Object.keys({ ...recordingScripts.Shoya, ...recordingScripts.Shoko })
  .map(id => [id, { reviewed: true, language: 'FSL', video: '/media/' + id + '.webm' }]));

test('all Shoko recording scripts occur in real conversations and select their reviewed recording', () => {
  const scenarios = [
    ['Hello'], ['May I ask a question?'], ['I meant something else.'], ['I’m not sure yet.'],
    ['Show me the photo', 'What do you mean?'], ['Can we talk about something else?'],
    ['I didn’t understand that.', 'One sign at a time'], ['That’s okay', 'Thanks'],
    ['Who’s on the right?', 'Yes'], ['When was the photo taken?'], ['Whose photo is this?'], ['Who took the photo?'],
    ['Can we talk about school?', 'i like about learning'],
    ['Can we talk about school?', 'Can you help me with my homework?', 'Writing', 'A note about my family', 'My friend'],
    ['Can we talk about school?', 'I enjoy reading at school', 'On my own'],
    ['Daily life', 'Food & Drink', 'What do you usually have for lunch?', 'Yes, please', 'Milk', 'Rice'],
    ['Can we talk about school?', 'Lunch break', 'Rice', 'Milk', 'Alone', 'After class'],
    ['What are you doing tomorrow?', 'Work', 'In the morning'], ['What are your plans for today?'],
    ['Can we talk about Everyday?', 'Go home'], ['Can we talk about Everyday?', 'Please wait', 'I will be back later'],
    ['What pet would you get?', 'Would you rather get a dog?', 'What do you like about it?'],
    ['I saw two ducks at the park', 'They were swimming'], ['Can we talk about pets?', 'No', 'What do you like about it?'],
    ['Can we talk about holidays?', 'Visit family', 'Yes I would', 'I’d give it to my sister', 'After the celebration', 'Thank you'],
    ['Can we talk about holidays?', 'Have a party', 'My friends'], ['Can we talk about holidays?', 'When is your birthday?'],
    ['Daily life', 'Baby & Care', 'The baby naps after lunch', 'After lunch'],
    ['Daily life', 'Baby & Care', 'My sister can hold the baby'],
    ['Can we talk about baby care?', 'The baby is crying', 'Needs milk', 'Yes, please'],
    ['Can we talk about feelings?', 'I feel worried'], ['Can we talk about feelings?', 'I feel tired', 'Take a break'],
    ['Can we talk about feelings?', 'I feel scared'], ['Can we talk about numbers?', 'Cups', '3', '4'],
  ];
  const found = new Set();
  for (const scenario of scenarios) {
    let turn = openingTurn;
    for (const question of scenario) {
      turn = messengerReply(question, turn);
      for (const { text, clip } of shokoReplyParts(turn.answer, reviewedScriptFixtures)) {
        if (typeof clip !== 'string') continue;
        const id = clip.slice('/media/'.length, -'.webm'.length);
        assert.equal(normalizeQuestion(text), normalizeQuestion(recordingScripts.Shoko[id]));
        found.add(id);
      }
    }
  }
  assert.deepEqual(Object.keys(recordingScripts.Shoko).filter(id => !found.has(id)), []);
});

test('all Shoya scripts select the intended recording and only equivalent variations reuse it', () => {
  for (const [id, line] of Object.entries(recordingScripts.Shoya)) {
    for (const question of [line, normalizeQuestion(line).toUpperCase()]) {
      const turn = messengerReply(question, openingTurn);
      assert.equal(userTurnMedia(turn, openingTurn, reviewedScriptFixtures).parts?.[0].clip, reviewedScriptFixtures[id].video, line);
    }
  }
  for (const [question, id] of [
    ['Could you tell me what part you mean?', 'which-part'], ['I couldn’t catch the final part', 'missed-end'],
    ['Could I get a hint, please?', 'ask-hint'], ['What happened next?', 'what-next'], ['Why did you pick that one?', 'why-choose'],
    ['I’ll take the first option.', 'first-option'], ['What day works best for you?', 'best-day'],
    ['Could we move it to a different day?', 'another-day'], ['Can we continue talking about the same topic?', 'keep-topic'],
    ['Could I give it a try first?', 'try-first'], ['Thank you for practising with me!', 'thanks-practice'],
  ]) {
    assert.equal(userTurnMedia({ question }, openingTurn, reviewedScriptFixtures).parts?.[0].clip,
      reviewedScriptFixtures['shoya-' + id].video, question);
  }
  for (const question of ['I missed the first part.', 'I’d choose the second option.', 'What time works best for you?', 'What happened next at school?']) {
    assert.equal(userTurnMedia({ question }, openingTurn, reviewedScriptFixtures).parts?.some(part => part.clip), undefined, question);
  }
  const previous = messengerReply('Daily life', openingTurn);
  assert.equal(messengerReply('I’d go with the first one.', previous).answer, 'What do you like doing at school?');
});

test('the new routine and holiday lines carry a conversation past the first answer', () => {
  let routine = messengerReply('Can we meet tomorrow?', { topic: 'Time' });
  for (const reply of ['Tomorrow morning works', 'At school', 'Tell me if you’re late.']) {
    routine = messengerReply(reply, routine);
    assert.equal(routine.topic, 'Time');
  }
  assert.match(routine.answer, /let each other know if we’re running late/);
  assert.equal(routine.details.meetingPlace, 'At school');
  let holiday = messengerReply('How do you celebrate Christmas?', { topic: 'Holidays' });
  for (const reply of ['I’d rather visit family', 'Yes I would', 'I’d give it to my sister.', 'After the celebration']) {
    holiday = messengerReply(reply, holiday);
    assert.equal(holiday.topic, 'Holidays');
  }
  assert.match(holiday.answer, /What would you like to say when you give it/);
});

test('complete recordings can be reused across turns and kept separate from unmatched text', () => {
  const approved = { reviewed: true, language: 'FSL', video: '/media/chat-ask-again.mp4' };
  const recordings = { 'ask-again': approved };
  const lookup = clip => clip?.reviewed && clip.video;
  for (const line of ['Could you sign that again?', 'could you sign that again']) {
    assert.deepEqual(matchConversationReply(line, lookup, recordings), [{ text: line, clip: approved.video }]);
  }
  assert.deepEqual(matchConversationReply('Could you sign that again? I missed the last part.', lookup, recordings), [
    { text: 'Could you sign that again?', clip: approved.video },
    { text: 'I missed the last part.', clip: undefined },
  ]);
  assert.equal(matchConversationReply('Could you sign the whole conversation again?', lookup, recordings)[0].clip, undefined);
  const repeat = messengerReply('Could you sign more slowly?', openingTurn);
  const parts = matchConversationReply(repeat.answer, (_, line) => draftForLine('Shoko', line));
  assert.equal(parts[0].clip?.file, 'messenger-drafts/repair-repeat.webp');
  assert.equal(parts[1].text, 'Would you like to see one sign at a time?');
  const switchRequest = messengerReply('Can we talk about something else?', openingTurn);
  assert.equal(switchRequest.topic, 'People');
  assert.equal(switchRequest.chooseTopic, true);
  assert.equal(messengerReply('School', switchRequest).topic, 'School');
});

test('a rabbit sighting keeps short and rephrased follow-ups on the rabbit', () => {
  const pet = messengerReply('What pet would you get?', openingTurn);
  const rabbit = messengerReply('Rabbit', pet, 'rabbit');
  for (const question of ['they were hopping around', 'It was hopping', 'I watched them jumping']) {
    const action = messengerReply(question, rabbit);
    assert.match(action.answer, /Where did you see the rabbit/, question);
    assert.match(messengerReply('Where?', action, 'where').answer, /where you saw it/);
    const place = messengerReply('At the park', action);
    assert.match(place.answer, /just one/);
    assert.match(messengerReply('Just one', place).answer, /watch it/);
    assert.equal(place.topic, 'People');
  }
});

test('No answers Shoko’s question and still sends the No clip; Why asks about her reply', () => {
  const mother = messengerReply('Mother');
  const example = messengerReply('Another example', mother);
  assert.equal(examplesFor(catalog.find(entry => entry.id === 'mother'))[example.example], 'Is that your mother?');

  const no = messengerReply('No', example, 'no');
  assert.equal(no.sentId, 'no');
  assert.equal(no.entryId, 'mother');
  assert.equal(no.prompt, 'Who is that?');
  assert.equal(examplesFor(catalog.find(entry => entry.id === no.replySign[0]))[no.replySign[1]], no.prompt);
  const why = messengerReply('Why?', no, 'why');
  assert.equal(why.sentId, 'why');
  assert.equal(why.entryId, 'mother');
  assert.match(why.answer, /curious who you meant/);
  const sister = messengerReply('She’s my sister', no);
  assert.equal(sister.entryId, 'sister');
  assert.match(sister.answer, /your sister/);
});

test('Why explains the current question and leaves room to continue the same conversation', () => {
  const example = { topic: 'Animals', entryId: 'cat', example: 1, showSign: true };
  const confirmed = messengerReply('Yes', example, 'yes');
  assert.equal(confirmed.prompt, 'What do you like about your cat?');
  assert.equal(confirmed.discussedAnimal, 'cat');
  const saved = { ...confirmed, answer: 'Oh, you do! What do you like about them?',
    prompt: 'What do you like about them?', discussedAnimal: undefined, choices: undefined };
  for (const previous of [confirmed, saved]) {
    for (const question of ['Why?', 'Why do you ask?', 'How come?']) {
      const explanation = messengerReply(question, previous, question === 'Why?' ? 'why' : undefined);
      assert.match(explanation.answer, /what you like about your cat/i);
      assert.equal(explanation.prompt, confirmed.prompt);
      assert.equal(explanation.discussedAnimal, 'cat');
      assert.deepEqual(explanation.choices, ['They’re playful', 'They’re calm']);
      assert.doesNotMatch(explanation.answer, /take the next turn|another example/i);
      const continuation = messengerReply('Their cuteness', explanation);
      assert.match(continuation.answer, /cat that’s cute/);
      assert.equal(continuation.details['animalPreference-cat'], 'Their cuteness');
    }
  }
  assert.equal(messengerReply('Another example', confirmed).showSign, true);
  for (const [topic, explanation, continuation] of [['School', /interests you at school/, 'Reading'],
    ['Food', /like to drink/, 'Yes'], ['Feelings', /how you’re doing/, 'Pretty good']]) {
    const started = messengerReply('Let’s talk about ' + topic, openingTurn);
    const why = messengerReply('Why?', started);
    assert.match(why.answer, explanation);
    assert.equal(why.prompt, started.prompt);
    assert.notEqual(messengerReply(continuation, why).prompt, started.prompt);
  }
});

test('typed short replies show the matching library sign while keeping the original wording', () => {
  const photoPrompt = messengerReply('Who’s in the photo?', openingTurn);
  for (const [question, id] of [
    ['My sister', 'sister'], ['That’s my sister!', 'sister'], ['my brother', 'brother'],
    ['a dog', 'dog'], ['the book', 'book'], ['some water', 'water'], ['Where?', 'where'],
    ['the bus', undefined],
  ]) {
    const turn = messengerReply(question, photoPrompt);
    assert.equal(turn.question, question);
    assert.equal(userTurnMedia(turn).entry?.id, id, question);
  }
  const sister = messengerReply('my sister', photoPrompt);
  assert.match(sister.answer, /your sister/i);
  assert.equal(userTurnMedia({ ...sister, sentId: undefined }).entry.id, 'sister');
  const sentence = messengerReply('My sister goes to my school.', sister);
  assert.deepEqual(userTurnMedia(sentence).signs.map(sign => sign.id), ['sister', 'school']);
  assert.deepEqual(userTurnMedia({ question: 'Some water and rice' }).signs.map(sign => sign.id), ['water', 'rice']);
  assert.equal(userTurnMedia({ question: 'My sister', sentId: 'sister', fromLibrary: true }).entry.id, 'sister');
});

test('typed messages can display every current library sign and example sentence', () => {
  for (const entry of catalog) {
    const card = userTurnMedia({ question: entry.word });
    assert.ok(card.entry?.id === entry.id || card.parts?.some(part => part.pending || part.clip), entry.word);
    for (const sentence of examplesFor(entry)) {
      const question = normalizeQuestion(sentence).toUpperCase() + '!';
      const { parts } = userTurnMedia({ question });
      assert.equal(parts?.length, 1, sentence);
      assert.equal(parts[0].text, question);
      assert.ok(parts[0].pending || parts[0].clip, sentence);
    }
  }
  const mixed = userTurnMedia({ question: 'Where is the bathroom? The waterfall is near school.' });
  assert.equal(mixed.parts[0].text, 'Where is the bathroom?');
  assert.ok(mixed.parts[0].pending || mixed.parts[0].clip);
  assert.equal(mixed.parts[1].pending, false);
  assert.deepEqual(mixed.signs.map(sign => sign.word), ['Where', 'Bathroom', 'School']);
  assert.deepEqual(userTurnMedia({ question: 'During school break we visited school.' }).signs.map(sign => sign.word),
    ['School break', 'School']);
});

test('the same signed reply can mean different things as the conversation changes', () => {
  const water = messengerReply('Water');
  const yes = messengerReply('Yes, please', water);
  assert.equal(yes.sentId, 'yes');
  assert.match(yes.answer, /Thank you/);
  const no = messengerReply('No thanks', water);
  assert.equal(no.sentId, 'no');
  assert.match(no.answer, /another drink/);
  assert.equal(no.entryId, 'water');
  assert.equal(messengerReply('No').entryId, 'no');
  assert.equal(messengerReply('What about the sign for No?', water).entryId, 'no');
});

test('examples advance and learners can still move across the full Sign Library', () => {
  for (const entry of catalog) {
    assert.equal(messengerReply(entry.word, undefined, entry.id).sentId, entry.id);
  }
  const cat = messengerReply('I have a cat');
  const example = messengerReply('Yes', cat);
  const another = messengerReply('Another example', example);
  assert.equal(example.entryId, 'cat');
  assert.equal(another.example, example.example + 1);
  assert.notEqual(another.answer, example.answer);
  assert.equal(messengerReply('Let’s talk about Christmas', another).entryId, 'christmas');
  assert.match(messengerReply('How many words are under Holidays?', another).answer, /10 entries under Holidays/);
});

test('the notebook remembers a family detail and switches topics only on request', () => {
  const intro = messengerReply('Who’s standing next to you?', openingTurn);
  assert.equal(intro.answer, 'That’s my sister. Her name is Yuzuru. Do you have any siblings?');
  const sibling = messengerReply('Yes, my brother goes to my school.', intro);
  assert.equal(sibling.topic, 'People');
  assert.equal(sibling.answer, 'Do you two usually go to school together?');
  const followUp = messengerReply('No, we take different buses', sibling);
  assert.match(followUp.answer, /your brother goes to your school/);
  const school = messengerReply('Can we talk about school?', followUp);
  assert.equal(school.topic, 'School');
  assert.deepEqual(school.details, sibling.details);
  const food = messengerReply('Let’s switch to food.', school);
  assert.equal(food.topic, 'Food');
  assert.equal(messengerReply('No thanks', food).sentId, 'no');
  const unsupported = messengerReply('Can we talk about cars?', food);
  assert.equal(unsupported.topic, 'Food');
  assert.match(unsupported.answer, /Which would you like/);
  assert.equal(messengerReply('Family & Friends', unsupported).topic, 'People');
});

test('vocabulary examples support rephrased follow-ups without changing topic', () => {
  const friend = messengerReply('Friend', openingTurn);
  for (const question of ['Who is it?', 'So who is your friend?', 'Can you tell me who that friend is?']) {
    const answer = messengerReply(question, friend);
    assert.equal(answer.topic, 'People');
    assert.match(answer.answer, /Miyoko Sahara/);
    assert.match(messengerReply('And how did you meet her?', answer).answer, /elementary school/);
  }
  const photo = messengerReply('Who’s standing next to you?', openingTurn);
  assert.match(messengerReply('What does she do for fun?', photo).answer, /likes photography/);
  const school = messengerReply('Actually, can we move on to school instead?', photo);
  assert.equal(school.topic, 'School');
  assert.doesNotMatch(messengerReply('What does she do for fun?', school).answer, /Yuzuru/);
});

test('short requests inherit a sign or a category across turns', () => {
  const water = messengerReply('Water', openingTurn);
  const sign = messengerReply('Show me how to sign it', water);
  assert.equal(sign.entryId, 'water');
  assert.deepEqual(sign.replySign, ['water']);
  assert.equal(messengerReply('Another example', sign).example, 1);
  assert.match(messengerReply('What does that sign mean?', sign).answer, /Water as a drink/);
  const holidays = messengerReply('How many words are under Holidays?', water);
  assert.match(messengerReply('Can I see some of them?', holidays).answer, /Christmas, New Year, Halloween/);
  const unfamiliar = messengerReply('Could you explain the weather forecast?', water);
  assert.equal(unfamiliar.topic, 'People');
  assert.equal(messengerReply('Another example', unfamiliar).entryId, 'water');
});

test('Shoko keeps her pet preference and chooses individual signs in context', () => {
  const pet = messengerReply('What pet would you want to get?', openingTurn);
  assert.match(pet.answer, /I think I’d choose a cat/);
  const dog = messengerReply('You dont want a dog instead?', pet);
  assert.match(dog.answer, /A dog would be nice, too.*still choose a cat/);
  assert.deepEqual(dog.signIds.slice(0, 2), ['dog', 'cat']);
  const friendly = messengerReply('They’re friendly', dog);
  assert.match(friendly.answer, /dog.*friendly/);
  const compare = messengerReply('Can we compare them?', friendly);
  assert.deepEqual(compare.signIds.slice(0, 2), ['cat', 'dog']);
  const signs = messengerReply('How do I sign that?', compare);
  assert.match(signs.answer, /Cat, Dog/);
  assert.equal(messengerReply('Why a cat?', signs).pet, 'cat');
  const school = messengerReply('Can we talk about School?', signs);
  assert.equal(school.topic, 'School');
  assert.equal(school.pet, undefined);
});

test('connected exchanges span library categories and keep their active topic', () => {
  const conversations = [
    ['Greetings', 'Hi', 'I feel happy', /glad to hear/],
    ['Food', 'I brought rice for lunch', 'Yes, please', /what do you usually like to drink/i],
    ['School', 'Can you help me with my homework?', 'Reading', /look at the book/],
    ['Feelings', 'I’m really tired today', 'Take a break', /take your time/i],
    ['Time', 'Can we meet tomorrow?', 'Later', /what time/i],
    ['Everyday', 'I’m going home', 'Please wait', /wait here/],
    ['Holidays', 'How do you celebrate Christmas?', 'Visit family', /bring a gift/],
    ['Baby & Care', 'The baby is crying', 'Needs milk', /bottle/],
    ['Needs', 'Could you sign that more slowly?', 'One sign at a time', /which sign/i],
    ['Questions & Answers', 'May I ask you something?', 'What is your name?', /Shoko/i],
    ['Numbers', 'Let’s count', 'Books', /one, then two/],
  ];
  for (const [topic, request, reply, expected] of conversations) {
    const start = messengerReply(request, { topic });
    assert.ok(start.signIds?.length, request);
    assert.ok(start.signIds.every(id => catalog.some(entry => entry.id === id)), request);
    const next = messengerReply(reply, start);
    assert.equal(next.topic, topic, reply);
    assert.match(next.answer, expected, reply);
  }
  const practice = messengerReply('Can we practice Need with Water together?', { topic: 'Needs' });
  assert.deepEqual(practice.signIds, ['need', 'water']);
  assert.match(practice.answer, /I need some water/i);
});

test('the photo exchange clarifies Where, takes Sister as the learner’s answer, and follows the story', () => {
  const where = messengerReply('Where?', openingTurn, 'where');
  assert.equal(where.sentId, 'where');
  assert.equal(where.answer, 'Where I found it, or where the photo was taken?');
  assert.equal(where.topic, 'People');
  const found = messengerReply('The first one', where);
  assert.match(found.answer, /inside my notebook/);
  assert.ok(found.choices.includes('Who’s in the photo?'));
  assert.match(messengerReply('Where the photo was taken', where).answer, /taken at home/);
  assert.match(messengerReply('Where did you find it?', openingTurn).answer, /inside my notebook/);

  const identified = messengerReply('Who’s in the photo?', found);
  assert.match(identified.answer, /my sister.*Yuzuru/);
  for (const select of [undefined, 'sister']) {
    const sister = messengerReply('Sister', identified, select);
    assert.equal(sister.sentId, 'sister');
    assert.equal(sister.details.photoRelative, 'sister');
    assert.match(sister.answer, /your sister.*doing together/);
    assert.match(messengerReply('Who is in the photo?', sister).answer, /my sister.*Yuzuru/);
    const read = messengerReply('We read books together', sister);
    assert.match(read.answer, /your sister.*When did you last/);
    const yesterday = messengerReply('Yesterday', read);
    assert.match(yesterday.answer, /your sister.*What did you read together/);
    assert.equal(yesterday.topic, 'People');
    assert.equal(messengerReply('Can we switch to school?', yesterday).topic, 'School');
  }
});

test('short and rephrased questions resolve the photo from Shoko’s opening', () => {
  const wordForms = ['what is it?', 'What?', 'What’s that?', 'What kind of photo?',
    'Shoko, could you tell me what it is?', 'Please tell me what that is', 'So what is it, please?'];
  for (const question of wordForms) {
    const reply = messengerReply(question, openingTurn);
    assert.match(reply.answer, /old photo of my family/, question);
    assert.equal(reply.topic, 'People', question);
    assert.match(messengerReply('Who is it?', reply).answer, /my sister/, question);
  }
  for (const question of ['Where at?', 'Where’s the picture?', 'Where did it come from?']) {
    assert.match(messengerReply(question, openingTurn).answer, /Where I found it, or where the photo was taken/, question);
  }
  assert.match(messengerReply('When did you find it?', openingTurn).answer, /today/);
  assert.match(messengerReply('When was it taken?', openingTurn).answer, /don’t remember exactly/);
  assert.equal(messengerReply('Could I see the picture?', openingTurn).showPhoto, true);
  const oldTurn = { ...openingTurn, question: 'what is it?', answer: 'Could you tell me a little more about what you mean?' };
  assert.match(messengerReply('What is it?', oldTurn).answer, /old photo of my family/);
  const prompt = messengerReply('Where?', openingTurn);
  const outside = messengerReply('What is the weather forecast?', prompt);
  const person = messengerReply('I mean the second one', outside);
  const sister = messengerReply('Sister', messengerReply('Who is in the photo?', person), 'sister');
  const read = messengerReply('We read together', sister);
  const yesterday = messengerReply('We did yesterday', read);
  assert.match(person.answer, /taken at home/);
  assert.match(messengerReply('A comic book', yesterday).answer, /you and your sister/);
});

test('every library entry supports a sign, meaning, and next-example follow-up', () => {
  for (const entry of catalog) {
    const turn = messengerReply(entry.word, { topic: entry.topic }, entry.id);
    assert.equal(turn.sentId, entry.id, entry.word);
    assert.equal(turn.entryId, entry.id, entry.word);
    for (const question of ['Could you show me how to sign it?', 'How do I sign that word?', 'Teach me how to sign this sign']) {
      const sign = messengerReply(question, turn);
      assert.deepEqual(sign.replySign, [entry.id], entry.word + ' · ' + question);
    }
    for (const question of ['What does that sign mean?', 'What is the meaning of that word?']) {
      const meaning = messengerReply(question, turn);
      assert.equal(meaning.entryId, entry.id, entry.word);
      assert.doesNotMatch(meaning.answer, /I don’t have that word|could you tell/i, entry.word);
    }
    if (examplesFor(entry).length > (turn.example ?? -1) + 1) {
      for (const question of ['Can I see another example?', 'Please show me another example of it', 'Would you give me one more sentence for this word?']) {
        const example = messengerReply(question, turn);
        assert.equal(example.entryId, entry.id, entry.word + ' · ' + question);
        assert.equal(example.example, (turn.example ?? -1) + 1, entry.word + ' · ' + question);
      }
    }
  }
});

test('every category can switch in, count signs, list them by reference, and keep the topic', () => {
  for (const topic of new Set(catalog.map(entry => entry.topic))) {
    const title = topicLabel(topic);
    const switched = messengerReply('Could we switch to ' + title + ' instead?', openingTurn);
    assert.equal(switched.topic, topic, title);
    const count = messengerReply('How many words are under ' + title + '?', switched);
    const expected = catalog.filter(entry => entry.topic === topic);
    assert.match(count.answer, new RegExp(expected.length + ' entries'), title);
    const listed = messengerReply('Can I see some of them?', count);
    assert.equal(listed.topic, topic, title);
    assert.equal(listed.section, count.section, title);
    assert.match(listed.answer, /Here are the entries/, title);
    for (const entry of expected) assert.ok(listed.answer.includes(entry.word), entry.word);
  }
});

test('topic changes accept the displayed names and casual wording without dropping the current conversation', () => {
  const initial = messengerReply('Where?', openingTurn);
  const chooser = messengerReply('Can we talk about anything different?', initial);
  assert.equal(chooser.topic, 'People');
  assert.deepEqual(chooser.choices, messengerTopics.map(messengerTopicLabel));
  for (const question of ['I want about daily life', 'Daily Life', 'I’d like daily life, please',
    'Can we change the subject to Daily Life?', 'Let’s chat about everyday life instead']) {
    for (const previous of [initial, chooser]) {
      const daily = messengerReply(question, previous);
      assert.equal(daily.topic, 'daily-life', question);
      assert.deepEqual(daily.choices, ['School', 'Food & Drink', 'Baby & Care']);
      assert.equal(daily.entryId, undefined);
      const food = messengerReply('Food', daily);
      assert.match(food.answer, /some water/);
      assert.equal(food.topic, 'daily-life');
      const lunch = messengerReply('What do you normally have for lunch?', food);
      assert.match(lunch.answer, /rice for lunch/);
      assert.equal(lunch.topic, 'daily-life');
    }
  }
  for (const group of browseTopics) {
    const changed = messengerReply(group.label, chooser);
    assert.equal(changed.topic, group.id);
    const count = messengerReply('How many signs are in this topic?', changed);
    assert.match(count.answer, new RegExp(catalog.filter(entry => group.topics.includes(entry.topic)).length + ' entries'));
    assert.equal(count.topic, group.id);
  }
  assert.equal(messengerReply('School', openingTurn, 'school').topic, 'People');
  const sibling = messengerReply('My sister goes to my school', openingTurn);
  assert.equal(sibling.topic, 'People');
  assert.match(sibling.answer, /usually go to school together/);
  assert.equal(messengerReply('Let’s change the subject to school', sibling).topic, 'School');
});

test('Shoko answers school questions phrased as in the chat and follows the linked topic', () => {
  const family = messengerReply('School', openingTurn, 'school');
  for (const wording of ['Do you go at school?', 'Do you school?', 'Are you a student?', 'Do you still attend school?']) {
    const school = messengerReply(wording, family);
    assert.match(school.answer, /went to elementary school with Shoya/, wording);
    assert.equal(school.topic, 'People');
    const name = messengerReply('Which school?', school);
    assert.match(name.answer, /school’s name/);
    const lunch = messengerReply('Lunch break', school);
    assert.match(lunch.answer, /What did you bring for lunch/);
    assert.match(messengerReply('Rice', lunch).answer, /like to drink with lunch/);
    assert.match(messengerReply('Reading', school).answer, /with a classmate/);
    assert.match(messengerReply('Christmas break', school).answer, /visit family or have a party/);
  }
});

test('learners can begin with a question and Shoko can open a related library topic', () => {
  const starts = [
    ['What’s for lunch?', /rice for lunch/, 'Food'],
    ['Can we meet tomorrow?', /morning work for you/, 'Time'],
    ['I’m going home.', /wait/, 'Everyday'],
    ['What would you do for Christmas?', /visit with family/, 'Holidays'],
    ['The baby is crying.', /needs milk/, 'Baby & Care'],
    ['Let’s count together.', /count something together/, 'Numbers'],
  ];
  for (const [question, answer, topic] of starts) {
    const turn = messengerReply(question, openingTurn);
    assert.match(turn.answer, answer, question);
    assert.equal(turn.topic, topic);
  }
  const details = { sibling: 'brother' };
  const school = shokoStartsTopic({ ...openingTurn, details });
  assert.equal(school.question, '');
  assert.equal(school.topic, 'School');
  assert.match(school.answer, /what do you like doing at school/i);
  assert.equal(school.details, details);
  assert.equal(shokoStartsTopic(school).topic, 'Food');
  assert.equal(shokoStartsTopic(school, ['Food', 'People']).topic, 'Feelings');
  assert.equal(messengerReply('Can you pick a topic?', school).topic, 'Food');
  assert.match(messengerReply('Lunch break', school).answer, /What did you bring for lunch/);
  assert.match(messengerReply('Can I have another glass of water?', school).answer, /Here you go/);
  const book = messengerReply('Is there a book I can read?', openingTurn);
  assert.match(book.answer, /What kind of book/);
  assert.match(messengerReply('Manga', book).answer, /classmate/);
  const teach = messengerReply('What do you teach in class?', openingTurn);
  assert.ok(teach.choices.includes('Show me an example using Class'));
  const sample = messengerReply(teach.choices[0], teach);
  assert.equal(sample.entryId, 'class');
  for (const topic of messengerTopics) {
    const opened = shokoStartsTopic({ topic });
    assert.notEqual(opened.topic, topic);
    assert.ok(catalog.some(entry => entry.topic === opened.topic));
    assert.ok(opened.answer);
    assert.equal(opened.showPhoto, false);
  }
  assert.match(messengerReply('How do black holes form?', school).answer, /outside the topics I have in the Sign Library/);
});

test('every sign accepts full, rephrased practice and meaning questions', () => {
  const phrasings = [
    word => 'Can we use ' + word + ' in a conversation?',
    word => 'What is a situation where I could use ' + word + '?',
    word => 'Could you give me a sentence using ' + word + '?',
    word => 'When would I use ' + word + '?',
    word => 'What does ' + word + ' mean here?',
  ];
  for (const entry of catalog) {
    for (const phrasing of phrasings) {
      const question = phrasing(entry.word);
      const turn = messengerReply(question, { topic: entry.topic });
      assert.equal(turn.entryId, entry.id, question);
      assert.equal(turn.topic, entry.topic, question);
      assert.doesNotMatch(turn.answer, /what do you mean|could you say a little more/i, question);
      if (phrasing !== phrasings.at(-1) && examplesFor(entry).length) {
        assert.equal(turn.example, 0, question);
        assert.equal(turn.showSign, true, question);
      }
    }
  }
});

test('a Sign Library question can interrupt a scene and still let the learner finish the exchange', () => {
  const opening = messengerReply('Can we talk about Holidays?', openingTurn);
  const invite = messengerReply('I’d love to visit my cousins', opening);
  assert.match(invite.answer, /bring a gift/);
  const practice = messengerReply('Could you give me a sentence using Gift?', invite);
  assert.equal(practice.entryId, 'gift');
  const count = messengerReply('How many signs are in this topic?', practice);
  assert.match(count.answer, /10 entries under Holidays/);
  const next = messengerReply('I would bring a little gift', count);
  assert.equal(next.topic, 'Holidays');
  assert.match(next.answer, /who would the gift be for/i);
});

test('school lunch moves through food, friends, time and class in the same Daily life conversation', () => {
  const daily = messengerReply('Daily life', openingTurn);
  const school = messengerReply('School', daily);
  for (const [answer, sign] of [['Eating', undefined], ['i mean what i like is eating food', undefined],
    ['Lunch break', undefined], ['I like to eat lunch at school', undefined], ['Eat', 'eat']]) {
    const lunch = messengerReply(answer, school, sign);
    assert.equal(lunch.topic, 'daily-life', answer);
    assert.equal(lunch.exchange, 'lunch-food', answer);
    assert.ok(lunch.signIds.includes('eat'), answer);
    assert.match(lunch.answer, /Lunch at school.*What did you bring for lunch\?/i, answer);
    const clips = matchConversationReply(lunch.answer, (_, line) => draftForLine('Shoko', line));
    assert.ok(clips.some(part => part.clip?.file.endsWith('/lunch-bring.webp')), answer);
  }

  const turns = [
    ['Eating', /bring for lunch/], ['I mean what I like is eating food', /like eating at school/],
    ['I had rice', /like to drink with lunch/], ['Can I see an example using Rice?', /Rice can fit/],
    ['Milk', /Milk with your rice.*eat with at school/], ['What did I say I ate?', /mentioned rice.*eat with at school/],
    ['With a classmate', /classmate.*what time/i], ['After class', /what do you usually do after lunch/i],
    ['I read a book', /what kind of book/i], ['A comic book', /on your own or with a classmate/i],
  ];
  let turn = school;
  for (const [question, expected] of turns) {
    turn = messengerReply(question, turn);
    assert.equal(turn.topic, 'daily-life', question);
    assert.match(turn.answer, expected, question);
  }
  const schoolLunch = messengerReply('I like eating with my friends', school);
  const pizza = messengerReply('I packed pizza for lunch', schoolLunch);
  const water = messengerReply('Water', pizza);
  assert.match(water.answer, /Water with your pizza.*what time/i);
  assert.doesNotMatch(water.answer, /who do you eat with/i);
  const changed = messengerReply('Let’s switch to Animals', pizza);
  assert.equal(changed.topic, 'Animals');
  assert.equal(changed.conversationContext, undefined);
});

test('related conversation details carry across different library categories', () => {
  const chains = [
    ['Daily life', 'daily-life', [
      ['School', /doing at school/], ['I saw two rabbits at school', /two rabbits at school.*what were they doing/i],
      ['They were hopping', /when did you see them/i], ['This morning', /stay for long/], ['Not long', /do you have a pet/i],
      ['Yes', /what kind of pet/i], ['Dog', /like about dogs/],
    ]],
    ['Holidays', 'Holidays', [
      ['Have a party', /who would you invite/i], ['My classmates', /do together at the party/],
      ['Eating food', /sharing food.*what food would you bring/i], ['Rice', /drink at the party/], ['Water', /eat with at the party/],
    ]],
    ['Time & Routines', 'time-routines', [
      ['Can we meet tomorrow?', /morning work/], ['Morning', /where would you like to meet/i],
      ['Let’s meet in the school cafeteria', /where we eat at school.*bring for lunch/], ['Rice', /like to drink with lunch/],
    ]],
    ['Baby & Care', 'Baby & Care', [
      ['The baby naps after lunch', /let the baby sleep.*what time/i], ['In the morning', /let the baby rest then/],
      ['Yes please', /quiet minute/],
    ]],
    ['School', 'School', [
      ['I feel tired after school', /schoolwork can be tiring.*short break/i], ['I’d rather talk it through', /I’m listening/],
    ]],
  ];
  for (const [label, topic, turns] of chains) {
    let turn = messengerReply('Let’s talk about ' + label, openingTurn);
    for (const [question, expected] of turns) {
      turn = messengerReply(question, turn);
      assert.equal(turn.topic, topic, question);
      assert.match(turn.answer, expected, question);
      assert.ok((turn.signIds ?? []).every(id => catalog.some(entry => entry.id === id)), question);
    }
  }
});

test('a photo clarification uses the story instead of a previously selected sign', () => {
  const where = messengerReply('Where', openingTurn, 'where');
  const found = messengerReply('Where you found it', where);
  assert.ok(found.choices.includes('Who’s in the photo?'));
  for (const wording of ['what photo?', 'Which picture do you mean?', 'What photo are you talking about?']) {
    const clarified = messengerReply(wording, { ...found, entryId: 'where' });
    assert.match(clarified.answer, /old photo of my family.*my little sister Yuzuru/i, wording);
    assert.equal(clarified.showPhoto, true, wording);
    const identified = messengerReply('Sister', clarified, 'sister');
    assert.match(identified.answer, /my sister.*Yuzuru/, wording);
    assert.match(messengerReply('Sister', identified, 'sister').answer, /your sister.*doing together/, wording);
  }
});

test('the attachment answers photo requests and keeps pictured people separate from the learner’s family', async () => {
  assert.equal(openingTurn.showPhoto, true);
  await access(new URL('../../public/assets/messenger-family-photo.webp', import.meta.url));
  for (const line of ['Whose photo is it?', 'Is this your picture or mine?', 'Does this picture belong to you?',
    'Is it Shoya in the picture?', 'Is the photo of my family?']) {
    const reply = messengerReply(line, openingTurn);
    assert.match(reply.answer, /my family photo.*Yuzuru/, line);
    assert.equal(reply.showPhoto, true);
  }
  for (const line of ['Send the photo again', 'Could you share the snapshot?', 'Can I see it?', 'Show me your family photo']) {
    const reply = messengerReply(line, openingTurn);
    assert.equal(reply.showPhoto, true, line);
    assert.ok(draftForLine('Shoko', reply.answer), line);
  }
  for (const line of ['Who’s on the right?', 'Is that your sister or mine?', 'Who is sitting beside you in that picture?', 'Who’s wearing the red hoodie?']) {
    assert.match(messengerReply(line, openingTurn).answer, /my sister.*Yuzuru/, line);
  }
  assert.match(messengerReply('Who’s on the left?', openingTurn).answer, /me on the left/);
  assert.match(messengerReply('Who took it?', openingTurn).answer, /don’t remember who took/);
  assert.match(messengerReply('How many people are in the photo?', openingTurn).answer, /Yuzuru and me/);
  const learn = messengerReply('I have a brother', messengerReply('Who’s with you?', openingTurn));
  assert.match(learn.answer, /your brother/);
  const saved = JSON.parse(JSON.stringify(learn));
  assert.match(messengerReply('Who’s in the photo?', saved).answer, /my sister.*Yuzuru/);
  assert.match(messengerReply('What did I say about my brother?', saved).answer, /your brother/);
});

test('tomorrow and a work plan keep a conversation going across routine and place signs', () => {
  const tomorrow = { ...openingTurn, answer: 'Tomorrow.', entryId: 'tomorrow', showSign: true };
  for (const question of ['Work', 'I have work tomorrow', 'I’ll be at work']) {
    const work = messengerReply(question, tomorrow, question === 'Work' ? 'work' : undefined);
    assert.equal(work.topic, 'People');
    assert.match(work.answer, /working.*what time/i);
    const time = messengerReply('In the morning', work);
    assert.match(time.answer, /when would you be free/i);
    const available = messengerReply('After work', time);
    assert.match(available.answer, /where would you like to meet/i);
    assert.match(messengerReply('At school', available).answer, /a place and a time/i);
  }
});

test('a sudden holiday question asks before leaving pets, while an actual connection continues', () => {
  for (const previousTopic of [openingTurn, messengerReply('Let’s talk about Animals', openingTurn)]) {
    const pet = messengerReply('What pet would you choose?', previousTopic);
    for (const question of ['Holiday', 'Holidays', 'How about Holidays?', 'What do you do for Christmas?', 'When is your birthday?']) {
      const next = messengerReply(question, pet);
      assert.equal(next.topic, pet.topic, question);
      assert.equal(next.pendingTopic, 'Holidays', question);
      assert.match(next.answer, /talking about pets.*switch to Holidays/, question);
      assert.ok(shokoReplyParts(next.answer).some(part => part.clip?.file.endsWith('/shoko-next-topic.webp')));
      assert.match(messengerReply('Keep talking', next).answer, /what pet would you choose/i);
      assert.equal(messengerReply('Yes', next).topic, 'Holidays', question);
      assert.match(messengerReply('What about a dog?', next).answer, /still choose a cat/i);
    }
    const gift = messengerReply('Would a dog be a good Christmas gift?', pet);
    assert.equal(gift.pendingTopic, undefined);
    assert.equal(gift.topic, pet.topic);
    assert.match(gift.answer, /responsibility/);
    assert.match(messengerReply('I’m not sure', gift).answer, /ask them what they’d like/);
    const birthday = messengerReply('When is your birthday?', pet);
    assert.match(messengerReply('Yes, let’s switch', birthday).answer, /don’t have my birthday/);
    assert.equal(messengerReply('Let’s switch to holidays', pet).topic, 'Holidays');
    assert.equal(messengerReply('How many signs are under Holidays?', pet).topic, pet.topic);
  }
});

test('a cross-category reply can lead to another connected scene without changing the topic', () => {
  const chains = [
    ['School', 'School', [
      ['Christmas break', /school break.*visit family/], ['I’d rather visit family', /bring a gift/],
      ['Yes', /gift be for/], ['For my mom', /before or after/],
    ]],
    ['Baby & Care', 'Baby & Care', [
      ['My sister can hold the baby', /your sister.*what time/i], ['After lunch', /let the baby rest/],
      ['Yes please', /quiet minute/],
    ]],
    ['Animals', 'Animals', [
      ['What pet would you choose?', /choose a cat/], ['What would you feed it?', /food and fresh water/],
      ['My family', /when would you have time/i], ['After school', /time you could set aside/],
    ]],
  ];
  for (const [label, topic, turns] of chains) {
    let turn = messengerReply('Let’s talk about ' + label, openingTurn);
    for (const [question, expected] of turns) {
      turn = messengerReply(question, turn);
      assert.equal(turn.topic, topic, question);
      assert.equal(turn.pendingTopic, undefined, question);
      assert.match(turn.answer, expected, question);
      assert.ok(turn.signIds.every(id => catalog.some(entry => entry.id === id)), question);
    }
  }
});

test('naturally worded exchanges keep their thread across follow-up turns', () => {
  const cases = [
    ['Daily life', 'daily-life', [['What do you usually have for lunch?', /rice for lunch/], ['I normally eat rice', /what do you usually like to drink/i], ['What do you drink with lunch?', /water with lunch/]]],
    ['Time and routines', 'time-routines', [['Could we meet early tomorrow?', /morning work/], ['In the morning would be good', /where would you like to meet/i], ['Let’s meet at my house', /if one of us is late/], ['If you’re late let me know', /let each other know/], ['What did I say about being late?', /you suggested.*let me know/i]]],
    ['Everyday', 'Everyday', [['I need to head home now', /would you like me to wait/i], ['Could you wait for me?', /wait here/], ['I’ll be back in a bit', /see you when you get back/i]]],
    ['Classroom', 'School', [['I could use a hand with my homework', /reading or the writing/], ['I’m stuck on the writing part', /short note/], ['I want to write about my family', /people in your note/], ['My sister', /start by saying who they are/]]],
    ['Holidays', 'Holidays', [['What do you like doing for New Year?', /visit someone/], ['I’d love to visit my cousins', /bring a gift/], ['I would bring a little gift', /who would the gift be for/i], ['For my mom', /before or after/], ['Before the party', /what would you like to say/i]]],
    ['Animals', 'Animals', [['If you could have any pet, what would you pick?', /choose a cat/], ['Wouldn’t you prefer a dog?', /still choose a cat/], ['I like how friendly dogs are', /dog.*friendly/]]],
    ['Feelings', 'Feelings', [['I have been feeling sad lately', /a short break/], ['I’d rather talk it through', /what happened/i], ['I had an argument with my friend', /how are you feeling about it/i]]],
    ['Baby care', 'Baby & Care', [['I think it needs a nap', /let the baby sleep/], ['Yes, please', /give the baby a quiet minute/]]],
    ['Questions and answers', 'Questions & Answers', [['I wanted to ask you a question', /what would you like to ask/i], ['What’s your name?', /Shoko Nishimiya/]]],
    ['Numbers', 'Numbers', [['Let’s count the books', /one, then two/], ['I think it’s three', /three comes next/], ['It should be four', /that’s four/i]]],
    ['Asking for Help', 'Needs', [['Can you go a bit slower?', /one sign at a time/], ['Just one at a time, please', /which sign/i]]],
    ['Introductions', 'Greetings', [['Hello there', /how are you feeling/i], ['I’m doing well, how about you?', /I’m doing well/]]],
  ];
  for (const [wording, topic, turns] of cases) {
    let turn = messengerReply('Let’s talk about ' + wording, openingTurn);
    assert.equal(turn.topic, topic);
    for (const [question, expected] of turns) {
      turn = messengerReply(question, turn);
      assert.equal(turn.topic, topic, question);
      assert.match(turn.answer, expected, question);
    }
  }
});

test('follow-up wording and ordinal choices keep multi-turn exchanges moving', () => {
  const chains = [
    ['Food', ['I brought rice for lunch', 'Sure', 'I usually drink water with lunch', 'I eat rice'],
      [/water with it/i, /drink with lunch/i, /eat with it/i, /home or at school/i]],
    ['School', ['Can you help me with my homework?', 'The second one', 'I enjoy reading at school', 'By myself'],
      [/reading or the writing/i, /short note/i, /classmate/i, /little quiet/i]],
    ['Time', ['Can we meet tomorrow?', 'Tomorrow morning works', 'At school'],
      [/morning work/i, /where would you/i, /a place and a time/i]],
    ['Holidays', ['How do you celebrate Christmas?', 'I’d rather visit family', 'Yes I would'],
      [/visit someone/i, /bring a gift/i, /who would the gift be for/i]],
    ['Numbers', ['Let’s count', 'The first option', '3', 'Four'],
      [/books or cups/i, /one, then two/i, /three comes next/i, /that’s four/i]],
  ];
  for (const [topic, questions, patterns] of chains) {
    let turn = messengerReply('Let’s switch to ' + topic, openingTurn);
    for (const [index, question] of questions.entries()) {
      turn = messengerReply(question, turn);
      assert.match(turn.answer, patterns[index], question);
      assert.equal(turn.topic, topic, question);
    }
    const replay = messengerReply('Could you repeat that?', turn);
    assert.equal(replay.answer, turn.answer);
    assert.equal(replay.topic, topic);
  }
});

test('school questions follow the Brother example and don’t invent a school', () => {
  const brother = messengerReply('Brother', openingTurn, 'brother');
  assert.match(examplesFor(catalog.find(entry => entry.id === 'brother'))[brother.example], /this school/);
  for (const question of ['what school', 'Which school?', 'What is the name of that school?',
    'Could you tell me which school he goes to?', 'And what school does your brother go to?']) {
    const next = messengerReply(question, brother);
    assert.match(next.answer, /doesn’t name the school/, question);
    assert.equal(next.topic, 'People', question);
    assert.equal(next.entryId, 'brother', question);
    const followUp = messengerReply('So where is that school?', next);
    assert.match(followUp.answer, /doesn’t say where the school is/, question);
    assert.equal(followUp.topic, 'People');
  }
  const what = messengerReply('What?', messengerReply('what school', brother), 'what');
  assert.equal(what.sentId, 'what');
  assert.equal(what.entryId, 'brother');
  assert.doesNotMatch(what.answer, /Let’s try What/);
});

test('a sent question sign uses the last example before offering vocabulary practice', () => {
  const friend = messengerReply('Friend', openingTurn, 'friend');
  for (const id of ['what', 'where', 'when', 'how']) {
    const turn = messengerReply(id, friend, id);
    assert.equal(turn.sentId, id);
    assert.equal(turn.entryId, 'friend');
    assert.match(turn.answer, /about the last example/);
    const explained = messengerReply('Explain the example', turn);
    assert.match(explained.answer, /My friend sat beside me/);
    assert.equal(explained.topic, 'People');
  }
});

test('a school example accepts a name in several forms, remembers it, and leads into school practice', () => {
  const school = messengerReply('Another example', messengerReply('School', openingTurn, 'school'));
  assert.equal(examplesFor(catalog.find(entry => entry.id === 'school'))[school.example], 'Where is your school?');
  for (const input of ['QCU', 'qcu', 'At QCU', 'It’s at QCU.', 'I go to QCU', 'My school is QCU', 'I’m studying at QCU']) {
    const answer = messengerReply(input, school);
    assert.match(answer.answer, /QCU\. What do you like doing at school\?/i, input);
    assert.equal(answer.topic, 'People', input);
    assert.deepEqual(answer.signIds, ['school', 'student', 'learn']);
    const recalled = messengerReply('What school did I say?', answer);
    assert.match(recalled.answer, /QCU/i, input);
    const reading = messengerReply('Reading', recalled);
    assert.match(reading.answer, /on your own or with a classmate/);
    const partner = messengerReply('With a classmate', reading);
    assert.match(partner.answer, /help each other with homework/);
    const homework = messengerReply('Yeah, we help each other', partner);
    assert.match(homework.answer, /What part of homework/);
  }
  assert.match(messengerReply('Which school?', school).answer, /doesn’t name the school/);
  assert.equal(messengerReply('Can we switch to Animals?', school).topic, 'Animals');
});

test('questions from each library category use the answer before looking for a word or changing topic', () => {
  const cases = [
    ['how-are-you', /^How are you feeling/, ['Pretty good', 'I’m doing fine today'], /glad to hear/],
    ['sister', /^Where is your sister/, ['Home', 'She’s at home'], /where they are/],
    ['sad', /^Why are you sad/, ['Because I lost my book', 'I had a bad day'], /I’m listening/],
    ['eat', /^What will you eat/, ['Chicken and rice', 'I will eat noodles'], /sounds nice.*drink/],
    ['learn', /^What did you learn/, ['Science', 'We studied fractions'], /interesting.*classmate/],
    ['need', /^What do you need/, ['A little more time', 'I need some help'], /make it easier/],
    ['class', /^What time does class/, ['Around 8:30', 'Tomorrow morning'], /time in mind/],
    ['buy', /^Where did you buy/, ['At the market', 'From the store'], /where you mean/],
    ['who', /^Who is coming/, ['A friend', 'My cousin'], /see who you mean/],
    ['chicken', /^Who feeds/, ['Our neighbor', 'Alex'], /usually feed the animals/],
    ['gift', /^Who gave/, ['My sister', 'My grandma'], /What did they give you/],
    ['bottle', /^Where is the baby/, ['In the kitchen', 'On the table'], /milk ready or let the baby nap/],
    ['number-2', /^Could I have/, ['I can', 'No, I only have one'], /another example|talk about next/],
  ];
  for (const [id, question, answers, expected] of cases) {
    const entry = catalog.find(item => item.id === id);
    const example = examplesFor(entry).findIndex(sentence => question.test(sentence));
    assert.notEqual(example, -1, id);
    const previous = { question: 'Show me an example', topic: entry.topic, replySign: [id, example], answer: '' };
    for (const input of answers) {
      const turn = messengerReply(input, previous);
      assert.match(turn.answer, expected, id + ' → ' + input);
      assert.equal(turn.topic, entry.topic);
      assert.ok(turn.prompt?.endsWith('?'), id + ' should lead to another question');
    }
    const clarification = messengerReply('I don’t know', previous);
    assert.equal(clarification.prompt, examplesFor(entry)[example], id);
    assert.doesNotMatch(clarification.answer, /or the example we were discussing/);
    const corrected = messengerReply('No, I meant ' + answers[0], clarification);
    assert.match(corrected.answer, expected, id + ' → correction after clarification');
    assert.equal(corrected.topic, entry.topic);
  }
});

test('a saved example clarification recovers the question and understands the learner’s correction', () => {
  const school = messengerReply('Another example', messengerReply('School', openingTurn, 'school'));
  const olderReply = 'Do you mean the sign for School, or the example we were discussing?';
  const saved = { ...school, question: 'QCU', answer: olderReply, showSign: false };
  const askedAgain = { ...saved, answer: 'I’m still asking about the example. Where is your school?', prompt: 'Where is your school?' };
  for (const previous of [school, saved, { ...saved, prompt: olderReply }, askedAgain]) {
    for (const input of ['i mean at QCU', 'No, I meant QCU.', 'Shoko, I mean at QCU', 'Sorry, I meant it’s at QCU']) {
      const next = messengerReply(input, previous);
      assert.equal(next.question, input);
      assert.equal(next.details.school, 'QCU', input);
      assert.equal(next.prompt, 'What do you like doing at school?');
      assert.match(messengerReply('Reading', next).answer, /on your own or with a classmate/);
    }
  }
  assert.match(messengerReply('I mean, which school?', saved).answer, /doesn’t name the school/);
  assert.equal(messengerReply('I mean show the sign for School', saved).entryId, 'school');
  assert.deepEqual(messengerReply('I mean the sign', saved).replySign, ['school']);
  assert.equal(messengerReply('I mean the example', saved).showSign, true);
  assert.equal(messengerReply('I meant can we switch to Animals?', saved).topic, 'Animals');
});

test('example answers lead to different follow-ups as their details change', () => {
  const cases = [
    ['duck', /^Where did the duck go/, [
      ['To the pond', /What was it doing/],
      ['Swimming', /When did you see it/],
      ['This morning', /Do you have a pet/],
    ]],
    ['gift', /^Who gave/, [
      ['My older sister', /What did they give you/],
      ['A book', /Did you get to celebrate together/],
      ['Yes, we did', /try another example.*would you like to keep practicing/i],
    ]],
    ['sad', /^Why are you sad/, [
      ['Because I lost my book', /How are you feeling about it now/],
      ['A little better', /Would you like to keep talking/],
    ]],
    ['need', /^What do you need/, [
      ['A little more time', /What would make it easier/],
      ['More slowly', /Which sign should we start with/],
    ]],
  ];
  for (const [id, question, exchange] of cases) {
    const entry = catalog.find(item => item.id === id);
    const example = examplesFor(entry).findIndex(sentence => question.test(sentence));
    assert.notEqual(example, -1, id);
    let turn = { topic: entry.topic, entryId: id, example, showSign: true };
    for (const [input, next] of exchange) {
      turn = messengerReply(input, turn);
      assert.match(turn.answer, next, id + ' → ' + input);
      assert.equal(turn.topic, entry.topic);
    }
  }
});

test('school conversation accepts short activities and unfamiliar subjects, after a repair or a reload', () => {
  const school = messengerReply('Do you go at school?', openingTurn);
  const oldSubjectPrompt = {
    ...openingTurn, question: 'I like learning.', prompt: 'What are you learning about?',
    answer: 'I like learning new things, too. What are you learning about?',
  };
  const contexts = [
    messengerReply('learning', school),
    messengerReply('learn', school, 'learn'),
    messengerReply('I like learning.', school),
    oldSubjectPrompt,
    messengerReply('I don’t know', oldSubjectPrompt),
  ];
  for (const context of contexts) {
    assert.match(context.prompt, /learning about\?/);
    const restored = JSON.parse(JSON.stringify(context));
    for (const input of ['Programming', 'programming?', 'I’m studying programming', 'I mean, programming', 'Computer programming']) {
      const subject = messengerReply(input, restored);
      assert.match(subject.details.learningSubject, /programming/i, input);
      assert.match(subject.answer, /on your own or with a classmate/);
      assert.equal(subject.topic, 'People');
      const partner = messengerReply('With a classmate', subject);
      assert.match(partner.answer, /help each other with homework/);
      const recall = messengerReply('What subject did I mention?', partner);
      assert.match(recall.answer, /You mentioned .*programming/i);
      assert.match(messengerReply('Yeah, we help each other', recall).answer, /What part of homework/);
    }
  }
  assert.equal(messengerReply('Can we switch to Animals?', oldSubjectPrompt).topic, 'Animals');
  assert.equal(messengerReply('How do black holes form?', oldSubjectPrompt).details.learningSubject, undefined);
});

test('school study replies accept leading and trailing frequency words and move the conversation forward', () => {
  const school = messengerReply('Let’s talk about School', openingTurn);
  const subject = messengerReply('Programming', messengerReply('Learning', school));
  assert.match(subject.prompt, /on your own or with a classmate/);
  const missed = messengerReply('I don’t know', subject);
  assert.match(missed.answer, /didn’t catch your answer/);
  const restored = JSON.parse(JSON.stringify(missed));
  for (const input of ['On my own, usually.', 'On my own usually', 'Usually on my own', 'I usually study by myself',
    'I study on my own most of the time', 'Independently', 'I mean, by myself, normally.']) {
    const solo = messengerReply(input, restored);
    assert.equal(solo.details.studyCompanion, 'on my own', input);
    assert.equal(solo.details.learningSubject, 'Programming', input);
    assert.equal(solo.prompt, 'What are you working on?', input);
    assert.doesNotMatch(solo.answer, /didn’t catch|help each other/, input);
    const project = messengerReply('A small calculator', JSON.parse(JSON.stringify(solo)));
    assert.equal(project.details.learningProject, 'A small calculator');
    assert.equal(project.details.learningSubject, 'Programming');
    assert.equal(project.prompt, 'Would you like to keep practicing?');
    assert.match(messengerReply('Do you remember if I study on my own?', project).answer, /usually study on your own/);
    const revisit = messengerReply('Do you go to school?', project);
    assert.doesNotMatch(revisit.answer, /on your own or with a classmate|what are you working on|help each other/i);
  }
  for (const [input, company] of [['Usually with a classmate', 'with a classmate'],
    ['With a classmate, normally.', 'with a classmate'], ['I work with Mia most of the time', 'with Mia']]) {
    const withPartner = messengerReply(input, subject);
    assert.equal(withPartner.details.studyCompanion, company, input);
    assert.equal(withPartner.prompt, 'Do you help each other with homework?', input);
  }
  assert.equal(messengerReply('Can we switch to Animals?', subject).topic, 'Animals');
  assert.equal(messengerReply('How do black holes form?', subject).details.studyCompanion, undefined);
});

test('lunch company replies accept frequency words while preserving the earlier meal and drink', () => {
  const start = messengerReply('Did you already take lunch?', openingTurn);
  const lunch = messengerReply('Water', messengerReply('Ramen', start));
  assert.match(lunch.prompt, /who do you eat with/i);
  for (const [input, companion] of [['By myself, usually', 'alone'], ['With my cousin, most of the time', 'my cousin']]) {
    const company = messengerReply(input, lunch);
    assert.equal(company.details.lunchCompanion, companion);
    assert.equal(company.details.lunchFood, 'ramen');
    assert.equal(company.details.lunchDrink, 'water');
    assert.equal(company.prompt, 'What time do you usually have lunch?');
    const time = messengerReply('Noon, usually', company);
    assert.equal(time.details.lunchTime, 'noon');
    assert.match(time.prompt, /after lunch/);
  }
});

test('a lunch invitation gets a direct reply without replacing the earlier lunch details', () => {
  const start = messengerReply('Did you already take a lunch?', messengerReply('Let’s talk about Food', openingTurn));
  const lunch = messengerReply('Just water', messengerReply('Adobo with rice', start));
  assert.equal(lunch.prompt, 'Who do you eat with?');
  for (const input of ['Wanna share with me so we both can eat?', 'Can we share lunch?', 'Want to eat together?',
    'Can we eat lunch together?', 'Can I share my lunch with you?', 'Would you like to join me for lunch?']) {
    const invited = messengerReply(input, lunch);
    assert.match(invited.answer, /sure, let’s eat together/i, input);
    assert.equal(invited.prompt, 'What time would work for you?', input);
    assert.equal(invited.details.lunchFood, 'adobo with rice');
    assert.equal(invited.details.lunchDrink, 'water');
    assert.equal(invited.details.lunchCompanion, undefined);
  }
  const invited = messengerReply('Wanna share with me so we both can eat?', lunch);
  const restored = JSON.parse(JSON.stringify(invited));
  const place = messengerReply('Where should we meet?', restored);
  assert.match(place.answer, /meet at the canteen/);
  const namedPlace = messengerReply('At the canteen', place);
  assert.equal(namedPlace.details.sharedLunchPlace, 'the canteen');
  assert.equal(namedPlace.prompt, invited.prompt);
  const agreed = messengerReply('After class', namedPlace);
  assert.equal(agreed.details.sharedLunchTime, 'After class');
  assert.equal(agreed.details.meetingTime, undefined);
  assert.equal(agreed.details.lunchTime, undefined);
  assert.match(agreed.answer, /what do you usually do after lunch/i);
  assert.match(messengerReply('What time are we having lunch?', agreed).answer, /after class/i);
  assert.equal(messengerReply('With a friend', lunch).details.lunchCompanion, 'friend');
  assert.notEqual(messengerReply('Can you share your notes?', lunch).exchange, 'shared-lunch-time');
  assert.notEqual(messengerReply('Can you share it?', openingTurn).exchange, 'shared-lunch-time');
});

const losesConversation = /didn’t catch your answer|outside the topics|what do you mean\?|are you asking about the photo, or someone in it\?|do you mean the sign for /i;

test('Messenger distinguishes learning interests, requests and negation without changing the sent wording', () => {
  const cases = [
    ['Mahilig akong mag-aral', /enjoy learning/, 'School'],
    ['I love studying', /enjoy learning/, 'School'],
    ['I enjoy learing', /enjoy learning/, 'School'],
    ['I’m keen on acquiring knowledge', /enjoy learning/, 'School'],
    ['Can you help me study?', /Which part would you like help with/, 'School'],
    ['Ayaw kong mag-aral', /talk about something else/, 'School'],
    ['I wish I liked studying', /find something you enjoy learning/, 'School'],
    ['Do you like studying?', /I enjoy learning new signs/, 'School'],
    ['Pagod ako', /take a short break/, 'Feelings'],
  ];
  for (const [input, expected, topic] of cases) {
    const turn = messengerReply(input, openingTurn);
    assert.equal(turn.question, input);
    assert.equal(turn.topic, topic);
    assert.match(turn.answer, expected, input);
    assert.equal(turn.details.learningSubject, undefined);
  }
  const tired = messengerReply('Pagod ako', openingTurn);
  assert.match(messengerReply('Pag-usapan natin', tired).answer, /What happened/);
  const pets = messengerReply('Pwede ba tayong mag-usap tungkol sa mga hayop?', openingTurn);
  assert.equal(pets.topic, 'Animals');
  const yes = messengerReply('Oo', pets);
  assert.equal(userTurnMedia(yes, pets).entry?.id, 'yes');
  assert.match(messengerReply('Aso', yes).answer, /a dog/);
  assert.equal(messengerReply('Paano mag-sign ng pusa?', pets).entryId, 'cat');
});

test('Messenger resolves language choices and corrections across saved turns without carrying them into a new topic', () => {
  const goal = messengerReply('Gusto kong matuto ng programming.', openingTurn);
  assert.match(goal.answer, /Which programming language/);
  const ambiguous = messengerReply('Maybe Python or JavaScript?', goal);
  assert.match(ambiguous.answer, /Which one would you like to start with/);
  assert.equal(ambiguous.details.learningSubject, 'programming');
  const language = messengerReply('Python', JSON.parse(JSON.stringify(ambiguous)));
  assert.equal(language.details.learningSubject, 'Python');
  const project = messengerReply('A small calculator', language);
  assert.equal(project.details.learningProject, 'A small calculator');
  const corrected = messengerReply('Actually, I meant Java.', project);
  assert.equal(corrected.details.learningSubject, 'Java');
  assert.equal(corrected.details.learningProject, null);
  assert.match(corrected.answer, /You meant Java/);
  assert.match(messengerReply('Pagod ako', corrected).answer, /take a short break/);
  const proposed = messengerReply('How about JavaScript?', corrected);
  assert.equal(proposed.details.learningSubject, 'JavaScript');
  const holiday = messengerReply('Can we talk about Holidays?', proposed);
  assert.equal(holiday.topic, 'Holidays');
  assert.equal(holiday.learning, undefined);
  assert.doesNotMatch(messengerReply('Python', holiday).answer, /is the language you have in mind/);
});

test('clock formats normalize consistently for lunch, meetings and other timed practice', () => {
  const lunch = messengerReply('Lunch', { topic: 'Time' });
  const meeting = messengerReply('Can we meet tomorrow?', openingTurn);
  for (const [input, time] of [['9am', '9:00 am'], ['9:00am', '9:00 am'], ['9:00 am', '9:00 am'], ['09 AM', '9:00 am'],
    ['9 a.m.', '9:00 am'], ['How about 9am?', '9:00 am'], ['11:00am', '11:00 am'], ['13:05', '1:05 pm'], ['00:15', '12:15 am'], ['9:30pm', '9:30 pm']]) {
    const meal = messengerReply(input, lunch);
    assert.ok(meal.answer.includes('Lunch is at ' + time), input);
    assert.equal(meal.details.lunchTime, time, input);
    assert.equal(meal.question, input);
    const scheduled = messengerReply(input, meeting);
    assert.ok(scheduled.answer.includes('meet at ' + time), input);
    assert.equal(scheduled.details.meetingTime, time);
    assert.equal(scheduled.prompt, 'Where would you like to meet?');
  }
  for (const input of ['11:60am', '13am', '24:30', '9:5am']) {
    assert.equal(messengerReply(input, lunch).details.lunchTime, undefined);
    assert.match(messengerReply(input, lunch).answer, /write it like 9:00 am/);
  }
  const food = ['Did you eat lunch?', 'Rice', 'Water', 'Just me'].reduce((turn, input) => messengerReply(input, turn), lunch);
  const timetable = messengerReply('11:30am', food);
  assert.match(timetable.answer, /lunch at 11:30 am/);
  assert.equal(timetable.details.lunchTime, '11:30 am');
  const invite = messengerReply('Want to eat together?', timetable);
  const shared = messengerReply('12pm', invite);
  assert.equal(shared.details.sharedLunchTime, '12:00 pm');
  assert.equal(shared.details.lunchTime, '11:30 am');
});

test('short affirmations use the Yes sign and keep practice on the current topic', () => {
  const practice = { topic: 'Time', answer: 'Would you like to keep practicing?', signIds: ['lunch', 'time'] };
  for (const input of ['Sure', 'Yeah', 'Yep', 'Of course', 'Yes']) {
    const turn = messengerReply(input, practice);
    assert.equal(turn.question, input);
    assert.equal(userTurnMedia(turn, practice).entry?.id, 'yes');
    assert.equal(turn.topic, 'Time');
    assert.equal(turn.entryId, 'time');
  }
  for (const input of ['Are you sure?', 'Sure?', 'I’m not sure']) {
    assert.notEqual(userTurnMedia(messengerReply(input, practice), practice).entry?.id, 'yes');
  }
  const where = messengerReply('Morning', messengerReply('Can we meet tomorrow?', openingTurn));
  const sure = messengerReply('Sure', where);
  assert.equal(userTurnMedia(sure, where).entry?.id, 'yes');
  assert.equal(sure.prompt, where.prompt);
  assert.equal(sure.details.meetingPlace, undefined);
});

test('Shoko follows animal preferences and answers reciprocal questions in the active topic', () => {
  const animals = messengerReply('Let’s talk about Animals', openingTurn);
  const pet = messengerReply('What pet would you get?', animals);
  const cat = messengerReply('Cat', pet);
  for (const input of ['Their cuteness', 'Because they’re adorable', 'They look so cute']) {
    const preference = messengerReply(input, cat);
    assert.match(preference.answer, /cat that’s cute/i, input);
    assert.equal(preference.details['animalPreference-cat'], input);
    assert.doesNotMatch(preference.answer, /have you seen one/i);
    assert.equal(messengerReply('Sure', preference).entryId, 'cat');
  }
  for (const input of ["Don't you like dog?", 'Do you like dogs too?', 'You don’t really like dogs?']) {
    const answer = messengerReply(input, pet);
    assert.match(answer.answer, /I do like dogs.*still choose a cat/, input);
    assert.equal(answer.discussedAnimal, 'dog');
    assert.equal(answer.details.petChoice, undefined);
  }
  const reciprocal = [
    [messengerReply('What did you bring for lunch?', { topic: 'Food' }), /rice/i],
    [messengerReply('Ramen', messengerReply('Did you eat lunch?', openingTurn)), /water with lunch/i],
    [messengerReply('Let’s talk about School', openingTurn), /(?:like|pick) reading/i],
    [messengerReply('Let’s talk about Holidays', openingTurn), /visit my family/i],
  ];
  for (const [turn, expected] of reciprocal) {
    assert.match(messengerReply('What about you?', turn).answer, expected);
  }
});

test('Time and Food acknowledge the late-arrival plan and follow the after-lunch activity', () => {
  const plans = messengerReply('Can we meet tomorrow?', openingTurn);
  const classroom = messengerReply('classroom', messengerReply('Morning', plans));
  assert.match(classroom.prompt, /if one of us is late/);
  const restored = JSON.parse(JSON.stringify(classroom));
  for (const [input, expected] of [
    ['pay for the lunch if late', /whoever’s late can buy lunch/], ['Text me', /let each other know/],
    ['Tell me if you’re late.', /let each other know/], ['Can you call me?', /let each other know/],
    ['We can reschedule', /pick another time/], ['Whoever is there should start', /can start/],
    ['Wait ten minutes', /wait a little/], ['Don’t wait if I’m late', /can go ahead/],
  ]) {
    const next = messengerReply(input, restored);
    assert.match(next.answer, expected, input);
    assert.equal(next.details.meetingPlace, 'classroom');
    assert.equal(next.details.meetingTime, 'Morning');
    assert.equal(next.details.meetingLatePlan, input.replace(/[.!?]+$/, ''));
    assert.doesNotMatch(next.answer, /where would you like to meet|same place|who will you/i);
  }
  assert.equal(messengerReply('How do black holes form?', restored).details.meetingLatePlan, undefined);
  const afterLunch = ['Did you already take lunch?', 'Rice', 'Water', 'Just me', 'Noon']
    .reduce((turn, input) => messengerReply(input, turn), plans);
  assert.equal(afterLunch.prompt, 'What do you usually do after lunch?');
  for (const input of ['Go to classroom usually', 'Usually back to the classroom', 'I usually head back to my classroom']) {
    const next = messengerReply(input, afterLunch);
    assert.match(next.prompt, /what do you enjoy learning about/i, input);
    assert.equal(next.details.afterLunch, 'go back to class');
    assert.match(messengerReply('Programming', next).answer, /programming/i);
  }
  for (const input of ['I take a nap', 'I walk around campus', 'Chat with my friends']) {
    const next = messengerReply(input, afterLunch);
    assert.doesNotMatch(next.answer, /who will you do that with|didn’t catch/i, input);
    assert.equal(next.details.afterLunch, input);
    assert.equal(next.details.lunchCompanion, 'alone');
  }
  const saved = { topic: 'Time', answer: 'Who will you do that with?', prompt: 'Who will you do that with?' };
  assert.match(messengerReply('only myself', saved).answer, /on your own/);
});

test('scripted prompts across topics can accept alternatives and answers that combine the choices', () => {
  const cases = [
    ['School', 'Is it the reading or the writing that you need help with?', 'school-help', [
      ['Both', /work on both/], ['Neither, it’s the math', /part you need help with/], ['It is mostly the writing', /start with a short note/],
    ]],
    ['Holidays', 'Would you rather visit family or have a party?', 'holiday-plans', [
      ['Both', /visit family and have a celebration/], ['A quiet day at home', /nice way to spend the holiday/], ['Have a picnic', /when would you do that/i],
    ]],
    ['Baby & Care', 'Do you think it’s time for milk or a nap?', 'care-baby', [
      ['Both', /start with milk.*nap/], ['A nap first, then milk', /nap first.*milk.*later/], ['No milk, a nap instead', /let the baby sleep/],
      ['Maybe change the diaper', /check the diaper first/],
    ]],
    ['Numbers', 'Which would you choose?', 'numbers-count', [
      ['Both', /count books and cups/], ['Pencils', /count pencils/], ['The books', /count books/],
    ]],
    ['Animals', 'What was it doing when you saw it?', undefined, [
      ['Digging', /when did you see it/i], ['Roaming around the garden', /when did you see it/i],
    ]],
    ['Needs', 'What would make it easier for you?', undefined, [
      ['A written example', /meaning and examples/], ['Captions', /meaning and examples/],
    ]],
    ['Everyday', 'What are you doing tomorrow?', undefined, [
      ['Work alone', /thanks for telling me/i], ['I’m going shopping with my sister', /thanks for telling me/i],
    ]],
  ];
  for (const [topic, prompt, exchange, answers] of cases) {
    for (const [input, expected] of answers) {
      const reply = messengerReply(input, { topic, exchange, prompt, answer: prompt });
      assert.match(reply.answer, expected, topic + ' → ' + input);
      assert.doesNotMatch(reply.answer, losesConversation);
      assert.notEqual(reply.prompt, prompt);
    }
  }
  const holiday = messengerReply('Both', messengerReply('Let’s talk about Holidays', openingTurn));
  const planned = messengerReply('After lunch', holiday);
  assert.equal(planned.details.holidayPlanTime, 'After lunch');
  assert.equal(planned.details.holidayPlan, 'a family visit and a celebration');
  assert.doesNotMatch(planned.answer, /who would you spend it with/i);
});

test('every library sentence and available chat phrase has a Sign Messenger reply', () => {
  const candidates = new Set(catalog.flatMap(examplesFor));
  for (const draft of conversationDrafts) {
    if (draft.signer === 'Shoya') candidates.add(draft.label);
  }
  for (const input of candidates) {
    const turn = messengerReply(input, openingTurn);
    assert.ok(turn.answer || turn.showSign || turn.replySign, input);
    assert.doesNotMatch(turn.answer, losesConversation, input);
  }
});

test('every library question accepts an answer in the kind of wording the question invites', () => {
  const answers = [
    [/^How are you|^(?:Hi|Hello), how are you/i, 'Pretty good'],
    [/^What’s your name/i, 'Call me Sam'],
    [/^Where is your school/i, 'At QCU'],
    [/^Where are the diapers/i, 'In the bag'],
    [/^Where did the duck go/i, 'To the pond'],
    [/^Where/i, 'At home'],
    [/^(?:When|What time)/i, 'Tomorrow morning'],
    [/^Who/i, 'My cousin'],
    [/^How old/i, 'Two years old'],
    [/^Why/i, 'Because I was busy'],
    [/^What did you learn/i, 'Programming'],
    [/^What happened/i, 'My book fell'],
    [/^What do you need/i, 'A little more time'],
    [/^What.*\bdrink\b/i, 'Water'],
    [/^What.*\beat\b/i, 'Rice'],
    [/^What kind of bird/i, 'A sparrow'],
    [/^How do I get there/i, 'Take the bus'],
    [/^How do you sign that/i, 'With both hands'],
    [/^How did you find it/i, 'I looked in my notebook'],
    [/^What are we celebrating/i, 'My birthday'],
    [/^What are your plans|^What are you doing|^How do you celebrate/i, 'Visiting my family'],
    [/^What are you worried about/i, 'My homework'],
    [/^What did you do yesterday/i, 'I read a book'],
    [/(?:^|\. )(?:may|do|does|did|is|are|were|can|could|would|have)\b/i, 'Yes'],
  ];
  for (const entry of catalog) {
    for (const [index, prompt] of examplesFor(entry).entries()) {
      if (!prompt.endsWith('?')) continue;
      const input = answers.find(([pattern]) => pattern.test(prompt))?.[1];
      assert.ok(input, 'Missing a realistic answer for ' + prompt);
      const turn = messengerReply(input, { topic: entry.topic, entryId: entry.id, example: index, showSign: true });
      assert.doesNotMatch(turn.answer, losesConversation, prompt + ' → ' + input);
      assert.equal(turn.topic, entry.topic, prompt);
      assert.notEqual(turn.prompt, prompt, prompt + ' should move to the next turn');
    }
  }
});

test('Shoko’s suggested replies lead to working turns across the library topics', () => {
  const starts = messengerTopics.map(topic => messengerReply('Let’s talk about ' + messengerTopicLabel(topic), openingTurn));
  starts.push(...['Do you go at school?', 'Can you help me with my homework?',
    'What pet would you get?', 'Who is to your right?', 'Can we meet tomorrow?'].map(input => messengerReply(input, openingTurn)));
  const visited = new Set();
  const follow = (turn, remaining) => {
    const choices = turn.choices ?? [];
    const key = JSON.stringify([turn.topic, turn.exchange, turn.prompt, turn.pendingTopic, turn.chooseTopic, choices]);
    if (!remaining || visited.has(key)) return;
    visited.add(key);
    for (const choice of choices) {
      const reply = messengerReply(choice, turn);
      assert.ok(reply.answer || reply.showSign || reply.replySign, choice);
      assert.doesNotMatch(reply.answer, losesConversation, (turn.prompt ?? turn.answer) + ' → ' + choice);
      follow(reply, remaining - 1);
    }
  };
  for (const start of starts) follow(start, 7);
});

test('typing suggestions combine contextual chat phrases with matching Sign Library entries', () => {
  const practice = { topic: 'Animals', answer: 'Would you like to keep practicing?', choices: ['Another example', 'Change topic'] };
  const ready = 'I’ll let you know when I’m ready.';
  const suggested = replySuggestions(practice);
  assert.ok(suggested.some(({ text, kind }) => text === ready && kind === 'Chat phrase'));
  assert.equal(suggested.filter(({ text }) => /example/i.test(text)).length, 1);
  assert.equal(replySuggestions(practice, 'I’ll let')[0].text, ready);
  assert.equal(replySuggestions(practice, 'ready')[0].text, ready);
  assert.ok(userTurnMedia(messengerReply(ready, practice), practice).parts?.[0].clip);
  assert.match(messengerReply(ready, practice).answer, /Take your time/);

  const animal = messengerReply('What pet would you choose?', openingTurn);
  const cat = replySuggestions(animal, 'cat');
  assert.ok(cat.some(({ text, kind }) => text === 'Cat' && kind === 'Sign Library word'));
  assert.ok(cat.some(({ kind }) => kind === 'Sign Library sentence'));
  const dog = replySuggestions(animal, 'dog');
  assert.ok(dog.some(({ text, kind }) => text === 'I’d choose a dog.' && kind === 'Chat phrase'));
  assert.ok(dog.some(({ text }) => text === 'Dog'));

  for (const [topic, phrase] of [['School', 'I enjoy reading at school.'], ['Holidays', 'I’d rather visit family.'],
    ['Food', 'Yes, please.'], ['Feelings', 'I feel happy.'], ['Baby & Care', 'I think the baby needs milk.']]) {
    const turn = messengerReply('Let’s talk about ' + topic, openingTurn);
    assert.ok(replySuggestions(turn).some(({ text, kind }) => text === phrase && kind === 'Chat phrase'), topic);
    assert.ok(replySuggestions(turn, 'This wording does not match a canned phrase').some(({ text }) => text === phrase), topic);
  }
  const switchTopic = { ...animal, pendingTopic: 'Holidays' };
  assert.deepEqual(replySuggestions(switchTopic).map(({ text }) => text), ['Yes, let’s switch', 'Keep talking']);
});

test('the Feelings suggestions continue the current subject or let the learner pause', () => {
  const start = messengerReply('Let’s talk about Feelings', openingTurn);
  const tired = messengerReply('I feel tired.', start);
  assert.deepEqual(replySuggestions(tired).slice(0, 2).map(({ text }) => text), ['Talk about it', 'Take a break']);
  assert.ok(replySuggestions(tired, 'rea').slice(0, 2).some(({ text }) => text === 'Read'));
  for (const input of ['Talk about it', 'Let’s talk about it', 'Could we talk about that?', 'I’d like to talk about what happened']) {
    const next = messengerReply(input, tired);
    assert.equal(next.topic, 'Feelings');
    assert.equal(next.chooseTopic, undefined);
    assert.equal(next.prompt, 'What happened?');
    assert.match(messengerReply('I had an argument with a friend', next).answer, /How are you feeling about it now/);
  }
  assert.match(messengerReply('Take a break', tired).answer, /Take your time/);
  const switchTopic = messengerReply('Can we talk about cars?', tired);
  assert.equal(switchTopic.chooseTopic, true);
  assert.deepEqual(replySuggestions(switchTopic, 'school'), [{ text: 'School', kind: 'Sign Library word' }]);
});

test('example and topic invitations show Shoko animations and accept both choices', () => {
  const previous = { ...openingTurn, entryId: 'student', prompt: 'Are you a new student?' };
  const examples = messengerReply('Yes', previous);
  const clips = reply => shokoReplyParts(reply.answer).map(part => part.clip?.file).filter(Boolean);
  assert.match(examples.answer, /try another example/i);
  assert.ok(clips(examples).includes('messenger-drafts/shoko-keep-practicing.webp'));
  assert.equal(messengerReply('Yes', examples).showSign, true);
  assert.equal(messengerReply('Another example', examples).showSign, true);
  for (const next of [messengerReply('No', previous), messengerReply('No', examples), messengerReply('Another topic', examples)]) {
    assert.equal(next.chooseTopic, true);
    assert.ok(clips(next).includes('messenger-drafts/shoko-next-topic.webp'));
    for (const topic of messengerTopics) {
      assert.equal(messengerReply(messengerTopicLabel(topic), next).topic, topic);
    }
  }
});

test('a new lunch question answers directly and continues into food, friends, time, and routine', () => {
  const saved = { ...openingTurn, prompt: 'Would you like to try another example?',
    answer: 'Thanks for telling me. Would you like to try another example?' };
  const choose = messengerReply('Can we change topic?', openingTurn);
  for (const previous of [saved, choose]) {
    for (const input of ['Did you already take a lunch?', 'Have you had lunch yet?', 'Did you eat lunch already?',
      'You already ate lunch?', 'Did you have anything for lunch?', 'Did you take your lunch at school?']) {
      const lunch = messengerReply(input, previous);
      assert.match(lunch.answer, /I had rice.*What did you bring for lunch/, input);
      assert.equal(lunch.topic, 'Food', input);
      assert.equal(lunch.pendingTopic, undefined);
      assert.ok(shokoReplyParts(lunch.answer).some(part => part.clip?.file.endsWith('/lunch-bring.webp')));
      assert.match(messengerReply('Not yet', lunch).answer, /would you like to eat/);
      let turn = lunch;
      for (const [answer, next] of [['Chicken and rice', /drink with lunch/], ['Water', /Who do you eat with/],
        ['With my friend', /What time/], ['At noon', /do after lunch/], ['I read a book', /What kind of book/]]) {
        turn = messengerReply(answer, turn);
        assert.match(turn.answer, next, input + ' → ' + answer);
        assert.equal(turn.topic, 'Food');
      }
    }
  }
  const school = messengerReply('Do you go to school?', openingTurn);
  const linked = messengerReply('Have you had lunch at school?', school);
  assert.equal(linked.topic, school.topic);
  assert.equal(linked.conversationContext.place, 'school');
  assert.match(messengerReply('What would you bring for lunch?', saved).answer, /rice for lunch/);
  const holiday = messengerReply('What do you do for Christmas?', saved);
  assert.equal(holiday.topic, 'Holidays');
  assert.match(holiday.answer, /visit with family/);
});

test('lunch answers and follow-up questions keep the two sides of the meal conversation separate', () => {
  const lunch = messengerReply('Did you already take a lunch?', messengerReply('Let’s talk about Food', openingTurn));
  for (const input of ['only rice?', 'Just rice?', 'Was it only rice?', 'Anything else?']) {
    const reply = messengerReply(input, lunch);
    assert.match(reply.answer, /I mentioned rice/);
    assert.equal(reply.details.lunchFood, undefined);
    assert.equal(reply.prompt, lunch.prompt);
  }
  for (const input of ['only rice', 'I just brought rice.', 'Cooked adobo and rice', 'Biscuits', 'I packed biscuits for lunch']) {
    const meal = messengerReply(input, lunch);
    assert.match(meal.details.lunchFood, /rice|biscuits/i);
    assert.match(meal.prompt, /drink with lunch/);
    const water = messengerReply('Water', meal, 'water');
    assert.match(water.answer, new RegExp(meal.details.lunchFood));
    assert.match(water.prompt, /Who do you eat with/);
  }
  const oldPairing = { topic: 'Food', exchange: 'food-meal', question: 'Water', prompt: 'What do you usually eat with it?',
    answer: 'That sounds good with lunch. What do you usually eat with it?' };
  const biscuits = messengerReply('biscuits', oldPairing);
  assert.match(biscuits.answer, /biscuits with water/);
  assert.match(biscuits.prompt, /home or at school/);
  const oldLoop = { topic: 'Food', question: 'biscuits', exchange: 'food-drink',
    answer: 'I see what you have in mind. What would you like to drink with it?' };
  const recovered = messengerReply('Water', oldLoop, 'water');
  assert.match(recovered.answer, /with your biscuits/);
  assert.match(recovered.prompt, /Who do you eat with/);
});

test('remembered details carry through topic changes, saved turns, and vocabulary examples', () => {
  const steps = [
    'Can we switch to Food?', 'Did you already take a lunch?', 'biscuits', 'a glass of water',
    'With my friend', '12:30', 'I read a book', 'Can we switch to Time?', 'Can we meet tomorrow?',
    'morning', 'library', 'Can we switch to Holidays?', 'Visit family', 'Yes', 'My sister',
    'Can we switch to Animals?', 'I saw two ducks at the park', 'Swimming', 'Yesterday', 'A little while',
  ];
  let turn = openingTurn;
  const failed = /I didn’t catch|outside the topics|Do you mean the sign/i;
  for (const input of steps) {
    turn = messengerReply(input, JSON.parse(JSON.stringify(turn)));
    assert.doesNotMatch(turn.answer, failed, input);
  }
  for (const [input, remembered] of [
    ['What did I say I brought for lunch?', /biscuits/], ['What did I say I drank?', /water/],
    ['Who did I eat lunch with?', /friend/], ['When did I say I eat lunch?', /12:30/],
    ['Where did I say we should meet?', /library/], ['What time did I pick for our meeting?', /morning/],
    ['Do you remember my holiday plan?', /visit family/i], ['Who did I say the gift was for?', /my sister/i],
    ['What animal did I say I saw?', /two ducks/], ['Do you remember what the ducks were doing?', /swimming/],
  ]) {
    const recall = messengerReply(input, turn);
    assert.match(recall.answer, remembered, input);
    assert.equal(recall.prompt, turn.prompt, input);
  }
  const example = messengerReply('Show me an example using Teacher', turn);
  assert.match(messengerReply('What did I say I drank?', example).answer, /water/);
});

test('a name answers the lunch companion question and keeps the meal and drink in memory', () => {
  let turn = messengerReply('Did you already take a lunch?', messengerReply('Let’s talk about Food', openingTurn));
  turn = messengerReply('Biscuits', turn);
  turn = messengerReply('Water', turn, 'water');
  for (const input of ['Mia', 'with Mia', 'My younger cousin', 'My classmates', 'By myself', 'She’s my younger cousin']) {
    const next = messengerReply(input, JSON.parse(JSON.stringify(turn)));
    assert.match(next.answer, /What time do you usually have lunch\?/, input);
    assert.doesNotMatch(next.answer, /drink with lunch/i);
    assert.equal(next.details.lunchDrink, 'water');
    assert.equal(next.details.lunchFood, 'biscuits');
    assert.ok(next.details.lunchCompanion, input);
    const after = messengerReply('Noon', next);
    assert.match(after.prompt, /after lunch/);
    assert.match(messengerReply('What did I say I drank?', after).answer, /water/);
  }
});

test('scripted questions skip known details and use the next relevant question', () => {
  const food = messengerReply('Let’s talk about Food', openingTurn);
  const saved = { ...food, question: 'Water', prompt: 'Who do you eat with?', answer: 'Who do you eat with?',
    details: { lunchFood: 'biscuits', lunchDrink: 'water', lunchTime: 'noon' } };
  const lunch = messengerReply('Mia', saved);
  assert.match(lunch.answer, /mentioned noon.*after lunch/);
  assert.doesNotMatch(lunch.answer, /What time do you usually have lunch\?/);
  const repeated = messengerReply('Did you already take a lunch?', { ...lunch, details: { ...lunch.details, afterLunch: 'reading' } });
  assert.match(repeated.answer, /mentioned biscuits/);
  assert.doesNotMatch(repeated.answer, /What did you bring|What do you usually like to drink|Who do you eat with/);
  assert.deepEqual(repeated.choices, ['Another example', 'Change topic']);

  const school = messengerReply('Let’s talk about School', openingTurn);
  const programming = messengerReply('Programming', messengerReply('Learning', school));
  const withFriend = messengerReply('With a classmate', programming);
  const later = messengerReply('Do you go to school?', { ...withFriend, details: { ...withFriend.details, schoolActivity: 'learning' } });
  assert.match(later.answer, /mentioned learning/);
  assert.match(later.prompt, /help each other with homework/);
  assert.doesNotMatch(later.answer, /What do you enjoy learning about\?/);

  const example = messengerReply('Another example', repeated);
  assert.ok(example.showSign);
  const answered = { ...saved, details: { ...saved.details, lunchCompanion: 'Mia' } };
  assert.equal(messengerReply('Repeat that', answered).answer, saved.answer);
  assert.match(messengerReply('I don’t know', saved).answer, /Who do you eat with/);
});

test('greeting answers and animal preferences do not restart earlier questions', () => {
  const greeting = messengerReply('Let’s talk about Greetings', openingTurn);
  const happy = messengerReply('I feel happy', greeting);
  assert.match(happy.prompt, /practice that sign/);
  assert.equal(happy.details.feelingToday, 'I feel happy');
  const again = messengerReply('Hello', happy);
  assert.match(again.answer, /Earlier you said/);
  assert.match(again.prompt, /What happened today/);

  const cat = messengerReply('What pet would you choose?', openingTurn);
  const dog = messengerReply('What about a dog?', cat);
  const preference = messengerReply('They’re friendly', dog);
  assert.match(preference.prompt, /practice the two animal signs/);
  assert.match(messengerReply('Do you remember what I liked about dogs?', preference).answer, /friendly/);
  const backToDog = messengerReply('What about a dog?', messengerReply('Can we compare them?', preference));
  assert.match(backToDog.answer, /friendly/);
  assert.doesNotMatch(backToDog.answer, /What do you like about dogs\?/);
});

test('a meal acknowledgment and its signed follow-up keep their own meanings', () => {
  let turn = messengerReply('Let’s talk about Food', openingTurn);
  for (const input of ['What do you usually have for lunch?', 'Yes, please', 'Water', 'Ramen']) {
    turn = messengerReply(input, turn);
  }
  const parts = shokoReplyParts(turn.answer);
  assert.deepEqual(parts.map(({ text, clip }) => [text, clip?.file]), [
    ['So you have ramen with water.', undefined],
    ['Do you usually have lunch at home or at school?', 'messenger-drafts/shoko-meal-location.webp'],
  ]);
  assert.equal(parts[1].clip.label, parts[1].text);
});

test('a short acknowledgment keeps the meeting question and a where follow-up asks Shoko for a suggestion', () => {
  const time = messengerReply('Can we meet tomorrow?', openingTurn);
  const place = messengerReply('Morning', time);
  for (const input of ['sure', 'Okay', 'Got it', 'yes']) {
    const next = messengerReply(input, place, input === 'yes' ? 'yes' : undefined);
    assert.equal(next.prompt, place.prompt);
    assert.equal(next.answer.split(place.prompt).length, 2);
    assert.equal(next.details.meetingPlace, undefined);
    assert.equal(next.exchange, 'time-place');
    assert.equal(next.showSign, undefined);
    for (const wording of ['i mean where?', 'Where exactly?', 'Where should we meet?', 'You choose']) {
      const suggestion = messengerReply(wording, next);
      assert.match(suggestion.answer, /meet at the library in our practice chat/i, wording);
      assert.equal(suggestion.details.meetingPlace, undefined, wording);
      assert.equal(suggestion.topic, 'Time');
      const agreed = messengerReply('Sure', suggestion);
      assert.equal(agreed.details.meetingPlace, 'the library');
      assert.match(agreed.prompt, /if one of us is late/);
      const declined = messengerReply('Somewhere else', suggestion);
      assert.equal(declined.prompt, place.prompt);
      assert.equal(messengerReply('Park', declined).details.meetingPlace, 'Park');
    }
  }
  const vocabulary = messengerReply('Show me the sign for Where', place);
  assert.match(vocabulary.answer, /Where is in the Sign Library/);
  assert.equal(vocabulary.prompt, place.prompt);
});

test('acknowledgments keep open prompts in other topics and yes still answers a closed question', () => {
  const prompts = [
    ['School', 'What do you like doing at school?', 'school-activity', 'Learning', /learning about/],
    ['Food', 'Who do you eat with?', 'lunch-company', 'Mia', /What time/],
    ['Holidays', 'Who would you invite?', 'holiday-invite', 'My cousins', /do together at the party/],
    ['Greetings', 'How are you feeling today?', 'greet', 'Pretty good', /glad to hear/],
    ['People', 'When did you last do that together?', undefined, 'Yesterday', /keep practicing|doing together/],
  ];
  for (const [topic, prompt, exchange, input, expected] of prompts) {
    const previous = { topic, answer: prompt, prompt, exchange };
    const ack = messengerReply('Sure', previous);
    assert.equal(ack.prompt, prompt);
    assert.equal(ack.showSign, undefined);
    assert.deepEqual(ack.details, {});
    assert.match(messengerReply(input, ack).answer, expected);
  }
  const offer = messengerReply('Let’s talk about Food', openingTurn);
  assert.match(messengerReply('Sure', offer).answer, /Here you go/);
  const time = messengerReply('Can we meet tomorrow?', openingTurn);
  const needsTime = messengerReply('Sure', time);
  assert.deepEqual(needsTime.choices, ['Morning', 'Later']);
  assert.equal(needsTime.details.meetingTime, undefined);
  assert.equal(messengerReply('Morning', needsTime).prompt, 'Where would you like to meet?');
});
