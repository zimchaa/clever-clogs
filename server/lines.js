// Gusta the windmill's script. {x} is filled in by the server.
import { pick } from './questions/index.js';
const L = {
  welcome: ['Hello hello! I’m Gusta, and my mill is missing its cogs. Whoever collects {n} of them brings me back to life.', 'Clogs on, everybody! I’m Gusta. My cogs have rolled all over {board}, and I need {n} back.'],
  roll: ['Phones up! Roll, then pick which way to walk.', 'Clogs at the ready. Roll!', 'Off we trot. Which way will you go?', 'Round {r}. Give it a roll!'],
  ready_cog: ['{cat}! {teams}, there’s a cog in this for you.', 'Time for {cat}. Cog on the line for {teams}.'],
  ready: ['{cat}, everybody. Points for all who know it.', 'A bit of {cat} for the whole room.'],
  allright: ['Every single one of you! Was that too easy?', 'Full marks all round. I’ll have to try harder.'],
  nobody: ['Nobody? Not one? I felt a chill in my sails.', 'Oh dear. Let’s say that one was difficult.'],
  some: ['{teams} got it!', 'Well clogged, {teams}!', 'Take a bow, {teams}.'],
  cog: ['And that’s a cog for {teams}! I felt that one click.', '{teams} found a cog!'],
  streak: ['{teams} is on a run of {n}. Somebody slow them down.'],
  challenge: ['Everyone up! It’s show and tell.', 'Phones out, dignity away. It’s show and tell!'],
  gallery: ['Let’s see what you’ve done. Give each one your stars.', 'Exhibition time. Be generous. Or don’t.'],
  event: ['Hold on to your clogs. {name}', 'Oh no, not again! {name}'],
  standings: ['{lead} leads the way. {last}, the wind can always turn.', 'Out in front, {lead}. {last}, I believe in you.'],
  finale: ['The wind is up! One last question, and you decide what to risk.'],
  podium: ['The sails are turning! {lead}, you are the cleverest clogs of all!'],
};
export function say(key, vars = {}) {
  return pick(L[key]).replace(/\{(\w+)\}/g, (_, k) => (Array.isArray(vars[k]) ? list(vars[k]) : vars[k] ?? ''));
}
export const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
