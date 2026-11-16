# Add a Silent Gesture recording

1. Record your group's original clip and have it reviewed by a fluent signer of the language used. Export it as MP4 (H.264 is recommended) or WebM.
2. Put the file in `public/media/`. Use a simple filename such as `hello.mp4` with letters, digits, dashes, or underscores.
3. Find the entry in `src/sign-library.mjs` and add `video: '/media/hello.mp4'`, `language: 'American Sign Language (ASL)'` (replace this with the language actually signed), and `reviewed: true`. An optional `meaning` adds the English meaning shown upon reveal. If omitted, reveal uses the entry's vocabulary word.
4. Run `npm run dev`, open the Sign Library, and verify that the clip plays and can be replayed. The build checks that reviewed files exist and include a language label. The library and practice use the same entry, as do the matching First Hello activities and recognition quiz.

For the First Hello exchange, update the `exchange` entry and make its English `meaning` match what the group signs. The existing text is a recording script. For Signed Numbers 0–9, add recordings and language labels to all ten entries in `numberSigns`. The topic appears when the set is complete and reviewed.

The existing fingerspelling alphabet is labeled ASL independently of the language of each group recording.
