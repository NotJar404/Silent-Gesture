import React, { useEffect, useState } from 'react';
import { Clip } from '../learning/first-hello.jsx';
import { hasReviewedRecording } from '../library/sign-library.mjs';
import { examplesWithPreviews, loadRecordingPreviews, sentenceRecordingPreviews, wordRecordingPreviews } from '../library/recording-previews.mjs';
import { browseTopics, catalog, entriesForBrowseTopic, meanings, examplesFor, examplePreviewLimit, conversationExamples, topicLabel } from '../library/sign-examples.mjs';
import { handshapeFiles, handshapeUrl } from '../library/asl-alphabet.mjs';
import { NotebookCover, NotebookHero } from './notebook-design.jsx';

const topicIds = new Set(catalog.map(entry => entry.topic));
const subtopics = [...topicIds].filter(topic => !browseTopics.some(group => group.id === topic));
const matches = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase());

const featuredExamples = conversationExamples.map(({ id, index, intent, cue }) => {
  const entry = catalog.find(item => item.id === id);
  return { entry, sentence: examplesFor(entry)[index], index, intent, cue };
});

function useRecordingPreviews() {
  const [previews, setPreviews] = useState(null);
  useEffect(() => {
    let active = true;
    void loadRecordingPreviews().then(result => {
      if (active) setPreviews(result);
    });
    return () => { active = false; };
  }, []);
  return previews;
}

function exampleList(entries, query, previews) {
  const groups = entries.map(entry => examplesWithPreviews(entry, previews)
    .map((sentence, index) => featuredExamples.find(item => item.entry === entry && item.index === index)
      ?? { entry, sentence, index })
    .filter(({ sentence }) => matches(`${entry.word} ${sentence}`, query)));
  const rounds = Math.max(0, ...groups.map(group => group.length));
  const ordered = Array.from({ length: rounds }, (_, index) => groups.map(group => group[index])).flat().filter(Boolean);
  return ordered.filter(({ sentence }, index) => ordered.findIndex(item => item.sentence === sentence) === index);
}

function ConversationResources() {
  return <div className="sg-conversation-guide">
    <ul>
      <li><a href="https://sites.google.com/ustp.edu.ph/damor/basic-fsl-series/fsl-series-episode-21">FSL questions · Deaf Association of Misamis Oriental</a></li>
      <li><a href="https://sites.google.com/ustp.edu.ph/damor/basic-fsl-series/fsl-series-episode-16">FSL sentence practice · Deaf Association of Misamis Oriental</a></li>
      <li><a href="https://www.lifeprint.com/asl101/lessons/lesson02.htm">ASL questions and conversation · ASL University</a></li>
      <li><a href="https://www.kyoto-be.ne.jp/ed-center/cms/?page_id=706">JSL greetings and introductions · Kyoto Prefectural Education Center</a></li>
    </ul>
  </div>;
}

function SentenceStudyNote() {
  return <aside className="sg-sentence-note" aria-labelledby="sentence-note-heading">
    <h2 id="sentence-note-heading">What to watch for</h2>
    <p>Watch the signer’s hands, face, and head. Look for a sign you know, then use the reply to help tell whether they’re greeting, asking, or answering.</p>
    <details>
      <summary>FSL, ASL & JSL notes</summary>
      <p><strong>FSL</strong> · Facial and head movements can help you tell a question from a statement.</p>
      <p><strong>ASL</strong> · Raised brows often go with yes/no questions. Lowered brows often go with who, where, and when questions. Check the signs and context together.</p>
      <p>The English examples show everyday meanings. FSL, ASL, and JSL each have their own signs and grammar.</p>
      <ConversationResources />
    </details>
  </aside>;
}

