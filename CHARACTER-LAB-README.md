# ECHOES Character Lab

The Character Lab is a standalone character-preview page included alongside the playable ECHOES game. Procedural concepts for existing game characters are also used as their current visuals in the game; they are not final, canonical, or rigged assets. The two requested Level 1 and Level 3 ghost concepts remain previews because those separate encounters do not exist in the game.

## Open the lab

- From the ECHOES home screen, choose **OPEN CHARACTER LAB**.
- Or open `character-lab.html` directly from the project site.
- For local development, run `npm run dev` in the repository and open the `/character-lab.html` address printed by Vite (typically `http://localhost:5173/character-lab.html`).

## What is included

- Cast records grouped by game level.
- A Three.js preview area with lighting, shadows, zoom, height adjustment, and atmospheric concept motion.
- Optional, synthesized ambient audio and subtle interface sound effects. Use **SOUND ON/OFF** in the header to control them; audio is off until you enable it.
- Support for previewing a local `.glb` model and its embedded animation clips.
- A character registry at `public/assets/character-lab/characters.json`.

The built-in characters are procedural, non-canonical concept sculpts. They are not finished photorealistic assets, approved likenesses, or skeletal rigs. For characters already present in gameplay, these concepts replace the old visual placeholders while preserving their existing interaction, encounter, and collision logic. No original character GLB files are included by default.

## Add a character model

1. Use a character model you created or have permission to use. A self-contained, rigged `.glb` with embedded textures is easiest to test.
2. Put the file in `public/assets/character-models/`.
3. Edit the matching record in `public/assets/character-lab/characters.json` and set `modelUrl` to the actual file path, for example:

   ```json
   {
     "id": "vale",
     "modelUrl": "/assets/character-models/vale.glb"
   }
   ```

   Keep the rest of the record's existing fields. Do not set a URL until the model file exists.

4. Open the Character Lab, choose the character, and check its appearance, floor contact, scale, lighting, and available animation clips.
5. To try a file without adding it to the project, use **ATTACH LOCAL .GLB** in the lab. A local attachment is saved in that browser only; it is not uploaded or included in a deployed build.

The preview height is a visual normalization control, not a final gameplay scale or collision setting. Adding a model here does not connect it to live NPCs or encounters; that would require a separate gameplay integration.

For model preparation and animation naming guidance, see [the character-models README](public/assets/character-models/README.md).
