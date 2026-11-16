import React, { useState } from 'react';
import { hasReviewedRecording } from './sign-library.mjs';
import { catalog, meanings, examplesFor, examplePreviewLimit, topicLabel } from './sign-examples.mjs';
import { handshapeFiles, handshapeUrl } from './asl-alphabet.mjs';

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

function Cover({ title, text, sentences }) {
  return <div className="sg-practice-cover sg-sign-cover">
    <div><h1>{title}</h1><p>{text}</p></div>
    <div className="sg-sign-photo" aria-hidden="true">
      <img src="/assets/d3b4532cbc4021b5.png" alt="" />
      {sentences && <span className="sg-courtyard-sprite sg-courtyard-yuzuru" />}
    </div>
  </div>;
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

export function SignNotebook({ sentences = false }) {
  const params = new URLSearchParams(location.search);
  const topicParam = params.get('topic');
  const [topic, setTopic] = useState(topics.includes(topicParam) ? topicParam : 'All');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(Math.max(1, parseInt(params.get('page'), 10) || 1));
  const entries = catalog.filter(entry => topic === 'All' || entry.topic === topic);
  const matching = entries.filter(entry => matches(`${entry.word} ${entry.meaning ?? meanings[entry.id] ?? ''}`, query));
  const lastPage = Math.max(1, Math.ceil(matching.length / 8));
  const currentPage = Math.min(page, lastPage);
  const title = sentences ? 'Sentences' : 'Sign Library';
  const fromLearn = !sentences && params.get('fromLearn') === '1';
  const learnParams = new URLSearchParams();
  if (topic !== 'All') learnParams.set('topic', topic);
  if (query.trim()) learnParams.set('q', query.trim());
  const details = (id, example) => {
    const state = new URLSearchParams({ id, topic, q: query.trim() });
    if (sentences) state.set('from', 'sentences');
    else state.set('page', currentPage);
    if (fromLearn) state.set('fromLearn', '1');
    if (example !== undefined) state.set('example', example + 1);
    return '/word?' + state;
  };
  const relatedExamples = !sentences && topic !== 'All' && matching.length > 0;
  const updateQuery = value => { setQuery(value); setPage(1); };
  return <main id="main" className={`wrap sg-practice-notebook sg-browse-notebook${sentences ? ' sg-sentence-notebook' : ''}`}>
    {fromLearn && <a className="sg-sign-back" href={`/learn${learnParams.size ? '?' + learnParams : ''}#signs`}>
      ← Back to vocabulary on Learn
    </a>}
    <Cover title={title} sentences={sentences} text={sentences
      ? 'Find everyday phrases to explore in the sign viewer.'
      : 'Look up a sign or browse by topic.'} />
    <div className={`sg-sign-layout${relatedExamples ? ' sg-sign-layout-with-examples' : ''}`}>
      <aside className="sg-sign-topics sg-practice-panel">
        <h2>Topics</h2>
        <div role="group" aria-label="Choose a topic">
          {topics.map(option => <button key={option} type="button" aria-pressed={option === topic}
            onClick={() => { setTopic(option); setPage(1); }}>
            {option === 'All' ? 'All topics' : topicLabel(option)}
          </button>)}
        </div>
      </aside>
      <section className="sg-practice-panel sg-sign-results" aria-label={sentences ? 'Sentence results' : 'Sign results'}>
        <label htmlFor="notebook-search">{sentences ? 'Search sentences' : 'Search words or meanings'}</label>
        <div className="sg-notebook-search">
          <span className="sg-search-icon" aria-hidden="true" />
          <input id="notebook-search" type="search" value={query}
            placeholder={sentences ? 'Try dog, Christmas, or help' : 'Try teacher or water'}
            onChange={event => updateQuery(event.target.value)} />
        </div>
        {sentences ? <ExampleLinks examples={exampleList(entries, query)} link={details}
          title={topic === 'All' ? 'Example sentences' : `${topicLabel(topic)} examples`} /> : <>
          <div className="sg-sign-result-heading">
            <h2>{topic === 'All' ? 'All signs' : topicLabel(topic)}</h2>
            <p role="status">{matching.length} {matching.length === 1 ? 'entry' : 'entries'}</p>
          </div>
          {matching.length ? <div className="sg-sign-words">
            {matching.slice((currentPage - 1) * 8, currentPage * 8).map(entry =>
              <a key={entry.id} href={details(entry.id)}>
                <span><strong>{entry.word}</strong>{topic === 'All' && <small>{topicLabel(entry.topic)}</small>}</span>
                <span className="sg-result-arrow" aria-hidden="true">→</span>
              </a>)}
          </div> : <p>No matching signs. Try another search or topic.</p>}
          {lastPage > 1 && <div className="sg-sign-controls" aria-label="Sign Library pages">
            <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span role="status">Page {currentPage} of {lastPage}</span>
            <button type="button" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>}
          {topic === 'Numbers' && <p><a href="/learn#numbers">See ASL numbers</a></p>}
        </>}
      </section>
      {relatedExamples && <section className="sg-practice-panel sg-sign-topic-examples">
        <ExampleLinks examples={exampleList(matching, '')} link={details} title="Example sentences" />
      </section>}
    </div>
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
    <p>{/\d/.test(text) ? 'Choose a letter. Digits are skipped in this view.' : 'Choose a letter or step through the spelling in order.'}</p>
    <div className="sg-sign-spelling" role="group" aria-label="Letters in the spelling">
      {groups.map((group, word) => group.length > 0 && <div key={word}>
        {group.map(value => {
          const current = index++;
          return <button key={current} type="button" aria-label={`${value}, letter ${current + 1}`}
            aria-pressed={current === position} onClick={() => choose(current)}>{value}</button>;
        })}
      </div>)}
    </div>
    <div className="sg-practice-reference">
      {failed ? <p>Handshape illustration unavailable.</p> :
        <img key={position} src={handshapeUrl(letter)} width="132" height="132" alt={`ASL handshape for ${letter}`} onError={() => setFailed(true)} />}
      <strong role="status">{letter} · Letter {position + 1} of {letters.length}</strong>
      {['J', 'Z'].includes(letter) && <p>Follow the arrow to see how the letter moves.</p>}
    </div>
    <div className="sg-sign-controls">
      <button type="button" disabled={position === 0} onClick={() => choose(position - 1)}>Previous letter</button>
      <button type="button" disabled={position === letters.length - 1} onClick={() => choose(position + 1)}>Next letter</button>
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
  const back = `${fromSentences ? '/sentences' : '/library'}?${params}`;
  const selected = examples[example];
  const recording = selected ? entry?.sentenceRecordings?.[selected] : entry;
  return <main id="main" className="wrap sg-practice-notebook">
    <a className="sg-sign-back" href={back}>← Back to {fromSentences ? 'Sentences' : 'Sign Library'}</a>
    {entry ? <>
      <div className="sg-practice-cover">
        <div><span className="sg-kicker">{topicLabel(entry.topic)}</span><h1>{entry.word}</h1>
          <p>{entry.meaning ?? meanings[entry.id]}</p></div>
        <div aria-hidden="true" className="sg-practice-art"><span className="sg-courtyard-sprite sg-courtyard-shoya" /></div>
      </div>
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
              <p>{entry.language} demonstration</p>
              <video controls playsInline preload="metadata" src={recording.video} aria-label={`${selected ?? entry.word} in ${recording.language}`} />
            </> : <p>{selected ? 'Signed sentence recording pending.' : 'Sign recording pending.'}</p>}
        </section>
        {examples.length > 0 && <section className="sg-practice-panel">
          <h2>Example sentences</h2>
          <ol className="sg-sign-examples">{examples.map((sentence, index) => <li key={sentence}>
            <button type="button" aria-pressed={index === example} onClick={() => setExample(index)}>{sentence}</button>
          </li>)}</ol>
        </section>}
      </div>
    </> : <h1>Sign entry unavailable</h1>}
  </main>;
}
