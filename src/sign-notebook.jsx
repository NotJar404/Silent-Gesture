import React, { useState } from 'react';
import { hasReviewedRecording } from './sign-library.mjs';
import { catalog, meanings, examplesFor, examplePreviewLimit, topicLabel } from './sign-examples.mjs';
import { handshapeFiles, handshapeUrl } from './asl-alphabet.mjs';
import { NotebookCover, NotebookHero } from './notebook-cover.jsx';

export { catalog, topicLabel };
const topics = ['All', ...new Set(catalog.map(entry => entry.topic))];
const matches = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase());

function exampleList(entries, query) {
  const groups = entries.map(entry => examplesFor(entry)
    .map((sentence, index) => ({ entry, sentence, index }))
    .filter(({ sentence }) => matches(`${entry.word} ${sentence}`, query)));
  return Array.from({ length: examplePreviewLimit }, (_, index) => groups.map(group => group[index]))
    .flat().filter(Boolean).slice(0, examplePreviewLimit);
}

function ExampleLinks({ examples, link, title }) {
  return <div>
    <h2>{title}</h2>
    {examples.length ? <ol className="sg-sign-examples">
      {examples.map(({ entry, sentence, index }) =>
        <li key={`${entry.id}-${index}`}>
          <a href={link(entry.id, index)}>
            <span>{sentence}<small>{topicLabel(entry.topic)}</small></span>
            <span className="sg-result-arrow" aria-hidden="true">→</span>
          </a>
        </li>)}
    </ol> : <p>No matching sentences. Try another search or topic.</p>}
  </div>;
}

export function SentencesNotebook() {
  const params = new URLSearchParams(location.search);
  const topicParam = params.get('topic');
  const [topic, setTopic] = useState(topics.includes(topicParam) ? topicParam : 'All');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const entries = catalog.filter(entry => topic === 'All' || entry.topic === topic);
  // Rotate through topics in the initial list so it shows a range of situations.
  const examples = topic === 'All' && !query.trim()
    ? exampleList(topics.slice(1).map(key => entries.find(entry => entry.topic === key)).filter(Boolean), '')
    : exampleList(entries, query);
  const details = (id, example) => '/word?' + new URLSearchParams({
    id, topic, q: query.trim(), from: 'sentences', example: example + 1,
  });
  return <main id="main" className="wrap sg-practice-notebook sg-tool-page sg-browse-notebook sg-sentence-notebook">
    <NotebookCover page="sentences" />
    <section className="sg-practice-panel sg-sign-results" aria-label="Sentence results">
      <div className="sg-notebook-filter-bar">
        <div>
          <label htmlFor="notebook-search">Search sentences</label>
          <div className="sg-notebook-search">
            <span className="sg-search-icon" aria-hidden="true" />
            <input id="notebook-search" type="search" value={query} placeholder="Try dog, Christmas, or help"
              onChange={event => setQuery(event.target.value)} />
          </div>
        </div>
        <div>
          <label htmlFor="notebook-topic">Topic</label>
          <select id="notebook-topic" value={topic} onChange={event => setTopic(event.target.value)}>
            {topics.map(option => <option key={option} value={option}>
              {option === 'All' ? 'All topics' : topicLabel(option)}
            </option>)}
          </select>
        </div>
      </div>
      <ExampleLinks examples={examples} link={details}
        title={topic === 'All' ? 'Everyday examples' : topicLabel(topic) + ' examples'} />
    </section>
  </main>;
}