function ExampleLinks({ examples, link, title }) {
  return <div>
    <h2>{title}</h2>
    {examples.length ? <ol className="sg-sign-examples">
      {examples.map(({ entry, sentence, index, intent, hasVideo }) =>
        <li key={`${entry.id}-${index}`}>
          <a href={link(entry.id, index)}>
            <span>{sentence}<small>{intent ?? topicLabel(entry.topic)}{hasVideo && ' · Video'}</small></span>
            <span className="sg-result-arrow" aria-hidden="true">→</span>
          </a>
        </li>)}
    </ol> : <p>No matching sentences. Try another search or topic.</p>}
  </div>;
}

export function SentencesNotebook() {
  const params = new URLSearchParams(location.search);
  const topicParam = params.get('topic');
  const [topic, setTopic] = useState(topicIds.has(topicParam) || browseTopics.some(group => group.id === topicParam) ? topicParam : 'All');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [page, setPage] = useState(Math.max(1, Number.parseInt(params.get('page'), 10) || 1));
  const previews = useRecordingPreviews();
  const group = browseTopics.find(item => item.id === topic);
  const entries = group ? entriesForBrowseTopic(group) : catalog.filter(entry => topic === 'All' || entry.topic === topic);
  const featured = topic === 'All' && !query.trim();
  const results = exampleList(entries, query, previews);
  const ordered = featured
    ? [...featuredExamples, ...results.filter(item => !featuredExamples.includes(item))]
    : results;
  const examples = ordered.map(item => ({
    ...item,
    hasVideo: hasReviewedRecording(item.entry.sentenceRecordings?.[item.sentence])
      || sentenceRecordingPreviews(previews, item.entry, item.sentence).length > 0,
  })).sort((left, right) => Number(right.hasVideo) - Number(left.hasVideo));
  const pageCount = Math.max(1, Math.ceil(examples.length / examplePreviewLimit));
  const currentPage = Math.min(page, pageCount);
  const details = (id, example) => '/word?' + new URLSearchParams({
    id, topic, q: query.trim(), page: currentPage, from: 'sentences', example: example + 1,
  });
  return <main id="main" className="wrap sg-practice-notebook sg-tool-page sg-browse-notebook sg-sentence-notebook">
    <NotebookCover page="sentences" />
    <section className="sg-practice-panel sg-sign-results" aria-label="Sentence results">
      <div className="sg-notebook-filter-bar">
        <div>
          <label htmlFor="notebook-search">Search sentences</label>
          <div className="sg-notebook-search">
            <span className="sg-search-icon" aria-hidden="true" />
            <input id="notebook-search" type="search" value={query} placeholder="Try help, where, or understand"
              onChange={event => { setQuery(event.target.value); setPage(1); }} />
          </div>
        </div>
        <div>
          <label htmlFor="notebook-topic">Topic</label>
          <select id="notebook-topic" value={topic} onChange={event => { setTopic(event.target.value); setPage(1); }}>
            <option value="All">All topics</option>
            <optgroup label="Browse topics">
              {browseTopics.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </optgroup>
            <optgroup label="Categories and numbers">
              {subtopics.map(option => <option key={option} value={option}>{topicLabel(option)}</option>)}
            </optgroup>
          </select>
        </div>
      </div>
      <div className="sg-sentence-results-layout">
        <div className="sg-sentence-results-main">
          {group && <p className="sg-conversation-cue"><strong>What to watch for.</strong> {group.cue}</p>}
          <ExampleLinks examples={examples.slice((currentPage - 1) * examplePreviewLimit, currentPage * examplePreviewLimit)} link={details}
            title={featured ? 'Everyday conversations' : topic === 'All' ? 'Matching examples' : `${group?.label ?? topicLabel(topic)} examples`} />
          {pageCount > 1 && <nav className="sg-sign-controls sg-example-pages" aria-label="Example pages">
            <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span role="status">Page {currentPage} of {pageCount}</span>
            <button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
          </nav>}
        </div>
        {featured && <SentenceStudyNote />}
      </div>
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
  const previews = useRecordingPreviews();
  const examples = entry ? examplesWithPreviews(entry, previews) : [];
  const initial = Number(params.get('example')) - 1;
  const [example, setExample] = useState(initial);
  const fromSentences = params.get('from') === 'sentences';
  const [spell, setSpell] = useState(false);
  params.delete('id');
  params.delete('example');
  params.delete('from');
  if (!fromSentences && entry) params.set('selected', entry.id);
  const back = `${fromSentences ? '/sentences' : '/library'}?${params}`;
  const selected = examples[example];
  const observation = featuredExamples.find(item => item.entry === entry && item.index === example);
  const recording = selected ? entry?.sentenceRecordings?.[selected] : entry;
  const playable = hasReviewedRecording(recording);
  const clips = !entry ? [] : selected
    ? sentenceRecordingPreviews(previews, entry, selected)
    : wordRecordingPreviews(previews, entry);
  return <main id="main" className="wrap sg-practice-notebook sg-tool-page sg-entry-page">
    <a className="sg-sign-back" href={back}>← Back to {fromSentences ? 'Sentences' : 'Sign Library'}</a>
    {entry ? <>
      <NotebookHero title={entry.word} label={topicLabel(entry.topic)}
        text={entry.meaning ?? meanings[entry.id]} character="shoya" />
      <div className="sg-sign-entry-layout">
        <section className="sg-practice-panel sg-word-study" aria-label="Sign viewer">
          <div className="sg-study-heading">
            <div className="sg-study-heading-bar">
              <small>{selected ? `Sentence ${example + 1} of ${examples.length}` : 'Word practice'}</small>
              {selected && <button className="sg-secondary" type="button" onClick={() => setExample(-1)}>Back to word</button>}
            </div>
            <h2 aria-live="polite">{selected ?? entry.word}</h2>
          </div>
          <div className="sg-sign-controls sg-study-modes" role="group" aria-label="Choose a view">
            <button type="button" aria-pressed={!spell} onClick={() => setSpell(false)}>{selected ? 'Signed sentence' : 'Word sign'}</button>
            <button type="button" aria-pressed={spell} onClick={() => setSpell(true)}>ASL fingerspelling</button>
          </div>
          {spell ? <Fingerspelling key={example} text={selected ?? entry.word} /> : <>
            {playable && <div className="sg-recording-take">
              <Clip key={recording.video} item={{ ...recording, word: selected ?? entry.word }} />
            </div>}
            {clips.map((clip, index) => {
              const title = selected ?? entry.word;
              const take = clips.length > 1 ? `Recording ${index + 1} of ${clips.length}` : undefined;
              return <div key={clip} className="sg-recording-take">
                <Clip item={{ word: take ? `${title} · ${take}` : title }} preview={clip} take={take} />
              </div>;
            })}
            {!playable && !clips.length && <div className="sg-study-empty">
              <span aria-hidden="true">▷</span>
              <strong>{selected ? 'Sentence recording pending' : 'Word recording pending'}</strong>
              <button className="sg-secondary" type="button" onClick={() => setSpell(true)}>Explore ASL fingerspelling →</button>
            </div>}
          </>}
          {observation && <details key={example} className="sg-conversation-cue sg-study-cue">
            <summary>What to watch for · {observation.intent}</summary>
            <p>{observation.cue}</p>
            <ConversationResources />
          </details>}
        </section>
        {examples.length > 0 && <section className="sg-practice-panel sg-study-examples">
          <h2>Example sentences</h2>
          <ol className="sg-sign-examples">{examples.map((sentence, index) => <li key={sentence}>
            <button type="button" aria-pressed={index === example} onClick={() => setExample(index)}>
              <span className="sg-study-index" aria-hidden="true">{index + 1}</span>
              <span>{sentence}
                {(hasReviewedRecording(entry.sentenceRecordings?.[sentence])
                  || sentenceRecordingPreviews(previews, entry, sentence).length > 0) && <small>Video</small>}
              </span>
              <span aria-hidden="true">{index === example ? '✓' : '→'}</span>
            </button>
          </li>)}</ol>
        </section>}
      </div>
    </> : <h1>Sign entry unavailable</h1>}
  </main>;
}
