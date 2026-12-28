// The family, what they argue about, and what they say. No logic beyond truth tests.
export const SIBLINGS = {
  pip:  { name: 'Pip', who: 'The youngest', recalls: 'Climbing, and never touching the ground', colour: '#ff5a1f', bye: 'I was the only one who had any fun here.', loss: 'Without Pip, nobody remembers climbing. You drift through the place like dust.' },
  ivo:  { name: 'Ivo', who: 'The quiet one', recalls: 'The shouting', colour: '#8b2bff', bye: 'You all want it not to have happened. Fine. It didn’t.', loss: 'Without Ivo, nobody remembers the shouting. It never happened.' },
  mina: { name: 'Mina', who: 'The musical one', recalls: 'The tunes', colour: '#ff2e88', bye: 'I haven’t whistled a note since, you know.', loss: 'Without Mina, there is no music and no sound at all.' },
  ruth: { name: 'Ruth', who: 'The eldest', recalls: 'Exactly who did what', colour: '#1d6bff', bye: 'Believe whatever you like, then.', loss: 'Without Ruth, nobody will say when something isn’t true. Neither can you.' },
  teo:  { name: 'Teo', who: 'The gambler', recalls: 'Cards with Grandma', colour: '#00a86b', bye: 'Grandma would have hated this.', loss: 'Without Teo, you don’t get to choose what they talk about.' },
  hal:  { name: 'Hal', who: 'The careful one', recalls: 'What everything cost', colour: '#e8a800', bye: 'Work out what it’s worth without me.', loss: 'Without Hal, nobody is keeping count. The numbers are gone.' },
};
export const IDS = Object.keys(SIBLINGS);

// Five places on the homestead, one for each sundown.
export const ROOMS = [null,
  { name: 'The kitchen', line: 'Nobody has taken the chair at the head of the table, or the hat off its hook.' },
  { name: 'The barn', line: 'Six heights are notched into the barn post, all cut by the same knife.' },
  { name: 'The front room', line: 'The lamp in the window was already lit when they rode in. Each of them thinks one of the others lit it.' },
  { name: 'The dry creek', line: 'Six horses stand by what’s left of the water. None of them will come near you.' },
  { name: 'The ridge', line: 'There’s a new grave up on the ridge. They go up one at a time. You wait for somebody to say whose it is.' },
];

export const TOPICS = {
  footing:  { title: 'We climbed out from under it', by: ['pip', 'ivo'], effect: 'You can stand on the words, and jump off them.', feel: { mina: -2, ruth: -2, teo: -1, hal: -2 } },
  metrical: { title: 'We danced on the ceiling', by: ['pip', 'mina'], effect: 'Every sixteen beats, the world turns upside down.', feel: { ivo: -2, ruth: -2, teo: -1, hal: -2 } },
  shuffled: { title: 'We played cards in the hayloft', by: ['pip', 'teo'], effect: 'Every ledge is a card. ♣ springs, ♦ pays, ♥ heals, ♠ collapses.', feel: { ivo: -1, mina: -2, ruth: -2, hal: -2 } },
  load:     { title: 'We carried too much', by: ['pip', 'hal'], effect: 'Photographs weigh you down, and there are twice as many to find.', feel: { ivo: -2, mina: -2, ruth: -1, teo: -2 } },
  punctual: { title: 'The music drowned them out', by: ['ivo', 'mina'], effect: 'The words only move on the beat.', feel: { pip: -2, ruth: -1, teo: -2, hal: -2 } },
  reply:    { title: 'Somebody finally answered back', by: ['ivo', 'ruth'], effect: 'Speaking up sends the words back, and can slam the door.', feel: { pip: -1, mina: -2, teo: -2, hal: -2 } },
  tariff:   { title: 'We were paid to keep quiet', by: ['ivo', 'hal'], effect: 'Near misses pay double. There is more shouting.', feel: { pip: -2, mina: -1, ruth: -2, teo: -2 } },
  contempt: { title: 'You had to pick your moment', by: ['mina', 'ruth'], effect: 'Speak up on the beat to clear the air. Off the beat, it costs you a hit.', feel: { pip: -2, ivo: -2, teo: -1, hal: -2 } },
  futures:  { title: 'Grandma always bet on us', by: ['teo', 'hal'], effect: 'Before each place, bet photographs on getting through untouched. Pays double.', feel: { pip: -2, ivo: -1, mina: -2, ruth: -2 } },
  jeopardy: { title: 'Everyone got a second chance', by: ['teo', 'ruth'], effect: 'Once in each place, you can try again. Your first try is still out there with you.', feel: { pip: -2, ivo: -2, mina: -1, hal: -2 } },
};

