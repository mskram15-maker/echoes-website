# ECHOES character models

No supplied character GLB files are present in this folder yet. The standalone viewer includes original, procedural **concept sculpts** for the ECHOES cast, built in `src/character-concepts.js`. These are non-canonical and unrigged, not finished realistic assets or approved likenesses. Concepts for existing characters are used as the current in-game visuals; interactions, encounter rules, and collision logic remain unchanged. The requested Level 1 and Level 3 ghost previews are not separate gameplay encounters.

## Supply a character

1. Provide an original, rigged `.glb` for a character. A self-contained GLB with embedded textures is easiest to test.
2. Copy the file into this folder. Use a matching name such as `knight.glb` or `vale.glb` only when that exact file exists.
3. In `public/assets/character-lab/characters.json`, set that entry's `modelUrl` to its real public URL, for example `/assets/character-models/knight.glb`.
4. Open `/character-lab.html`, select the entry, and inspect scale, floor alignment, materials, shadows, and the model's embedded animation clips. A configured GLB takes precedence over that entry's concept sculpt.

Alternatively, use **Attach local .GLB** in the viewer. This previews and stores that model in the browser's local IndexedDB without uploading it or changing game files. Local attachments are not part of a production build; copy approved files here and set a real `modelUrl` to distribute them.

## Model handoff checklist

- Human, creature, or ghost design matches the approved ECHOES character identity.
- Correct pose, natural proportions, and an armature with named bones.
- PBR base-colour, normal, roughness, and metallic textures packed into the GLB where possible.
- Animation clips have clear names such as `Idle`, `Walk`, `Run`, `Turn`, `Look`, `Interact`, and `React`.
- Apply transforms, orient the model to face local `-Z`, place its feet on local `Y=0`, and use metres.
- Keep texture resolution and polygon count appropriate for browser gameplay.

The viewer measures the supplied model, places its lowest point on the preview floor, and offers a preview-height control. It does not declare a final game scale or retrofit the existing collision system. The game source remains unchanged; connecting an approved rig to the live NPC/encounter logic requires a separate integration change.
