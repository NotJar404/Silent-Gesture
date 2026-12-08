import { asksForSign, explainSiteReply, findSiteReply, isSiteDestination, normalizeQuestion as normalize, replyToSiteAside } from './shoko-site-guide.mjs';
import { conversationWording, learningFollowUp, learningIntent, learningReply } from './conversation-language.mjs';

// Story replies follow the film. Character reference: https://koenokatachi-movie.com/character/
const characters = [
  [/\b(?:shoya|shouya)\b|^ishida$/, "Shoya Ishida was my classmate. He bullied me when we were kids and came back years later to make amends.", "study"],
  [/\byuzurus?\b|^(?:your )?(?:little |younger )?sister$|\b(?:your|shokos) (?:little |younger )?sister\b/, "Yuzuru Nishimiya is my little sister. She looks out for me and often carries a camera.", "snapshot", [
    [/\b(photo\w*|camera|hobby|takes? pictures)\b/, "Yuzuru likes photography. You’ll often see her carrying a camera."],
    [/\b(protect\w*|look\w* out|trust|worried|feel about|you like)\b/, "I’m close to Yuzuru. She’s protective of me and takes time to trust people who have hurt me."],
    [/\b(school|student)\b/, "Yuzuru is in middle school in the film."],
  ]],
  [/\b(yaekos?|(?:your|shokos|nishimiyas) (?:mom|mum|mother))\b/, "Yaeko Nishimiya is my mother. She raised me and Yuzuru.", "yaeko", [
    [/\b(feel about|(?:what|how) about|you like|protect\w*|look\w* out|worried)\b/, "My mother, Yaeko, is protective of me and Yuzuru. She looks out for us when things are hard."],
  ]],
  [/\b(ito nishimiya|nishimiya ito|ito|(?:your|shokos) (?:grandma|grandmother))\b/, "Ito Nishimiya is my grandmother. She helped care for me and Yuzuru.", null, [
    [/\b(close|feel about|you like|help\w*|care\w*)\b/, "My grandmother helped look after us. Yuzuru was especially close to her."],
  ]],
  [/\b(miyoko|sahara)s?\b/, "Miyoko Sahara was a kind classmate who made an effort to talk with me.", "sahara", [
    [/\b(sign language|signing|sign|communicat\w*)\b/, "Miyoko wanted to learn sign language so she could talk with me."],
    [/\b(friends?|feel about|you like|kind|help\w*)\b/, "I was glad to have Miyoko as a friend. She made an effort to communicate with me when we were kids."],
    [/\b(meet|met|reconnect\w*|saw)\b/, "I met Miyoko in elementary school. We saw each other again when we were older."],
  ]],
  [/\b(naoka|ueno)s?\b/, "Naoka Ueno was my classmate in elementary school. We had a difficult relationship.", "ueno", [
    [/\b(friends?|feel about|you like|bull\w*|get along|mean|conflict)\b/, "Naoka and I had a hard time getting along. Seeing her again brought back some painful memories from school."],
  ]],
  [/\b(tomohiro|nagatsuka)s?\b/, "Tomohiro Nagatsuka was Shoya’s first friend in high school. I met him through Shoya.", "nagatsuka", [
    [/\b(friends?|meet|met|know)\b/, "I met Tomohiro through Shoya. They went to high school together and became close friends."],
    [/\b(nickname|call\w*)\b/, "Tomohiro calls Shoya ‘Ya-sho.’"],
  ]],
  [/\b(miki|kawai)s?\b/, "Miki Kawai was our class representative in elementary school.", "kawai", [
    [/\b(meet|met|reconnect\w*|saw)\b/, "I first knew Miki from elementary school. We met again when our old classmates started spending time together."],
    [/\b(class president|class rep\w*|school)\b/, "Miki was our class representative in elementary school. She also held that role in middle and high school."],
  ]],
  [/\b(satoshi|toshi|mashiba|mashibasa)s?\b/, "Satoshi Mashiba was Shoya’s high school classmate. I met him through the group.", "mashiba", [
    [/\b(meet|met|friends?|know)\b/, "I met Satoshi through Shoya’s group of friends. He and Shoya went to high school together."],
  ]],
  [/\b(kazuki|shimada)s?\b/, "Kazuki Shimada was one of Shoya’s friends in elementary school.", "shimada", [
    [/\b(rescu\w*|sav\w*|help\w*|fell|fall)\b/, "Kazuki and Keisuke helped rescue Shoya after he fell."],
  ]],
  [/\b(keisuke|hirose)s?\b/, "Keisuke Hirose was one of our classmates in elementary school.", null, [
    [/\b(rescu\w*|sav\w*|help\w*|fell|fall)\b/, "Keisuke and Kazuki helped rescue Shoya after he fell."],
  ]],
  [/\b(takeuchi)\b/, "Mr. Takeuchi was my elementary school teacher after I transferred into Shoya’s class."],
  [/\b(miyakos?|ishida (?:mom|mother)|shoyas? (?:mom|mum|mother))\b/, "Miyako Ishida is Shoya’s mother. She runs a hair salon.", "miyako", [
    [/\b(hearing aids?|paid|pay|cost)\b/, "Miyako took responsibility for what happened to my hearing aids after she learned about the bullying."],
    [/\b(work|job|salon|hair)\b/, "Miyako runs a hair salon."],
  ]],
  [/\b(maria|shoyas niece)\b/, "Maria is Shoya’s young niece. Her parents are his older sister and Pedro."],
  [/\b(pedro|shoyas brother in law)\b/, "Pedro is Maria’s father and Shoya’s brother-in-law."],
  [/\b(shoyas? (?:older )?sister)\b/, "Shoya’s older sister is Maria’s mother. The film leaves her unnamed."],
  [/\b(shoko|shouko)s?\b/, "I’m Shoko Nishimiya. I’m Deaf, and I first met Shoya when I transferred into his elementary school class.", "wave"],
];

