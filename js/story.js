'use strict';
// Four chapters. Each run(g) is a script: every awaited helper finishes when the player does it.
// A quiet training yard outside the saved chapter sequence.
const PRACTICE = {
  party: ORDER, start: [0, 2], isles: [[0, 0, 14]], bridges: [], bare: true,
  props: { 0: [['arch', 0, -10], ['tree', -7, -8, 1.4], ['tree', 8, -7, 1.2],
    ['lantern', -4, -8], ['lantern', 4, -8], ['rock', 10, 0], ['bush', -10, -2]] }
};
const CHAPTERS = [
  {
    title: 'The Quiet Market', place: 'Pell, the market isle', party: ['suri'], start: [0, 4],
    isles: [[0, 0, 10], [4, -29, 14], [-12, -57, 12], [2, -88, 16]], bridges: [[0, 1], [1, 2], [2, 3]],
    props: { 0: [['lantern', -4, -4], ['banner', 5, -5]], 1: [['stall', -7, -5, 1, .5], ['stall', 7, -5, 1, -.5], ['house', 0, -11, .9], ['lantern', -4, 5], ['lantern', 6, 4]], 2: [['banner', -6, -6], ['banner', 6, -6], ['house', -8, -3, .75, .6]], 3: [['lantern', -9, -9], ['lantern', 9, -9]] },
    async run(g) {
      await g.say([['suri', 'One, two, and... nothing. My drum isn\'t making a sound.'], ['suri', 'The great bell of Lanternreach holds these isles in the sky. It has rung every dawn of my life. Not today.'], ['suri', 'And everything it can\'t reach is losing its colour. Pip? Pip, can you hear me?']]);
      const pip = g.npc('pip', 3, -2, { isle: 0, look: 3, need: 'wave', hint: 'Pip stares right through you. Maybe a big, friendly wave?', thanks: 'Suri! I couldn\'t hear anything, but I saw you!' });
      g.goal('Reach Pip and wave (press Z, or open emotes with T)', pip); await g.wake([pip]); g.restore(0);
      await g.say([['pip', 'It came in like snow. A hush. People just stopped, right in the middle of talking.'], ['suri', 'So voices don\'t work on them, but gestures do. Good thing I talk with my hands.']]);
      g.open(0); g.goal('Cross the bridge to the market'); await g.reach(1);
      await g.say([['suri', 'Those are felt. Walking felt. They\'re stuffing the sound out of everything!']]);
      g.goal('Break the Hushlings (J or click to strike, Q and E for skills)'); await g.fight(1, [[['hushling', 3]], [['hushling', 3], ['moth', 2]]]); g.restore(1);
      const a = g.npc('tam', -5, 2, { isle: 1, look: 1, need: 'bow', hint: 'Old Tamzin stands straight-backed, as if waiting for proper manners.', thanks: 'At last, a child who remembers how to greet her elders.' });
      const b = g.npc('joss', 5, 1, { isle: 1, look: 6, need: 'dance', hint: 'Joss\'s foot is tapping to a tune that isn\'t there. He wants a partner.', thanks: 'Ha! There it is. There\'s the beat!' });
      const c = g.npc('wen', 0, -6, { isle: 1, look: 4, need: 'comfort', hint: 'Wen is hugging an empty bread basket. Their shoulders are shaking.', thanks: 'Thank you. I thought I was the only one left.' });
      g.goal('Wake three townsfolk with the right gesture'); await g.wake([a, b, c]);
      const br = g.actor('bram', 8, 3, 1); await g.say([['bram', 'Fine footwork. Terrible for my flowerbeds, but fine.'], ['suri', 'Bram! You walked all the way from the terraces?'], ['bram', 'My beans stopped growing. Beans need a bit of noise. I\'m coming with you.']]);
      br.remove(); g.join('bram'); await g.say([['bram', 'Tap me in with 2 when things get heavy. I\'m good at being in the way.']]);
      g.open(1); g.goal('Follow the bridge to the old stage'); await g.reach(2);
      await g.say([['suri', 'The bridge pylons are asleep. I feel air rushing through two of them. That last one is solid stone.'], ['bram', 'Then we each wake our own.']]);
      const n = [g.node('suri', -6, 0, 2), g.node('suri', 6, -1, 2), g.node('bram', 0, -5, 2)]; g.goal('Strike each pylon with the matching hero (swap with 1 and 2)'); await g.fight(2, [[['hushling', 2], ['choir', 2]]]); await g.nodes(n); g.restore(2);
      await g.say([['suri', 'That did it. And something very large just noticed.']]); g.open(2); g.goal('Face what waits at the bell-rope'); await g.reach(3);
      await g.say([['bram', 'That\'s a lot of pillow.'], ['suri', 'It\'s wrapped around the bell-rope. No wonder nobody can pull it!']]);
      g.goal('Unwrap the Muffler'); await g.boss(3, 'muffler'); g.restore(3);
      await g.say([['suri', 'The rope\'s free, but look. The end was cut. Cleanly.'], ['bram', 'There\'s a wax seal on the felt. A small gold bell. That\'s the Bellkeeper\'s own mark.'], ['suri', 'Oressa? She\'s rung us awake for thirty years. Why would she sew a monster shut around her own bell?']]);
    }
  },
  {
    title: 'The Garden That Forgot', place: 'Fernmantle, the terraces', party: ['suri', 'bram'], start: [0, 5],
    isles: [[0, 0, 11], [-8, -30, 14], [11, -56, 13], [0, -88, 17]], bridges: [[0, 1], [1, 2], [2, 3]],
    props: { 0: [['shroom', -5, -4, 1.4], ['shroom', 5, -5]], 1: [['house', -4, -10, .9], ['shroom', 8, -4, 1.6], ['pots', -8, 1], ['bush', 3, -3]], 2: [['shelf', -5, -7], ['shelf', 5, -7], ['shroom', 8, 0, 1.3]], 3: [['shroom', -10, -8, 2], ['shroom', 10, -8, 2]] },
    async run(g) {
      await g.say([['bram', 'Home. It should smell of mint and wet stone. It smells of nothing at all.'], ['suri', 'The flowers are all facing different ways, like they can\'t remember where the sun is.']]);
      g.goal('Clear the first terrace'); await g.fight(0, [[['moth', 4], ['hushling', 2]]]); g.restore(0); g.open(0); g.goal('Climb to the village terrace'); await g.reach(1);
      const a = g.npc('ada', -6, 3, { isle: 1, look: 9, need: 'comfort', hint: 'Ada Fern keeps opening her mouth to say a name, and cannot find it.', thanks: 'Rowan. My sister\'s name is Rowan. Oh, thank you.' }); const b = g.npc('hollis', 5, 3, { isle: 1, look: 7, need: 'bow', hint: 'Hollis has laid out his best tools in a neat row, like a ceremony.', thanks: 'A gardener\'s bow! Bram, you taught this one well.' });
      g.goal('Wake Ada and Hollis'); await g.wake([a, b]);
      await g.say([['ada', 'The quiet doesn\'t only take sounds. It takes what the sounds were holding. Names go first.'], ['hollis', 'A scribe came through, writing on every wall she could find. Said she was making backups.']]);
      await g.fight(1, [[['lancer', 2], ['hushling', 2]], [['bolster', 1], ['choir', 2]]]); g.restore(1); g.open(1); g.goal('Find the scribe'); await g.reach(2);
      const n = g.actor('nerin', 0, -3, 2, 'sign'); await g.say([['nerin', 'Please don\'t step there. That\'s the baker\'s wedding. And you are standing on a lullaby.'], ['suri', 'You\'re writing down everyone\'s memories? On the floor?'], ['nerin', 'I ran out of walls. I\'m Nerin. I can hold foes still, but I can\'t write and fight at once. Shall we trade?']]);
      n.remove(); g.join('nerin'); g.goal('Protect the written floor'); await g.fight(2, [[['choir', 2], ['moth', 4]], [['lancer', 2], ['bolster', 1]]]);
      await g.say([['nerin', 'These three seals close the high garden. Water, earth, air. I believe that is us.']]); const N = [g.node('nerin', -5, 1, 2), g.node('bram', 5, 1, 2), g.node('suri', 0, -5, 2)]; g.goal('Open the three seals'); await g.nodes(N); g.restore(2); g.open(2); g.goal('Enter the high garden'); await g.reach(3);
      await g.say([['vael', 'Softly, softly. You\'ll wake them.'], ['bram', 'That\'s Vael. She tended the night flowers when I was a sprout. She was the size of my thumb.'], ['nerin', 'She has been eating the silence. She has eaten rather a lot.']]);
      g.goal('Calm Vael, the Moth Regent'); await g.boss(3, 'vael'); g.restore(3);
      await g.say([['vael', 'Oh. Oh, I can hear the leaves again. How long have I been so loud inside?'], ['suri', 'Vael, who gave you all that quiet?'], ['vael', 'The Bellkeeper. She asked me to look after it. She was so gentle about it. And she was crying.'], ['nerin', 'Then this is not a theft. It is a hiding place.']]);
    }
  },
  {
    title: 'The Glass Foundry', place: 'Cinderquay, the kiln isle', party: ['suri', 'bram', 'nerin'], start: [0, 4],
    isles: [[0, 0, 10], [10, -28, 14], [-6, -55, 13], [6, -87, 17]], bridges: [[0, 1], [1, 2], [2, 3]],
    props: { 0: [['crystal', -5, -4], ['crystal', 5, -5, 1.2]], 1: [['kiln', -6, -7], ['kiln', 6, -7, .9], ['stall', 9, 0, .9, -1.2]], 2: [['house', 0, -10, .85], ['crystal', -8, -3, 1.4], ['crystal', 8, -2]], 3: [['kiln', -11, -8, 1.1], ['kiln', 11, -8, 1.1], ['crystal', 0, -14, 1.8]] },
    async run(g) {
      await g.say([['nerin', 'Bells need clappers. If ours was made anywhere, it was made here.'], ['bram', 'Hot, isn\'t it. Mind my hat.']]);
      g.goal('Fight through to the foundry floor'); await g.fight(0, [[['lancer', 2], ['choir', 2]]]); g.restore(0); g.open(0); await g.reach(1);
      const o = g.actor('ozan', 0, -2, 1, 'hot'); await g.say([['ozan', 'Hot, hot, hot! Don\'t touch the rail. Or the floor. Or me, for a minute.'], ['suri', 'Your arm. Is that glass?'], ['ozan', 'Best thing I ever made! Second best thing walked off last night and it\'s eating the windows. Help me and I\'ll tell you about the bell.']]);
      o.remove(); g.join('ozan'); await g.say([['ozan', 'See an orb coming? Raise my mirror with Q and send it home.']]); g.goal('Hold the foundry floor. Use Ozan\'s mirror on their shots'); await g.fight(1, [[['choir', 4]], [['bolster', 1], ['hushling', 4]], [['lancer', 3], ['moth', 3]]]); g.restore(1);
      const a = g.npc('cole', -4, 3, { isle: 1, look: 10, need: 'dance', hint: 'Colette is holding out one hand, as if the music might start any second.', thanks: 'Two years I\'ve waited for someone to ask!' }), b = g.npc('bas', 5, 2, { isle: 1, look: 5, need: 'wave', hint: 'Baz is on lookout, scanning the sky for anyone at all.', thanks: 'Ahoy! Somebody! Finally, somebody!' }); g.goal('Wake the glassworkers'); await g.wake([a, b]);
      await g.say([['cole', 'The Bellkeeper ordered a clapper of glass. Glass! It would shatter on the first stroke.'], ['ozan', 'I made it for her. I thought it was for a wind chime. I should have asked why her hands were shaking.']]); g.open(1); g.goal('Light the four furnaces'); await g.reach(2);
      await g.fight(2, [[['lancer', 2], ['bolster', 1]]]); await g.say([['ozan', 'The furnaces cool fast. Light all four within twenty seconds or we start over.']]); await g.nodes([g.node('ozan', -6, 2, 2), g.node('suri', 6, 2, 2), g.node('bram', -4, -5, 2), g.node('nerin', 4, -5, 2)], 20); g.restore(2); g.open(2); g.goal('Confront Ozan\'s runaway creation'); await g.reach(3);
      await g.say([['ozan', 'There he is. Cullet. I built him from every window the hush ever broke.'], ['nerin', 'He is not angry. He is trying to put himself back together with whatever is nearby.'], ['suri', 'We\'re nearby.']]); g.goal('Take Cullet apart, kindly'); await g.boss(3, 'cullet'); g.restore(3);
      await g.say([['ozan', 'Easy, big lad. I\'ll recast you. Something small. Something that likes being held.'], ['nerin', 'There is writing inside the shards. A name, over and over. Ilse.'], ['bram', 'Oressa\'s girl. She was out on the rigging the night of the long storm. Oressa rang the bell to guide the boats home.'], ['bram', 'Every boat came back. Ilse didn\'t. The bell shook her loose.'], ['suri', 'And she\'s had to ring it every single morning since.']]);
    }
  },
  {
    title: 'The Unrung Bell', place: 'Highmost, where the bell hangs', party: ['suri', 'bram', 'nerin', 'ozan'], start: [0, 4],
    isles: [[0, 0, 10], [9, -28, 13], [-7, -54, 13], [0, -90, 19]], bridges: [[0, 1], [1, 2], [2, 3]],
    props: { 0: [['arch', 0, -6]], 1: [['arch', -5, -7, .8, .4], ['crystal', 7, -5, 1.4]], 2: [['shelf', -6, -7], ['crystal', 6, -6, 1.5], ['banner', 0, -9]], 3: [['bell', 0, -13.5]] },
    async run(g) {
      await g.say([['suri', 'I can see it. I\'ve never been this close.'], ['ozan', 'I always thought it would be shinier.'], ['nerin', 'It is thirty years of mornings. That is not dust. That is patience.']]); g.goal('Climb to the bell'); await g.fight(0, [[['hushling', 4], ['choir', 2]]]); g.restore(0); g.open(0); await g.reach(1);
      const a = g.npc('mir', -4, 2, { isle: 1, look: 2, need: 'bow', hint: 'Mirrow, the oldest ringer, guards the stair with great dignity.', thanks: 'Pass, ringers. For that is what you are now.' }), b = g.npc('lio', 5, 1, { isle: 1, look: 11, need: 'comfort', hint: 'Lio is the youngest ringer. He has both hands over his ears.', thanks: 'She told me to cover my ears. She said it would hurt less.' });
      g.goal('Wake the bell-ringers'); await g.wake([a, b]); await g.say([['lio', 'She isn\'t bad. She just got so tired of hearing it.']]); await g.fight(1, [[['lancer', 3], ['moth', 4]], [['bolster', 2], ['choir', 2]]]); g.restore(1); g.open(1); g.goal('Reach the last stair'); await g.reach(2);
      await g.say([['bram', 'Four locks. Four of us. She built this so nobody could do it alone.'], ['nerin', 'Or so that nobody would have to.']]); const N = [g.node('suri', -6, 3, 3), g.node('bram', 6, 3, 3), g.node('nerin', -5, -4, 3), g.node('ozan', 5, -4, 3)]; g.goal('Open the four locks while the hush pushes back'); await g.fight(2, [[['hushling', 3], ['lancer', 2]], [['bolster', 1], ['choir', 3]]]); await g.nodes(N); g.restore(2); g.open(2); g.goal('Meet the Bellkeeper'); await g.reach(3);
      await g.say([['oressa', 'You walked a long way to make a noise.'], ['suri', 'People are forgetting each other, Oressa. They\'re forgetting their own names.'], ['oressa', 'They are forgetting what they lost. Do you know what I would give for that?'], ['oressa', 'Every dawn I pull that rope, and every dawn I hear her fall. No more. Let it be quiet. Let it all be quiet.']]);
      g.goal('Reach Oressa through the silence'); await g.boss(3, 'oressa'); await g.wait(.6);
      const o = g.actor('oressa', 0, -5, 3, 'kneel'); g.party0(3);
      await g.say([['oressa', 'It didn\'t work. I took every sound in the world, and I could still hear it.'], ['bram', 'Grief\'s a perennial. Digging it up only spreads the roots.'], ['suri', 'I don\'t think she can hear us. But she can see us.']]);
      const pick = await g.choice('How do you answer Oressa?', [['comfort', 'Comfort her', 'Ring the bell together, so she never has to do it alone.'], ['bow', 'Bow to her', 'Honour her silence, and give the bell one quiet day for Ilse.']]);
      g.rig().play(pick); await g.wait(2.4); o.rig.play('idle'); g.restore(3);
      if (pick === 'comfort') await g.say([['oressa', 'You... would all hold the rope?'], ['ozan', 'I brought a new clapper. Not glass this time. I\'ve grown as an artist.'], ['nerin', 'We wrote her name inside the bell. When it rings, that is the first thing it will say.'], ['oressa', 'Ilse. Then let me hear it. All together, now.']]);
      else await g.say([['oressa', 'No one has bowed to the quiet before. They only ever asked me when it would end.'], ['nerin', 'One day each year the bell will rest, and we will sit with you, and no one will speak.'], ['oressa', 'Ilse\'s day. Yes. And on the others?'], ['suri', 'On the others, I\'ll drum you in.']]);
      await g.ring(); return pick;
    }
  }
];
const ENDINGS = {
  comfort: ['Five Hands on the Rope', 'Every dawn since, five people climb the stair at Highmost. The bell sounds different now. Deeper, the townsfolk say, as if there were someone inside it, singing along.'],
  bow: ['Ilse\'s Day', 'Once a year, Lanternreach falls silent on purpose. No one is afraid of it. They wave from their doorsteps, they bow, they dance without music, and at dusk the bell rings once.']
};
const VOICES = { vael: 'Vael, the Moth Regent' };
