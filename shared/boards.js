// Shared by the server (rules) and the TV (3D scenery).
export const CATEGORIES = {
  world:   { name: 'World',   icon: '🌍', color: '#2D8CFF', blurb: 'flags, maps and far-off places' },
  nature:  { name: 'Nature',  icon: '🦉', color: '#35B44A', blurb: 'creatures great and small' },
  history: { name: 'History', icon: '🏰', color: '#FFC72E', blurb: 'who did what, and when' },
  science: { name: 'Science', icon: '🔬', color: '#9B5DE5', blurb: 'numbers, planets and elements' },
  sound:   { name: 'Sound',   icon: '🎵', color: '#FF5A5F', blurb: 'tunes, beats and sharp ears' },
  words:   { name: 'Words',   icon: '📚', color: '#12BDB4', blurb: 'spelling, stories and art' },
};
export const CAT_IDS = Object.keys(CATEGORIES);

const S = (s) => s.split(' ');
export const BOARDS = {
  cinder: {
    name: 'Cinder Isle', tagline: 'A sunny island with a temper',
    hazard: { name: 'Lava', icon: '🌋', rule: 'Lose 75 points and scramble back 3 spaces' },
    event: { id: 'mash', name: 'Eruption!', how: 'Tap as fast as you can to outrun the lava' },
    spaces: S('gift world nature history hazard science sound words show world science nature gift history words sound hazard science nature world show words sound history'),
  },
  frost: {
    name: 'Frostbite Lake', tagline: 'Pretty, and extremely slippery',
    hazard: { name: 'Black ice', icon: '🧊', rule: 'Skid 1 to 4 extra spaces and lose 40 points' },
    event: { id: 'needle', name: 'Ice crack!', how: 'Stop the needle in the middle, three times' },
    spaces: S('gift nature words hazard world sound science history show words nature sound hazard world history science gift sound nature words show science history world'),
  },
  orbit: {
    name: 'Out to Orbit', tagline: 'No gravity, no manners',
    hazard: { name: 'Black hole', icon: '🕳️', rule: 'Lose 50 points and pop out somewhere random' },
    event: { id: 'react', name: 'Meteor shower!', how: 'Wait for green, then tap. Too early counts against you' },
    spaces: S('gift science world sound hazard history nature words show science history world gift nature sound words hazard world science history show nature words sound'),
  },
  manor: {
    name: 'Midnight Manor', tagline: 'The ghosts keep score',
    hazard: { name: 'Pickpocket ghost', icon: '👻', rule: 'A ghost steals 75 points and gives them to last place' },
    event: { id: 'blind', name: 'Witching hour!', how: 'Press start, then stop when you think 7 seconds have passed' },
    spaces: S('gift history sound words nature hazard science world show sound history words gift nature world science hazard words history sound show world science nature'),
  },
};
export const BOARD_SIZE = 24;
export const LENGTHS = {
  quick: { name: 'Quick', cogs: 2, rounds: 5, about: 'about 15 min' },
  standard: { name: 'Standard', cogs: 4, rounds: 9, about: 'about 30 min' },
  epic: { name: 'Epic', cogs: 6, rounds: 15, about: 'about 50 min' },
};
export const LEVELS = { 1: 'Gentle', 2: 'Family mix', 3: 'Fiendish' };
export const TEAM_COLORS = ['#E8402A', '#FFC72E', '#2FB45A', '#2D8CFF', '#FF7AB6', '#9B5DE5', '#FF8A1F', '#19C3C9'];