const replies = {
  start: ["Start with First Hello. Try Hello, My name, and Thank you, then see how they fit into a short conversation.", "Open First Hello", "first-hello"],
  learnLikeShoya: ["You can start the way Shoya did, with a few signs you can use in a real conversation. Open First Hello and try Hello, My name, and Thank you. Then try the conversation activity.", "Start learning with First Hello", "first-hello"],
  practice: ["Start by getting the person’s attention, keeping your face visible, and asking how they prefer to communicate.", "Open communication practice", "mini-lesson"],
  daily: ["Choose a situation such as meeting someone, going to school, getting food, or asking for help. Select a word to find it in the sign library.", "Browse daily situations", "situations"],
  review: ["Tap Save on a card in the sign library. Then open Your notebook to review it, or tap the saved word’s × to remove it. The list stays in this browser.", "Open my saved words", "review"],
  language: ["Sign languages are visual languages with their own grammar. Different communities use different sign languages.", "See learning resources", "resources"],
  siteLanguage: ["The site has ASL alphabet and numbers references. Reviewed videos are labeled with the language they demonstrate.", "See the alphabet reference", "alphabet"],
  alphabet: ["The alphabet explorer lets you choose any letter from A to Z. The handshape demonstrations are still planned.", "Open the alphabet", "alphabet"],
  library: ["Search for a word or filter the sign library by topic. You can save vocabulary you want to revisit.", "Open the sign library", "signs"],
  community: ["The learning resources link to places where you can learn about ASL and Deaf communities.", "Open learning resources", "resources"],
  video: ["Open First Hello and choose the activity you want to watch. If it says ‘Group recording pending,’ the clip hasn’t been added yet. You can still explore the other steps.", "Find the lesson recordings", "first-hello"],
  quiz: ["First Hello has a sign recognition quiz. It opens when the practice clips are ready.", "Open the quiz", "hello-quiz"],
  learningPath: ["Try First Hello first. Then practice getting someone’s attention, pick a daily situation, and save a few words to review later.", "Explore the learning page", "/learn"],
  camera: ["Silent Gesture has reading and practice activities. Camera feedback is unavailable in this preview.", "Try communication practice", "mini-lesson"],
  about: ["Silent Gesture is a sign language learning preview with a beginner lesson, vocabulary activities, and learning resources.", "About Silent Gesture", "/#about"],
  family: ["Yuzuru is my little sister, Yaeko is my mother, and Ito is my grandmother. They’re the family you see with me in the film."],
  notebook: ["I used a notebook so my classmates and I could write to each other. It was one way for us to communicate."],
  shoyaSigning: ["Shoya learned sign language. When he returned my old notebook, we could use signs to talk, and I could see he was trying to reconnect."],
  shoyaApology: ["When Shoya came back to make amends, I was surprised. I still remembered how much he’d hurt me in school. When he signed to me, I could see he was trying to reach out, and I wanted to give us a chance to talk again."],
  shoyaCrush: ["Yes, I liked Shoya. I tried to tell him, but he thought I was talking about the moon."],
  shoyaDating: ["The film shows us getting closer. It leaves whether we become a couple open."],
  shoyaReciprocity: ["Shoya cared about me. The film leaves whether he felt the same way open."],
  shoyaFriend: ["Yes, I wanted us to be friends when we met again. We started talking and spending time together by the river."],
  shoyaFeelings: ["I was hurt by how Shoya treated me when we were kids. When he came back and made an effort to talk with me, I wanted to give our friendship a chance."],
  meet: ["I met Shoya when I transferred into his elementary school class. Years later, he found me and gave back the notebook I’d used there."],
  past: ["I transferred into Shoya’s elementary school class. Some of the students bullied me, and my hearing aids were taken and damaged. I eventually changed schools."],
  deaf: ["I’m Deaf and wear hearing aids in the film. I use sign language, writing, and sometimes speech to communicate."],
  bridge: ["The bridge by the river is where Shoya and I spent time feeding the koi. It became a place for us to talk and reconnect."],
  confession: ["I tried to tell Shoya that I liked him, but he thought I was talking about the moon."],
  rescue: ["During the fireworks, I was in a crisis. Shoya pulled me to safety and fell. He was hospitalized, and afterward we talked again at the bridge."],
  ending: ["Shoya and I talk again at the bridge. At the school festival, he starts to look up and let the people around him back into his life."],
  friends: ["Miyoko Sahara made an effort to communicate with me in elementary school. Years later, we reconnected, and I also spent time with Shoya and his friends."],
  life: ["I grew up with my younger sister Yuzuru, my mother, and my grandmother. In elementary school, I used a notebook to talk with classmates. Years later, I reconnected with some of them, including Shoya and Miyoko."],
  unknownDetail: ["I don’t have that detail in my guide. I can tell you about my family, my school days, or what happened with Shoya."],
  unknownCharacterDetail: ["I don’t have that detail about them in my guide. I can share how I know them or what happened in my story."],
  age: ["I was in elementary school when I first met Shoya, and in high school when we met again five years later. I don’t have an exact age listed in my guide."],
  grudge: ["What happened hurt me. When Shoya reached out again, I wanted to try being friends. Reconnecting took time, and the hurt was still part of what we had to work through."],
  film: ["In A Silent Voice, I’m Shoko Nishimiya, a Deaf student who transfers into Shoya Ishida’s elementary school class. He bullies me at school. Years later, he tries to make amends, and we begin talking again. The film explores bullying, communication, and what it takes to rebuild trust. You can ask how we met, about my family, or what happens at the end."],
  identity: ["I’m Silent Gesture’s learning guide, based on Shoko Nishimiya from A Silent Voice. Ask me about the website, a sign you’d like to learn, or a scene from the film."],
  scope: ["I can explain how Silent Gesture works, find signs and example sentences, and guide you to lessons, the Practice Notebook, or Sign Messenger. I can also talk about the characters and events shown in A Silent Voice."],
  greeting: ["Oh, hi! You can ask me about my family, people from A Silent Voice, or where to start on Silent Gesture."],
  thanks: ["You’re welcome! Come back whenever you want to practice."],
  sticker: ["Here’s a sticker for you!"],
  clarifyWhere: ["Which lesson, sticker, or place in the story do you mean?"],
  other: ["I don’t have that information in my guide. If you’d like, I can help you find a sign, choose a lesson, or talk about my story."],
};

const shoyaName = /\b(shoya|shouya|ishida)\b/;
const privateDetail = /\b(birthday|date of birth|zodiac|favou?rite)\b/;
const wantsToLearn = /\b(?:i|we) (?:learn|start|begin|practi[cs]e|study|sign|get started|want to learn)|\bteach me\b/;
const signing = /\b(sign language|signing|(?:to|learn|practice) sign|signs)\b/;
const site = /\b(silent gesture|this (?:website|site)|on (?:the|your) (?:website|site)|here)\b/;

const learningRules = [
  ["learnLikeShoya", shoyaName, wantsToLearn, signing],
  ["siteLanguage", /\b(sign language|asl|fsl|jsl)\b/, /\b(what sign language|which sign language|taught|used|using|first hello|website|site|silent gesture)\b/],
  ["quiz", /\b(quiz|recognition test|test myself|check my understanding|test my knowledge)\b/, /\b(first hello|sign|lesson|practice|try|take|where|here|open|can i)\b/],
  ["learningPath", /\b(what (?:should|can|do) i (?:learn|do) next|after first hello|learning path|what can i learn here|how (?:do|can) i use (?:this|the) (?:site|website))\b/],
  ["learningPath", /\b(first hello|(?:this|the) lesson)\b/, /\b(finished|completed|what (?:comes )?next)\b/],
  ["start", wantsToLearn, signing],
  ["practice", site, /\b(attention|face to face|communication)\b/],
];

