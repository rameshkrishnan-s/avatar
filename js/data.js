'use strict';
// Heroes, emotes and icons. Everything a designer would tune lives here.
const HEROES = {
  suri: {
    name: 'Suri', title: 'Airbender', hp: 95, speed: 8.4, color: '#9be8e1', dark: '#5b2f8a', beat: .44, heft: 24, element: 'Air',
    blurb: 'A market drummer who learned to bend the wind by feeling the air jump under her palms.',
    passive: 'Every hit in a row makes Suri run faster.',
    skills: {
      a: { name: 'Wind Palm', icon: 'air', desc: 'Sweep twice, then spin and kick a wave of air through nearby foes.' },
      q: { name: 'Slipstream', icon: 'skip', cd: 5, desc: 'Ride a gust through foes and stun them.' },
      e: { name: 'Dust Devil', icon: 'whirl', cd: 11, desc: 'Raise a twisting column of air that draws foes in and stuns them.' },
      r: { name: 'Eye of the Storm', icon: 'air', desc: 'Spin into the air and send a gale sweeping across the field.' }
    },
    emotes: ['wave', 'bow', 'dance', 'comfort', 'solo', 'flip'], danceName: 'Rimshot Shuffle'
  },
  bram: {
    name: 'Bram', title: 'Earthbender', hp: 170, speed: 6.3, color: '#b6cf64', dark: '#7a3b1e', beat: .5, element: 'Earth',
    blurb: 'A terrace gardener the size of a shed. Holds ground, blocks shots, heals the team.',
    passive: 'Bram slowly heals while standing still.',
    skills: {
      a: { name: 'Stone Fist', icon: 'earth', desc: 'Strike with stone gauntlets. Every third hit sends up a row of rocks.' },
      q: { name: 'Rampart', icon: 'hedge', cd: 8, desc: 'Raise a stone wall that stops foes and swallows their shots.' },
      e: { name: 'Living Soil', icon: 'leaf', cd: 14, desc: 'Grow a warm garden that heals all heroes, even those resting.' },
      r: { name: 'Mountain Fall', icon: 'earth', desc: 'Lift a massive boulder and slam it down, shattering the ground.' }
    },
    emotes: ['wave', 'bow', 'dance', 'comfort', 'nap', 'water'], danceName: 'Barn Stomp'
  },
  nerin: {
    name: 'Nerin', title: 'Waterbender', hp: 100, speed: 7.2, color: '#62c4ff', dark: '#12343b', beat: .33, element: 'Water',
    blurb: 'A calligrapher who guides water with the same flowing motions she uses to write.',
    passive: 'Deep Chill gives you 25% more damage against soaked foes.',
    skills: {
      a: { name: 'Water Whip', icon: 'water', desc: 'Lash out with a stream of water. The third strike splashes and soaks foes.' },
      q: { name: 'Water Double', icon: 'double', cd: 9, desc: 'Leave a water double that draws attackers, then bursts.' },
      e: { name: 'Undertow', icon: 'whirl', cd: 11, desc: 'Spin a whirlpool that pulls foes together and slows them.' },
      r: { name: 'Flash Freeze', icon: 'ice', desc: 'Trap foes in ice for five seconds. Stored damage hits 50% harder as the ice breaks.' }
    },
    emotes: ['wave', 'bow', 'dance', 'comfort', 'sign', 'tea'], danceName: 'Ribbon Turn'
  },
  ozan: {
    name: 'Ozan', title: 'Firebender', hp: 115, speed: 7.4, color: '#ff8456', dark: '#8a3a2a', beat: .28, element: 'Fire',
    blurb: 'A glassblower who forged his own arm in the furnace. He channels fire through his fists and feet.',
    passive: 'Foes that fall while burning explode.',
    skills: {
      a: { name: 'Ember Strike', icon: 'flame', desc: 'Hold to chain two flaming punches and a sweeping kick. Each hit stokes the flames.' },
      q: { name: 'Flame Mirror', icon: 'mirror', cd: 6, desc: 'Raise a mirror that turns shots and blows back on their owner.' },
      e: { name: 'Sunburst', icon: 'bloom', cd: 9, desc: 'Throw a fireball that erupts into eight streaks of flame.' },
      r: { name: 'Kilnheart', icon: 'kiln', desc: 'For eight seconds, launch fireballs and leave fire underfoot.' }
    },
    emotes: ['wave', 'bow', 'dance', 'comfort', 'bird', 'hot'], danceName: 'Kiln Strut'
  }
};
const ORDER = ['suri', 'bram', 'nerin', 'ozan'];

// dur in seconds. "need" gestures are the ones hushed people understand.
const EMOTES = {
  wave: { name: 'Wave', icon: 'wave', dur: 2 }, bow: { name: 'Bow', icon: 'bow', dur: 2.2 },
  dance: { name: 'Dance', icon: 'dance', dur: 4.2 }, comfort: { name: 'Comfort', icon: 'heart', dur: 2.6 },
  solo: { name: 'Drum Solo', icon: 'sticks', dur: 3.4 }, flip: { name: 'Backflip', icon: 'skip', dur: 1.3 },
  nap: { name: 'Garden Nap', icon: 'nap', dur: 4.5 }, water: { name: 'Water the Hat', icon: 'can', dur: 3.2 },
  sign: { name: 'Sign the Sky', icon: 'brush', dur: 3.4 }, tea: { name: 'Tea Pause', icon: 'tea', dur: 3.6 },
  bird: { name: 'Blow a Bird', icon: 'bird', dur: 3.8 }, hot: { name: 'Too Hot', icon: 'flame', dur: 2.6 }
};
const emoteName = (hero, id) => id === 'dance' && HEROES[hero] ? HEROES[hero].danceName : EMOTES[id].name;

