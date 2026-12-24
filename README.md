# The Unrung Bell

Four friends use air, earth, water and fire to wake the sky isles. This original 3D browser adventure has four chapters, four bosses and two endings.

Open `index.html` directly or run `pnpm start` and visit http://localhost:5178.

Select **Practice bending** to try all four heroes with charged ultimates, short cooldowns and a close camera. Select an element symbol to start with a particular hero. Practice keeps your chapter progress intact. **Heroes & moves** explains each technique and lets you preview gestures.

| Key | Hero | Element | Q | E | R |
| --- | --- | --- | --- | --- | --- |
| 1 | Suri | Air | Slipstream | Dust Devil | Eye of the Storm |
| 2 | Bram | Earth | Rampart | Living Soil | Mountain Fall |
| 3 | Nerin | Water | Water Double | Undertow | Flash Freeze |
| 4 | Ozan | Fire | Flame Mirror | Sunburst | Kilnheart |

## Element reactions

Leave a status with one hero, then swap and hit with another.

| Reaction | How | Effect |
| --- | --- | --- |
| Steam Burst | Fire on a soaked foe | Scalding blast around it |
| Mudlock | Earth on a soaked foe | Roots it to the spot |
| Wildfire | Air on a burning foe | Flames leap to every foe nearby |
| Storm Spray | Air on a soaked foe | Spreads the soaking and knocks foes back |

## Controls

| Action | Keys |
| --- | --- |
| Move | W A S D or arrows |
| Strike | J or left click, hold for a three-hit combo |
| Skills / ultimate | Q, E / R |
| Dash | Space |
| Swap hero | 1 2 3 4 |
| Emotes | Z X C V B N, or T for the wheel |
| Zoom | Mouse wheel |
| Pause / sound | Esc or P / M |

Touch devices get an on-screen stick and buttons.

## Development

- `js/data.js` defines the heroes, skills, emotes and icons.
- `js/look.js` builds character models, faces and outfits. `js/rig.js` handles shading and shared animations.
- `js/models/` holds the sculpted heroes: `<name>.data.js` is the finished model, `cast.js` puts it on the skeleton and shades it, `anime.js` draws the faces and `gear.js` holds each hero's settings.
- `dev/sculpt/` is where the heroes are sculpted. `node dev/sculpt/build.mjs suri` rebuilds one, including the lighter version used for shadows and distant views.
- `js/motion/` handles how characters move: `core.js` has the shared pose tools, `suri.js`, `bram.js`, `nerin.js`, `ozan.js` and `folk.js` hold each stance, run and strike, `moves.js` plays them, and `body.js` handles planted feet and follow-through. `dev/motion-strip.js` draws any move as a strip of stills.
- `js/bending.js` controls fighting stances, combos and elemental effects. `js/combat.js` handles skills, foes and bosses.
- `js/story.js` contains the chapters, dialogue and practice yard.
- `js/world.js` builds isles and effects. `js/game.js` runs the game loop, `js/ui.js` manages the interface and `js/audio.js` synthesises sound.
- `dev/cover-prompt.md` records the generation prompt for `assets/bending.png`.

With the local server running, open the browser console at the title screen to check the moves.

```js
await import('/dev/bending-test.js').then(m => m.checkBending())
```

The story bot plays through a chapter on Gentle difficulty. Use a separate browser profile because this changes the active save. Chapters are numbered 0 to 3. The second argument selects ending 0 or 1 for the last chapter.

```js
await import('/dev/playtest.js')
await bot(0, 0)
```

Three.js 0.159 is vendored in `vendor/`. Run `pnpm install && pnpm run vendor` to refresh it.