const rules = [
  ["unknownDetail", privateDetail, /\b(your|you|shoko|shouko|shokos|shoya|shouya|shoyas)\b/],
  ["shoyaApology", /\b(shoyas?|shouyas?|ishidas?)\b/, /\b(apolog\w*|(?:said|say|says|signed) sorry|(?:make|made|making) amends)\b/],
  ["shoyaSigning", shoyaName, /\b(signs?|signing|sign language)\b/, /\b(learn\w*|know\w*|use\w*|can|could|did)\b/],
  ["shoyaDating", shoyaName, /\b(dating|boyfriend|girlfriend|couple|end up together|get together)\b/],
  ["shoyaReciprocity", /\b(?:shoya|shouya|ishida) (?:ever |really )?(?:like[sd]?|love[sd]?) (?:you|shoko|shouko)\b/],
  ["shoyaCrush", /\b(?:you|shoko|shouko) (?:ever |really )?(?:like[sd]?|love[sd]?) (?:shoya|shouya|ishida)\b/],
  ["shoyaCrush", shoyaName, /\b(?:crush on|in love with) (?:shoya|shouya|ishida)\b/],
  ["shoyaFriend", shoyaName, /\b(?:you|shoko|shouko) (?:and (?:shoya|shouya) )?(?:(?:become|became|are|were) )?friends?\b|\bfriends? with (?:shoya|shouya|ishida)\b/],
  ["shoyaFeelings", shoyaName, /\b(feel\w*|think about|relationship|opinion|forgiv\w*)\b/],
  ["meet", shoyaName, /\b(meet|met|first saw)\b/],
  ["confession", /\b(confess\w*|moon)\b/, /\b(shoya|shouya|ishida|you|your|shoko|shouko|scene)\b/],
  ["rescue", /\b(fireworks|balcony|hospital|coma|rescue\w*)\b/, /\b(shoya|shouya|ishida|shoko|shouko|you|your|scene|happen\w*|film|movie)\b/],
  ["ending", /^(?:the )?(?:ending|final scene)$|\b(end of (?:the )?(?:film|movie|story)|school festival)\b/],
  ["ending", /\b(ending|what happens at the end|final scene)\b/, /\b(silent voice|shoya|shouya|shoko|shouko|(?:the|this) (?:film|movie))\b/],
  ["bridge", /\b(koi|feed\w* (?:the )?fish|bridge scene)\b/],
  ["bridge", /\b(bridge)\b/, /\b(shoya|shouya|ishida|shoko|shouko|you|your|film|movie)\b/],
  ["video", /\b(videos?|clips?|recordings?|demonstrations?|quiz)\b/, /\b(sign|signing|first hello|lesson|gesture|website|site)\b/],
  ["review", /\b(saved (?:words|signs)|save (?:a |my |the )?(?:words?|signs?|vocabulary)|review list|bookmarks?|my notebook)\b/],
  ["review", /\b(notebook|saved list)\b/, /\b(where (?:do|can) i|how (?:do|can) i|on (?:this|the) site)\b/],
  ["start", /\bfirst hello\b/],
  ["start", /\b(sign|learn)\b/, /\b(thank you|hello|my name is)\b/],
  ["library", /\b(sign library|vocabulary cards?|look up (?:a |the )?(?:word|sign)|search (?:for |the )?(?:words?|signs?|vocabulary))\b/],
  ["daily", /\b(daily situations?|everyday signs|everyday vocabulary|food and drink)\b/],
  ["family", /\b(family|parents|relatives|siblings|lives? with you)\b/, /\b(yours?|you|shokos?|shoukos?|nishimiyas?)\b/],
  ["past", /\b(bully|bullies|bullied|bullying|transfer\w*|change\w* schools?)\b/, /\b(you|your|shoko|shouko|shoya|shouya|school|class|film)\b/],
  ["past", /\b(elementary school|school days|at school)\b/, /\b(happened to you|your|shokos|back then|when you were)\b/],
  ["deaf", /\b(deaf|hearing aids?|hearing loss|hear)\b/, /\b(you|your|shoko|shouko)\b/],
  ["notebook", /^(?:why a )?notebook$|\b(?:your|shokos|her) (?:old )?notebook\b|\b(?:you|shoko) (?:use\w*|wrote in|had) (?:a |the )?notebook\b/],
  ["friends", /\b(friends?|classmates?)\b/, /\b(your|you|shoko|shouko)\b/],
  ["life", /\b(your life|your childhood|about yourself|shokos life|shokos childhood|grew up)\b/],
];

const websiteRules = [
  ["camera", /^(?:webcam|camera practice)$|\b(camera feedback|use (?:my|a|the) webcam|practice with (?:my|a|the) camera)\b/],
  ["camera", site, /\b(camera|webcam)\b/],
  ["quiz", /^quiz$/],
  ["video", /^(?:signing |lesson )?(?:videos?|clips?|recordings?|demonstrations?)$|\b(group recording pending|recordings? (?:still )?pending|sign(?:ing)? videos?|lesson clips?)\b/],
  ["alphabet", /\b(alphabet|fingerspell\w*|letters? a to z)\b/],
  ["community", /^resources$|\b(learning resources|sign language resources|deaf culture|deaf communit\w*)\b/],
  ["community", site, /\b(resources?|references?|links)\b/],
  ["language", /^(?:asl|jsl|fsl|filipino sign language)$|\bwhat is (?:sign language|asl|jsl|fsl)\b/],
  ["language", /\b(sign languages?|asl|jsl|fsl)\b/, /\b(universal|same|differ\w*)\b/],
  ["practice", /\b(visual communication|communication practice|get (?:their|someones|a deaf persons) attention|eye contact (?:while|when) signing)\b/],
  ["review", /^(?:review|saved words|bookmarks?)$|\b(?:review|remove|unsave|delete|keep) (?:my |a |the |saved )?(?:words?|signs?|vocabulary)\b/],
  ["library", /^(?:library|dictionary|vocabulary)$|\b(find a sign|search vocabulary|filter (?:the )?(?:library|words?|vocabulary)|what does this sign mean)\b/],
  ["library", site, /\b(search|find|look up|filter)\b/, /\b(words?|signs?|vocabulary)\b/],
  ["daily", /^(?:daily )?situations?$|\b(greeting signs|signs? for (?:food|school|greetings?|asking for help)|vocabulary for (?:school|food|introductions))\b/],
  ["start", /^(?:beginner |first )?lessons?$|^(?:where (?:do|should|can) i (?:start|begin)|new here)$|\bbeginner lesson\b/],
  ["start", site, /\b(lessons?|start|begin|new|beginner)\b/],
  ["about", /^(?:(?:tell me about|what is|whats) )?(?:silent gesture|(?:this|the) (?:website|site))(?: for| about)?$|\bwhat (?:is|does) (?:this (?:website|site)|silent gesture) (?:for|do|offer)\b/],
  ["film", /\b(a silent voice|koe no katachi)\b|^silent voice$|^(?:what (?:is|s)|(?:can you )?tell me(?: about)?|summari[sz]e) (?:your|shokos|the|this) (?:film|movie|story|plot)(?: about)?$/],
];

const characterPairs = [
  ["ueno", "study", /\b(lik\w*|lov\w*|crush|feelings)\b/, "Yes, Naoka had feelings for Shoya and kept them to herself."],
  ["kawai", "mashiba", /\b(lik\w*|lov\w*|crush|feelings)\b/, "Miki had a crush on Satoshi. They were classmates in high school."],
  ["nagatsuka", "study", /\b(friends?|met|meet)\b/, "Tomohiro was Shoya’s first friend in high school."],
];

function findTopic(rules, text) {
  return rules.find(([, ...clues]) => clues.every(clue => clue.test(text)))?.[0];
}

function normalizeAddress(question) {
  return normalize(question.replace(/,\s*(?:shoko|shouko)[\s.!?]*$/i, ""));
}

function stripAddress(normalized) {
  return normalized.replace(/^(?:hi|hello|hey) (?:(?:shoko|shouko) |(?=(?:can|could|do|did|are|what|who|how|where|why|tell|send|show|please)\b))/, "")
    .replace(/^(?:shoko|shouko) (?=(?:can|could|do|did|are|what|who|how|where|why|tell|send|show)\b)/, "");
}

function questionWording(text) {
  return text.replace(/^(?:(?:please|pls) |(?:can|could|would) you (?:please )?(?:tell|show) me (?=(?:who|what|where|when|why|how)\b))/, "")
    .replace(/^(where|how|what|when|why) (i|we|you) (can|could|should|do|did|would)\b/, "$1 $3 $2");
}

