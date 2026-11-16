const byId = id => document.getElementById(id);
const topicParam = new URLSearchParams(location.search).get('topic');
const labels = { People: 'Family & Friends', Food: 'Food & Drink', Needs: 'Asking for Help', Numbers: 'Numbers 1–10' };
const topicLabel = topic => labels[topic] ?? topic;
const topics = ['All', ...new Set(catalog.entries.map(entry => entry.topic))];
const tones = ['mint', 'rose', 'lilac', 'sand'];
const meanings = {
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
const numberExamples = ['I have 1 notebook.', 'We need 2 chairs.', 'She brought 3 apples.',
  'There are 4 cups on the table.', 'I found 5 pencils.', 'We planted 6 seeds.',
  'There are 7 days in a week.', 'He counted 8 shells.', 'We have 9 books to return.',
  'The class needs 10 name tags.'];

function node(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function button(label, action) {
  const element = node('button', label);
  element.type = 'button';
  element.addEventListener('click', action);
  return element;
}

function examplesFor(entry) {
  if (entry.topic !== 'Numbers') return sentenceExamples[entry.id] ?? [];
  const number = Number(entry.word);
  const quantity = noun => number + ' ' + noun + (number === 1 ? '' : 's');
  return [numberExamples[number - 1], 'We need ' + quantity('ticket') + '.',
    'Could I have ' + quantity('cup') + '?', 'I brought ' + quantity('apple') + '.',
    'There ' + (number === 1 ? 'is ' : 'are ') + quantity('seat') + ' left.'];
}

function showExamples(container, entries, heading, { choose, linkTo, active = -1, query = '', hint = true } = {}) {
  const examples = entries.map(entry => examplesFor(entry).map((sentence, index) => ({entry, sentence, index}))
    .filter(({sentence}) => !query || (entry.word + ' ' + sentence).toLowerCase().includes(query)));
  const items = [];
  for (let round = 0; round < 5 && items.length < 5; round++) {
    for (const group of examples) if (group[round] && items.length < 5) items.push(group[round]);
  }
  container.hidden = items.length === 0;
  container.replaceChildren();
  if (!items.length) return;

  const list = node('ol', '', 'sentence-example-list');
  const controls = items.map((example, index) => {
    const control = choose ? button('', () => {
      controls.forEach((item, key) => item.setAttribute('aria-pressed', String(key === index)));
      choose(example.sentence);
    }) : node('a');
    if (choose) control.setAttribute('aria-pressed', String(index === active));
    else control.href = linkTo(example);
    control.className = 'sentence-example-control';
    const number = node('span', String(index + 1), 'sentence-example-number');
    number.setAttribute('aria-hidden', 'true');
    control.append(number, node('span', example.sentence));
    list.append(node('li'));
    list.lastChild.append(control);
    return control;
  });
  container.append(node(choose ? 'h3' : 'h2', heading));
  if (hint) container.append(node('p', 'Choose an English example to open it in the sign viewer.', 'muted'));
  container.append(list);
}

function topicButtons(group, topics, selected, label, choose) {
  group.replaceChildren(...topics.map((topic, index) => {
    const control = button(label(topic), () => {
      for (const item of group.children) item.setAttribute('aria-pressed', String(item === control));
      choose(topic);
    });
    control.classList.add(tones[index % tones.length]);
    control.setAttribute('aria-pressed', String(topic === selected));
    return control;
  }));
}

function setupLibrary() {
  let selected = topics.includes(topicParam) ? topicParam : 'All';
  const state = new URLSearchParams(location.search);
  const initialPage = Number(state.get('page'));
  let page = Number.isSafeInteger(initialPage) && initialPage > 0 ? initialPage - 1 : 0;
  const search = byId('library-search');
  search.value = state.get('q') ?? '';
  const results = byId('library-results');
  const perPage = 8;

  function render() {
    const query = search.value.trim().toLowerCase();
    const matching = catalog.entries.filter(entry => {
      const text = (entry.word + ' ' + (meanings[entry.id] ?? '')).toLowerCase();
      return (selected === 'All' || entry.topic === selected) && text.includes(query);
    });
    const pages = Math.max(1, Math.ceil(matching.length / perPage));
    page = Math.min(page, pages - 1);
    byId('result-title').textContent = selected === 'All' ? 'All signs' : topicLabel(selected);
    byId('library-count').textContent = matching.length + (matching.length === 1 ? ' entry' : ' entries');
    byId('number-practice').hidden = selected !== 'Numbers';
    byId('library-pages').hidden = pages < 2;
    byId('library-page').textContent = 'Page ' + (page + 1) + ' of ' + pages;
    byId('library-prev').disabled = page === 0;
    byId('library-next').disabled = page >= pages - 1;
    results.replaceChildren();
    if (!matching.length) {
      results.append(node('p', 'No matches. Try a different search or topic.'));
      return;
    }

    const grid = node('div', '', 'word-grid');
    for (const entry of matching.slice(page * perPage, (page + 1) * perPage)) {
      const link = node('a', '', 'button word-link');
      const details = node('span', '', 'word-label');
      details.append(node('strong', entry.word));
      if (selected === 'All') details.append(node('small', topicLabel(entry.topic)));
      link.append(details);
      link.style.setProperty('--word-tint', 'var(--' + tones[(topics.indexOf(entry.topic) - 1) % tones.length] + ')');
      const params = new URLSearchParams({ id: entry.id, topic: selected, q: search.value.trim(), page: page + 1 });
      link.href = 'word.html?' + params;
      grid.append(link);
    }
    results.append(grid);
  }

  topicButtons(byId('library-topics'), topics, selected, topic => topic === 'All' ? 'All topics' : topicLabel(topic), topic => {
    selected = topic;
    page = 0;
    update();
  });
  function renderExamples() {
    const entries = catalog.entries.filter(entry => entry.topic === selected);
    showExamples(byId('library-examples'), entries, topicLabel(selected) + ' · Example sentences', {
      linkTo: ({ entry, index }) => 'word.html?' + new URLSearchParams({
        id: entry.id, example: index + 1, topic: selected, q: search.value.trim(), page: page + 1
      })
    });
  }
  function update() {
    render();
    renderExamples();
  }
  search.addEventListener('input', () => { page = 0; update(); });
  byId('library-prev').addEventListener('click', () => { page--; update(); });
  byId('library-next').addEventListener('click', () => { page++; update(); });
  update();
}

function setupSentences() {
  const params = new URLSearchParams(location.search);
  let selected = topics.includes(topicParam) ? topicParam : 'All';
  const search = byId('sentence-search');
  const results = byId('sentence-results');
  search.value = params.get('q') ?? '';

  function render() {
    const query = search.value.trim();
    const entries = catalog.entries.filter(entry => selected === 'All' || entry.topic === selected);
    showExamples(results, entries, selected === 'All' ? 'Example sentences' : topicLabel(selected) + ' examples', {
      hint: false,
      query: query.toLowerCase(),
      linkTo: ({entry, index}) => 'word.html?' + new URLSearchParams({
        id: entry.id, example: index + 1, topic: selected, q: query, from: 'sentences'
      })
    });
    byId('sentence-empty').hidden = !results.hidden;
  }

  topicButtons(byId('sentence-topics'), topics, selected, topic => topic === 'All' ? 'All topics' : topicLabel(topic), topic => {
    selected = topic;
    render();
  });
  search.addEventListener('input', render);
  render();
}

const shapeUrl = letter => 'https://upload.wikimedia.org/wikipedia/commons/' + catalog.alphabet[letter];

function setupWord() {
  const params = new URLSearchParams(location.search);
  const entry = catalog.entries.find(item => item.id === params.get('id'));
  if (!entry) {
    byId('word-missing').hidden = false;
    return;
  }
  const initialExample = Number(params.get('example')) - 1;
  params.delete('id');
  params.delete('example');
  const fromSentences = params.get('from') === 'sentences';
  params.delete('from');
  const back = byId('word-back');
  back.href = (fromSentences ? 'sentences.html?' : 'library.html?') + params;
  if (fromSentences) back.textContent = '← Back to Sentences';
  byId('word-title').textContent = entry.word;
  byId('word-topic').textContent = topicLabel(entry.topic);
  byId('word-topic').hidden = false;
  document.title = entry.word + ' | Silent Gesture';
  const meaning = byId('word-meaning');
  meaning.textContent = meanings[entry.id] ?? '';
  meaning.hidden = !meaning.textContent;
  const related = byId('word-related');
  related.hidden = false;
  related.href = 'sentences.html?topic=' + encodeURIComponent(entry.topic);
  byId('word-entry').hidden = false;

  if (entry.reviewed && entry.video && entry.language) {
    const video = byId('word-video');
    const status = byId('word-video-status');
    video.src = entry.video;
    video.hidden = false;
    video.setAttribute('aria-label', entry.word + ' in ' + entry.language);
    status.textContent = entry.language + ' demonstration';
    video.addEventListener('error', () => {
      status.textContent = 'The recording could not load.';
      video.hidden = true;
    });
  }

  const letters = [];
  const spellingPanel = byId('word-spell');
  const signView = byId('word-sign-view');
  const spellView = byId('word-spell-view');

  const image = byId('word-handshape');
  const previous = byId('word-letter-back');
  const next = byId('word-letter-next');
  const letterGroup = byId('word-letters');
  let position = 0;
  function showLetter(index) {
    position = index;
    const letter = letters[index];
    image.alt = 'ASL handshape for ' + letter;
    image.hidden = false;
    byId('word-art-missing').hidden = true;
    image.src = shapeUrl(letter);
    byId('word-letter-label').textContent = letter + ' · Letter ' + (index + 1) + ' of ' + letters.length;
    byId('word-motion').hidden = !['J', 'Z'].includes(letter);
    previous.disabled = index === 0;
    next.disabled = index === letters.length - 1;
    for (const tile of letterGroup.querySelectorAll('button')) {
      tile.setAttribute('aria-pressed', String(Number(tile.dataset.letterIndex) === index));
    }
  }

  image.addEventListener('error', () => {
    image.hidden = true;
    byId('word-art-missing').hidden = false;
  });
  function setSpelling(text) {
    letters.length = 0;
    letterGroup.replaceChildren();
    for (const [wordIndex, word] of text.toUpperCase().split(/\s+/).entries()) {
      const group = node('span', '', 'spelling-word');
      for (const letter of word) {
        if (!Object.hasOwn(catalog.alphabet, letter)) continue;
        const index = letters.length;
        letters.push(letter);
        const tile = button(letter, () => showLetter(index));
        tile.dataset.letterIndex = index;
        tile.setAttribute('aria-label', letter + ', word ' + (wordIndex + 1) + ', letter ' + (index + 1));
        group.append(tile);
      }
      if (group.children.length) letterGroup.append(group);
    }
    spellView.hidden = letters.length === 0;
    position = 0;
    byId('word-spell-note').hidden = !/\d/.test(text);
    if (letters.length && !spellingPanel.hidden) showLetter(0);
  }

  previous.addEventListener('click', () => showLetter(position - 1));
  next.addEventListener('click', () => showLetter(position + 1));
  function showSpelling(enabled) {
    enabled = enabled && letters.length > 0;
    byId('word-sign').hidden = enabled;
    byId('word-spell').hidden = !enabled;
    signView.setAttribute('aria-pressed', String(!enabled));
    spellView.setAttribute('aria-pressed', String(enabled));
    if (enabled) {
      const video = byId('word-video');
      if (!video.paused) video.pause();
      showLetter(position);
    }
  }
  signView.addEventListener('click', () => showSpelling(false));
  spellView.addEventListener('click', () => showSpelling(true));
  const video = byId('word-video');
  const status = byId('word-video-status');
  const wordHasVideo = !video.hidden;
  const wordStatus = status.textContent;
  const prompt = byId('word-current-text');
  const reset = byId('word-reset');
  const signHeading = byId('word-sign-heading');

  function selectText(sentence) {
    const example = Boolean(sentence);
    if (!video.paused) video.pause();
    video.hidden = example || !wordHasVideo;
    status.textContent = example ? 'A signed recording for this sentence is pending.' : wordStatus;
    signHeading.textContent = example ? 'Watch the signed sentence' : 'Watch the full sign';
    signView.textContent = example ? 'Sentence sign' : 'Word sign';
    prompt.textContent = sentence || entry.word;
    byId('word-selection').hidden = !example;
    reset.hidden = !example;
    setSpelling(sentence || entry.word);
    if (!letters.length) showSpelling(false);
  }

  function renderExamples(active = -1) {
    showExamples(byId('word-examples'), [entry], 'Example sentences', {
      active,
      hint: false,
      choose: sentence => {
        selectText(sentence);
        prompt.focus();
      }
    });
  }

  const selectedExample = examplesFor(entry)[initialExample];
  selectText(selectedExample);
  renderExamples(selectedExample ? initialExample : -1);
  if (fromSentences && selectedExample) showSpelling(true);
  reset.addEventListener('click', () => {
    selectText();
    renderExamples();
    signView.focus();
  });
}

function setupAlphabet() {
  const grid = byId('letters');
  const image = byId('letter-image');
  function show(letter, active) {
    for (const control of grid.children) control.setAttribute('aria-pressed', String(control === active));
    image.alt = 'ASL handshape for ' + letter;
    image.src = shapeUrl(letter);
    byId('letter-name').textContent = letter;
    byId('motion-note').hidden = !['J', 'Z'].includes(letter);
  }
  for (const letter of Object.keys(catalog.alphabet)) {
    const control = button(letter, () => show(letter, control));
    grid.append(control);
  }
  show('A', grid.firstElementChild);
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const pick = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[pick]] = [copy[pick], copy[index]];
  }
  return copy;
}