// Two elements on one foe react. Keys are "status on the foe" + "element that hits it".
const REACT = {
  steam: { name: 'Steam Burst', how: 'fire on a soaked foe', does: 'a scalding blast around it', color: '#ffffff' },
  mud: { name: 'Mudlock', how: 'earth on a soaked foe', does: 'roots it to the spot', color: '#d8a05a' },
  wildfire: { name: 'Wildfire', how: 'air on a burning foe', does: 'the flames leap to every foe nearby', color: '#ffb03a' },
  spray: { name: 'Storm Spray', how: 'air on a soaked foe', does: 'the soaking spreads and knocks foes back', color: '#8fe3ff' }
};

const ICONS = {
  air: '<path d="M3 9h10a3 3 0 1 0-3-3M2 13h16a3 3 0 1 0-3-3M5 17h7a2.5 2.5 0 1 1-2.5 2.5"/>',
  earth: '<path d="m2 19 6-11 3 5 4-9 7 15H2ZM11 13l2 3M13 9l2 2 2-2"/>',
  water: '<path d="M2 15c5 0 6-10 13-10 5 0 7 4 6 7-2-3-6-3-6 0 0 2 2 3 4 3M2 19c6 0 8-5 11-2 2 2 5 2 9 1"/>',
  ice: '<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4 .2-1-4M20 14l-4-.2 1 4M4 14l4-.2-1 4M20 10l-4 .2 1-4"/>',
  sticks: '<path d="M4 20 15 8M20 20 9 8"/><circle cx="16.5" cy="6" r="2.2"/><circle cx="7.500" cy="6" r="2.2"/>',
  skip: '<path d="M3 16c3-9 8-9 10-1"/><path d="m9 14 4 2 3-4"/><path d="M18 6v12"/>',
  drum: '<ellipse cx="12" cy="8" rx="8" ry="3.500"/><path d="M4 8v8c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500V8"/>',
  bolt: '<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>',
  spade: '<path d="M12 3v9M9 3h6"/><path d="M7 12h10v4c0 3-3 5-5 6-2-1-5-3-5-6z"/>',
  hedge: '<path d="M3 20V11l3-4 3 4v9M9 20v-9l3-5 3 5v9M15 20v-9l3-4 3 4v9"/>',
  leaf: '<path d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19 14 10"/>',
  tree: '<path d="M12 22v-8"/><path d="M12 15c-5 1-8-2-7-5 0-2 1-3 3-3 0-3 2-5 4-5s4 2 4 5c2 0 3 1 3 3 1 3-2 6-7 5z"/>',
  brush: '<path d="M20 3 11 12l2 2 8-10zM11 13c-4 0-4 4-7 6 4 2 9 0 9-5"/>',
  double: '<circle cx="8.500" cy="7" r="3"/><path d="M3 20c0-6 11-6 11 0"/><path d="M15 4a3 3 0 0 1 0 6M17 14c3 1 4 3 4 6"/>',
  whirl: '<path d="M12 12c1-2 4-1 4 1 0 3-4 5-7 3-4-3-2-10 4-10 6 0 9 6 7 11"/>',
  page: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/><path d="M10 12v5M14 12v5"/>',
  flame: '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10z"/>',
  mirror: '<path d="M7 3h10l3 9-3 9H7l-3-9z"/><path d="m9 13 5-6M11 16l4-5"/>',
  bloom: '<circle cx="12" cy="12" r="2.500"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.500 3.500M15.500 15.500 19 19M19 5l-3.500 3.500M8.500 15.500 5 19"/>',
  kiln: '<path d="M4 21V12c0-5 4-8 8-8s8 3 8 8v9z"/><path d="M9 21v-5c0-4 6-4 6 0v5"/>',
  wave: '<path d="M8 12V6a1.500 1.500 0 0 1 3 0v5-7a1.500 1.500 0 0 1 3 0v7-5a1.500 1.500 0 0 1 3 0v8c0 5-3 7-6 7-4 0-5-3-7-7 0-2 2-2 4 0z"/>',
  bow: '<circle cx="17" cy="9" r="2.500"/><path d="M14 10c-5-3-8 0-8 4v7M10 14v7"/>',
  dance: '<circle cx="12" cy="4.500" r="2.300"/><path d="M4 7l8 3 7-5M12 10l-1 5 5 6M11 15l-5 5"/>',
  heart: '<path d="M12 20C4 14 3 10 4 7c2-4 6-3 8 0 2-3 6-4 8 0 1 3 0 7-8 13z"/>',
  nap: '<path d="M4 9h7l-7 8h7M14 4h6l-6 6h6"/>',
  can: '<path d="M8 9h9v11H8zM17 11c5 0 5 7 0 7M8 14 2 9M8 9c0-4 9-4 9 0"/>',
  tea: '<path d="M4 10h13v5c0 3-2 5-5 5H9c-3 0-5-2-5-5zM17 11c5 0 4 6 0 6M8 3v4M12 3v4"/>',
  bird: '<path d="M3 13c4 0 5-6 10-6 1-2 5-2 5 1l3 1-3 1c0 6-4 8-8 8-3 0-5-2-7-5zM10 18v3M13 18v3"/>',
  dash: '<path d="M3 8h9M2 12h8M4 16h8"/><path d="m13 6 7 6-7 6"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9v1M15 9v1"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  talk: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>'
};
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

const FOLK = {
  oressa: 'Oressa, the Bellkeeper', tam: 'Old Tamzin', pip: 'Pip', joss: 'Joss', wen: 'Wen the baker',
  hollis: 'Hollis', ada: 'Ada Fern', mir: 'Mirrow', cole: 'Colette', bas: 'Baz', lio: 'Lio'
};