const selfReference = /\b(you|your|yourself|shokos?|shoukos?)\b/;
const ageQuestion = /\b(age|how old|years old)\b/;
const personalQuestion = /\b(name|called|call (?:her|him|you)|born|birthday|height|tall|weight|favorite|favourite|hobbies|hobby|live|lives|from|father|dad|job|occupation)\b/;
const feelingsQuestion = /\b(grudges?|resent\w*|hat(?:e|es|ed)|bitter\w*|forgiv\w*|(?:still )?(?:angry|mad) (?:at|with))\b/;

function personalReply(text) {
  // Possessives retain their base names for the existing character patterns.
  const words = text.replace(/\b(mothers|moms|mums|sisters|grandmothers|grandmas)\b/g, word => word.slice(0, -1))
    .replace(/\bher (mother|mom|mum|sister|grandmother|grandma)\b/g, 'shokos $1');
  const named = characters.filter(([name]) => name.test(words));
  const self = (selfReference.test(words) || words === 'age') && !named.some(([, , id]) => id !== 'wave');
  const nameQuestion = /\b(names?|surname|called|call)\b/.test(words);

  if (self && nameQuestion && /\b(last|family|sur) ?name\b/.test(words)) return ['My family name is Nishimiya, and my given name is Shoko.'];
  if (self && /\b(are you (?:a )?(?:boy|girl)|your gender)\b/.test(words)) return ['I’m a girl. My name is Shoko Nishimiya.'];

  const familyIdentity = nameQuestion || /\bwho (?:is|was)\b/.test(words);
  if (familyIdentity && /\b(?:your|shokos) (?:mom|mum|mother)\b/.test(words)) return [characters[2][1]];
  if (familyIdentity && /\b(?:your|shokos) (?:little |younger )?sister\b/.test(words)) return [characters[1][1]];
  if (familyIdentity && /\b(?:your|shokos) (?:grandma|grandmother)\b/.test(words)) return [characters[3][1]];
  if (nameQuestion && /\b(?:you|your|yourself)\b/.test(words) && !named.length) return replies.identity;
  if (ageQuestion.test(words)) {
    if (self) return replies.age;
    if (named.length === 1 && named[0][2] === 'snapshot') return ['Yuzuru is my younger sister and a middle school student. I don’t have an exact age for her.'];
    if (named.length) return ['I don’t know their exact age. I can tell you how I know them or their role in my story.'];
  }
  if (feelingsQuestion.test(words) && (selfReference.test(words) || named.length)) {
    const aboutShoya = named.every(([, , id]) => id === 'study' || id === 'wave');
    const myFeelings = /\b(you|your|shoko|shouko)\b/.test(words);
    if (/\b(?:shoya|shouya|naoka|ueno|yuzuru)\s+(?:still )?(?:hate\w*|resent\w*|forgiv\w*) (?:you|shoko)\b/.test(words)) return ['I can’t know exactly what they felt inside. I can tell you what happened between us.'];
    if (aboutShoya && myFeelings) return replies.grudge;
    if (named.some(([, , id]) => id === 'ueno') && myFeelings) return ['My relationship with Naoka was painful and complicated. I can talk about what happened between us, but I can’t say that all those feelings simply went away.'];
    return ['I don’t know exactly what they felt inside. I can tell you what happened between us.'];
  }
  if (named.length && nameQuestion && /\b(?:nickname|call)\b/.test(words)) {
    const detail = named.find(([, , id]) => id === 'nagatsuka')?.[3]?.find(([clue]) => clue.test(words));
    if (detail && shoyaName.test(words)) return [detail[1]];
  }
  if (named.length && nameQuestion && /\b(your|shoyas?|shokos) (?:little |younger |older )?(?:mother|mom|mum|sister|grandmother|grandma|niece|brother in law)\b/.test(words)) {
    const relatives = named.filter(([, , id]) => id !== 'wave' && id !== 'study');
    if (relatives.length) return [relatives.map(([, answer]) => answer).join(' ')];
  }
  if (named.length === 1 && /\b(full|first|last|family|given|birth) name\b|\bsurname\b/.test(words)) return [named[0][1]];
  if (privateDetail.test(words) && (self || named.length)) return ['I don’t know that detail well enough to give you a reliable answer. You can ask about my family or how I know someone.'];
  if (personalQuestion.test(words) && (named.length || self)) {
    const detail = named.length === 1 && named[0][3]?.find(([clue]) => clue.test(words));
    if (detail) return [detail[1]];
    return self ? replies.unknownDetail : replies.unknownCharacterDetail;
  }
  return null;
}

const scopeQuestion = /^(?:(?:(?:what is|whats) (?:the|your) )?scope|(?:what is|whats) your (?:purpose|objective|role)|what (?:do you do|are you for|can i ask(?: you)?|can you (?:do|answer|explain|talk about|help(?: me)? with)|(?:kind of )?(?:questions|topics) (?:can i ask|can you (?:cover|answer))))(?: please)?$|\b(?:your scope|shokos scope|(?:scope|purpose|role) of (?:this|the) (?:chatbot|assistant))\b/;
const asksWhy = /^(?:why(?: is that| was that| though)?|how come|what(?:s| is) the reason|bakit(?: nga| po)?)(?: please)?$/;
const storyReasons = {
  grudge: 'In the film, I saw that Shoya was trying to make amends. I chose to talk with him again, even though what happened at school still hurt. That was my choice, and it took time.',
  shoyaApology: 'Shoya tried to make amends for how he treated me in school. Coming back, returning the notebook, and learning to sign showed an effort to communicate.',
  shoyaFeelings: 'The film shows both things at once. I remembered how badly Shoya treated me, and I could see he was trying to reach out years later.',
  shoyaFriend: 'After Shoya came back and tried to make amends, I was willing to talk again. The film shows our trust growing over time.',
  shoyaSigning: 'Sign language gave us a way to communicate directly. When Shoya returned my notebook, he could use signs to speak with me.',
  notebook: 'Writing gave my classmates and me another way to communicate. We could put our words down so the other person could read them.',
  shoyaCrush: 'The film shows me trying to tell Shoya how I feel. He misunderstands what I say, so we don’t get to talk about it clearly in that scene.',
  shoyaDating: 'The film ends while we’re still rebuilding our relationship. It leaves what happens afterward open.',
  shoyaReciprocity: 'The film shows that Shoya cares, but it doesn’t give a definite answer about his romantic feelings.',
  past: 'The film shows the bullying continuing at school before I transfer again. It follows the effects of those actions without excusing them.',
};

function explainPreviousTurn(previous) {
  if (!previous) return ['What would you like me to explain? To look up the sign, ask “How do I sign Why?”'];
  if (!previous.outside) {
    const key = Object.keys(storyReasons).find(id => previous.answer === replies[id][0]);
    if (key) return [storyReasons[key]];
    const siteReason = explainSiteReply(previous);
    if (siteReason) return siteReason;
  }
  return ['Which part of my last reply would you like me to explain?'];
}

