import * as THREE from "three";

const palette = {
  bone: 0xcbb99c,
  boneLight: 0xe7d7bb,
  dark: 0x171417,
  cloth: 0x292124,
  leather: 0x35241e,
  iron: 0x42464a,
  silver: 0x9b9b91,
  gold: 0x9d7542,
  red: 0x9c2638,
  cold: 0x71a1ad,
  sick: 0x7d9d70,
};

let fabricTexture;
let chainmailTexture;
let skinTexture;
let skinBumpTexture;

function getFabricTexture() {
  if (fabricTexture) return fabricTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = "#b8b8b8";
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 81421;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 4600; index += 1) {
    const value = random() > 0.5 ? 255 : 15;
    context.globalAlpha = 0.025 + random() * 0.055;
    context.fillStyle = `rgb(${value},${value},${value})`;
    const width = 1 + random() * 2;
    context.fillRect(random() * 256, random() * 256, width, 1 + random() * 4);
  }
  context.globalAlpha = 1;
  fabricTexture = new THREE.CanvasTexture(canvas);
  fabricTexture.encoding = THREE.sRGBEncoding;
  fabricTexture.wrapS = THREE.RepeatWrapping;
  fabricTexture.wrapT = THREE.RepeatWrapping;
  fabricTexture.repeat.set(2, 2);
  fabricTexture.anisotropy = 4;
  return fabricTexture;
}

function getChainmailTexture() {
  if (chainmailTexture) return chainmailTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#66696c";
  context.fillRect(0, 0, 128, 128);
  context.strokeStyle = "#26292c";
  context.lineWidth = 2;
  for (let row = -1; row < 9; row += 1) {
    for (let column = -1; column < 9; column += 1) {
      const x = column * 16 + (row % 2) * 8;
      const y = row * 16;
      context.beginPath();
      context.ellipse(x, y, 7, 7, 0, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = "#a0a2a3";
      context.lineWidth = 1;
      context.beginPath();
      context.arc(x - 1, y - 1, 6, Math.PI * 1.1, Math.PI * 1.8);
      context.stroke();
      context.strokeStyle = "#26292c";
      context.lineWidth = 2;
    }
  }
  chainmailTexture = new THREE.CanvasTexture(canvas);
  chainmailTexture.encoding = THREE.sRGBEncoding;
  chainmailTexture.wrapS = THREE.RepeatWrapping;
  chainmailTexture.wrapT = THREE.RepeatWrapping;
  chainmailTexture.repeat.set(3, 3);
  chainmailTexture.anisotropy = 4;
  return chainmailTexture;
}

function getSkinTextures() {
  if (skinTexture) return { map: skinTexture, bumpMap: skinBumpTexture };
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const colorContext = colorCanvas.getContext("2d");
  colorContext.fillStyle = "#d8d0c8";
  colorContext.fillRect(0, 0, 256, 256);
  let seed = 5381;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 2400; index += 1) {
    const warm = random() > 0.68;
    colorContext.globalAlpha = 0.025 + random() * 0.045;
    colorContext.fillStyle = warm ? "#a5685d" : "#726967";
    colorContext.beginPath();
    colorContext.ellipse(random() * 256, random() * 256, 0.5 + random() * 1.2, 0.5 + random() * 1.1, random() * 3, 0, Math.PI * 2);
    colorContext.fill();
  }
  colorContext.globalAlpha = 1;
  skinTexture = new THREE.CanvasTexture(colorCanvas);
  skinTexture.encoding = THREE.sRGBEncoding;
  skinTexture.wrapS = THREE.RepeatWrapping;
  skinTexture.wrapT = THREE.RepeatWrapping;
  skinTexture.repeat.set(2, 2);
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bumpContext = bumpCanvas.getContext("2d");
  bumpContext.fillStyle = "#808080";
  bumpContext.fillRect(0, 0, 256, 256);
  for (let index = 0; index < 3600; index += 1) {
    const tone = random() > 0.5 ? 220 : 38;
    bumpContext.globalAlpha = 0.04 + random() * 0.08;
    bumpContext.fillStyle = `rgb(${tone},${tone},${tone})`;
    bumpContext.fillRect(random() * 256, random() * 256, 1, 1 + random());
  }
  bumpContext.globalAlpha = 1;
  skinBumpTexture = new THREE.CanvasTexture(bumpCanvas);
  skinBumpTexture.wrapS = THREE.RepeatWrapping;
  skinBumpTexture.wrapT = THREE.RepeatWrapping;
  skinBumpTexture.repeat.set(2, 2);
  return { map: skinTexture, bumpMap: skinBumpTexture };
}

function makeMaterial(color, options = {}) {
  const skinMaps = options.skin ? getSkinTextures() : null;
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: options.roughness ?? 0.72,
    metalness: options.metalness ?? 0.04,
    map: options.fabric ? getFabricTexture() : options.chainmail ? getChainmailTexture() : skinMaps?.map ?? null,
    bumpMap: skinMaps?.bumpMap ?? null,
    bumpScale: options.skin ? 0.008 : 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    depthWrite: options.depthWrite ?? true,
    clearcoat: options.clearcoat ?? 0,
    clearcoatRoughness: options.clearcoatRoughness ?? 0.35,
  });
  material.userData.sharedTexture = Boolean(options.fabric || options.chainmail || options.skin);
  return material;
}

function addMesh(parent, geometry, material, position, scale, name) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.scale.set(...scale);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function ellipsoid(parent, material, position, scale, name) {
  return addMesh(parent, new THREE.SphereGeometry(1, 24, 16), material, position, scale, name);
}