function Fingerspelling({ text }) {
  const [position, setPosition] = useState(0);
  const [failed, setFailed] = useState(false);
  const groups = text.toUpperCase().split(/\s+/).map(word => [...word].filter(letter => Object.hasOwn(handshapeFiles, letter)));
  const letters = groups.flat();
  const letter = letters[position];
  let index = 0;
  function choose(next) {
    if (next === position) return;
    setPosition(next);
    setFailed(false);
  }
  if (!letter) return <p>This entry contains no alphabet letters. <a href="/learn#numbers">See ASL numbers</a>.</p>;
  return <>
    <div className="sg-practice-reference sg-entry-handshape">
      {failed ? <p>Handshape illustration unavailable.</p> :
        <img key={position} src={handshapeUrl(letter)} width="132" height="132" alt={`ASL handshape for ${letter}`} onError={() => setFailed(true)} />}
      <div>
        <strong role="status">{letter} · Letter {position + 1} of {letters.length}</strong>
        {['J', 'Z'].includes(letter) && <p>Follow the arrow to see how the letter moves.</p>}
        <div className="sg-sign-controls">
          <button type="button" disabled={position === 0} onClick={() => choose(position - 1)}>Previous letter</button>
          <button type="button" disabled={position === letters.length - 1} onClick={() => choose(position + 1)}>Next letter</button>
        </div>
      </div>
    </div>
    <p className="sg-entry-letter-hint">{/\d/.test(text) ? 'Choose a letter. Digits are skipped in this view.' : 'Choose any letter to jump to it.'}</p>
    <div className="sg-sign-spelling" role="group" aria-label="Letters in the spelling">
      {groups.map((group, word) => group.length > 0 && <div key={word}>
        {group.map(value => {
          const current = index++;
          return <button key={current} type="button" aria-label={`${value}, letter ${current + 1}`}
            aria-pressed={current === position} onClick={() => choose(current)}>{value}</button>;
        })}
      </div>)}
    </div>
    <p className="sg-practice-credit">Handshape illustrations by WPClipart via <a href="https://commons.wikimedia.org/wiki/Category:ASL_letters">Wikimedia Commons</a>.</p>
  </>;
}

export function SignEntry() {
  const params = new URLSearchParams(location.search);
  const entry = catalog.find(item => item.id === params.get('id'));
  const examples = entry ? examplesFor(entry) : [];
  const initial = Number(params.get('example')) - 1;
  const [example, setExample] = useState(examples[initial] ? initial : -1);
  const fromSentences = params.get('from') === 'sentences';
  const [spell, setSpell] = useState(fromSentences && Boolean(examples[initial]));
  params.delete('id');
  params.delete('example');
  params.delete('from');
  if (!fromSentences && entry) params.set('selected', entry.id);
  const back = `${fromSentences ? '/sentences' : '/library'}?${params}`;
  const selected = examples[example];
  const recording = selected ? entry?.sentenceRecordings?.[selected] : entry;
  return <main id="main" className="wrap sg-practice-notebook sg-tool-page sg-entry-page">
    <a className="sg-sign-back" href={back}>← Back to {fromSentences ? 'Sentences' : 'Sign Library'}</a>
    {entry ? <>
      <NotebookHero title={entry.word} label={topicLabel(entry.topic)}
        text={entry.meaning ?? meanings[entry.id]} character="shoya" />
      <div className="sg-sign-entry-layout">
        <section className="sg-practice-panel" aria-label="Sign viewer">
          {selected && <div className="sg-sign-selection">
            <p role="status">{selected}</p>
            <button type="button" onClick={() => setExample(-1)}>Return to word</button>
          </div>}
          <div className="sg-sign-controls" role="group" aria-label="Choose a view">
            <button type="button" aria-pressed={!spell} onClick={() => setSpell(false)}>{selected ? 'Sentence sign' : 'Word sign'}</button>
            <button type="button" aria-pressed={spell} onClick={() => setSpell(true)}>ASL fingerspelling</button>
          </div>
          {spell ? <Fingerspelling key={example} text={selected ?? entry.word} /> :
            hasReviewedRecording(recording) ? <>
              <p>{recording.language} demonstration</p>
              <video controls playsInline preload="metadata" src={recording.video} aria-label={`${selected ?? entry.word} in ${recording.language}`} />
            </> : <p className="sg-entry-pending">{selected ? 'Signed sentence recording pending.' : 'Sign recording pending.'}</p>}
        </section>
        {examples.length > 0 && <section className="sg-practice-panel">
          <h2>{selected ? 'More examples' : 'Example sentences'}</h2>
          <ol className="sg-sign-examples">{examples.map((sentence, index) => index !== example && <li key={sentence}>
            <button type="button" onClick={() => setExample(index)}>{sentence}</button>
          </li>)}</ol>
        </section>}
      </div>
    </> : <h1>Sign entry unavailable</h1>}
  </main>;
}
