# Add a Silent Gesture recording

For the first batch, record the following 20 words or phrases and 20 sentence examples in Filipino Sign Language (FSL). Keep the signer’s face, upper body, and both hands in frame.

| Word or phrase | Sentence |
| --- | --- |
| Hello | Hello, how are you? |
| My name is… | My name is Ana. |
| Thank you | Thank you for helping me. |
| Please | Please wait here. |
| Goodbye | Goodbye! See you tomorrow. |
| Who | Who can help me? |
| What | What do you need? |
| Where | Where is the bathroom? |
| Class | What time does class start? |
| Yes | Yes, I understand. |
| No | No, I’m busy today. |
| Help | Do you need help? |
| Again | Could you show me again? |
| Understand | Do you understand? |
| Wait | Can you wait a minute? |
| Slow | Can you sign more slowly? |
| Bathroom | I need to use the bathroom. |
| Water | Do you want water? |
| Food | The food is ready. |
| Hungry | Are you hungry? |

1. Record your group's original clip and have it reviewed by a fluent signer of the language used. Export it as MP4 (H.264 is recommended) or WebM.
2. Put the file in `public/media/`. Use a simple filename such as `hello.mp4` with letters, digits, dashes, or underscores.
3. Find the entry by ID in `src/sign-library.mjs`, `src/sign-examples.mjs`, or `src/browse-vocabulary.mjs`. Word recordings use `video`, `language`, and `reviewed` fields. Sentence recordings use the same fields inside `sentenceRecordings`, keyed by the exact English sentence shown on the site. For a vocabulary row in `src/browse-vocabulary.mjs`, add those fields in an object after the sentence array. Label each clip with the language actually signed.
4. Run `npm run dev`, open the Sign Library, and verify that the clip plays and can be replayed. The build checks that reviewed files exist and include a language label. The library and practice use the same entry, as do the matching First Hello activities and recognition quiz.

For the First Hello exchange, update the `exchange` entry and make its English `meaning` match what the group signs. The existing text is a recording script. For Signed Numbers 0–9, add recordings and language labels to all ten entries in `numberSigns`. The topic appears when the set is complete and reviewed.

The existing fingerspelling alphabet is labeled ASL independently of the language of each group recording.