function limb(parent, material, from, to, topRadius, bottomRadius, name) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = new THREE.Vector3().subVectors(end, start);
  const object = new THREE.Mesh(
    new THREE.CylinderGeometry(topRadius, bottomRadius, direction.length(), 12, 1),
    material,
  );
  object.position.copy(start).add(end).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function tube(parent, points, radius, material, name) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const object = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length * 5), radius, 8, false), material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function lathed(parent, material, profile, position, name, segments = 32) {
  const points = profile.map(([radius, y]) => new THREE.Vector2(radius, y));
  const object = new THREE.Mesh(new THREE.LatheGeometry(points, segments), material);
  object.position.set(...position);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function lofted(parent, material, profile, name, segments = 40) {
  const positions = [];
  const indices = [];
  profile.forEach(([y, width, depth, offsetZ = 0]) => {
    for (let segment = 0; segment <= segments; segment += 1) {
      const angle = (segment / segments) * Math.PI * 2;
      const shaping = 1 + 0.025 * Math.sin(angle * 5 + y * 4);
      positions.push(
        Math.sin(angle) * width * shaping,
        y,
        Math.cos(angle) * depth * shaping + offsetZ,
      );
    }
  });
  for (let row = 0; row < profile.length - 1; row += 1) {
    for (let segment = 0; segment < segments; segment += 1) {
      const a = row * (segments + 1) + segment;
      const b = a + segments + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function organicLimb(parent, material, points, radii, name) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const segments = 24;
  const radialSegments = 16;
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const indices = [];
  for (let row = 0; row <= segments; row += 1) {
    const t = row / segments;
    const radiusPosition = t * (radii.length - 1);
    const radiusIndex = Math.min(radii.length - 2, Math.floor(radiusPosition));
    const radiusMix = radiusPosition - radiusIndex;
    const radius = THREE.MathUtils.lerp(radii[radiusIndex], radii[radiusIndex + 1], radiusMix);
    const center = curve.getPointAt(t);
    for (let column = 0; column <= radialSegments; column += 1) {
      const angle = (column / radialSegments) * Math.PI * 2;
      const normal = frames.normals[row];
      const binormal = frames.binormals[row];
      positions.push(
        center.x + radius * (Math.cos(angle) * normal.x + Math.sin(angle) * binormal.x),
        center.y + radius * (Math.cos(angle) * normal.y + Math.sin(angle) * binormal.y),
        center.z + radius * (Math.cos(angle) * normal.z + Math.sin(angle) * binormal.z),
      );
      if (row < segments && column < radialSegments) {
        const a = row * (radialSegments + 1) + column;
        const b = a + radialSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function fabricPanel(parent, material, points, positionZ, name) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  const panel = new THREE.Mesh(geometry, material);
  panel.position.z = positionZ;
  panel.name = name;
  panel.castShadow = true;
  panel.receiveShadow = true;
  parent.add(panel);
  return panel;
}

function curvedFabricPanel(parent, material, topWidth, bottomWidth, topY, bottomY, topZ, bottomZ, name) {
  const rows = 18;
  const columns = 10;
  const positions = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const width = THREE.MathUtils.lerp(topWidth, bottomWidth, t);
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns * 2 - 1;
      const fold = Math.sin((u + 1) * Math.PI * 3) * 0.006;
      positions.push(
        u * width,
        THREE.MathUtils.lerp(topY, bottomY, t),
        THREE.MathUtils.lerp(topZ, bottomZ, t) + fold,
      );
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const panel = new THREE.Mesh(geometry, material);
  panel.name = name;
  panel.castShadow = true;
  panel.receiveShadow = true;
  parent.add(panel);
  return panel;
}

function makePortraitTexture(style) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  const background = context.createLinearGradient(0, 0, 512, 768);
  background.addColorStop(0, style === "manor" ? "#18202a" : "#33201b");
  background.addColorStop(0.52, style === "manor" ? "#3d3230" : "#755039");
  background.addColorStop(1, "#100e10");
  context.fillStyle = background;
  context.fillRect(0, 0, 512, 768);
  const glow = context.createRadialGradient(256, 270, 24, 256, 300, 330);
  glow.addColorStop(0, "rgba(201,157,112,.38)");
  glow.addColorStop(1, "rgba(14,11,12,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, 512, 768);
  context.save();
  context.translate(256, 0);
  context.fillStyle = style === "manor" ? "#19191c" : "#211716";
  context.beginPath();
  context.moveTo(-205, 768);
  context.bezierCurveTo(-176, 550, -126, 495, -82, 470);
  context.lineTo(-64, 405);
  context.lineTo(66, 405);
  context.lineTo(84, 470);
  context.bezierCurveTo(145, 495, 190, 565, 212, 768);
  context.closePath();
  context.fill();
  context.fillStyle = style === "manor" ? "#867d76" : "#947357";
  context.beginPath();
  context.ellipse(0, 294, 91, 126, 0, 0, Math.PI * 2);
  context.fill();
  const faceShade = context.createLinearGradient(-90, 280, 100, 370);
  faceShade.addColorStop(0, "rgba(22,17,18,.06)");
  faceShade.addColorStop(1, "rgba(15,13,16,.48)");
  context.fillStyle = faceShade;
  context.beginPath();
  context.ellipse(0, 294, 91, 126, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = style === "manor" ? "#121316" : "#171112";
  context.beginPath();
  context.moveTo(-98, 288);
  context.bezierCurveTo(-113, 144, -54, 91, 5, 95);
  context.bezierCurveTo(103, 99, 122, 176, 93, 262);
  context.lineTo(78, 201);
  context.bezierCurveTo(24, 219, -18, 188, -54, 224);
  context.lineTo(-72, 314);
  context.closePath();
  context.fill();
  context.fillStyle = "rgba(213,176,132,.72)";
  context.fillRect(-57, 292, 25, 4);
  context.fillRect(31, 292, 25, 4);
  context.fillStyle = "rgba(31,20,20,.8)";
  context.fillRect(-54, 294, 20, 2);
  context.fillRect(34, 294, 20, 2);
  context.strokeStyle = "rgba(36,20,20,.8)";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(-22, 370);
  context.quadraticCurveTo(0, 382, 23, 369);
  context.stroke();
  context.fillStyle = style === "manor" ? "#353c45" : "#604034";
  context.beginPath();
  context.moveTo(-58, 454);
  context.lineTo(0, 526);
  context.lineTo(58, 454);
  context.lineTo(98, 493);
  context.lineTo(152, 768);
  context.lineTo(-154, 768);
  context.lineTo(-98, 493);
  context.closePath();
  context.fill();
  context.fillStyle = "rgba(207,187,154,.74)";
  context.beginPath();
  context.moveTo(-54, 454);
  context.lineTo(0, 523);
  context.lineTo(55, 454);
  context.lineTo(23, 601);
  context.lineTo(-24, 601);
  context.closePath();
  context.fill();
  if (style === "manor") {
    context.strokeStyle = "rgba(157,50,53,.72)";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(143, 370);
    context.lineTo(111, 446);
    context.lineTo(146, 487);
    context.stroke();
    context.fillStyle = "rgba(154,46,49,.46)";
    context.beginPath();
    context.ellipse(20, 324, 8, 24, -0.3, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  let seed = style === "manor" ? 96317 : 31415;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 2800; index += 1) {
    context.fillStyle = random() > 0.5 ? "rgba(231,207,165,.035)" : "rgba(10,8,9,.055)";
    context.fillRect(random() * 512, random() * 768, 1 + random() * 3, 1 + random() * 4);
  }
  context.strokeStyle = "rgba(221,192,147,.18)";
  context.lineWidth = 2;
  for (let index = 0; index < 6; index += 1) {
    const x = 52 + random() * 410;
    const y = 52 + random() * 650;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (random() - 0.5) * 55, y + 34 + random() * 85);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 4;
  return texture;
}

function makeDrape(material, width, height, phase = 0, name = "shroud") {
  const rows = 22;
  const columns = 64;
  const positions = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const radius = width * (0.12 + t * 0.9);
    for (let column = 0; column <= columns; column += 1) {
      const angle = (column / columns) * Math.PI * 2;
      const fold = 1 + 0.13 * Math.sin(angle * 7 + phase) + 0.055 * Math.sin(angle * 13 - phase);
      const hem = row === rows ? 0.12 * Math.sin(angle * 5 + phase) : 0;
      positions.push(
        Math.cos(angle) * radius * fold,
        height * (1 - t) + hem,
        Math.sin(angle) * radius * fold,
      );
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function makeCape(material, width, height) {
  const rows = 18;
  const columns = 20;
  const positions = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const flare = THREE.MathUtils.lerp(width * 0.48, width, t);
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns * 2 - 1;
      const fold = Math.sin(column * 1.8) * 0.018;
      positions.push(
        u * flare,
        height * (1 - t),
        -0.16 - Math.sin(t * Math.PI) * 0.08 + fold,
      );
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const cape = new THREE.Mesh(geometry, material);
  cape.position.y = 0.16;
  cape.name = "weathered-crimson-cape";
  cape.castShadow = true;
  cape.receiveShadow = true;
  return cape;
}

function makeHuman(parts, options = {}) {
  const body = new THREE.Group();
  body.name = "concept-body-motion";
  parts.add(body);
  const cloth = makeMaterial(options.cloth ?? palette.cloth, { fabric: true });
  const dark = makeMaterial(options.dark ?? palette.dark, { fabric: true });
  const skin = makeMaterial(options.skin ?? 0x85756b, { roughness: 0.87, skin: true, clearcoat: 0.025, clearcoatRoughness: 0.52 });
  const metal = makeMaterial(options.metal ?? palette.iron, { metalness: 0.68, roughness: 0.34 });
  const trim = makeMaterial(options.trim ?? palette.red, { metalness: 0.42, roughness: 0.38, emissive: options.trim ?? palette.red, emissiveIntensity: 0.12 });
  const torsoProfile = options.housekeeper
    ? [[0.59, 0.15, 0.11], [0.71, 0.19, 0.13], [0.93, 0.27, 0.16], [1.08, 0.25, 0.15], [1.14, 0.16, 0.12]]
    : [[0.07, 0.22, 0.15], [0.23, 0.2, 0.135], [0.47, 0.17, 0.115], [0.68, 0.2, 0.14], [0.91, 0.27, 0.165], [1.08, 0.29, 0.16], [1.15, 0.16, 0.12]];
  lofted(body, cloth, torsoProfile, "tailored-costume-shell");
  if (!options.housekeeper) {
    tube(body, [[-0.085, 1.13, 0.125], [-0.13, 0.96, 0.17], [-0.08, 0.71, 0.15], [-0.13, 0.52, 0.13]], 0.012, trim, "left-tailored-seam");
    tube(body, [[0.085, 1.13, 0.125], [0.13, 0.96, 0.17], [0.08, 0.71, 0.15], [0.13, 0.52, 0.13]], 0.012, trim, "right-tailored-seam");
  }
  lathed(body, dark, [[0.17, 0.06], [0.18, 0.24], [0.15, 0.48]], [0, 0, 0], "trousers");
  ellipsoid(body, skin, [0, 1.38, 0], options.housekeeper ? [0.14, 0.2, 0.135] : [0.145, 0.2, 0.14], "face");
  ellipsoid(body, dark, [0, 1.515, -0.015], [0.158, 0.105, 0.15], "hair-silhouette");
  ellipsoid(body, dark, [-0.115, 1.405, 0.01], [0.045, 0.13, 0.105], "left-hair-lock");
  ellipsoid(body, dark, [0.115, 1.405, 0.01], [0.045, 0.13, 0.105], "right-hair-lock");
  ellipsoid(body, skin, [-0.052, 1.402, 0.132], [0.019, 0.012, 0.012], "left-eye");
  ellipsoid(body, skin, [0.052, 1.402, 0.132], [0.019, 0.012, 0.012], "right-eye");
  ellipsoid(body, dark, [-0.052, 1.402, 0.143], [0.008, 0.009, 0.006], "left-pupil");
  ellipsoid(body, dark, [0.052, 1.402, 0.143], [0.008, 0.009, 0.006], "right-pupil");
  tube(body, [[-0.09, 1.438, 0.135], [-0.05, 1.45, 0.145], [-0.015, 1.438, 0.14]], 0.006, dark, "left-brow");
  tube(body, [[0.015, 1.438, 0.14], [0.05, 1.45, 0.145], [0.09, 1.438, 0.135]], 0.006, dark, "right-brow");
  ellipsoid(body, skin, [0, 1.37, 0.148], [0.02, 0.038, 0.025], "nose-bridge");
  tube(body, [[-0.04, 1.315, 0.141], [0, 1.307, 0.15], [0.04, 1.315, 0.141]], 0.006, makeMaterial(0x392827), "mouth-line");
  ellipsoid(body, makeMaterial(0x806763), [-0.082, 1.34, 0.112], [0.022, 0.014, 0.008], "left-cheek");
  ellipsoid(body, makeMaterial(0x806763), [0.082, 1.34, 0.112], [0.022, 0.014, 0.008], "right-cheek");
  ellipsoid(body, skin, [-0.15, 1.38, 0], [0.023, 0.05, 0.027], "left-ear");
  ellipsoid(body, skin, [0.15, 1.38, 0], [0.023, 0.05, 0.027], "right-ear");
  const armL = organicLimb(body, cloth, [[-0.2, 1.03, 0], [-0.29, 0.89, 0.015], [-0.34, 0.73, 0.045], [-0.39, 0.61, 0.06]], [0.095, 0.083, 0.065, 0.055], "left-tailored-sleeve");
  const armR = organicLimb(body, cloth, [[0.2, 1.03, 0], [0.29, 0.89, 0.015], [0.34, 0.73, 0.045], [0.39, 0.61, 0.06]], [0.095, 0.083, 0.065, 0.055], "right-tailored-sleeve");
  ellipsoid(body, skin, [-0.4, 0.56, 0.07], [0.065, 0.08, 0.055], "left-hand");
  ellipsoid(body, skin, [0.4, 0.56, 0.07], [0.065, 0.08, 0.055], "right-hand");
  for (const side of [-1, 1]) {
    for (let finger = 0; finger < 4; finger += 1) {
      const x = side * (0.365 + finger * 0.018);
      tube(body, [[x, 0.54, 0.105], [x + side * 0.012, 0.48, 0.115], [x + side * 0.015, 0.455, 0.105]], 0.009, skin, `finger-${side}-${finger}`);
    }
  }
  organicLimb(body, dark, [[-0.11, 0.39, 0], [-0.13, 0.25, 0.015], [-0.14, 0.08, 0.03]], [0.09, 0.075, 0.07], "left-trouser-leg");
  organicLimb(body, dark, [[0.11, 0.39, 0], [0.13, 0.25, 0.015], [0.14, 0.08, 0.03]], [0.09, 0.075, 0.07], "right-trouser-leg");
  const leather = makeMaterial(0x231b19, { roughness: 0.58, metalness: 0.04, clearcoat: 0.18 });
  const sole = makeMaterial(0x100e0e, { roughness: 0.86 });
  for (const side of [-1, 1]) {
    ellipsoid(body, leather, [side * 0.14, 0.105, 0.015], [0.075, 0.12, 0.078], `boot-ankle-${side}`);
    ellipsoid(body, leather, [side * 0.14, 0.052, 0.09], [0.078, 0.047, 0.14], `boot-toe-${side}`);
    addMesh(body, new THREE.BoxGeometry(0.15, 0.025, 0.24), sole, [side * 0.14, 0.024, 0.065], [1, 1, 1], `boot-sole-${side}`);
    for (let lace = 0; lace < 3; lace += 1) {
      tube(body, [[side * 0.14 - 0.026, 0.15 - lace * 0.025, 0.09], [side * 0.14 + 0.026, 0.15 - lace * 0.025, 0.09]], 0.004, makeMaterial(0x9b8064), `boot-lace-${side}-${lace}`);
    }
  }

  if (options.doctor) {
    const coatMaterial = makeMaterial(0xbab5a8, { fabric: true, roughness: 0.84 });
    lofted(body, coatMaterial, [
      [0.11, 0.23, 0.16, 0.07], [0.3, 0.21, 0.145, 0.07], [0.54, 0.19, 0.13, 0.07],
      [0.79, 0.23, 0.16, 0.07], [1.01, 0.31, 0.18, 0.07], [1.12, 0.26, 0.15, 0.07],
    ], "doctor's-lab-coat");
    const lapel = makeMaterial(0xd0c8b7, { fabric: true, roughness: 0.78 });
    fabricPanel(body, lapel, [[-0.16, 1.12], [-0.045, 1.05], [-0.115, 0.83], [-0.21, 1.01]], 0.255, "left-coat-lapel");
    fabricPanel(body, lapel, [[0.16, 1.12], [0.045, 1.05], [0.115, 0.83], [0.21, 1.01]], 0.255, "right-coat-lapel");
    for (let index = 0; index < 4; index += 1) {
      ellipsoid(body, makeMaterial(0x4a4240, { metalness: 0.28, roughness: 0.4 }), [0, 0.92 - index * 0.15, 0.261], [0.014, 0.018, 0.008], `coat-button-${index}`);
    }
    addMesh(body, new THREE.BoxGeometry(0.12, 0.11, 0.025), makeMaterial(0xddd4c2), [-0.16, 0.83, 0.27], [1, 1, 1], "doctor-name-badge");
    addMesh(body, new THREE.BoxGeometry(0.09, 0.12, 0.025), makeMaterial(0x25282b), [0.15, 0.77, 0.27], [1, 1, 1], "coat-pocket");
    const instrumentMaterials = [
      makeMaterial(0x9b624e), makeMaterial(0x424b51), makeMaterial(0xaaa18e),
    ];
    for (let index = 0; index < instrumentMaterials.length; index += 1) {
      const x = 0.13 + index * 0.025;
      limb(body, instrumentMaterials[index], [x, 0.81, 0.292], [x, 0.94 + (index % 2) * 0.04, 0.292], 0.006, 0.006, `pocket-instrument-${index}`);
    }
    const stethoscope = makeMaterial(0x181a1d, { metalness: 0.18, roughness: 0.38 });
    tube(body, [[-0.075, 1.22, 0.12], [-0.11, 1.07, 0.275], [-0.045, 0.95, 0.282], [0.045, 1.0, 0.282], [0.075, 1.2, 0.12]], 0.012, stethoscope, "stethoscope-tube");
    tube(body, [[-0.075, 1.22, 0.12], [-0.105, 1.28, 0.13]], 0.009, metal, "stethoscope-left-earpiece");
    tube(body, [[0.075, 1.2, 0.12], [0.105, 1.27, 0.13]], 0.009, metal, "stethoscope-right-earpiece");
    ellipsoid(body, metal, [0.045, 0.99, 0.295], [0.045, 0.045, 0.018], "stethoscope-diaphragm");
    ellipsoid(body, makeMaterial(0xb2a16f, { metalness: 0.7, roughness: 0.3 }), [0.045, 0.99, 0.315], [0.025, 0.025, 0.006], "diaphragm-center");
    const glasses = makeMaterial(0x37373a, { metalness: 0.72, roughness: 0.28 });
    const leftLens = addMesh(body, new THREE.TorusGeometry(0.036, 0.004, 8, 24), glasses, [-0.053, 1.405, 0.157], [1, 0.7, 1], "spectacle-left-rim");
    const rightLens = addMesh(body, new THREE.TorusGeometry(0.036, 0.004, 8, 24), glasses, [0.053, 1.405, 0.157], [1, 0.7, 1], "spectacle-right-rim");
    leftLens.rotation.z = -0.07;
    rightLens.rotation.z = 0.07;
    tube(body, [[-0.006, 1.405, 0.16], [0.006, 1.405, 0.16]], 0.005, glasses, "spectacle-bridge");
    tube(body, [[-0.1, 1.41, 0.15], [-0.15, 1.4, 0.04]], 0.004, glasses, "spectacle-left-temple");
    tube(body, [[0.1, 1.41, 0.15], [0.15, 1.4, 0.04]], 0.004, glasses, "spectacle-right-temple");
    const caseLeather = makeMaterial(0x33231b, { metalness: 0.04, roughness: 0.7, fabric: true });
    addMesh(body, new THREE.BoxGeometry(0.34, 0.25, 0.2), caseLeather, [-0.34, 0.42, 0.035], [1, 1, 1], "medical-instrument-case");
    addMesh(body, new THREE.BoxGeometry(0.16, 0.045, 0.025), makeMaterial(0x9d8a68, { metalness: 0.58 }), [-0.34, 0.42, 0.145], [1, 1, 1], "case-brass-nameplate");
    tube(body, [[-0.18, 1.07, 0.06], [-0.26, 0.84, 0.08], [-0.34, 0.56, 0.08], [-0.34, 0.53, 0.08]], 0.018, caseLeather, "medical-case-strap");
    ellipsoid(body, dark, [0, 1.56, 0], [0.18, 0.07, 0.16], "receding-hair");
  }
  if (options.housekeeper) {
    const dress = makeMaterial(0x33272a, { fabric: true, roughness: 0.91 });
    lathed(body, dress, [[0.35, 0.07], [0.36, 0.12], [0.31, 0.27], [0.26, 0.48], [0.21, 0.69], [0.17, 0.91], [0.17, 1.02]], [0, 0, 0], "full-length-house-dress");
    const apron = makeMaterial(0xb8ad9a, { fabric: true, roughness: 0.95, side: THREE.DoubleSide });
    curvedFabricPanel(body, apron, 0.16, 0.25, 0.91, 0.12, 0.2, 0.36, "linen-apron");
    tube(body, [[-0.14, 1.0, 0.18], [-0.15, 0.82, 0.2], [-0.13, 0.62, 0.23]], 0.018, apron, "apron-left-strap");
    tube(body, [[0.14, 1.0, 0.18], [0.15, 0.82, 0.2], [0.13, 0.62, 0.23]], 0.018, apron, "apron-right-strap");
    tube(body, [[-0.19, 0.79, 0.22], [0, 0.77, 0.245], [0.19, 0.79, 0.22]], 0.025, makeMaterial(0x6e3a40, { fabric: true }), "apron-waist-sash");
    addMesh(body, new THREE.BoxGeometry(0.16, 0.12, 0.025), makeMaterial(0x9f9688, { fabric: true }), [0, 0.5, 0.265], [1, 1, 1], "apron-pocket");
    for (let index = 0; index < 5; index += 1) {
      ellipsoid(body, makeMaterial(0x887568, { metalness: 0.08 }), [0, 0.9 - index * 0.12, 0.194], [0.012, 0.014, 0.006], `dress-button-${index}`);
    }
    tube(body, [[-0.2, 0.12, 0.22], [0, 0.1, 0.25], [0.2, 0.12, 0.22]], 0.012, apron, "apron-hem");
    const hair = makeMaterial(0x221b1d, { fabric: true, roughness: 0.9 });
    ellipsoid(body, hair, [0, 1.49, -0.08], [0.13, 0.12, 0.13], "anna-low-bun");
    tube(body, [[0.1, 1.46, -0.04], [0.16, 1.32, -0.02], [0.13, 1.16, 0]], 0.025, hair, "anna-braid");
    ellipsoid(body, makeMaterial(0xbdb19d, { fabric: true }), [0, 1.565, -0.005], [0.16, 0.045, 0.15], "housekeeper-headscarf");
    tube(body, [[-0.15, 1.55, 0.015], [0, 1.58, 0.02], [0.15, 1.55, 0.015]], 0.012, makeMaterial(0x7d3943), "headscarf-ribbon");
    ellipsoid(body, makeMaterial(0xb79a67, { metalness: 0.68, roughness: 0.3 }), [0.07, 1.11, 0.17], [0.035, 0.043, 0.012], "brooch");
  }
  if (options.intruder) {
    const hood = lathed(body, dark, [[0.04, 1.2], [0.17, 1.33], [0.2, 1.55], [0.13, 1.67]], [0, 0, 0], "featureless-hood");
    hood.rotation.x = -0.12;
    ellipsoid(body, makeMaterial(0x08090a, { emissive: palette.red, emissiveIntensity: 0.7 }), [0, 1.39, 0.126], [0.11, 0.025, 0.018], "mask-slit");
  }
  if (options.armor) {
    const chainmail = makeMaterial(0x858688, { chainmail: true, metalness: 0.7, roughness: 0.5 });
    lathed(body, chainmail, [[0.15, 0.42], [0.18, 0.7], [0.22, 1.04], [0.16, 1.2]], [0, 0, 0], "ringmail-hauberk");
    for (const side of [-1, 1]) {
      ellipsoid(body, metal, [side * 0.27, 1.04, -0.005], [0.2, 0.17, 0.2], `layered-pauldron-underplate-${side}`);
      ellipsoid(body, makeMaterial(0x5d6060, { metalness: 0.76, roughness: 0.32, clearcoat: 0.34 }), [side * 0.28, 1.095, 0.025], [0.195, 0.12, 0.19], `layered-pauldron-crown-${side}`);
      for (let rivet = 0; rivet < 3; rivet += 1) {
        ellipsoid(body, makeMaterial(0xc29d5b, { metalness: 0.8, roughness: 0.24 }), [side * (0.18 + rivet * 0.08), 1.11, 0.19], [0.014, 0.014, 0.01], `pauldron-rivet-${side}-${rivet}`);
      }
    }
    const gorget = addMesh(body, new THREE.TorusGeometry(0.17, 0.027, 10, 32), metal, [0, 1.19, 0], [1, 1, 1], "articulated-gorget");
    gorget.rotation.x = Math.PI / 2;
    lathed(body, metal, [[0.17, 0.45], [0.2, 0.66], [0.25, 0.94], [0.22, 1.1]], [0, 0, 0.025], "iron-cuirass");
    fabricPanel(body, makeMaterial(0x5b202a, { fabric: true, roughness: 0.92 }), [[-0.16, 0.83], [0.16, 0.83], [0.2, 0.18], [-0.2, 0.18]], 0.27, "worn-heraldic-surcoat");
    const emblem = makeMaterial(0xc9bea5, { metalness: 0.2, roughness: 0.65 });
    addMesh(body, new THREE.BoxGeometry(0.07, 0.38, 0.018), emblem, [0, 0.56, 0.3], [1, 1, 1], "surcoat-heraldic-bar");
    addMesh(body, new THREE.BoxGeometry(0.24, 0.07, 0.02), emblem, [0, 0.56, 0.305], [1, 1, 1], "surcoat-heraldic-crossbar");
    for (let row = 0; row < 3; row += 1) {
      const y = 0.42 - row * 0.105;
      ellipsoid(body, metal, [0, y, 0.01], [0.25 - row * 0.02, 0.085, 0.12], `articulated-fauld-${row}`);
    }
    lathed(body, makeMaterial(0x484b4d, { metalness: 0.82, roughness: 0.27, clearcoat: 0.65 }), [[0.08, 1.43], [0.13, 1.52], [0.16, 1.72]], [0, 0, 0], "closed-helm");
    ellipsoid(body, makeMaterial(0x060607), [0, 1.53, 0.14], [0.105, 0.043, 0.017], "deep-visor-opening");
    ellipsoid(body, makeMaterial(0x9e252f, { emissive: 0x9b1727, emissiveIntensity: 0.55 }), [0, 1.53, 0.16], [0.078, 0.007, 0.008], "visor-glint");
    limb(body, metal, [0, 1.43, 0.15], [0, 1.57, 0.17], 0.018, 0.014, "helm-nasal-guard");
    for (let index = 0; index < 5; index += 1) {
      const x = -0.08 + index * 0.04;
      limb(body, metal, [x, 1.47, 0.166], [x, 1.49, 0.166], 0.003, 0.003, `helm-vent-${index}`);
    }
    const belt = makeMaterial(0x2d211b, { fabric: true, roughness: 0.84 });
    lathed(body, belt, [[0.19, 0.49], [0.2, 0.57], [0.2, 0.62]], [0, 0, 0], "leather-war-belt");
    addMesh(body, new THREE.BoxGeometry(0.105, 0.085, 0.035), makeMaterial(0xc09b58, { metalness: 0.78, roughness: 0.29 }), [0, 0.55, 0.21], [1, 1, 1], "belt-buckle");
    const capeMaterial = makeMaterial(0x471720, { fabric: true, side: THREE.DoubleSide, roughness: 0.96 });
    body.add(makeCape(capeMaterial, 0.54, 1.38));
    for (const side of [-1, 1]) {
      ellipsoid(body, metal, [side * 0.14, 0.26, 0.08], [0.13, 0.08, 0.12], `knee-couter-${side}`);
      for (let index = 0; index < 3; index += 1) {
        tube(body, [[side * 0.14, 0.25 + index * 0.025, 0.18], [side * 0.14, 0.255 + index * 0.025, 0.2]], 0.006, emblem, `knee-engraving-${side}-${index}`);
      }
    }
    const sword = new THREE.Group();
    sword.position.set(0.42, 0.57, 0.16);
    sword.rotation.z = 0.12;
    body.add(sword);
    fabricPanel(sword, makeMaterial(0x969da0, { metalness: 0.84, roughness: 0.23, clearcoat: 0.7 }), [[-0.045, 0.02], [0.045, 0.02], [0.03, 0.63], [0, 0.84], [-0.03, 0.63]], 0, "etched-longblade");
    limb(sword, makeMaterial(0xb69256, { metalness: 0.82 }), [-0.15, 0.015, 0], [0.15, 0.015, 0], 0.021, 0.021, "sword-crossguard");
    limb(sword, dark, [0, 0.015, 0], [0, -0.17, 0], 0.027, 0.03, "wrapped-sword-grip");
    ellipsoid(sword, makeMaterial(0xb69256, { metalness: 0.82 }), [0, -0.19, 0], [0.045, 0.035, 0.035], "sword-pommel");
  }
  if (options.ridge) {
    const bark = makeMaterial(0x211d19, { roughness: 0.96 });
    ellipsoid(body, bark, [0, 1.4, 0.03], [0.19, 0.23, 0.17], "split-bark-faceplate");
    ellipsoid(body, bark, [0, 1.27, 0.1], [0.145, 0.1, 0.12], "rooted-jaw");
    ellipsoid(body, makeMaterial(0x09090a), [-0.067, 1.45, 0.177], [0.044, 0.027, 0.012], "left-eye-socket");
    ellipsoid(body, makeMaterial(0x09090a), [0.067, 1.45, 0.177], [0.044, 0.027, 0.012], "right-eye-socket");
    const ember = makeMaterial(0xda5643, { emissive: 0xb32521, emissiveIntensity: 1.4, roughness: 0.28 });
    ellipsoid(body, ember, [-0.067, 1.45, 0.19], [0.022, 0.014, 0.009], "left-ember-eye");
    ellipsoid(body, ember, [0.067, 1.45, 0.19], [0.022, 0.014, 0.009], "right-ember-eye");
    for (const side of [-1, 1]) {
      tube(body, [
        [side * 0.1, 1.55, -0.015],
        [side * 0.2, 1.7, -0.04],
        [side * 0.25, 1.91, -0.02],
        [side * 0.41, 2.03, -0.025],
      ], 0.038, bark, `antler-main-${side}`);
      tube(body, [[side * 0.24, 1.85, -0.025], [side * 0.38, 1.91, -0.015], [side * 0.44, 2.0, -0.01]], 0.022, bark, `antler-fork-${side}`);
    }
    ellipsoid(body, bark, [0, 0.99, -0.015], [0.34, 0.2, 0.25], "root-grown-shoulders");
    for (const side of [-1, 1]) {
      tube(body, [[side * 0.22, 1.1, -0.06], [side * 0.3, 0.92, -0.11], [side * 0.27, 0.75, -0.14]], 0.035, bark, `shoulder-root-${side}`);
    }
    armL.material = dark;
    armR.material = dark;
  }
  body.userData.motionStyle = options.ghost ? "ghost" : "human";
  return body;
}

function buildKnight(model) {
  const body = makeHuman(model, { armor: true, cloth: 0x252327, trim: 0x9c2638 });
  for (let index = 0; index < 4; index += 1) {
    const y = 0.65 + index * 0.11;
    tube(body, [[-0.16, y, 0.18], [0, y - 0.035, 0.2], [0.16, y, 0.18]], 0.008, makeMaterial(0xc49b58, { metalness: 0.7 }), `cuirass-engraving-${index}`);
  }
  return body;
}

function buildGhost(model, kind, seed) {
  const hue = kind === "curator" ? 0x83aab2 : kind === "manor" ? 0x8c778f : kind === "forest" ? 0x9c4844 : 0x66858b;
  const veil = makeMaterial(kind === "curator" ? 0x0b1417 : 0x101215, {
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
    emissive: hue,
    emissiveIntensity: 0.07,
    depthWrite: false,
  });
  const body = new THREE.Group();
  body.name = `${kind}-spectral-drift`;
  model.add(body);
  body.add(makeDrape(veil, kind === "curator" ? 0.62 : 0.49, kind === "manor" ? 1.8 : 1.65, seed, "tattered-veil"));
  lathed(body, makeMaterial(0x101115, { side: THREE.DoubleSide, roughness: 1 }), [[0.08, 1.36], [0.2, 1.49], [0.24, 1.65], [0.12, 1.82]], [0, 0, -0.035], "deep-hood");
  const face = makeMaterial(0x030405, { emissive: hue, emissiveIntensity: 0.035, roughness: 0.98 });
  ellipsoid(body, face, [0, 1.45, 0.075], [0.16, 0.25, 0.13], "hollow-face");
  const eye = makeMaterial(0xb72d38, { emissive: 0xd21f31, emissiveIntensity: 1.8, roughness: 0.24 });
  const leftEye = ellipsoid(body, eye, [-0.062, 1.46, 0.196], [0.034, 0.012, 0.012], "left-wisp-eye");
  const rightEye = ellipsoid(body, eye, [0.062, 1.46, 0.196], [0.034, 0.012, 0.012], "right-wisp-eye");
  leftEye.rotation.z = -0.18;
  rightEye.rotation.z = 0.18;
  ellipsoid(body, makeMaterial(0x010203), [0, 1.3, 0.199], [0.024, 0.09, 0.012], "mouth-void");
  for (let index = 0; index < 3; index += 1) {
    tube(body, [[-0.09 + index * 0.06, 1.22, 0.194], [-0.075 + index * 0.065, 1.17, 0.2]], 0.006, makeMaterial(0xaaa18e), `needle-tooth-${index}`);
  }
  const tendril = makeMaterial(0x243b3d, { transparent: true, opacity: 0.58, emissive: hue, emissiveIntensity: 0.1, side: THREE.DoubleSide });
  for (let index = 0; index < 5; index += 1) {
    const side = index % 2 ? 1 : -1;
    const shift = index * 0.04;
    tube(body, [
      [side * 0.12, 1.15 - shift, 0],
      [side * (0.35 + shift), 0.98 - shift, 0.02],
      [side * (0.26 + shift), 0.68 - shift, -0.05],
      [side * (0.48 + shift), 0.36 - shift, 0],
    ], 0.016 + (index % 2) * 0.006, tendril, `vapor-thread-${index}`);
  }
  const claw = makeMaterial(0x141719, { roughness: 0.8 });
  for (const side of [-1, 1]) {
    for (let finger = 0; finger < 4; finger += 1) {
      const spread = (finger - 1.5) * 0.035;
      tube(body, [
        [side * 0.4, 0.56, 0.015],
        [side * (0.46 + Math.abs(spread)), 0.44, 0.035 + spread],
        [side * (0.43 + Math.abs(spread)), 0.3 - finger * 0.018, 0.045 + spread],
      ], 0.01, claw, `spectral-finger-${side}-${finger}`);
    }
  }
  const shroudStain = makeMaterial(0x07090b, { transparent: true, opacity: 0.62, side: THREE.DoubleSide });
  fabricPanel(body, shroudStain, [[-0.17, 0.86], [-0.11, 0.76], [-0.15, 0.54], [-0.2, 0.6]], 0.37, "shroud-tear-left");
  fabricPanel(body, shroudStain, [[0.16, 0.82], [0.12, 0.7], [0.17, 0.58], [0.21, 0.66]], 0.37, "shroud-tear-right");
  if (kind === "curator") {
    tube(body, [[-0.18, 1.5, 0.01], [0, 1.74, 0], [0.18, 1.5, 0.01]], 0.022, makeMaterial(0x34383b), "curator-crown");
    for (let index = 0; index < 3; index += 1) {
      limb(body, makeMaterial(0x656966), [-0.09 + index * 0.09, 1.66, 0], [-0.14 + index * 0.13, 1.82 + (index % 2) * 0.07, 0], 0.014, 0.005, `crown-spike-${index}`);
    }
    const chain = makeMaterial(0x45494b, { metalness: 0.68, roughness: 0.45 });
    for (let link = 0; link < 9; link += 1) {
      const y = 1.18 - link * 0.055;
      const x = Math.sin(link * 0.65) * 0.11;
      addMesh(body, new THREE.TorusGeometry(0.018, 0.004, 5, 10), chain, [x, y, 0.2], [1, 1, 1], `curator-chain-link-${link}`);
    }
  }
  body.userData.motionStyle = "ghost";
  body.userData.phase = seed;
  return body;
}

function buildDinosaur(model) {
  const boneMat = makeMaterial(palette.bone, { roughness: 0.92 });
  const worn = makeMaterial(0x87785f, { roughness: 0.95 });
  const eye = makeMaterial(0x9f433e, { emissive: 0x84202a, emissiveIntensity: 0.45 });
  const skeleton = new THREE.Group();
  skeleton.name = "museum-skeleton-concept";
  model.add(skeleton);
  const spine = [];
  for (let index = 0; index < 11; index += 1) {
    const t = index / 10;
    const x = -0.9 + t * 1.85;
    const y = 1.32 + Math.sin(t * Math.PI) * 0.1 - t * 0.5;
    spine.push([x, y, 0]);
    ellipsoid(skeleton, index % 3 ? boneMat : worn, [x, y, 0], [0.085 - t * 0.025, 0.075, 0.075], `vertebra-${index}`);
  }
  for (let index = 0; index < 8; index += 1) {
    const x = -0.3 + index * 0.09;
    const y = 1.34 + Math.sin(index / 7 * Math.PI) * 0.1;
    const z = index % 2 ? 0.08 : -0.08;
    tube(skeleton, [[x, y, 0], [x - 0.08, y - 0.25, z], [x, y - 0.52, z * 1.5], [x + 0.1, y - 0.56, z]], 0.025, boneMat, `rib-${index}`);
    tube(skeleton, [[x, y, 0], [x + 0.08, y - 0.25, -z], [x, y - 0.52, -z * 1.5], [x - 0.1, y - 0.56, -z]], 0.025, boneMat, `rib-pair-${index}`);
  }
  for (let index = 0; index < 7; index += 1) {
    const x = 0.82 + index * 0.19;
    const y = 0.88 - index * 0.06;
    ellipsoid(skeleton, boneMat, [x, y, 0], [0.07 - index * 0.006, 0.065 - index * 0.005, 0.06], `tail-joint-${index}`);
    if (index < 6) tube(skeleton, [[x, y, 0], [x + 0.2, y - 0.07, 0]], 0.035 - index * 0.003, boneMat, `tail-bone-${index}`);
  }
  const skull = new THREE.Group();
  skull.position.set(-0.88, 1.37, 0);
  skull.rotation.z = 0.18;
  skeleton.add(skull);
  ellipsoid(skull, boneMat, [0, 0.06, 0], [0.27, 0.2, 0.21], "cranium");
  ellipsoid(skull, worn, [-0.19, -0.05, 0], [0.29, 0.105, 0.13], "long-jaw");
  ellipsoid(skull, makeMaterial(0x111113), [-0.045, 0.12, 0.175], [0.073, 0.052, 0.018], "eye-socket");
  ellipsoid(skull, eye, [-0.055, 0.125, 0.193], [0.018, 0.014, 0.009], "fossil-echo");
  for (let index = 0; index < 7; index += 1) {
    const x = -0.36 + index * 0.065;
    limb(skull, boneMat, [x, -0.035, 0.115], [x - 0.015, -0.105, 0.12], 0.017, 0.003, `tooth-${index}`);
  }
  for (let side = -1; side <= 1; side += 2) {
    const z = side * 0.3;
    limb(skeleton, boneMat, [-0.1, 0.96, z], [-0.35, 0.62, z * 1.2], 0.045, 0.035, `forelimb-${side}`);
    limb(skeleton, boneMat, [-0.35, 0.62, z * 1.2], [-0.36, 0.48, z * 1.2], 0.027, 0.024, `forearm-${side}`);
    for (let claw = 0; claw < 3; claw += 1) {
      const x = -0.36 + (claw - 1) * 0.04;
      tube(skeleton, [[x, 0.48, z * 1.2], [x - 0.03, 0.41, z * 1.2 + side * 0.02]], 0.01, worn, `finger-claw-${side}-${claw}`);
    }
    limb(skeleton, boneMat, [0.36, 0.91, z * 0.75], [0.34, 0.47, z * 0.82], 0.11, 0.08, `haunch-${side}`);
    limb(skeleton, boneMat, [0.34, 0.47, z * 0.82], [0.3, 0.08, z], 0.07, 0.05, `shin-${side}`);
    ellipsoid(skeleton, boneMat, [0.22, 0.05, z], [0.18, 0.06, 0.1], `foot-${side}`);
  }
  tube(skeleton, spine, 0.015, worn, "spine-scar-line");
  skeleton.userData.motionStyle = "dinosaur";
  return skeleton;
}

function buildArtifact(model) {
  const gold = makeMaterial(palette.gold, { metalness: 0.78, roughness: 0.28 });
  const stone = makeMaterial(0x282225, { roughness: 0.82 });
  const red = makeMaterial(palette.red, { emissive: 0x791b2d, emissiveIntensity: 0.7 });
  const relic = new THREE.Group();
  relic.name = "sealed-witness-relic";
  model.add(relic);
  lathed(relic, stone, [[0.24, 0.12], [0.3, 0.22], [0.26, 1.15], [0.2, 1.31]], [0, 0, 0], "relic-body");
  ellipsoid(relic, gold, [0, 1.23, 0], [0.28, 0.16, 0.24], "sun-disc");
  ellipsoid(relic, red, [0, 1.12, 0.225], [0.06, 0.11, 0.025], "sealed-eye");
  for (let index = 0; index < 9; index += 1) {
    const y = 0.28 + index * 0.09;
    tube(relic, [[-0.25, y, 0.03], [0, y + 0.035, 0.27], [0.25, y, 0.03]], 0.008, gold, `etched-band-${index}`);
  }
  for (let side = -1; side <= 1; side += 2) {
    limb(relic, gold, [side * 0.28, 0.75, 0], [side * 0.51, 0.64, 0.02], 0.035, 0.018, `relic-handle-${side}`);
  }
  relic.userData.motionStyle = "relic";
  return relic;
}

function buildPortrait(model, style) {
  const frame = new THREE.Group();
  frame.name = "living-portrait-concept";
  model.add(frame);
  const wood = makeMaterial(style === "manor" ? 0x302018 : 0x39251d, { metalness: 0.2 });
  const gold = makeMaterial(palette.gold, { metalness: 0.72, roughness: 0.31 });
  const canvas = makeMaterial(0xffffff, { roughness: 1 });
  canvas.map = makePortraitTexture(style);
  canvas.map.needsUpdate = true;
  addMesh(frame, new THREE.BoxGeometry(1.05, 1.55, 0.11), wood, [0, 1.12, 0], [1, 1, 1], "carved-frame");
  addMesh(frame, new THREE.PlaneGeometry(0.81, 1.28), canvas, [0, 1.12, 0.083], [1, 1, 1], "flat-painted-canvas");
  for (const [x, y, width, height] of [[0, 1.94, 1.13, 0.055], [0, 0.3, 1.13, 0.055], [-0.53, 1.12, 0.055, 1.7], [0.53, 1.12, 0.055, 1.7]]) {
    addMesh(frame, new THREE.BoxGeometry(width, height, 0.04), gold, [x, y, 0.13], [1, 1, 1], "gilded-frame-inlay");
  }
  for (const side of [-1, 1]) {
    ellipsoid(frame, gold, [side * 0.485, 1.12, 0.16], [0.026, 0.055, 0.018], `frame-corner-rosette-${side}`);
  }
  addMesh(frame, new THREE.BoxGeometry(0.48, 0.07, 0.035), wood, [0, 0.16, 0.1], [1, 1, 1], "portrait-title-plaque");
  const plaqueText = makeMaterial(0xb9a57c, { metalness: 0.55, roughness: 0.46 });
  addMesh(frame, new THREE.BoxGeometry(0.23, 0.008, 0.006), plaqueText, [0, 0.16, 0.122], [1, 1, 1], "portrait-inscription");
  frame.userData.motionStyle = "portrait";
  return frame;
}

function buildCharacter(record, model) {
  const key = record.conceptKey;
  if (key === "knight") return buildKnight(model);
  if (key === "dinosaur") return buildDinosaur(model);
  if (key === "artifact") return buildArtifact(model);
  if (key === "museum-portrait") return buildPortrait(model, "museum");
  if (key === "manor-portrait") return buildPortrait(model, "manor");
  if (key === "ridge-stalker") {
    const body = makeHuman(model, { ridge: true, cloth: 0x201e18, skin: 0x443d32, trim: 0x85352e });
    const branches = makeMaterial(0x332a1f, { roughness: 1 });
    for (let index = 0; index < 9; index += 1) {
      const side = index % 2 ? 1 : -1;
      tube(body, [[side * 0.14, 0.96 - index * 0.045, -0.02], [side * 0.34, 1.17 - index * 0.05, -0.03], [side * 0.3, 1.42 - index * 0.04, 0]], 0.028, branches, `deadwood-spine-${index}`);
    }
    return body;
  }
  if (key === "gallery-wraith") return buildGhost(model, "gallery", 1.7);
  if (key === "mourning-curator") return buildGhost(model, "curator", 3.2);
  if (key === "requested-ghost-level-1") return buildGhost(model, "forest", 4.7);
  if (key === "requested-ghost-level-3") return buildGhost(model, "manor", 6.1);
  if (key === "vale") return makeHuman(model, { doctor: true, cloth: 0x352d2d, skin: 0x806f65, trim: 0x79404a });
  if (key === "anna") return makeHuman(model, { housekeeper: true, cloth: 0x292527, skin: 0x796861, trim: 0x7b3945 });
  if (key === "manor-intruder") return makeHuman(model, { intruder: true, cloth: 0x111216, skin: 0x393336, trim: 0x8e2536 });
  return null;
}

export class CharacterConceptActor {
  constructor({ scene, parent = scene, record, targetHeight }) {
    this.scene = scene;
    this.parent = parent;
    this.root = new THREE.Group();
    this.root.name = `${record.id}-concept-root`;
    this.model = new THREE.Group();
    this.model.name = `${record.id}-concept-sculpt`;
    this.root.add(this.model);
    this.body = buildCharacter(record, this.model);
    if (!this.body) throw new Error(`No original concept sculpt is defined for "${record.id}".`);
    this.clips = [];
    this.isConcept = true;
    this.motionEnabled = true;
    this.phase = record.level * 0.73;
    this.targetHeight = targetHeight;
    this.model.updateMatrixWorld(true);
    const initialBounds = new THREE.Box3().setFromObject(this.model);
    this.nativeHeight = initialBounds.getSize(new THREE.Vector3()).y;
    this.nativeBottomOffset = initialBounds.min.y;
    this.baseModelY = this.model.position.y;
    if (!Number.isFinite(this.nativeHeight) || this.nativeHeight <= 0.001) {
      throw new Error(`The "${record.name}" concept has no measurable geometry.`);
    }
    this.parent.add(this.root);
    this.setTargetHeight(targetHeight);
  }

  setTargetHeight(height) {
    this.targetHeight = THREE.MathUtils.clamp(height, 0.5, 4);
    const scale = this.targetHeight / this.nativeHeight;
    this.model.scale.setScalar(scale);
    this.model.position.y = this.baseModelY - this.nativeBottomOffset * scale;
    this.model.updateMatrixWorld(true);
    this.actualBounds = new THREE.Box3().setFromObject(this.model);
    this.actualHeight = this.actualBounds.max.y - this.actualBounds.min.y;
    this.actualWidth = this.actualBounds.max.x - this.actualBounds.min.x;
    this.actualDepth = this.actualBounds.max.z - this.actualBounds.min.z;
    return this.actualHeight;
  }

  update(delta) {
    if (!this.motionEnabled) return;
    this.phase += delta;
    const style = this.body.userData.motionStyle;
    if (style === "portrait") return;
    const breath = Math.sin(this.phase * 1.4) * 0.007;
    this.body.position.y = style === "ghost" || style === "relic"
      ? 0.055 + Math.sin(this.phase * 0.72) * 0.025
      : Math.max(0, breath);
    this.body.rotation.y = Math.sin(this.phase * 0.36) * 0.045;
    if (style === "ghost") this.body.rotation.z = Math.sin(this.phase * 0.58) * 0.025;
    if (style === "dinosaur") this.body.rotation.y = Math.sin(this.phase * 0.28) * 0.018;
  }

  setWorldTransform(position, yaw = this.root.rotation.y) {
    this.root.position.set(position.x, position.y, position.z);
    this.root.rotation.y = yaw;
  }

  setMotionEnabled(enabled) {
    this.motionEnabled = Boolean(enabled);
  }

  dispose() {
    this.root.parent?.remove(this.root);
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    this.root.traverse((object) => {
      if (object.geometry && !geometries.has(object.geometry)) {
        geometries.add(object.geometry);
        object.geometry.dispose();
      }
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.filter(Boolean).forEach((material) => {
        if (materials.has(material)) return;
        materials.add(material);
        if (!material.userData.sharedTexture) {
          Object.values(material).forEach((value) => {
            if (value?.isTexture && !textures.has(value)) {
              textures.add(value);
              value.dispose();
            }
          });
        }
        material.dispose();
      });
    });
  }
}
