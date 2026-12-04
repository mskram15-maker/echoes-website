# Character lab registry

`characters.json` is the character list for the standalone `/character-lab.html` viewer. Its entries are based on names and IDs found in the existing game source. No original character GLB files are supplied; each `conceptKey` selects a procedural, non-canonical display sculpt. These previews are not intended to define the final character identity or imply skeletal animation. Their subtle atmospheric drift can be paused with **Concept Motion**.

To register an original GLB, put the actual file under `public/assets/character-models/`, then update that record's `modelUrl`, for example:

```json
{
  "id": "knight",
  "name": "The Knight",
  "level": 2,
  "classification": "Gallery witness channel",
  "description": "Use the approved ECHOES character description.",
  "attributes": ["Conversational witness"],
  "targetHeight": 1.82,
  "modelUrl": "/assets/character-models/knight.glb",
  "sourceId": "knight"
}
```

Only use a URL after its file exists. A configured `modelUrl` takes precedence over `conceptKey`. `targetHeight` is the initial preview normalization in metres, not a final game collision or scale setting. `sourceId` records an existing in-game interaction ID where one is present; requested, not-yet-implemented ghosts have `sourceId: null`.

The viewer detects embedded GLB clips by names matching `Idle`/`Breath`, `Walk`, `Run`, `Turn`, `Look`, `Interact`, or `React`. Missing clips are reported rather than simulated.