export function replyToShoko(question, context = {}) {
  const questions = question.split(/\?\s*|\r?\n(?=\s*(?:[-*•]\s+|\d+[.)]\s+))/)
    .map(part => part.replace(/^\s*(?:[-*•]\s+|\d+[.)]\s+)/, '').trim()).filter(Boolean);
  if (questions.length < 2) return replyInContext(questions[0] ?? question, context);

  const history = [...(context.history ?? [])];
  const answers = questions.map(part => {
    const reply = replyInContext(part, { ...context, history });
    const [answer, label, section] = reply;
    history.push({ question: part, answer, label, section, outside: reply === replies.other });
    return reply;
  });
  if (answers.every(answer => answer === replies.other)) return replies.other;
  const link = answers.find(answer => answer[2]);
  return [answers.map(([answer], index) => `${index + 1}. ${answer}`).join('\n\n'), ...(link?.slice(1) ?? [])];
}

export function shokoStoryReply(question) {
  const answer = replyToShoko(question, { legacy: true, storyOnly: true });
  if (!answer[2] && ![replies.other, replies.clarifyWhere, replies.scope, replies.sticker].includes(answer)) {
    return answer[0];
  }
}

function replyInContext(question, context) {
  const history = context.history ?? [];
  const wording = conversationWording(normalizeAddress(question));
  const latest = history.at(-1);
  if (!context.storyOnly) {
    if (asksWhy.test(wording)) return explainPreviousTurn(latest);
    const aside = replyToSiteAside(wording, latest);
    if (aside) return aside;
  }
  const previousTurn = history.slice(-3).findLast(turn => !turn.outside);
  if (/^why did you (?:forgiv\w* him|(?:talk to|trust) him again)$/.test(wording)
      && /\bshoya\b/i.test(previousTurn?.question + ' ' + previousTurn?.answer)) return [storyReasons.grudge];
  const replyContext = { ...context, previousTurn, previousDestination: previousTurn?.section ?? context.previousDestination };
  if (!context.storyOnly) {
    let learning;
    // Infer context from existing messages, so the guide needs no additional saved data.
    let cue;
    for (const turn of history.slice(-6)) {
      const wording = conversationWording(normalizeAddress(turn.question));
      const intent = !turn.outside && (learningIntent(wording, learning) ?? learningFollowUp(wording, learning, cue));
      learning = intent && !['negative', 'past', 'hypothetical', 'uncertain', 'question'].includes(intent.act) ? intent : undefined;
      cue = turn.answer?.split(/(?<=[.!?])\s+/).at(-1) ?? '';
    }
    const intent = learningIntent(wording, learning) ?? learningFollowUp(wording, learning, cue);
    if (intent) {
      if (intent.coding && ['help', 'difficulty'].includes(intent.act)) {
        return ['I can help you practice asking for help with ' + intent.subject + ' in Sign Messenger. What part are you stuck on?',
          'Open Sign Messenger', '/sign-messenger'];
      }
      return [learningReply(intent).join(' ')];
    }
  }
  const answer = replyToQuestion(question, replyContext);
  if (answer !== replies.other) return answer;

  if (!context.storyOnly && /^(?:(?:and|so|then) )?(?:(?:what|how) about|(?:can|could) you tell me about) (?:it|this|that|its)\b/.test(wording)) {
    return [latest && !latest.outside ? 'What would you like to know about the last thing we discussed?'
      : 'What are you referring to? You can name a part of the website, a sign, or a character.'];
  }

  const text = normalizeAddress(question);
  const pronoun = /\b(?:she|he|him|her)\b/;
  const character = pronoun.test(text) && previousCharacter(history);
  if (!character || characters.some(([name]) => name.test(text))) return answer;
  const resolved = text.replace(/\bher (?=name|age|hobb\w*|mother|sister|family|school|job)\b/g, `${character}s `)
    .replace(/\b(?:she|he|him|her)\b/g, character);
  return replyToQuestion(resolved, replyContext);
}

function replyToQuestion(question, { legacy = false, location, previousDestination, previousTurn } = {}) {
  const normalized = conversationWording(normalizeAddress(question));
  const text = questionWording(stripAddress(normalized));
  if (/^(hi|hello|hey|how are you(?: doing)?|how is it going|hows your day|nice to meet you)(?: shoko)?$/.test(normalized)) return replies.greeting;
  if (/^(thanks|thank you|bye|goodbye)(?: shoko)?$/.test(text)) return replies.thanks;
  const feeling = /^i feel (?:really )?(tired|sad|happy|worried)$/.exec(text)?.[1];
  if (feeling) return feeling === 'happy' ? ['I’m glad to hear that. What’s going well today?']
    : ['I hear you. Would you like to talk about what happened or take a short break?'];
  if (/^(?:(?:hi|hello|hey)(?: shoko)? )?(?:who are you|what is your name|whats your name|introduce yourself|are you (?:really )?shoko(?: nishimiya)?)$/.test(text)) return replies.identity;
  if (scopeQuestion.test(text)) return replies.scope;
  if (requestedSticker(text)) return replies.sticker;
  if (whereFollowUp.test(text)) return replies.clarifyWhere;

  // A sign lookup should keep its website meaning, even for words such as “age”.
  const signLookup = asksForSign(text) || /\b(sign library|example sentence)\b/.test(text);
  if (!signLookup) {
    if (shoyaName.test(text) && /^(?:why|how come)\b.*\b(?:forgiv\w*|give .* (?:a|another) chance|talk to .* again)\b/.test(text)) return [storyReasons.grudge];
    if (shoyaName.test(text) && /^why\b.*\b(?:bully|bullied|bullying)\b/.test(text)) {
      return ['The film shows Shoya singling me out because I communicated differently and other classmates going along with it. It doesn’t excuse what happened. You can ask what changed when we met again.'];
    }
    const personal = personalReply(text);
    if (personal) return personal;
  }

  const learningTopic = findTopic(learningRules, text);
  if (learningTopic === "learnLikeShoya") return replies[learningTopic];
  if (!legacy) {
    const websiteAnswer = findSiteReply(text, location, previousDestination, previousTurn);
    if (websiteAnswer) return websiteAnswer;
  }
  if (learningTopic) return replies[learningTopic];

  const people = characters.filter(([name]) => name.test(text));
  if (people.length && privateDetail.test(text)) return replies.unknownDetail;
  if (people.length === 2) {
    const characterIds = people.map(([, , id]) => id);
    const pair = characterPairs.find(([first, second, clue]) =>
      characterIds.includes(first) && characterIds.includes(second) && clue.test(text));
    if (pair) return [pair[3]];
  }
  const subject = people.length === 1 ? people[0]
    : people.length === 2 && people.some(([, , id]) => id === "study")
      ? people.find(([, , id]) => id !== "study")
      : null;
  const detail = subject?.[3]?.find(([clue]) => clue.test(text));
  if (detail) return [detail[1]];

  const topic = findTopic(rules, text) ?? findTopic(websiteRules, text);
  if (topic && topic !== "film") return replies[topic];

  if (/^(?:your )?family$/.test(text)) return replies.family;
  const profile = text.replace(/^(?:(?:can you )?tell me about|(?:what|how) about|who (?:is|was|are|were)|how (?:is|was)|(?:do you (?:know|remember)|are you familiar with)(?: who)?|what do you know about|how do you feel about|(?:how|when|where) did you meet)\s+/, '')
    .replace(/\s+(?:is|was|please)$/, '');
  const remainder = people.reduce((rest, [name]) => rest.replace(name, ' '), profile)
    .replace(/\b(?:and|in a silent voice|in the (?:film|movie|story)|nishimiya|ishida|sensei|mr)\b/g, '').trim();
  if (people.length && !remainder) {
    return [people.map(([, answer]) => answer).join(" ")];
  }

  return topic ? replies[topic] : people.length ? replies.unknownCharacterDetail : replies.other;
}

