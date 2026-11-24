import assert from 'node:assert/strict';
import test from 'node:test';
import { replyToShoko } from './shoko-guide.mjs';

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
