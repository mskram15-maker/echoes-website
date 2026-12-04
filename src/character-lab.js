import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { SkeletonUtils } from "three/examples/jsm/utils/SkeletonUtils.js";
import { CharacterConceptActor } from "./character-concepts.js";
import "./character-lab.css";

const BASE_URL = import.meta.env.BASE_URL;
const ANIMATION_ALIASES = {
  idle: /idle|breath|stand/i,
  walk: /walk|locomot/i,
  run: /run|sprint/i,
  turn: /turn|rotate/i,
  look: /look|scan|head/i,
  interact: /interact|use|pick|talk/i,
  react: /react|hit|startle|flinch/i,
};

const ui = {
  canvas: document.querySelector("#sceneCanvas"),
  stage: document.querySelector("#stage"),
  stageStatus: document.querySelector("#stageStatus"),
  stageTitle: document.querySelector("#statusTitle"),
  stageCopy: document.querySelector("#statusCopy"),
  statusKicker: document.querySelector("#statusKicker"),
  statusFoot: document.querySelector("#statusFoot"),
  stageSubject: document.querySelector("#stageSubject"),
  rendererStatus: document.querySelector("#rendererStatus"),
  characterList: document.querySelector("#characterList"),
  dossier: document.querySelector("#dossierContent"),
  assetCount: document.querySelector("#assetCount"),
  recordCount: document.querySelector("#recordCount"),
  assetState: document.querySelector("#assetState"),
  assetMessage: document.querySelector("#assetMessage"),
  modelInput: document.querySelector("#modelInput"),
  animationSelect: document.querySelector("#animationSelect"),
  conceptMotionToggle: document.querySelector("#conceptMotionToggle"),
  clipStatus: document.querySelector("#clipStatus"),
  modelMeta: document.querySelector("#modelMeta"),
  modelDimensions: document.querySelector("#modelDimensions"),
  heightInput: document.querySelector("#heightInput"),
  heightReadout: document.querySelector("#heightReadout"),
  zoomTools: document.querySelector("#zoomTools"),
  stageCoordinates: document.querySelector("#stageCoordinates"),
  soundToggle: document.querySelector("#soundToggle"),
  soundLabel: document.querySelector("#soundLabel"),
};

const state = {
  records: [],
  localSavedIds: new Set(),
  selected: null,
  level: 1,
  renderer: null,
  scene: null,
  camera: null,
  controls: null,
  actor: null,
  mixer: null,
  clock: new THREE.Clock(),
  floor: null,
  flashlight: null,
  shadows: true,
  activeUrl: null,
  database: null,
  storageError: "",
  raf: 0,
  soundEnabled: false,
};

const audio = {
  context: null,
  master: null,
  ambienceGain: null,
  oscillators: [],
};

function getAudioContext() {
  if (audio.context) return audio.context;
  if (!window.AudioContext) throw new Error("This browser does not support Web Audio.");
  audio.context = new window.AudioContext();
  audio.master = audio.context.createGain();
  audio.master.gain.value = 0;
  audio.master.connect(audio.context.destination);
  return audio.context;
}

function startAmbientAudio() {
  if (audio.oscillators.length) return;
  const context = audio.context;
  const bus = context.createGain();
  bus.gain.setValueAtTime(0.2, context.currentTime);
  bus.connect(audio.master);
  audio.ambienceGain = bus;
  [[55, "sine", 0.16], [82.41, "triangle", 0.07], [110, "sine", 0.035]].forEach(([frequency, type, volume]) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(bus);
    oscillator.start();
    audio.oscillators.push(oscillator);
  });
}

function stopAmbientAudio() {
  if (!audio.context) return;
  const oscillators = audio.oscillators;
  audio.oscillators = [];
  if (audio.ambienceGain) {
    audio.ambienceGain.gain.setTargetAtTime(0, audio.context.currentTime, 0.08);
  }
  const stopAt = audio.context.currentTime + 0.3;
  oscillators.forEach((oscillator) => {
    oscillator.onended = () => oscillator.disconnect();
    oscillator.stop(stopAt);
  });
  audio.ambienceGain = null;
}

function playUiSound(kind = "tap") {
  if (!state.soundEnabled || !audio.context) return;
  const notes = {
    select: [440, 587],
    toggle: [392, 523],
    zoom: [494],
    attach: [523, 659],
    tap: [440],
  }[kind] || [440];
  const now = audio.context.currentTime;
  notes.forEach((frequency, index) => {
    const startAt = now + index * 0.075;
    const oscillator = audio.context.createOscillator();
    const gain = audio.context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(0.045, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.16);
    oscillator.connect(gain);
    gain.connect(audio.master);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.17);
  });
}