const shoyaSheet = "e8feacc140288a0b.png";
const shokoNotebookSheet = "d4b7ecbf7b404418.png";
const classmatesSheet = "8a2323c84f53bd04.png";
const familiesSheet = "3f5b70d8f7968bac.png";

function castSticker(file, row, label, poses = [0, 1, 2, 3]) {
  return { file, rows: 4, frames: poses.map(pose => row * 4 + pose), label };
}

const castStickers = [
  [classmatesSheet, [
    ["nagatsuka", "Tomohiro Nagatsuka raises a fist and grins", "Tomohiro breaks into a grin", [0, 2, 3, 2]],
    ["sahara", "Miyoko Sahara gives a shy wave", "Miyoko smiles bashfully", [0, 1, 3, 3]],
    ["ueno", "Naoka Ueno tilts her head and folds her arms", "Naoka gives a small smile", [2, 1, 3, 3]],
    ["kawai", "Miki Kawai adjusts her glasses and smiles", "Miki smiles with her eyes closed", [0, 2, 3, 3]],
  ]],
  [familiesSheet, [
    ["mashiba", "Satoshi Mashiba waves and smiles", "Satoshi gives a bright smile", [0, 2, 2, 3]],
    ["yaeko", "Yaeko Nishimiya gives a small nod", "Yaeko glances over and smiles", [0, 1, 3, 3]],
    ["shimada", "Kazuki Shimada looks aside and brushes his hair back", "Kazuki glances up and looks aside", [0, 1, 1, 3]],
    ["miyako", "Miyako Ishida gives a warm wave", "Miyako smiles with her eyes closed", [0, 2, 2, 3]],
  ]],
].flatMap(([file, rows]) => rows.flatMap(([id, label, alternate, poses], row) => [
  [id, castSticker(file, row, label)],
  [`${id}-alt`, castSticker(file, row, alternate, poses)],
]));
const thinkingFrames = [4, 5, 6, 7];

const stickers = new Map([
  ["welcome", { file: shoyaSheet, frames: [4, 5, 6, 7, 6], cue: "✦", label: "Shoya says hello" }],
  ["study", { file: shoyaSheet, frames: [0, 1, 2, 3, 4], label: "Shoya writes in his notebook" }],
  ["thinking", { file: shoyaSheet, frames: thinkingFrames, label: "Shoya pauses to think" }],
  ["cheer", { file: shoyaSheet, frames: thinkingFrames, cue: "★", label: "Shoya cheers you on" }],
  ["question", { file: shoyaSheet, frames: thinkingFrames, cue: "?", label: "Shoya looks puzzled" }],
  ["unsure", { file: shokoNotebookSheet, frames: [0, 3, 1, 3], cue: "?", label: "Shoko pauses over her notebook" }],
  ["wave", { file: "f67e1a48c0a01b7c.png", frames: [0, 1, 2, 3, 4, 5, 6, 7], label: "Shoko waves" }],
  ["smile", { file: shokoNotebookSheet, frames: [0, 1, 2, 4], label: "Shoko smiles" }],
  ["notebook", { file: shokoNotebookSheet, frames: [0, 1, 2, 3, 4], label: "Shoko holds her notebook" }],
  ["snapshot", { file: "26c7a30c19d41e2c.png", frames: [0, 1, 2, 3], rows: 1, label: "Yuzuru holds up a photo" }],
  ...castStickers,
]);
const destinations = new Set(Object.values(replies).map(([, , section]) => section).filter(Boolean));
const historyKey = "sg-shoko-chat-v1";
const historyLimit = 50;
const whereFollowUp = /^(?:where(?: is it| was it| can i (?:see|find|open) it| do i (?:go|find it))?|wheres (?:it|that|the sticker)|where (?:is|are) (?:the|my) stickers?|link(?: please)?)$/;

function loadChatHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(historyKey));
    if (!Array.isArray(saved)) return [];
    return saved.filter(turn => turn
      && typeof turn.question === "string" && turn.question.length <= 240
      && typeof turn.answer === "string"
      && (turn.section == null || ((destinations.has(turn.section) || isSiteDestination(turn.section)) && typeof turn.label === "string"))
      && (turn.sticker == null || stickers.has(turn.sticker))
      && typeof turn.outside === "boolean").slice(-historyLimit);
  } catch {
    return [];
  }
}

function saveChatHistory(history) {
  try {
    if (history.length) localStorage.setItem(historyKey, JSON.stringify(history));
    else localStorage.removeItem(historyKey);
  } catch {
    // The current conversation still works if browser storage is unavailable.
  }
}

function followUp(question, previous) {
  if (!previous || previous.outside) return null;
  const text = normalize(question);
  const where = whereFollowUp.test(text);
  const asksForSticker = where && /\bstickers?\b/.test(text);
  if (/^(?:again|show (?:me )?(?:it |that )?again|say that again|can you repeat that)$/.test(text)) {
    return { ...previous, question };
  }
  if (where && previous.section && !asksForSticker) {
    return { ...previous, question, answer: "You can get there using the link below.", sticker: "study" };
  }
  if (where && !asksForSticker && !/^link\b/.test(text) && replyToShoko(previous.question) === replies.meet) {
    return { question, answer: "I first met Shoya in his elementary school classroom, when I transferred into his class.", sticker: "thinking", outside: false };
  }
  if (where && previous.sticker && !/^link\b/.test(text) && (asksForSticker || previous.answer === replies.sticker[0])) {
    return { question, answer: "The sticker is right above this message. Here it is again!", sticker: previous.sticker, outside: false };
  }
  return null;
}

function previousCharacter(history) {
  for (const turn of history.slice(-3).reverse()) {
    if (turn.outside || turn.section || (turn.sticker && replyToShoko(turn.question) === replies.sticker)) break;
    const text = normalize(turn.question);
    const names = characters.map(([name]) => name.exec(text)?.[0]).filter(Boolean);
    if (names.length) return names.length === 1 ? names[0] : null;
  }
  return null;
}

function namedSticker(text) {
  let first = null;
  for (const [name, , sticker] of characters) {
    const match = sticker && name.exec(text);
    if (match && (!first || match.index < first.index)) first = { index: match.index, sticker };
  }
  return first?.sticker;
}

function requestedSticker(text) {
  if (text === "sticker") return "any";
  const request = /^(?:(?:can|could|would) you )?(?:send|show)(?: me)? (?:(?:an?|the) )?(?:(.+) )?sticker(?: please)?$/.exec(text);
  if (request) return request[1] ? namedSticker(request[1]) : "any";
  const name = /^(.+) sticker$/.exec(text)?.[1];
  if (name) return namedSticker(name);
}

const topicStickers = [
  [[replies.other, replies.clarifyWhere, replies.unknownDetail, replies.unknownCharacterDetail], ["question", "unsure"]],
  [[replies.greeting, replies.identity, replies.scope], ["wave", "welcome", "mashiba"]],
  [[replies.thanks, replies.quiz, replies.learningPath], ["nagatsuka", "cheer", "smile"]],
  [[replies.practice, replies.friends, replies.daily], ["sahara", "sahara-alt", "wave"]],
  [[replies.family, replies.life], ["yaeko", "snapshot", "yaeko-alt"]],
  [[replies.shoyaApology, replies.shoyaFeelings, replies.grudge, replies.past, replies.rescue], ["notebook", "thinking"]],
  [[replies.shoyaCrush, replies.confession, replies.shoyaDating, replies.shoyaReciprocity], ["smile", "notebook"]],
  [[replies.video, replies.camera], ["snapshot", "study", "thinking"]],
  [[replies.review, replies.notebook], ["notebook", "study", "smile"]],
  [[replies.start, replies.learnLikeShoya, replies.shoyaSigning, replies.alphabet, replies.library], ["study", "sahara", "notebook"]],
];

