import digit0 from '../../public/assets/asl-number-0.png';
import digit1 from '../../public/assets/asl-number-1.png';
import digit2 from '../../public/assets/asl-number-2.png';
import digit3 from '../../public/assets/asl-number-3.png';
import digit4 from '../../public/assets/asl-number-4.png';
import digit5 from '../../public/assets/asl-number-5.png';
import digit6 from '../../public/assets/asl-number-6.png';
import digit7 from '../../public/assets/asl-number-7.png';
import digit8 from '../../public/assets/asl-number-8.png';
import digit9 from '../../public/assets/asl-number-9.png';
import { catalog, examplesFor, meanings, sentenceCompletion, topicLabel } from '../library/sign-examples.mjs';
import React, { useEffect, useRef, useState } from 'react';
import { NotebookCover } from './notebook-design.jsx';
import { handshapeFiles, handshapeUrl } from '../library/asl-alphabet.mjs';
import { hasReviewedRecording, numberSigns } from '../library/sign-library.mjs';

const letters = Object.keys(handshapeFiles);
const movingLetters = ['J', 'Z'];
const recognitionLetters = letters.filter(letter => !movingLetters.includes(letter));
const worksheetTopics = [...new Set(catalog.map(entry => entry.topic))]
  .filter(topic => topic !== 'Numbers')
  .map(topic => {
    const entries = catalog.filter(entry => entry.topic === topic);
    return { topic, entries, examples: entries.flatMap(entry =>
      examplesFor(entry).map((sentence, index) => ({ entry, sentence, index }))) };
  })
  .filter(({ entries, examples }) => entries.length >= 2 && examples.length > 0);

function makeWorksheet(previous) {
  const choices = worksheetTopics.filter(group => group.topic !== previous?.topic);
  const group = shuffled(choices)[0];
  const words = shuffled(group.entries).slice(0, 3);
  const example = shuffled(group.examples)[0];
  return { topic: group.topic, words, example };
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const pick = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[pick]] = [copy[pick], copy[index]];
  }
  return copy;
}

const similarLetters = ['AMNST', 'BDERU', 'CGOQ', 'HNUVR', 'FOW', 'IKLPY', 'KPVW', 'GHPQ'];

function answerChoices(letter) {
  const similar = [...new Set(similarLetters.filter(group => group.includes(letter)).join(''))]
    .filter(option => option !== letter);
  const other = recognitionLetters.filter(option => option !== letter && !similar.includes(option));
  return shuffled([letter, ...[...shuffled(similar), ...shuffled(other)].slice(0, 3)]);
}

