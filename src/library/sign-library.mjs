// Add reviewed group recordings here. See RECORDINGS.md for the publishing checklist.
export const signs = [
  { id: 'hello', word: 'Hello', topic: 'Greetings', watch: 'Watch where the movement starts.' },
  { id: 'name', word: 'My name is…', topic: 'Greetings', watch: 'Watch how the signer transitions into their name.' },
  { id: 'thanks', word: 'Thank you', topic: 'Greetings', watch: 'Watch the starting position and direction of movement.' },
  { id: 'please', word: 'Please', topic: 'Greetings' },
  { id: 'family', word: 'Family', topic: 'People' },
  { id: 'friend', word: 'Friend', topic: 'People' },
  { id: 'happy', word: 'Happy', topic: 'Feelings' },
  { id: 'sad', word: 'Sad', topic: 'Feelings' },
  { id: 'water', word: 'Water', topic: 'Food' },
  { id: 'food', word: 'Food', topic: 'Food' },
  { id: 'hungry', word: 'Hungry', topic: 'Food' },
  { id: 'drink', word: 'Drink', topic: 'Food' },
  { id: 'school', word: 'School', topic: 'School' },
  { id: 'teacher', word: 'Teacher', topic: 'School' },
  { id: 'student', word: 'Student', topic: 'School' },
  { id: 'learn', word: 'Learn', topic: 'School' },
  { id: 'help', word: 'Help', topic: 'Needs' },
  { id: 'bathroom', word: 'Bathroom', topic: 'Needs' },
  { id: 'again', word: 'Again', topic: 'Needs' },
  { id: 'understand', word: 'Understand', topic: 'Needs' },
  { id: 'today', word: 'Today', topic: 'Time' },
  { id: 'tomorrow', word: 'Tomorrow', topic: 'Time' },
  { id: 'time', word: 'Time', topic: 'Time' },
  { id: 'home', word: 'Home', topic: 'Everyday' },
  { id: 'work', word: 'Work', topic: 'Everyday' },
  { id: 'goodbye', word: 'Goodbye', topic: 'Greetings' },
  { id: 'sorry', word: 'Sorry', topic: 'Greetings' },
  { id: 'how-are-you', word: 'How are you', topic: 'Greetings' },
  { id: 'tired', word: 'Tired', topic: 'Feelings' },
];

export const numberSigns = [
  { id: 'number-0', word: '0' },
  { id: 'number-1', word: '1' },
  { id: 'number-2', word: '2' },
  { id: 'number-3', word: '3' },
  { id: 'number-4', word: '4' },
  { id: 'number-5', word: '5' },
  { id: 'number-6', word: '6' },
  { id: 'number-7', word: '7' },
  { id: 'number-8', word: '8' },
  { id: 'number-9', word: '9' },
].map(entry => ({ ...entry, topic: 'Numbers' }));

export const firstHelloIds = ['hello', 'name', 'thanks', 'exchange'];
export const firstHelloClips = [
  ...firstHelloIds.slice(0, -1).map(id => signs.find(entry => entry.id === id)),
  {
    id: 'exchange',
    word: 'A short exchange',
    watch: 'Notice how each person looks at the other and takes a turn.',
    meaning: 'Person A: Hello! My name is Ana.\nPerson B: Hi, Ana! My name is Sam.',
  },
];

export function hasReviewedRecording(entry) {
  return Boolean(entry?.reviewed === true && typeof entry.language === 'string' && entry.language.trim()
    && typeof entry.video === 'string' && /^\/media\/[a-z0-9_-]+\.(mp4|webm)$/i.test(entry.video));
}

export const librarySigns = numberSigns.every(hasReviewedRecording) ? [...signs, ...numberSigns] : signs;

export const topicCards = [
  { id: 'Greetings', label: 'Greetings', example: 'Hello, thank you' },
  { id: 'School', label: 'School', example: 'Teacher, student' },
  { id: 'Food', label: 'Food & Drink', example: 'Water, hungry' },
  { id: 'Needs', label: 'Asking for Help', example: 'Help, again' },
  ...(librarySigns !== signs ? [{ id: 'Numbers', label: 'Signed Numbers 0–9', example: 'Count from 0 to 9' }] : []),
];