function pickSticker(options, history) {
  const recent = history.slice(-3).reverse().map(turn => turn.sticker);
  return options.find(sticker => !recent.includes(sticker))
    ?? options.reduce((oldest, sticker) => recent.indexOf(sticker) > recent.indexOf(oldest) ? sticker : oldest);
}

function replySticker(reply, text, history) {
  const requested = reply === replies.sticker ? requestedSticker(text) : null;
  if (requested === "any") return pickSticker(["nagatsuka", "snapshot", "ueno", "miyako", "wave"], history);
  const named = requested ?? namedSticker(text);
  const topic = topicStickers.find(([replies]) => replies.includes(reply))?.[1];
  if (topic) return pickSticker(topic, history);
  if (named) {
    const alternate = `${named}-alt`;
    if (stickers.has(alternate)) return pickSticker([named, alternate], history);
    if (requested) return named;
    return pickSticker([named, "notebook", "thinking"], history);
  }
  return pickSticker(reply[2] ? ["study", "sahara", "notebook"] : ["thinking", "notebook"], history);
}

function createSticker(name, stickerSources) {
  const { file, frames, cue, rows = 2, label } = stickers.get(name);
  const sticker = document.createElement("button");
  sticker.type = "button";
  sticker.className = "chat-reply-sticker";
  sticker.dataset.sticker = name;
  if (rows === 1) sticker.classList.add("chat-sticker-portrait");

  const image = document.createElement("img");
  image.alt = "";
  const pose = frame => `translate(${-25 * (frame % 4)}%, ${-100 / rows * Math.floor(frame / 4)}%)`;
  Object.assign(image.style, {
    position: "absolute", top: "0", left: "0", width: "400%", maxWidth: "none",
    height: `${rows * 100}%`, transform: pose(frames.at(-1)),
  });
  sticker.append(image);

  let badge;
  if (cue) {
    badge = document.createElement("span");
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = cue;
    Object.assign(badge.style, {
      position: "absolute", top: "2px", right: "2px", display: "grid", placeItems: "center",
      width: "22px", height: "22px", borderRadius: "50%", background: cue === "?" ? "#f6e1c9" : "#e4efeb",
      color: cue === "?" ? "#714a2d" : "#365e64", font: "700 16px/1 system-ui, sans-serif",
    });
    sticker.append(badge);
  }

  const indicator = document.createElement("span");
  indicator.className = "chat-sticker-control";
  indicator.setAttribute("aria-hidden", "true");
  sticker.append(indicator);
  let ready = false;
  let playing = false;
  let animations = [];

  function updatePlayback() {
    const active = ready && playing && typeof image.animate === "function";
    indicator.textContent = active ? "❚❚" : "▶";
    sticker.setAttribute("aria-label", `${active ? "Pause" : "Play"} sticker: ${label}`);
    if (!active) {
      animations.forEach(animation => animation.pause());
      return;
    }
    if (animations.length) {
      animations.forEach(animation => animation.play());
      return;
    }

    const loop = [...frames, ...frames.slice(1, -1).reverse()];
    const poses = [...loop, loop[0]].map(frame => ({ transform: pose(frame), easing: "steps(1, end)" }));
    const timing = { duration: loop.length * 170, iterations: Infinity };
    animations = [image.animate(poses, timing)];
    if (badge) {
      animations.push(badge.animate([
        { transform: "translateY(3px) scale(.88)" }, { transform: "translateY(-2px) scale(1.08)" },
        { transform: "translateY(3px) scale(.88)" },
      ], { ...timing, easing: "steps(3, end)" }));
    }
  }

  image.addEventListener("load", () => {
    ready = true;
    updatePlayback();
  }, { once: true });
  image.addEventListener("error", () => {
    // A preview with a restrictive image policy may reject embedded images.
    if (image.getAttribute("src") !== `/assets/${file}`) {
      image.src = `/assets/${file}`;
      return;
    }
    sticker.hidden = true;
  });
  updatePlayback();
  image.src = stickerSources[file] ?? `/assets/${file}`;
  return {
    element: sticker,
    setPlaying(value) {
      playing = value;
      updatePlayback();
    },
  };
}