function setupPractice() {
  const pool = Object.keys(catalog.alphabet).filter(letter => !['J', 'Z'].includes(letter));
  const image = byId('round-image');
  const title = byId('round-title');
  const feedback = byId('round-feedback');
  const answers = byId('answers');
  const next = byId('round-next');
  const retry = byId('round-retry');
  let deck = [], missed = [], position = 0, score = 0, skipped = 0, mode = 'cards', answered = false;

  function render() {
    const letter = deck[position];
    byId('round-task').hidden = !letter;
    byId('round-progress').max = deck.length;
    byId('round-progress').value = letter ? position + 1 : deck.length;
    next.hidden = true;
    retry.hidden = Boolean(letter) || missed.length === 0;
    title.textContent = letter ? (mode === 'quiz' ? 'Question ' : 'Card ') + (position + 1) + ' of ' + deck.length : 'Round complete';
    if (letter) feedback.textContent = '';
    else {
      const attempted = deck.length - skipped;
      const summary = mode === 'quiz' ? score + ' of ' + attempted + ' recognized' : attempted + ' cards reviewed';
      feedback.textContent = summary + (skipped ? ' · ' + skipped + ' skipped' : '');
    }
    if (letter) {
      answered = false;
      function reveal(choice) {
        if (answered) return;
        answered = true;
        if (mode === 'quiz') {
          if (choice === letter) score++;
          else missed.push(letter);
        }
        feedback.textContent = mode === 'cards' ? 'The letter is ' + letter + '.' : choice === letter ? 'Correct — ' + letter + '.' : 'The correct letter is ' + letter + '.';
        for (const control of answers.children) control.disabled = true;
        next.hidden = false;
        next.focus();
      }
      const options = shuffled([letter, ...shuffled(pool.filter(item => item !== letter)).slice(0, 3)]);
      answers.replaceChildren(...(mode === 'cards' ? [button('Reveal letter', () => reveal())] : options.map(option => button(option, () => reveal(option)))));
      for (const control of answers.children) control.disabled = true;
      image.hidden = false;
      byId('round-missing').hidden = true;
      image.src = shapeUrl(letter);
      next.textContent = position + 1 === deck.length ? 'Finish round' : 'Next';
    }
    title.focus();
  }

  image.addEventListener('load', () => {
    if (!answered) for (const control of answers.children) control.disabled = false;
  });
  image.addEventListener('error', () => {
    image.hidden = true;
    byId('round-missing').hidden = false;
    if (!answered) {
      skipped++;
      answered = true;
    }
    next.hidden = false;
  });
  function start(letters) {
    deck = letters;
    missed = [];
    position = 0;
    score = 0;
    skipped = 0;
    byId('round-view').hidden = false;
    render();
  }
  byId('practice-settings').addEventListener('submit', event => {
    event.preventDefault();
    mode = byId('mode').value;
    start(shuffled(pool).slice(0, Number(byId('length').value)));
  });
  next.addEventListener('click', () => { position++; render(); });
  retry.addEventListener('click', () => start(shuffled(missed)));
  byId('print-sheet').addEventListener('click', () => window.print());
}

if (byId('library-topics')) setupLibrary();
if (byId('word-entry')) setupWord();
if (byId('sentence-topics')) setupSentences();
if (byId('letters')) {
  setupAlphabet();
  setupPractice();
}