function RoundCard({ letter, index, total, mode, options, onNext }) {
  const [imageStatus, setImageStatus] = useState('loading');
  const [answer, setAnswer] = useState(null);
  const [guess, setGuess] = useState('');
  const title = useRef(null);
  const next = useRef(null);
  const complete = answer !== null || imageStatus === 'error';
  useEffect(() => { title.current.focus(); }, []);
  useEffect(() => { if (answer !== null) next.current.focus(); }, [answer]);

  return <div className="sg-practice-round">
    <h3 ref={title} tabIndex={-1}>{mode === 'cards' ? 'Card' : 'Question'} {index + 1} of {total}</h3>
    <progress max={total} value={index + 1} aria-label="Round progress" />
    {imageStatus === 'error' ? <p role="status">Illustration unavailable. Skip this letter to continue.</p> : <>
      <div className="sg-practice-handshape"><img src={handshapeUrl(letter)} width="150" height="150" alt="ASL handshape to identify"
        onLoad={() => setImageStatus('ready')} onError={() => setImageStatus('error')} /></div>
      <p>Which letter is this?</p>
      {mode === 'recall' ? <form className="sg-practice-recall" onSubmit={event => {
        event.preventDefault();
        if (!complete && imageStatus === 'ready' && guess) setAnswer(guess);
      }}>
        <label>Your letter <input value={guess} maxLength={1} autoComplete="off" spellCheck={false}
          disabled={complete || imageStatus !== 'ready'}
          onChange={event => setGuess(event.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /></label>
        <button className="sg-secondary" type="submit" disabled={!guess || complete || imageStatus !== 'ready'}>Check answer</button>
      </form> : <div className="sg-practice-answers" role="group" aria-label="Answer choices">
        {(mode === 'quiz' ? options : ['Reveal letter']).map(option => <button key={option} type="button"
          data-result={complete && mode === 'quiz' ? option === letter ? 'correct' : option === answer ? 'missed' : undefined : undefined}
          disabled={imageStatus !== 'ready' || complete} onClick={() => setAnswer(option)}>{option}</button>)}
      </div>}
    </>}
    {answer !== null && <p className="sg-practice-feedback" role="status">
      {mode === 'cards' ? `The letter is ${letter}.` : answer === letter ? `Correct! This is ${letter}.` : `The correct letter is ${letter}.`}
    </p>}
    {complete && <button className="sg-primary" ref={next} type="button" onClick={() =>
      onNext(imageStatus === 'error' ? 'skipped' : mode === 'cards' || answer === letter ? 'correct' : 'missed')
    }>{imageStatus === 'error' ? 'Skip letter' : index + 1 === total ? 'Finish round' : 'Next letter'}</button>}
  </div>;
}

function SignMatch({ sentences }) {
  const [direction, setDirection] = useState('text');
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState(null);
  const cards = catalog.flatMap(entry => sentences
    ? examplesFor(entry).map((text, index) => ({
      text, entry, index, recording: entry.sentenceRecordings?.[text],
    }))
    : [{ text: entry.word, entry, recording: entry }]);
  const seenVideos = new Set();
  const seenText = new Set();
  const clips = cards.filter(({ recording, text }) => {
    if (!hasReviewedRecording(recording) || seenVideos.has(recording.video) || seenText.has(text)) return false;
    seenVideos.add(recording.video);
    seenText.add(text);
    return true;
  });

  const videoRound = direction !== 'text';
  const textCards = sentences ? cards.flatMap(card => {
    const completion = sentenceCompletion(card.text);
    return completion ? [{ ...card, ...completion }] : [];
  }) : cards.filter(card => card.entry.meaning || meanings[card.entry.id])
    .map(card => ({ ...card, prompt: card.entry.meaning ?? meanings[card.entry.id] }));

  function next() {
    const pool = videoRound ? clips : textCards;
    const correct = shuffled(pool.filter(card => card.text !== question?.correct.text))[0];
    if (!correct) return;
    const distractors = [...new Map(pool.filter(card => card.text !== correct.text)
      .map(card => [card.text, card])).values()];
    const options = shuffled([correct, ...shuffled(distractors).slice(0, 3)]);
    setQuestion({ correct, options });
    setAnswer(null);
  }
  const correct = question?.correct;
  const videoPrompt = direction === 'video-text';
  const player = (card, label) => <video key={card.recording.video} controls playsInline preload="metadata"
    src={card.recording.video} aria-label={label} />;
  const awaitingClips = videoRound && clips.length < 2;
  return <div className="sg-match">
    <fieldset className="sg-practice-modes">
      <legend>Choose an activity</legend>
      {[
        ['text', sentences ? 'Complete the sentence' : 'Match the meaning', 'Choose the best answer.'],
        ['video-text', 'Watch and identify', 'Watch a sign and choose the matching text.'],
        ['text-video', 'Read and match', 'Read a prompt and choose the matching video.'],
      ].map(([value, title, description]) => <label className="sg-practice-mode" key={value}>
        <input type="radio" name="sign-match-mode" checked={direction === value} onChange={() => {
          setDirection(value);
          setQuestion(null);
          setAnswer(null);
        }} />
        <strong>{title}</strong>
        <small>{description}</small>
        {value !== 'text' && clips.length < 2 && <small className="sg-match-status">Recordings pending</small>}
      </label>)}
    </fieldset>
    <div className="sg-practice-round sg-match-board" data-state={awaitingClips ? "pending" : correct ? "question" : "ready"}>
      {awaitingClips && <p role="status">This activity needs at least two reviewed clips in this collection. Select the text activity above to practice now.</p>}
    {correct && <div>
      <h3>{!videoRound ? sentences ? "Which word completes the sentence?" : "Which word matches this meaning?" : videoPrompt ? 'What did the signer say?' : 'Which video matches?'}</h3>
      {videoRound && videoPrompt ? player(correct, 'Question video') : <p className="sg-practice-feedback">{videoRound ? correct.text : correct.prompt}</p>}
      <div className="sg-practice-answers">
        {question.options.map((option, index) => <div key={option.text}>
          {videoRound && !videoPrompt && player(option, 'Video ' + (index + 1))}
          <button type="button" disabled={answer !== null}
            data-result={answer ? option === correct ? 'correct' : option === answer ? 'missed' : undefined : undefined}
            onClick={() => setAnswer(option)}>{!videoRound || videoPrompt ? option.text : 'Choose video ' + (index + 1)}</button>
        </div>)}
      </div>
      {answer && <p className="sg-match-feedback" data-result={answer === correct ? "correct" : "missed"} role="status">{answer === correct ? 'Correct!' : 'Correct answer: ' +
        (!videoRound || videoPrompt ? correct.text : 'Video ' + (question.options.indexOf(correct) + 1))}</p>}
    </div>}
      {!awaitingClips && (!correct || answer) && <button className="sg-primary" type="button" onClick={next}>
        {correct ? 'Next question' : 'Start practice'}
      </button>}
    </div>
  </div>;
}
function FingerspellingRound() {
  const [content, setContent] = useState('letters');
  const [round, setRound] = useState(null);
  const summary = useRef(null);
  const finished = round !== null && round.results.length === round.cards.length;
  useEffect(() => { if (finished) summary.current.focus(); }, [finished]);

  function start(mode, deck) {
    setRound(previous => ({
      id: (previous?.id ?? 0) + 1,
      mode,
      cards: deck.map(letter => ({
        letter,
        options: answerChoices(letter),
      })),
      results: [],
    }));
  }

  const index = round?.results.length ?? 0;
  const card = round?.cards[index];
  const skipped = round?.results.filter(result => result === 'skipped').length ?? 0;
  const correct = round?.results.filter(result => result === 'correct').length ?? 0;
  const missed = round?.cards.filter((_, index) => round.results[index] === 'missed').map(item => item.letter) ?? [];
  return <section id="round" className="sg-practice-panel" aria-labelledby="practice-round-title">
    <div className="sg-practice-round-intro">
      <h2 id="practice-round-title">Practice challenge</h2>
      <p>Practice letters, Sign Library words, or conversation sentences.</p>
    </div>
    <fieldset className="sg-practice-content">
      <legend>What do you want to practice?</legend>
      <div className="sg-practice-content-options">
        {[
          ['letters', 'Fingerspelling'],
          ['words', 'Sign Library words'],
          ['sentences', 'Conversation sentences'],
        ].map(([value, title]) => <label key={value}>
          <input type="radio" name="practice-content" checked={content === value} onChange={() => {
            setRound(null);
            setContent(value);
          }} />
          <span>{title}</span>
        </label>)}
      </div>
    </fieldset>
    {content !== 'letters' ? <SignMatch key={content} sentences={content === 'sentences'} /> :
    <form className="sg-practice-settings" onSubmit={event => {
      event.preventDefault();
      const settings = new FormData(event.currentTarget);
      start(settings.get('mode'), shuffled(recognitionLetters).slice(0, Number(settings.get('length'))));
    }}>
      <fieldset className="sg-practice-modes">
        <legend>Choose an activity</legend>
        {[
          ['cards', 'Flashcards', 'Reveal each letter at your pace.'],
          ['quiz', 'Multiple choice', 'Compare similar handshapes.'],
          ['recall', 'Type the letter', 'Recall the letter from memory.'],
        ].map(([mode, label, description]) => <label key={mode} className="sg-practice-mode">
          <input type="radio" name="mode" value={mode} defaultChecked={mode === 'quiz'} />
          <strong>{label}</strong>
          <small>{description}</small>
        </label>)}
      </fieldset>
      <div className="sg-practice-start">
        <label>Round length<select name="length" defaultValue="5"><option value="3">3 letters</option><option value="5">5 letters</option><option value="10">10 letters</option></select></label>
        <button className="sg-primary" type="submit">Start round</button>
      </div>
    </form>}
    {card && <RoundCard key={`${round.id}-${index}`} {...card} index={index} total={round.cards.length} mode={round.mode}
      onNext={result => setRound({ ...round, results: [...round.results, result] })} />}
    {finished && <div className="sg-practice-round">
      <h3 ref={summary} tabIndex={-1}>Round complete</h3>
      <p>{round.mode !== 'cards' ? `${correct} of ${index - skipped} recognized` : `${correct} cards reviewed`}
        {skipped > 0 && ` · ${skipped} skipped`}</p>
      {missed.length > 0 && <p>Review {missed.join(", ")} before your next round.</p>}
      {missed.length > 0 && <button className="sg-primary" type="button" onClick={() => start(round.mode, shuffled(missed))}>Retry missed letters</button>}
      {missed.length > 0 && <a className="sg-practice-review" href="/learn#alphabet">Open alphabet reference ↗</a>}
    </div>}
  </section>;
}

const numberHandshapes = [
  'Curve your fingers and thumb together to form an oval.',
  'Raise your index finger.',
  'Raise your index and middle fingers.',
  'Extend your thumb, index, and middle fingers.',
  'Raise all four fingers and tuck your thumb.',
  'Spread all five fingers.',
  'Touch your thumb to your pinky.',
  'Touch your thumb to your ring finger.',
  'Touch your thumb to your middle finger.',
  'Touch your thumb to your index finger.',
];

const numberImages = [digit0, digit1, digit2, digit3, digit4, digit5, digit6, digit7, digit8, digit9];

function NumberHandshape({ number, label }) {
  return <img className="sg-number-handshape" src={numberImages[number]} alt={label ?? ''} />;
}

export function NumbersReference() {
  const [selected, setSelected] = useState(0);
  const entry = numberSigns[selected];
  return <section className="sg-practice-panel sg-number-reference" aria-labelledby="practice-numbers-title">
    <h2 id="practice-numbers-title">ASL numbers 0–9</h2>
    <p>Choose a number to see its handshape. For 1–5 signed on their own, your palm often faces you. In a sequence such as a phone number, it usually faces outward.</p>
    <div className="alpha sg-number-grid">
      <div className="letters" role="group" aria-label="Choose an ASL number">
        {numberSigns.map(({ word, id }, index) => <button key={id} className="letter" type="button"
          aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <NumberHandshape number={index} />
          <span>{word}</span>
        </button>)}
      </div>
      <div className="detail alphabet-card">
        <p className="alphabet-selection" role="status">Selected number <strong>{selected}</strong></p>
        <div className="asl-preview">
          <NumberHandshape number={selected} label={`Handshape diagram for ASL number ${selected}`} />
        </div>
        <p>{numberHandshapes[selected]}</p>
        {hasReviewedRecording(entry) && <details key={entry.id}>
          <summary>Watch the {entry.language} recording</summary>
          <video controls playsInline preload="none" src={entry.video} aria-label={`${entry.word} in ${entry.language}`} />
        </details>}
      </div>
    </div>
    <a className="sg-secondary" href="https://www.lifeprint.com/asl101/pages-signs/n/numbers1-10.htm">
      See ASL University’s demonstrations for 1–9 ↗
    </a>
    <p className="sg-practice-credit">
      Illustrations for 0–9 by <a href="https://ucanr.edu/sites/default/files/2018-04/282521.pdf">WPClipart (public domain)</a>.
    </p>
  </section>;
}

export function PracticeNotebook() {
  const [sheet, setSheet] = useState(makeWorksheet);
  return <main id="main" className="wrap sg-practice-notebook sg-tool-page">
    <NotebookCover page="practice" />
    <nav className="sg-practice-nav" aria-label="Practice sections">
      <a id="alphabet" href="/learn#alphabet">Alphabet reference ↗</a>
      <a className="sg-primary" href="#round">Flashcards &amp; quiz</a>
      <a href="#handout">Practice sheet</a>
      <a id="numbers" href="/learn#numbers">Numbers reference ↗</a>
    </nav>
    <section className="sg-practice-panel sg-messenger-entry" aria-labelledby="messenger-entry-title">
      <div>
        <h2 id="messenger-entry-title">Sign Messenger</h2>
        <p>Practice Filipino Sign Language in a simulated chat with Shoko. Watch a reply, check its meaning, and send a sign or type back.</p>
      </div>
      <a className="sg-primary" href="/sign-messenger">Open Sign Messenger <span aria-hidden="true">→</span></a>
    </section>
    <FingerspellingRound />
    <section id="handout" className="sg-practice-panel" aria-labelledby="practice-sheet-title">
      <div className="sg-practice-sheet-heading">
        <h2 id="practice-sheet-title">ASL practice sheet</h2>
        <div className="sg-practice-sheet-actions">
          <button className="sg-secondary" type="button" onClick={() => setSheet(makeWorksheet(sheet))}>Try another set</button>
          <button className="sg-secondary" type="button" onClick={() => window.print()}>Print or save as PDF</button>
        </div>
      </div>
      <div aria-live="polite">
        <p><strong>{topicLabel(sheet.topic)}</strong></p>
        <ol className="sg-practice-worksheet">
          <li>Fingerspell each word, then write it from memory. {sheet.words.map((entry, index) =>
            <React.Fragment key={entry.id}>{index > 0 && ', '}<a href={'/word?' + new URLSearchParams({ id: entry.id })}>{entry.word}</a></React.Fragment>)}.</li>
          <li>Choose two of these words. Write a short exchange where you would use them, then practice it with a partner.</li>
          <li>Read this example and identify a word or name you could fingerspell. Open the example to check the handshapes or watch a recording when available. <a
            href={'/word?' + new URLSearchParams({ id: sheet.example.entry.id, example: sheet.example.index + 1, from: 'sentences' })}>
            {sheet.example.sentence}</a></li>
        </ol>
      </div>
      <p className="sg-practice-credit">Silent Gesture</p>
    </section>
  </main>;
}