async function setSoundEnabled(enabled) {
  if (enabled) {
    const context = getAudioContext();
    await context.resume();
    state.soundEnabled = true;
    startAmbientAudio();
    audio.master.gain.cancelScheduledValues(context.currentTime);
    audio.master.gain.setTargetAtTime(0.65, context.currentTime, 0.12);
  } else {
    state.soundEnabled = false;
    if (audio.context) {
      audio.master.gain.cancelScheduledValues(audio.context.currentTime);
      audio.master.gain.setTargetAtTime(0, audio.context.currentTime, 0.08);
      stopAmbientAudio();
    }
  }
  ui.soundToggle.setAttribute("aria-pressed", String(state.soundEnabled));
  ui.soundToggle.setAttribute("aria-label", state.soundEnabled ? "Turn sound off" : "Turn sound on");
  ui.soundToggle.title = state.soundEnabled ? "Ambient sound and interface effects are on" : "Sound is off";
  ui.soundLabel.textContent = state.soundEnabled ? "SOUND ON" : "SOUND OFF";
  if (state.soundEnabled) playUiSound("toggle");
}

function assetUrl(path) {
  return `${BASE_URL}${path.replace(/^\/+/, "")}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function setStageMessage({ kicker, title, copy, foot }) {
  ui.stageStatus.hidden = false;
  ui.modelMeta.hidden = true;
  ui.zoomTools.hidden = true;
  ui.statusKicker.textContent = kicker;
  ui.stageTitle.innerHTML = title;
  ui.stageCopy.innerHTML = copy;
  ui.statusFoot.textContent = foot;
}

function openArchive() {
  const request = indexedDB.open("echoes-character-lab-assets", 1);
  return new Promise((resolve, reject) => {
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("models")) {
        request.result.createObjectStore("models", { keyPath: "characterId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("The browser could not open local model storage."));
  });
}

function readLocalModel(characterId) {
  return new Promise((resolve, reject) => {
    const transaction = state.database.transaction("models", "readonly");
    const request = transaction.objectStore("models").get(characterId);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("The saved character model could not be read."));
  });
}

function saveLocalModel(record) {
  return new Promise((resolve, reject) => {
    const transaction = state.database.transaction("models", "readwrite");
    transaction.objectStore("models").put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("The browser could not save this model."));
    transaction.onabort = () => reject(transaction.error || new Error("Saving the model was cancelled."));
  });
}

function removeModelResources(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry && !geometries.has(object.geometry)) {
      geometries.add(object.geometry);
      object.geometry.dispose();
    }
    const list = Array.isArray(object.material) ? object.material : [object.material];
    list.filter(Boolean).forEach((material) => {
      if (materials.has(material)) return;
      materials.add(material);
      Object.values(material).forEach((value) => {
        if (value?.isTexture && !textures.has(value)) {
          textures.add(value);
          value.dispose();
        }
      });
      material.dispose();
    });
  });
}

export class CharacterAnimationController {
  constructor(model, clips, onStatus = () => {}) {
    this.mixer = clips.length ? new THREE.AnimationMixer(model) : null;
    this.actions = new Map();
    this.current = null;
    this.onStatus = onStatus;
    if (!this.mixer) return;
    clips.forEach((clip) => {
      Object.keys(ANIMATION_ALIASES).forEach((stateName) => {
        if (!this.actions.has(stateName) && ANIMATION_ALIASES[stateName].test(clip.name)) {
          this.actions.set(stateName, { clip, action: this.mixer.clipAction(clip) });
        }
      });
    });
  }

  transition(stateName) {
    const next = this.actions.get(stateName);
    if (!next) {
      if (this.current) {
        this.current.action.fadeOut(0.2);
        this.current = null;
      }
      this.onStatus(`NO ${stateName.toUpperCase()} CLIP IN THIS MODEL`);
      return false;
    }

    if (this.current === next) {
      this.onStatus(`PLAYING · ${next.clip.name}`);
      return true;
    }

    const previous = this.current;
    const action = next.action;
    action.reset();
    action.enabled = true;
    action.setLoop(stateName === "react" || stateName === "interact" ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = stateName === "react" || stateName === "interact";
    action.fadeIn(0.25).play();
    if (previous) previous.action.crossFadeTo(action, 0.25, true);
    this.current = next;
    this.onStatus(`PLAYING · ${next.clip.name}`);
    return true;
  }

  update(delta) {
    this.mixer?.update(delta);
  }

  dispose() {
    if (!this.mixer) return;
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
  }
}

export class CharacterActor {
  constructor({ scene, gltf, targetHeight, onAnimationStatus }) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.model = SkeletonUtils.clone(gltf.scene);
    this.clips = gltf.animations || [];
    this.model.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(this.model);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0.001) {
      throw new Error("This GLB has no measurable model geometry.");
    }

    this.nativeHeight = size.y;
    this.nativeBottomOffset = bounds.min.y - this.model.position.y;
    this.baseModelY = this.model.position.y;
    this.targetHeight = targetHeight;
    this.scene.add(this.root);
    this.root.add(this.model);
    this.setTargetHeight(targetHeight);

    this.animation = new CharacterAnimationController(this.model, this.clips, onAnimationStatus);
  }

  setTargetHeight(height) {
    this.targetHeight = THREE.MathUtils.clamp(height, 0.5, 4);
    const scale = this.targetHeight / this.nativeHeight;
    this.model.scale.setScalar(scale);
    this.model.position.y = this.baseModelY - this.nativeBottomOffset * scale;
    this.model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(this.model);
    this.actualBounds = bounds;
    this.actualHeight = bounds.max.y - bounds.min.y;
    this.actualWidth = bounds.max.x - bounds.min.x;
    this.actualDepth = bounds.max.z - bounds.min.z;
    return this.actualHeight;
  }

  setWorldTransform(position, yaw = this.root.rotation.y) {
    this.root.position.set(position.x, position.y, position.z);
    this.root.rotation.y = yaw;
  }

  update(delta) {
    this.animation.update(delta);
  }

  dispose() {
    this.animation.dispose();
    this.scene.remove(this.root);
    removeModelResources(this.root);
  }
}

function setCameraToActor() {
  if (!state.actor) return;
  const height = state.actor.actualHeight;
  const center = state.actor.actualBounds.getCenter(new THREE.Vector3());
  state.controls.target.set(center.x, center.y + height * 0.02, center.z);
  const distance = Math.max(3, height * 2.45);
  state.camera.position.set(center.x + distance * 0.6, center.y + height * 0.16, center.z + distance);
  state.camera.near = Math.max(0.03, height / 150);
  state.camera.far = Math.max(80, height * 24);
  state.camera.updateProjectionMatrix();
  state.controls.minDistance = Math.max(0.6, height * 0.65);
  state.controls.maxDistance = Math.max(10, height * 7);
  state.controls.update();
}

function clearCurrentActor() {
  if (state.actor) {
    state.actor.dispose();
    state.actor = null;
  }
  if (state.activeUrl) {
    URL.revokeObjectURL(state.activeUrl);
    state.activeUrl = null;
  }
  ui.modelMeta.hidden = true;
  ui.zoomTools.hidden = true;
}

function updateModelDetails(record) {
  if (!state.actor) return;
  ui.modelMeta.hidden = false;
  ui.zoomTools.hidden = false;
  ui.stageStatus.hidden = true;
  ui.modelDimensions.textContent = state.actor.isConcept
    ? `${state.actor.actualHeight.toFixed(2)} M H · CONCEPT SCULPT · UNRIGGED`
    : `${state.actor.actualHeight.toFixed(2)} M H · ${state.actor.actualWidth.toFixed(2)} M W · ${state.actor.clips.length} CLIPS`;
  ui.stageCoordinates.textContent = `LOCAL GROUND Y = ${state.actor.actualBounds.min.y.toFixed(3)} M`;
  ui.assetState.textContent = state.actor.isConcept ? "CONCEPT" : "LOADED";
  ui.assetState.classList.toggle("loaded", !state.actor.isConcept);
  ui.assetState.classList.toggle("concept", state.actor.isConcept);
  ui.assetMessage.textContent = state.actor.isConcept
    ? record.id.startsWith("requested-ghost-")
      ? "Requested ghost concept preview. This ghost is not a separate encounter in the current game."
      : "Procedural, non-canonical visual used for this existing game character. It has no skeletal rig."
    : `${record.fileName || record.name || "Model"} · loaded for this preview only; it does not replace the in-game visual.`;
  ui.heightInput.disabled = false;
  ui.heightInput.value = String(state.actor.targetHeight);
  ui.heightReadout.textContent = state.actor.targetHeight.toFixed(2);
  ui.animationSelect.disabled = state.actor.isConcept || state.actor.clips.length === 0;
  ui.conceptMotionToggle.disabled = !state.actor.isConcept;
  ui.conceptMotionToggle.classList.toggle("active", state.actor.isConcept && state.actor.motionEnabled);
  ui.conceptMotionToggle.innerHTML = `<span>◇</span> CONCEPT MOTION ${state.actor.isConcept && state.actor.motionEnabled ? "ON" : "OFF"}`;
  if (state.actor.isConcept) {
    ui.stageSubject.textContent = `${String(record.level).padStart(2, "0")} / ${record.name.toUpperCase()} · NON-CANONICAL CONCEPT`;
    ui.clipStatus.textContent = "ATMOSPHERIC DRIFT · NO SKELETAL RIG";
  } else {
    ui.stageSubject.textContent = `${String(record.level).padStart(2, "0")} / ${record.name.toUpperCase()}`;
  }
  if (state.actor.isConcept) {
    ui.clipStatus.textContent = "ATMOSPHERIC DRIFT · NO SKELETAL RIG";
  } else if (state.actor.clips.length) {
    ui.animationSelect.value = "idle";
    state.actor.animation.transition("idle");
    if (!state.actor.animation.actions.has("idle")) {
      ui.clipStatus.textContent = `${state.actor.clips.length} CLIPS · SELECT A SUPPORTED ACTION`;
    }
  } else {
    ui.clipStatus.textContent = "NO SKELETAL CLIPS IN THIS MODEL";
  }
  setCameraToActor();
}

async function loadModelSource(source, record) {
  clearCurrentActor();
  ui.rendererStatus.textContent = "LOADING CHARACTER";
  ui.assetState.textContent = "LOADING";
  ui.assetState.classList.remove("loaded");
  ui.assetState.classList.remove("concept");
  ui.assetMessage.textContent = "Reading GLB geometry, materials and animation clips…";
  ui.animationSelect.disabled = true;
  ui.conceptMotionToggle.disabled = true;
  ui.heightInput.disabled = true;
  setStageMessage({
    kicker: "CHARACTER MODEL LOADING",
    title: "ENTERING THE<br>CHAMBER.",
    copy: "Reading the original model and its embedded assets.",
    foot: "NO PROCEDURAL SUBSTITUTE WILL BE SHOWN",
  });

  try {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    ]);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = typeof source === "string"
      ? await loader.loadAsync(source)
      : await new Promise((resolve, reject) => {
        loader.parse(source, "", resolve, reject);
      });

    gltf.scene.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material?.isMeshStandardMaterial) material.envMapIntensity = Math.max(material.envMapIntensity, 0.8);
      });
    });

    state.actor = new CharacterActor({
      scene: state.scene,
      gltf,
      targetHeight: Number(ui.heightInput.value),
      onAnimationStatus: (message) => { ui.clipStatus.textContent = message; },
    });
    if (source instanceof Blob) state.activeUrl = source.objectUrl || null;
    ui.rendererStatus.textContent = "MODEL READY";
    updateModelDetails(record);
    return gltf;
  } catch (error) {
    clearCurrentActor();
    ui.rendererStatus.textContent = "MODEL LOAD FAILED";
    ui.assetState.textContent = "LOAD ERROR";
    ui.assetState.classList.remove("loaded");
    ui.assetMessage.textContent = error instanceof Error ? error.message : "The model could not be loaded.";
    ui.clipStatus.textContent = "NO MODEL LOADED";
    setStageMessage({
      kicker: "ORIGINAL ASSET COULD NOT LOAD",
      title: "THE MODEL<br>NEEDS ATTENTION.",
      copy: "Check that the file is a valid, self-contained GLB with measurable geometry.",
      foot: "NO PLACEHOLDER MODEL WAS SUBSTITUTED",
    });
    console.error("ECHOES character model load failed.", error);
    throw error;
  }
}

async function loadSelectedModel() {
  const character = state.selected;
  if (!character) return;
  try {
    const saved = state.database ? await readLocalModel(character.id) : null;
    if (saved?.blob) {
      const url = URL.createObjectURL(saved.blob);
      try {
        await loadModelSource(url, { ...character, fileName: saved.fileName });
        state.activeUrl = url;
      } finally {
        if (state.activeUrl !== url) URL.revokeObjectURL(url);
      }
      return;
    }
    if (character.modelUrl) {
      await loadModelSource(assetUrl(character.modelUrl), character);
      return;
    }
    if (character.conceptKey) {
      clearCurrentActor();
      state.actor = new CharacterConceptActor({
        scene: state.scene,
        record: character,
        targetHeight: Number(ui.heightInput.value),
      });
      ui.rendererStatus.textContent = "CONCEPT SCULPT / DISPLAY ONLY";
      ui.animationSelect.disabled = true;
      ui.clipStatus.textContent = "ATMOSPHERIC DRIFT · NO SKELETAL RIG";
      updateModelDetails(character);
      return;
    }
    clearCurrentActor();
    ui.rendererStatus.textContent = "AWAITING ORIGINAL GLB";
    ui.assetState.textContent = "MISSING";
    ui.assetState.classList.remove("loaded");
    ui.assetState.classList.remove("concept");
    ui.assetMessage.textContent = state.storageError
      ? `No model is supplied. ${state.storageError}`
      : "No character model is supplied for this record.";
    ui.animationSelect.disabled = true;
    ui.conceptMotionToggle.disabled = true;
    ui.heightInput.disabled = true;
    ui.clipStatus.textContent = "NO RIGGED MODEL";
    setStageMessage({
      kicker: "NO CHARACTER MODEL ATTACHED",
      title: "THE CHAMBER<br>IS WAITING.",
      copy: `${escapeHtml(character.name)} has no original GLB in the project.<br>Attach an approved character model to preview it.`,
      foot: "NO MODEL FILES WERE FOUND IN THE PROJECT",
    });
  } catch (error) {
    console.error(`Could not prepare ${character.name}.`, error);
    clearCurrentActor();
    ui.rendererStatus.textContent = "MODEL LOAD FAILED";
    ui.assetState.textContent = "LOAD ERROR";
    ui.assetState.classList.remove("loaded");
    ui.assetMessage.textContent = error instanceof Error ? error.message : "The model record could not be read.";
    ui.clipStatus.textContent = "NO MODEL LOADED";
    setStageMessage({
      kicker: "CHARACTER MODEL COULD NOT BE PREPARED",
      title: "THE MODEL<br>NEEDS ATTENTION.",
      copy: "The selected model record could not be read.",
      foot: "NO PREVIOUS CHARACTER WILL BE SHOWN AS A SUBSTITUTE",
    });
  }
}

function renderCatalog() {
  const visible = state.records.filter((record) => record.level === state.level);
  ui.recordCount.textContent = `${String(visible.length).padStart(2, "0")} RECORDS`;
  ui.characterList.innerHTML = visible.map((record) => {
    const active = state.selected?.id === record.id;
    const hasAsset = Boolean(record.modelUrl) || state.localSavedIds.has(record.id) || Boolean(record.conceptKey);
    const statusClass = record.conceptKey && !record.modelUrl && !state.localSavedIds.has(record.id)
      ? " concept"
      : hasAsset ? " supplied" : "";
    const statusLabel = statusClass.includes("concept") ? "Original concept preview" : hasAsset ? "GLB model available" : "No model asset supplied";
    return `<button type="button" class="character-record${active ? " active" : ""}" data-character-id="${escapeHtml(record.id)}" aria-pressed="${active}">
      <span class="record-index">${String(state.records.indexOf(record) + 1).padStart(2, "0")}</span>
      <span class="record-copy"><b>${escapeHtml(record.name)}</b><small>${escapeHtml(record.classification)}</small></span>
      <span class="record-status${statusClass}" title="${statusLabel}">${hasAsset ? "●" : "○"}</span>
    </button>`;
  }).join("");
}

function updateVisualCount() {
  const visuals = new Set([
    ...state.records.filter((record) => record.modelUrl || record.conceptKey).map((record) => record.id),
    ...state.localSavedIds,
  ]);
  ui.assetCount.textContent = String(visuals.size).padStart(2, "0");
}

function renderDossier(record) {
  ui.stageSubject.textContent = `${String(record.level).padStart(2, "0")} / ${record.name.toUpperCase()}`;
  document.querySelector("#figureNumber").textContent = String(state.records.indexOf(record) + 1).padStart(2, "0");
  const attrs = record.attributes.map((attribute) => `<span class="attribute">${escapeHtml(attribute)}</span>`).join("");
  ui.dossier.innerHTML = `
    <div class="dossier-field"><span class="field-label">CHARACTER</span><strong class="character-name">${escapeHtml(record.name)}</strong></div>
    <div class="dossier-field"><span class="field-label">ARCHIVE ID</span><span class="field-mono">${escapeHtml(record.id)}</span></div>
    <div class="dossier-field"><span class="field-label">CLASSIFICATION</span><span class="field-mono">${escapeHtml(record.classification)}</span></div>
    <div class="dossier-field"><span class="field-label">GAME ID</span><span class="field-mono">${escapeHtml(record.sourceId || "NOT A CURRENT GAME ENTITY")}</span></div>
    <div class="dossier-field"><span class="field-label">FIELD NOTES</span><p class="description">${escapeHtml(record.description)}</p></div>
    <div class="dossier-field"><span class="field-label">ATTRIBUTES</span><div class="attributes">${attrs}</div></div>`;
  const modelConfigured = Boolean(record.modelUrl);
  ui.assetMessage.textContent = modelConfigured
    ? `Configured model: ${record.modelUrl}`
    : record.conceptKey
      ? "An original procedural concept sculpt is available; attach a canonical GLB to replace this preview."
      : "No character model is supplied for this record.";
}

function validateRegistry(characters) {
  const ids = new Set();
  characters.forEach((record, index) => {
    if (!record || typeof record !== "object" || typeof record.id !== "string" ||
        !record.id.trim() || typeof record.name !== "string" || !record.name.trim() ||
        ![1, 2, 3].includes(record.level) ||
        typeof record.classification !== "string" ||
        typeof record.description !== "string" ||
        !Array.isArray(record.attributes) || !record.attributes.every((attribute) => typeof attribute === "string") ||
        !Number.isFinite(record.targetHeight) || record.targetHeight < 0.5 || record.targetHeight > 4 ||
        (record.modelUrl !== null && (typeof record.modelUrl !== "string" || !record.modelUrl.trim())) ||
        (record.sourceId !== null && typeof record.sourceId !== "string") ||
        (record.conceptKey !== undefined && (typeof record.conceptKey !== "string" || !record.conceptKey.trim()))) {
      throw new Error(`Character registry entry ${index + 1} has invalid or incomplete fields.`);
    }
    if (ids.has(record.id)) throw new Error(`Character registry contains duplicate ID “${record.id}”.`);
    ids.add(record.id);
  });
  return characters;
}

async function selectCharacter(record) {
  playUiSound("select");
  state.selected = record;
  state.level = record.level;
  document.querySelectorAll(".level-tab").forEach((tab) => {
    const active = Number(tab.dataset.level) === state.level;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  renderCatalog();
  renderDossier(record);
  ui.heightInput.value = String(record.targetHeight || 1.78);
  ui.heightReadout.textContent = Number(record.targetHeight || 1.78).toFixed(2);
  await loadSelectedModel();
}

function renderEnvironmentMap() {
  const palette = [
    ["#161014", "#461d28", "#b78159"],
    ["#0b0c11", "#202933", "#42627c"],
    ["#201a19", "#71543d", "#d0a65e"],
    ["#08090d", "#15191e", "#6f7a8b"],
    ["#0b0d13", "#293342", "#9d7775"],
    ["#110b0f", "#3b1a21", "#a94742"],
  ];
  const faces = palette.map(([dark, middle, light], index) => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    const gradient = context.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, light);
    gradient.addColorStop(0.32, middle);
    gradient.addColorStop(1, dark);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    context.globalAlpha = index % 2 ? 0.5 : 0.28;
    context.fillStyle = "#fff1d2";
    context.fillRect(20 + (index * 17) % 70, 29, 34, 3);
    context.fillRect(28 + (index * 11) % 58, 38, 21, 2);
    context.globalAlpha = 1;
    return canvas;
  });
  const environment = new THREE.CubeTexture(faces);
  environment.encoding = THREE.sRGBEncoding;
  environment.needsUpdate = true;
  return environment;
}

function loadFloorMaps() {
  const loader = new THREE.TextureLoader();
  const floorAssets = {
    1: {
      diffuse: "assets/forest/forest_ground_diffuse_1k.jpg",
      normal: null,
      roughness: null,
      tint: 0x2c2b26,
    },
    2: {
      diffuse: "assets/interiors/marble_diff_1k.jpg",
      normal: "assets/interiors/marble_normal_1k.jpg",
      roughness: "assets/interiors/marble_roughness_1k.jpg",
      tint: 0x29272b,
    },
    3: {
      diffuse: "assets/interiors/wood_floor_diff_1k.jpg",
      normal: "assets/interiors/wood_floor_normal_1k.jpg",
      roughness: "assets/interiors/wood_floor_roughness_1k.jpg",
      tint: 0x2c2523,
    },
  }[state.level];
  const map = loader.load(assetUrl(floorAssets.diffuse));
  const normalMap = floorAssets.normal ? loader.load(assetUrl(floorAssets.normal)) : null;
  const roughnessMap = floorAssets.roughness ? loader.load(assetUrl(floorAssets.roughness)) : null;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap,
      color: floorAssets.tint,
      roughness: 0.94,
      normalScale: new THREE.Vector2(0.65, 0.65),
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  [map, normalMap, roughnessMap].filter(Boolean).forEach((texture) => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(7, 7);
    texture.anisotropy = Math.min(4, state.renderer.capabilities.getMaxAnisotropy());
  });
  map.encoding = THREE.sRGBEncoding;
  state.scene.add(floor);
  state.floor = floor;
}

function clearFloor() {
  if (!state.floor) return;
  state.scene.remove(state.floor);
  state.floor.geometry.dispose();
  state.floor.material.map?.dispose();
  state.floor.material.normalMap?.dispose();
  state.floor.material.roughnessMap?.dispose();
  state.floor.material.dispose();
  state.floor = null;
}

function addAtmosphere() {
  const positions = new Float32Array(84 * 3);
  let seed = 2026;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < positions.length; index += 3) {
    positions[index] = (random() - 0.5) * 18;
    positions[index + 1] = random() * 5 + 0.15;
    positions[index + 2] = (random() - 0.5) * 14;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xd79c96,
    size: 0.035,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  }));
  particles.name = "atmospheric-dust";
  state.scene.add(particles);
}

function createViewer() {
  try {
    state.renderer = new THREE.WebGLRenderer({
      canvas: ui.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    state.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    state.renderer.setSize(ui.stage.clientWidth, ui.stage.clientHeight, false);
    state.renderer.outputEncoding = THREE.sRGBEncoding;
    state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    state.renderer.toneMappingExposure = 0.96;
    state.renderer.physicallyCorrectLights = true;
    state.renderer.shadowMap.enabled = true;
    state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    state.scene = new THREE.Scene();
    state.scene.background = new THREE.Color(0x0b090c);
    state.scene.fog = new THREE.Fog(0x0b090c, 14, 35);
    state.scene.environment = renderEnvironmentMap();

    state.camera = new THREE.PerspectiveCamera(42, ui.stage.clientWidth / ui.stage.clientHeight, 0.05, 100);
    state.camera.position.set(4.5, 2.8, 8);
    state.controls = new OrbitControls(state.camera, state.renderer.domElement);
    state.controls.enableDamping = true;
    state.controls.dampingFactor = 0.065;
    state.controls.screenSpacePanning = false;
    state.controls.maxPolarAngle = Math.PI * 0.49;
    state.controls.minDistance = 1.2;
    state.controls.maxDistance = 22;
    state.controls.target.set(0, 0.95, 0);

    const hemisphere = new THREE.HemisphereLight(0x8995a8, 0x191115, 0.72);
    state.scene.add(hemisphere);
    const keyLight = new THREE.DirectionalLight(0xe4d2bf, 2.1);
    keyLight.position.set(-4.5, 8, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.00025;
    state.scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x9d293d, 12, 12, 2);
    rimLight.position.set(-2.8, 3.6, -2.2);
    state.scene.add(rimLight);
    const warmFill = new THREE.PointLight(0xb27b51, 4, 13, 2);
    warmFill.position.set(4, 2.6, 2);
    state.scene.add(warmFill);

    state.flashlight = new THREE.SpotLight(0xffe6c6, 24, 18, Math.PI / 7, 0.52, 1.4);
    state.flashlight.position.set(0, 0, 0);
    state.flashlight.target.position.set(0, 0, -6);
    state.flashlight.castShadow = true;
    state.flashlight.shadow.mapSize.set(512, 512);
    state.camera.add(state.flashlight);
    state.camera.add(state.flashlight.target);
    state.scene.add(state.camera);

    loadFloorMaps();
    addAtmosphere();
    ui.rendererStatus.textContent = "WEBGL / READY";
    const resize = new ResizeObserver(() => {
      if (!state.renderer || !ui.stage.clientWidth || !ui.stage.clientHeight) return;
      state.camera.aspect = ui.stage.clientWidth / ui.stage.clientHeight;
      state.camera.updateProjectionMatrix();
      state.renderer.setSize(ui.stage.clientWidth, ui.stage.clientHeight, false);
    });
    resize.observe(ui.stage);
    return resize;
  } catch (error) {
    ui.rendererStatus.textContent = "WEBGL UNAVAILABLE";
    setStageMessage({
      kicker: "3D VIEWPORT COULD NOT START",
      title: "WEBGL IS<br>UNAVAILABLE.",
      copy: "This browser or device could not create a Three.js renderer.",
      foot: error instanceof Error ? error.message : "Check browser WebGL support.",
    });
    console.error("Could not initialise the Three.js viewport.", error);
    return null;
  }
}

function animate() {
  state.raf = requestAnimationFrame(animate);
  if (!state.renderer) return;
  const delta = Math.min(state.clock.getDelta(), 0.05);
  state.controls.update();
  state.actor?.update(delta);
  state.renderer.render(state.scene, state.camera);
}

function switchLevel(level) {
  state.level = Number(level);
  const next = state.records.find((record) => record.level === state.level);
  if (state.scene) {
    clearFloor();
    loadFloorMaps();
  }
  if (next) selectCharacter(next);
  else renderCatalog();
}

function bindInterface() {
  ui.soundToggle.addEventListener("click", async () => {
    try {
      await setSoundEnabled(!state.soundEnabled);
    } catch (error) {
      state.soundEnabled = false;
      ui.soundToggle.setAttribute("aria-pressed", "false");
      ui.soundToggle.setAttribute("aria-label", "Sound is unavailable");
      ui.soundToggle.title = error instanceof Error ? error.message : "Audio could not be started.";
      ui.soundLabel.textContent = "AUDIO UNAVAILABLE";
      console.error("Could not start Character Lab audio.", error);
    }
  });
  document.querySelectorAll(".level-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchLevel(tab.dataset.level));
  });
  ui.characterList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-character-id]");
    const record = state.records.find((entry) => entry.id === button?.dataset.characterId);
    if (record) selectCharacter(record);
  });
  document.querySelector("#browseButton").addEventListener("click", () => ui.modelInput.click());
  document.querySelector("#stageAttachButton").addEventListener("click", () => ui.modelInput.click());
  ui.modelInput.addEventListener("change", async () => {
    const file = ui.modelInput.files?.[0];
    ui.modelInput.value = "";
    if (!file || !state.selected) return;
    if (!file.name.toLowerCase().endsWith(".glb")) {
      ui.assetMessage.textContent = "Choose a .glb file. Standalone .gltf files may depend on external files that are not included.";
      ui.assetState.textContent = "INVALID FILE";
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      await loadModelSource(url, { ...state.selected, fileName: file.name });
      state.activeUrl = url;
      playUiSound("attach");
      if (state.database) {
        try {
          await saveLocalModel({ characterId: state.selected.id, blob: file, fileName: file.name });
          state.localSavedIds.add(state.selected.id);
          renderCatalog();
          updateVisualCount();
        } catch (error) {
          ui.assetMessage.textContent = `${file.name} is previewing, but could not be saved locally: ${error.message}`;
          console.error("Could not save the selected GLB in local browser storage.", error);
        }
      } else {
        ui.assetMessage.textContent = `${file.name} is previewing, but local storage is unavailable so it will not persist after reload.`;
      }
    } catch (error) {
      if (state.activeUrl !== url) URL.revokeObjectURL(url);
    }
  });
  ui.animationSelect.addEventListener("change", () => {
    if (state.actor) state.actor.animation.transition(ui.animationSelect.value);
    playUiSound("toggle");
  });
  ui.conceptMotionToggle.addEventListener("click", () => {
    if (!state.actor?.isConcept) return;
    state.actor.setMotionEnabled(!state.actor.motionEnabled);
    ui.conceptMotionToggle.classList.toggle("active", state.actor.motionEnabled);
    ui.conceptMotionToggle.innerHTML = `<span>◇</span> CONCEPT MOTION ${state.actor.motionEnabled ? "ON" : "OFF"}`;
    playUiSound("toggle");
  });
  ui.heightInput.addEventListener("input", () => {
    if (!state.actor) return;
    state.actor.setTargetHeight(Number(ui.heightInput.value));
    ui.heightReadout.textContent = state.actor.targetHeight.toFixed(2);
    ui.modelDimensions.textContent = state.actor.isConcept
      ? `${state.actor.actualHeight.toFixed(2)} M H · CONCEPT SCULPT · UNRIGGED`
      : `${state.actor.actualHeight.toFixed(2)} M H · ${state.actor.actualWidth.toFixed(2)} M W · ${state.actor.clips.length} CLIPS`;
    ui.stageCoordinates.textContent = `LOCAL GROUND Y = ${state.actor.actualBounds.min.y.toFixed(3)} M`;
  });
  document.querySelector("#zoomIn").addEventListener("click", () => {
    state.camera.position.sub(state.controls.target).multiplyScalar(0.88).add(state.controls.target);
    playUiSound("zoom");
  });
  document.querySelector("#zoomOut").addEventListener("click", () => {
    state.camera.position.sub(state.controls.target).multiplyScalar(1.14).add(state.controls.target);
    playUiSound("zoom");
  });
  document.querySelector("#resetCamera").addEventListener("click", () => {
    setCameraToActor();
    playUiSound("toggle");
  });
  document.querySelector("#flashlightToggle").addEventListener("click", (event) => {
    state.flashlight.visible = !state.flashlight.visible;
    event.currentTarget.classList.toggle("active", state.flashlight.visible);
    playUiSound("toggle");
  });
  document.querySelector("#shadowToggle").addEventListener("click", (event) => {
    state.shadows = !state.shadows;
    state.renderer.shadowMap.enabled = state.shadows;
    event.currentTarget.classList.toggle("active", state.shadows);
    playUiSound("toggle");
  });
}

async function initialise() {
  const resizeObserver = createViewer();
  bindInterface();
  state.database = await openArchive().catch((error) => {
    console.error("Local GLB persistence is unavailable.", error);
    state.storageError = "Local storage is unavailable; attachments will only last for this session.";
    return null;
  });

  try {
    const response = await fetch(assetUrl("assets/character-lab/characters.json"));
    if (!response.ok) throw new Error(`Character registry returned HTTP ${response.status}.`);
    const registry = await response.json();
    if (!Array.isArray(registry.characters)) throw new Error("Character registry must include a characters array.");
    state.records = validateRegistry(registry.characters);
    if (state.database) {
      try {
        const transaction = state.database.transaction("models", "readonly");
        const savedModels = await new Promise((resolve, reject) => {
          const request = transaction.objectStore("models").getAll();
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error || new Error("Saved model index could not be read."));
        });
        savedModels.forEach((model) => state.localSavedIds.add(model.characterId));
      } catch (error) {
        console.error("Could not read the local model index.", error);
        state.storageError = `Local model index could not be read: ${error.message}`;
      }
    }
    updateVisualCount();
    renderCatalog();
    const firstRecord = state.records.find((record) => record.level === state.level);
    if (firstRecord) await selectCharacter(firstRecord);
    if (state.renderer) animate();
    window.addEventListener("beforeunload", () => {
      cancelAnimationFrame(state.raf);
      resizeObserver?.disconnect();
      stopAmbientAudio();
      audio.context?.close();
      clearCurrentActor();
      state.controls?.dispose();
      state.renderer?.dispose();
      state.scene?.environment?.dispose();
    }, { once: true });
  } catch (error) {
    ui.rendererStatus.textContent = "CAST REGISTRY ERROR";
    setStageMessage({
      kicker: "CHARACTER REGISTRY COULD NOT LOAD",
      title: "THE ARCHIVE<br>IS INCOMPLETE.",
      copy: "Check the character-lab asset registry and reload this page.",
      foot: error instanceof Error ? error.message : "Registry data is unavailable.",
    });
    console.error("ECHOES character lab initialisation failed.", error);
  }
}

window.EchoesCharacterLab = { CharacterActor, CharacterAnimationController };
initialise();