export function initChat({ legacy = false, stickerSources = {} } = {}) {
  const launcher = document.querySelector(".chibi-chat-launch");
  const panel = document.getElementById("chibi-chat");
  const thread = document.getElementById("chat-thread");
  const close = panel.querySelector(".chat-close");
  const form = panel.querySelector(".chat-form");
  const input = form.querySelector("input");
  const send = form.querySelector('button[type="submit"]');
  const clear = panel.querySelector(".chat-clear");
  const settings = panel.querySelector(".chat-settings");
  const suggestions = panel.querySelector(".chat-suggestions");
  const confirmation = panel.querySelector(".chat-clear-confirmation");
  const cancelClear = panel.querySelector(".chat-clear-cancel");
  const confirmClear = panel.querySelector(".chat-clear-accept");
  const chatMenus = [suggestions, settings];
  const exchanges = document.createElement("div");
  thread.append(exchanges);
  let history = loadChatHistory();
  let sentMarker;
  let pendingReply;
  let activeSticker;
  let inView = false;
  let wantsPlayback = false;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const stickerObserver = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(entries => {
      const entry = entries.find(({ target }) => target === activeSticker?.element);
      if (!entry) return;
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      syncStickerPlayback();
    }, { root: thread, threshold: 0.15 })
    : null;

  function syncStickerPlayback() {
    activeSticker?.setPlaying(wantsPlayback && inView && !panel.hidden && !document.hidden);
  }

  function selectSticker(sticker, autoplay) {
    if (activeSticker !== sticker) {
      if (activeSticker) {
        activeSticker.setPlaying(false);
        stickerObserver?.unobserve(activeSticker.element);
      }
      activeSticker = sticker;
      inView = !stickerObserver;
      if (sticker) stickerObserver?.observe(sticker.element);
    }
    wantsPlayback = autoplay;
    syncStickerPlayback();
  }

  function toggle(open) {
    if (!open) chatMenus.forEach(menu => { menu.open = false; });
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    if (open) thread.scrollTop = thread.scrollHeight;
    syncStickerPlayback();
    (open ? close : launcher).focus();
  }

  function makeTurn(question) {
    const continued = followUp(question, history.at(-1));
    if (continued) {
      if (continued.section && continued.answer !== history.at(-1)?.answer) {
        continued.sticker = pickSticker(["study", "notebook", "sahara"], history);
      }
      return continued;
    }

    const reply = replyToShoko(question, { legacy, location: window.location, history });
    const text = stripAddress(normalizeAddress(question));
    let [answer, label, section] = reply;
    if (legacy && (section === "first-hello" || section === "hello-quiz")) {
      [answer, label, section] = answer === replies.video[0]
        ? ["This preview has a beginner activity on visual communication. Signing videos are planned.", replies.practice[1], replies.practice[2]]
        : replies.practice;
    }
    return { question, answer, label, section, outside: reply === replies.other, sticker: replySticker(reply, text, history) };
  }

  function renderUserLine(question, latest) {
    const userLine = document.createElement("div");
    userLine.className = "chat-line chat-line-user";
    const userMessage = document.createElement("p");
    userMessage.className = "chat-user";
    userMessage.textContent = question;
    userLine.append(userMessage);
    if (latest) {
      sentMarker?.remove();
      sentMarker = document.createElement("span");
      sentMarker.className = "chat-sent";
      sentMarker.textContent = "Sent";
      userLine.append(sentMarker);
    }
    return userLine;
  }

  function renderShokoLine() {
    const shokoLine = document.createElement("div");
    shokoLine.className = "chat-line chat-line-shoko";
    const shokoHead = document.createElement("span");
    shokoHead.className = "chat-head-shoko";
    shokoHead.setAttribute("aria-hidden", "true");
    const content = document.createElement("div");
    content.className = "chat-line-content";
    const name = document.createElement("span");
    name.className = "chat-sender";
    name.textContent = "Shoko";
    content.append(name);
    shokoLine.append(shokoHead, content);
    return { shokoLine, content };
  }

  function renderTurn({ question, answer, label, section, outside, sticker }, latest = false) {
    const exchange = document.createElement("div");
    const userLine = renderUserLine(question, latest);
    const { shokoLine, content } = renderShokoLine();
    const response = document.createElement("div");
    response.className = "chat-message";
    const message = document.createElement("p");
    message.className = "chat-message-copy";
    if (outside) {
      response.classList.add("chat-outside");
      const status = document.createElement("strong");
      status.textContent = "Information unavailable";
      message.append(status, " ");
    }
    message.append(outside ? replies.other[0] : answer);
    response.append(message);
    const reaction = sticker ?? (outside ? "question" : null);
    const animation = reaction ? createSticker(reaction, stickerSources) : null;
    if (animation) {
      animation.element.addEventListener("click", () => {
        selectSticker(animation, activeSticker !== animation || !wantsPlayback);
      });
      content.append(animation.element);
    }
    if (section) {
      const link = document.createElement("a");
      link.className = "chat-destination";
      link.href = section.startsWith("/") ? section : "/learn#" + section;
      const arrow = document.createElement("span");
      arrow.textContent = "→";
      arrow.setAttribute("aria-hidden", "true");
      link.append(label, arrow);
      link.addEventListener("click", () => toggle(false));
      response.append(link);
    }
    content.append(response);
    exchange.append(userLine, shokoLine);
    exchanges.append(exchange);
    return animation;
  }

  function renderTyping() {
    const exchange = document.createElement("div");
    const { shokoLine, content } = renderShokoLine();
    const bubble = document.createElement("div");
    bubble.className = "chat-message chat-typing";
    bubble.setAttribute("role", "status");
    bubble.setAttribute("aria-label", "Shoko is typing");
    for (let index = 0; index < 3; index++) {
      const dot = document.createElement("span");
      dot.setAttribute("aria-hidden", "true");
      bubble.append(dot);
    }
    content.append(bubble);
    exchange.append(renderUserLine(pendingReply.question, true), shokoLine);
    exchanges.append(exchange);
    pendingReply.element = exchange;
    thread.scrollTop = thread.scrollHeight;
  }

  function renderHistory() {
    selectSticker(undefined, false);
    exchanges.replaceChildren();
    sentMarker = undefined;
    history.forEach((turn, index) => {
      const latest = !pendingReply && index === history.length - 1;
      const animation = renderTurn(turn, latest);
      if (latest) selectSticker(animation, !reducedMotion?.matches);
    });
    if (pendingReply) renderTyping();
    clear.disabled = !history.length && !pendingReply;
    thread.scrollTop = thread.scrollHeight;
  }

  function ask(question) {
    if (pendingReply) return false;
    pendingReply = { question };
    send.disabled = true;
    clear.disabled = false;
    selectSticker(undefined, false);
    renderTyping();
    pendingReply.timer = setTimeout(() => {
      pendingReply.element.remove();
      pendingReply = undefined;
      send.disabled = false;
      finishReply(question);
    }, 700);
    return true;
  }

  function finishReply(question) {
    const turn = makeTurn(question);
    history.push(turn);
    if (history.length > historyLimit) {
      history.shift();
      exchanges.firstElementChild.remove();
    }
    saveChatHistory(history);
    const animation = renderTurn(turn, true);
    clear.disabled = false;
    thread.scrollTop = thread.scrollHeight;
    selectSticker(animation, !reducedMotion?.matches);
  }

  renderHistory();
  document.addEventListener("visibilitychange", syncStickerPlayback);
  reducedMotion?.addEventListener?.("change", event => {
    if (event.matches) selectSticker(activeSticker, false);
  });
  window.addEventListener("storage", event => {
    if (event.key !== historyKey && event.key !== null) return;
    history = loadChatHistory();
    renderHistory();
  });
  function showClearConfirmation(show) {
    clear.hidden = show;
    confirmation.hidden = !show;
  }

  clear.addEventListener("click", () => {
    suggestions.open = false;
    showClearConfirmation(true);
    cancelClear.focus();
  });
  cancelClear.addEventListener("click", () => {
    showClearConfirmation(false);
    clear.focus();
  });
  settings.addEventListener("toggle", () => {
    if (!settings.open) {
      suggestions.open = false;
      showClearConfirmation(false);
    }
  });
  confirmClear.addEventListener("click", () => {
    if (pendingReply) {
      clearTimeout(pendingReply.timer);
      pendingReply = undefined;
      send.disabled = false;
    }
    history = [];
    saveChatHistory(history);
    settings.open = false;
    showClearConfirmation(false);
    renderHistory();
    input.focus();
  });
  suggestions.querySelector("summary").addEventListener("click", () => showClearConfirmation(false));
  document.addEventListener("pointerdown", event => {
    chatMenus.forEach(menu => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
  });
  launcher.addEventListener("click", () => toggle(panel.hidden));
  close.addEventListener("click", () => toggle(false));
  panel.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const menu = chatMenus.find(candidate => candidate.open);
    if (menu) {
      menu.open = false;
      menu.querySelector("summary").focus();
    } else toggle(false);
  });
  const choices = suggestions.querySelector(".chat-choices");
  if (!legacy) {
    const quickQuestions = [
      "What is the purpose of this website?",
      "How do I use Sign Messenger?",
      "What is your story?",
      "What are the practice guidelines?",
    ];
    choices.prepend(...quickQuestions.map(question => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.guide = "";
      button.textContent = question;
      return button;
    }));
  }
  const prompts = [...choices.querySelectorAll("[data-guide]")];
  if (prompts.length > 2) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "chat-suggestions-more";
    more.textContent = "More";
    more.setAttribute("aria-label", "Show more suggestions");
    choices.append(more);
    let first = 0;
    const showPair = () => prompts.forEach((button, index) => {
      button.hidden = index < first || index >= first + 2;
    });
    showPair();
    more.addEventListener("click", () => {
      first = first + 2 < prompts.length ? first + 2 : 0;
      showPair();
    });
  }
  prompts.forEach(button => {
    button.addEventListener("click", () => {
      if (!ask(button.textContent.trim())) return;
      suggestions.open = false;
      settings.open = false;
      thread.scrollTop = thread.scrollHeight;
      input.focus();
    });
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || !ask(question)) return;
    input.value = "";
    input.focus();
  });
}
