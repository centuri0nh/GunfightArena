# Gunfight Arena

[Play on GitHub Pages](https://centuri0nh.github.io/GunfightArena/)

Single-player matches on Freight 07 and Frostline. Choose Atlas Group or Volk Security, adjust team size and bot difficulty, then deploy. The game needs a desktop browser with WebGL 2, mouse and keyboard.

## Maps and modes

- Freight 07 is a daytime shipping yard. Frostline is a snowy alpine rail depot at dusk. Select either map in Play Match for a live preview.
- Team Deathmatch awards one point per elimination.
- Control awards one point per second to the team occupying the marked zone. Scoring pauses when both teams are present. The zone moves every 35 seconds. Each scoring tick you participate in awards 10 XP. The scoreboard tracks those ticks in the Zone column.
- Both modes end at the target score or the time limit. After a match, replay the same setup or choose a new map or mode.

## Controls

Audio starts on the first menu interaction. Settings → Audio adjusts master volume, effects, game cues, ambience and menu music. The stereo test plays a concrete step on the left followed by snow on the right. All sounds and music are generated locally with Web Audio. Settings → Gameplay → Motion reduces first-person bob, sway and landing movement. Zero also hides impact particles.

- WASD to move, Shift to sprint, Space to jump, C to toggle crouch, Z to toggle prone.
- Mouse to look, left click to fire, right hold to aim, R to reload, 1 and 2 to swap.
- Tab shows the scoreboard. Escape pauses. Choose 1–5 during the respawn countdown to change kits.

## Career

Each 600 XP earns a level. Finish matches to bank XP and credits. Use credits in the Armory to unlock equipment early. Five kits share inventory. Saves belong to the current browser and site. Clearing site data resets progress.

## Development

Serve the repository root with any static server, for example `python -m http.server 8000`. The prebuilt game has no runtime CDN dependency. For GitHub Pages publish the root of main.

Edit source/game.js or source/audio.js and run `npm install` then `npm run build` to replace arena.js. The yard and lighting are generated in Three.js. Blender 5.2 source and runtime models are in assets/unit.blend and assets/unit.glb. Run `blender --background --python source/models.py` in a separate process to regenerate both from scratch. This overwrites manual model edits. The blend file displays the parts spaced apart, while the exported GLB uses local origins for runtime assembly.

Fonts are Anton and Barlow Condensed. See assets for font and Three.js licenses.

Frostline scenery lives in source/frostline.js. The locomotive is stored separately in assets/rail.blend and assets/rail.glb. Running `blender --background --python source/rail.py` rebuilds both rail assets and overwrites any manual edits.