const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
const cap = t => t[0].toUpperCase() + t.slice(1);
// Truth is whatever the family currently remembers. Lose Ivo, and "Nobody ever shouted" becomes true.
export const STATEMENTS = [
  { text: () => 'Nobody ever climbed anything in this house.', truth: s => !s.has('pip'), about: 'pip' },
  { text: () => 'If you jumped in this house, you came back down.', when: s => !s.holds('metrical'), truth: s => s.has('pip'), about: 'pip' },
  { text: () => 'The whole place used to turn upside down.', truth: s => s.holds('metrical'), about: 'metrical' },
  { text: () => 'You could stand on the things they said.', truth: s => s.holds('footing'), about: 'footing' },
  { text: () => 'Nobody ever shouted in this house.', truth: s => !s.has('ivo'), about: 'ivo' },
  { text: () => 'It paid double to stay out of the way.', truth: s => s.holds('tariff'), about: 'tariff' },
  { text: () => 'The shouting kept time with the music.', truth: s => s.holds('punctual'), about: 'punctual' },
  { text: () => 'There was always music in this house.', truth: s => s.has('mina'), about: 'mina' },
  { text: () => 'The photographs weighed us down.', truth: s => s.holds('load'), about: 'load' },
  { text: () => 'Some of the ledges were lucky.', truth: s => s.holds('shuffled'), about: 'shuffled' },
  { text: () => 'If you answered back, the words went back.', truth: s => s.holds('reply'), about: 'reply' },
  { text: () => 'Speaking up at the wrong moment got you hurt.', truth: s => s.holds('contempt'), about: 'contempt' },
  { text: () => 'You always got a second try.', truth: s => s.holds('jeopardy'), about: 'jeopardy' },
  { text: () => 'You could bet on getting through untouched.', truth: s => s.holds('futures'), about: 'futures' },
  { text: () => 'You could take three hits before it was too much.', truth: () => true, why: () => 'It’s always three.' },
  { text: () => 'You could take four hits before it was too much.', truth: () => false, why: () => 'It’s always three.' },
  { text: () => 'Nobody has been promised anything since we rode in.', truth: s => !s.promised, why: s => (s.promised ? 'You’ve made a promise.' : 'You haven’t promised anybody anything.') },
  { text: () => 'Somebody at this table has been made a promise.', truth: s => s.promised > 0, why: s => (s.promised ? 'You’ve made a promise.' : 'You haven’t promised anybody anything.') },
  { text: (s, v) => `There ${v === 1 ? 'is one' : `are ${NUM[v]}`} of us left at this table.`, vary: s => s.here, max: 6, truth: (s, v) => v === s.here, why: s => `Count them: ${NUM[s.here]}.` },
  { text: (s, v) => `So far we’ve agreed on ${v ? `${NUM[v]} thing${v === 1 ? '' : 's'}` : 'nothing'}.`, vary: s => s.settled, max: 5, truth: (s, v) => v === s.settled, why: s => `They’ve agreed on ${s.settled ? NUM[s.settled] : 'nothing'} so far.` },
  { text: (s, v) => `This is our ${NTH[Math.max(1, v)]} sundown here.`, vary: s => s.evening, max: 5, truth: (s, v) => Math.max(1, v) === s.evening, why: s => `It’s the ${NTH[s.evening]}.` },
];
// The reason behind an answer, so a wrong call teaches you something.
export function why(st, s) {
  if (st.why) return st.why(s);
  const S = SIBLINGS[st.about]; if (S) return s.has(st.about) ? `${S.name} is still here, and remembers it.` : `${S.name} has gone, and it went with them.`;
  return s.holds(st.about) ? `They agreed on it: “${TOPICS[st.about].title}”.` : 'It isn’t one of the things they’ve agreed on.';
}
export { cap };
