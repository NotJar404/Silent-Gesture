import React from 'react';

const tools = [
  { id: 'library', title: 'Sign Library', text: 'Look up a sign or browse by topic.', character: 'shoko' },
  { id: 'sentences', title: 'Sentences', text: 'Explore everyday phrases in the sign viewer.', character: 'yuzuru' },
  { id: 'practice', title: 'Practice', text: 'Review ASL handshapes with flashcards, quizzes, and a printable practice sheet.', character: 'shoya' },
];

export function NotebookHero({ title, text, character, label = 'Your learning notebook' }) {
  return <header className="sg-practice-cover sg-tool-cover">
      <div>
        <span className="sg-kicker">{label}</span>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      <div className="sg-tool-sticker" aria-hidden="true">
        <span className={`sg-courtyard-sprite sg-courtyard-${character}`} />
      </div>
    </header>;
}

export function NotebookCover({ page }) {
  const tool = tools.find(item => item.id === page);
  return <>
    <NotebookHero title={tool.title} text={tool.text} character={tool.character} />
    <nav className="sg-tool-nav" aria-label="Learning tools">
      {tools.map(item => <a key={item.id} href={`/${item.id}`}
        aria-current={item.id === page ? 'page' : undefined}>{item.title}</a>)}
    </nav>
  </>;
}
