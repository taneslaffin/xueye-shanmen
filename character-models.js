/*
 * 六名主角的程序化 3D 模型。
 * 造型依据《仙侠游戏设定集》中的高清三视图拆分：
 * 拂雪、镇岳、摇铃、玄青男主、雪原弓手、白发师父。
 */
export function buildCharacterModel(THREE, charId) {
  const PALETTES = {
    fuxue: {
      robe:0xdbe7ee, cloth:0x243e5b, trim:0xa8dce8, accent:0x74d8ef, silk:0xcce9f2,
      hair:0xe8edf2, skin:0xe3c4b0, dark:0x13202c, steel:0xb7dce4, motif:'snow', height:.985,
      shoulder:.91, waist:.84,
    },
    zhenyue: {
      robe:0x24292c, cloth:0x15191c, trim:0x9b917b, accent:0xb6aa8b, silk:0x252d31,
      hair:0x161a1d, skin:0xc89d7f, dark:0x0d1113, steel:0x73808a, motif:'plate', height:1.065,
      shoulder:1.25, waist:1.15,
    },
    yaoling: {
      robe:0x344b4c, cloth:0x203537, trim:0xa68b62, accent:0xc4ac83, silk:0x526b6b,
      hair:0x151f20, skin:0xd1b09a, dark:0x10191a, steel:0x9e9a86, motif:'talisman', height:.985,
      shoulder:1.02, waist:1.01,
    },
    male: {
      robe:0xdce6e9, cloth:0x1e393d, trim:0x4e7778, accent:0x78aaa6, silk:0xe9f0f0,
      hair:0x14191b, skin:0xd9b49c, dark:0x10191d, steel:0xbecbd1, motif:'cloud', height:1.02,
      shoulder:1.0, waist:.94,
    },
    archer: {
      robe:0x465966, cloth:0x263843, trim:0x9ebccd, accent:0xc5d5dc, silk:0x637885,
      hair:0xe5ebef, skin:0xd9bead, dark:0x17262f, steel:0xb8c9d2, motif:'fur', height:.98,
      shoulder:.94, waist:.89,
    },
    master: {
      robe:0x4a5d69, cloth:0x74828a, trim:0x25353e, accent:0xb9c7cd, silk:0x96a6ad,
      hair:0xe8edef, skin:0xcba68e, dark:0x192328, steel:0x9c8c70, motif:'snow', height:.995,
      shoulder:1.08, waist:1.06,
    },
  };
  const P = PALETTES[charId] || PALETTES.male;
  const root = new THREE.Group();
  const shadowMeshes = [];

  const add = (parent, geo, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0, sx=1, sy=1, sz=1) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    shadowMeshes.push(m);
    return m;
  };
  const addGroup = (parent, x=0, y=0, z=0, rx=0, ry=0, rz=0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(rx, ry, rz);
    parent.add(g);
    return g;
  };
  const v3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
  const tube = (parent, pts, radius, mat, segments=20, radial=6) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(v3));
    return add(parent, new THREE.TubeGeometry(curve, segments, radius, radial, false), mat);
  };
  const lathe = (parent, profile, mat, segments=28, x=0, y=0, z=0, sx=1, sy=1, sz=1) => {
    const points = profile.map((p) => new THREE.Vector2(p[0], p[1]));
    return add(parent, new THREE.LatheGeometry(points, segments), mat, x, y, z, 0, 0, 0, sx, sy, sz);
  };
  const extrudePanel = (parent, points, depth, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0, bevel=.012) => {
    const shape = new THREE.Shape();
    points.forEach((p, i) => { if (i === 0) shape.moveTo(p[0], p[1]); else shape.lineTo(p[0], p[1]); });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel,
      bevelSegments: 2, curveSegments: 8,
    });
    geo.translate(0, 0, -depth / 2);
    return add(parent, geo, mat, x, y, z, rx, ry, rz);
  };
  const flatPanel = (parent, points, mat, x=0, y=0, z=0, rx=0, ry=0, rz=0) => {
    const shape = new THREE.Shape();
    points.forEach((p, i) => { if (i === 0) shape.moveTo(p[0], p[1]); else shape.lineTo(p[0], p[1]); });
    shape.closePath();
    return add(parent, new THREE.ShapeGeometry(shape), mat, x, y, z, rx, ry, rz);
  };
  const toCss = (n) => '#' + Math.max(0, n).toString(16).padStart(6, '0');
  const fabricTexture = (base, accent, motif) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = toCss(base);
    g.fillRect(0, 0, 256, 256);
    const grd = g.createLinearGradient(0, 0, 256, 256);
    grd.addColorStop(0, 'rgba(255,255,255,.11)');
    grd.addColorStop(.48, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(0,0,0,.14)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = toCss(accent);
    g.fillStyle = toCss(accent);
    g.lineCap = 'round';
    if (motif === 'snow') {
      for (let py = 44; py < 256; py += 82) {
        for (let px = 36; px < 256; px += 84) {
          g.globalAlpha = .38; g.lineWidth = 1.2;
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            g.beginPath(); g.moveTo(px, py);
            g.lineTo(px + Math.cos(a) * 12, py + Math.sin(a) * 12);
            g.stroke();
          }
        }
      }
    } else if (motif === 'cloud') {
      g.globalAlpha = .38; g.lineWidth = 1.6;
      for (let py = 38; py < 256; py += 74) {
        for (let px = 34; px < 256; px += 88) {
          g.beginPath(); g.arc(px, py, 12, .2, Math.PI * 1.45); g.stroke();
          g.beginPath(); g.arc(px + 16, py - 6, 9, .6, Math.PI * 1.65); g.stroke();
          g.beginPath(); g.arc(px - 10, py + 7, 8, 2.8, Math.PI * 1.85); g.stroke();
        }
      }
    } else if (motif === 'talisman') {
      g.globalAlpha = .32; g.lineWidth = 1.4;
      for (let py = 26; py < 256; py += 62) {
        for (let px = 28; px < 256; px += 58) {
          g.strokeRect(px, py, 18, 34);
          g.beginPath(); g.moveTo(px + 9, py + 4); g.lineTo(px + 9, py + 30);
          g.moveTo(px + 3, py + 11); g.lineTo(px + 15, py + 19); g.stroke();
        }
      }
    } else if (motif === 'fur') {
      for (let i = 0; i < 180; i++) {
        const x = (i * 73) % 256, y = (i * 131) % 256;
        g.globalAlpha = .13 + (i % 5) * .025; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (i % 3 - 1) * 5, y + 10); g.stroke();
      }
    } else {
      g.globalAlpha = .26; g.lineWidth = 1;
      for (let i = 0; i < 24; i++) {
        const y = i * 11 + 6;
        g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + (i % 3) * 2); g.stroke();
      }
      for (let i = 0; i < 18; i++) {
        g.beginPath(); g.arc((i * 47) % 256, (i * 83) % 256, 2, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 2.2);
    tex.anisotropy = 4;
    return tex;
  };
  const fabric = (base, accent, motif, opacity=1) => new THREE.MeshStandardMaterial({
    map: fabricTexture(base, accent, motif), color: 0xffffff,
    roughness: .86, metalness: .02, side: THREE.DoubleSide,
    transparent: opacity < 1, opacity, depthWrite: opacity >= .99,
  });
  const standard = (color, roughness=.72, metalness=.05, extra={}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const mats = {
    robe: fabric(P.robe, P.trim, P.motif),
    inner: fabric(P.cloth, P.accent, charId === 'archer' ? 'fur' : 'cloud'),
    silk: fabric(P.silk, P.accent, P.motif, charId === 'fuxue' ? .48 : .62),
    cloth: standard(P.cloth, .94, .02, { side: THREE.DoubleSide }),
    trim: standard(P.trim, .32, .72, { emissive: P.trim, emissiveIntensity: .08 }),
    steel: standard(P.steel, .22, .92),
    dark: standard(P.dark, .74, .18),
    iron: standard(charId === 'zhenyue' ? 0x333a3f : 0x30383d, .42, .76),
    bronze: standard(0x8a6a43, .38, .72),
    gold: standard(0xc6a35f, .3, .86, { emissive: 0x3b2308, emissiveIntensity: .2 }),
    jade: standard(0x78d0bb, .26, .26, { emissive: 0x2d927f, emissiveIntensity: .65 }),
    ice: standard(0xb9eef5, .2, .45, { emissive: 0x4abed8, emissiveIntensity: .55, transparent: true, opacity: .88 }),
    skin: standard(P.skin, .72, 0),
    hair: standard(P.hair, .58, .03),
    eyeWhite: standard(0xf0eee8, .48, 0),
    iris: standard(charId === 'fuxue' ? 0x85cbe5 : 0x536d72, .35, .08),
    pupil: standard(0x111416, .6, 0),
    lip: standard(charId === 'fuxue' ? 0xa76d70 : 0x8f6560, .78, 0),
    fur: standard(0xc7cfd1, 1, 0, { flatShading: true }),
    furDark: standard(0x8d989d, 1, 0, { flatShading: true }),
    paper: standard(0xc9b98f, .94, 0, { side: THREE.DoubleSide }),
    talisman: standard(0xe2d5b0, .92, 0, { side: THREE.DoubleSide }),
    mask: standard(0xdad7ca, .68, .02),
    black: standard(0x090d10, .78, .08),
  };

  /* ---------- 骨架：脚底 y=0，头顶约 y=2.3 ---------- */
  const hips = addGroup(root, 0, .98, 0);
  const torso = add(hips, new THREE.CylinderGeometry(.34 * P.shoulder, .265 * P.waist, .86, 18, 5), mats.inner, 0, .46, 0);
  add(hips, new THREE.SphereGeometry(.27 * P.shoulder, 18, 12), mats.inner, 0, .82, 0, 0, 0, 0, 1.1, .48, .78);
  const skirtRoot = addGroup(hips, 0, 0, 0);
  add(skirtRoot, new THREE.CylinderGeometry(.24 * P.waist, .34 * P.waist, .62, 20, 4, true), mats.inner, 0, -.25, 0);

  /* 头颈与面部 */
  const head = addGroup(hips, 0, .99, 0);
  add(head, new THREE.CylinderGeometry(.072, .09, .16, 12), mats.skin, 0, .01, 0);
  const skull = add(head, new THREE.SphereGeometry(.188, 24, 18), mats.skin, 0, .13, .015, 0, 0, 0, .9, 1.08, .92);
  add(head, new THREE.SphereGeometry(.155, 20, 14), mats.skin, 0, .035, .022, 0, 0, 0, .88, .82, .88);
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(.052, 12, 8), mats.skin, s * .178, .115, -.005, 0, 0, 0, .46, 1, .72);
    const eye = add(head, new THREE.SphereGeometry(.035, 14, 10), mats.eyeWhite, s * .061, .148, .166, 0, 0, 0, 1, .54, .36);
    add(head, new THREE.SphereGeometry(.016, 12, 9), mats.iris, s * .061, .15, .194, 0, 0, 0, 1, 1, .55);
    add(head, new THREE.SphereGeometry(.008, 8, 6), mats.pupil, s * .061, .151, .203);
    tube(head, [
      [s * .022, .205, .183], [s * .062, .215, .188], [s * .108, .203, .175],
    ], charId === 'zhenyue' ? .012 : .008, mats.hair, 8, 5);
    add(head, new THREE.ConeGeometry(.017, .036, 8), mats.skin, s * .177, .11, .025, Math.PI / 2, 0, 0);
  }
  add(head, new THREE.ConeGeometry(.024, .085, 10), mats.skin, 0, .105, .196, Math.PI / 2, 0, 0);
  add(head, new THREE.SphereGeometry(.031, 12, 8), mats.skin, 0, .095, .222, 0, 0, 0, .82, .72, 1);
  tube(head, [[-.043, .044, .185], [0, .037, .199], [.043, .044, .185]], .007, mats.lip, 10, 5);
  if (charId === 'master') {
    tube(head, [[-.1, .1, .16], [-.12, .07, .15]], .006, mats.dark, 5, 4);
    tube(head, [[.1, .1, .16], [.12, .07, .15]], .006, mats.dark, 5, 4);
  }

  /* 双腿与靴 */
  const legPivots = [];
  for (const s of [-1, 1]) {
    const hip = addGroup(root, s * .165 * P.waist, .94, 0);
    legPivots.push(hip);
    add(hip, new THREE.CapsuleGeometry(.105, .36, 5, 10), charId === 'archer' ? mats.dark : mats.inner, 0, -.24, 0);
    const knee = addGroup(hip, 0, -.49, 0);
    add(knee, new THREE.CapsuleGeometry(.083, .29, 5, 10), charId === 'archer' ? mats.cloth : mats.inner, 0, -.18, 0);
    add(knee, new THREE.CapsuleGeometry(.086, .18, 5, 10), mats.dark, 0, -.37, .045, 0, 0, 0, 1, .86, 1.85);
    add(knee, new THREE.TorusGeometry(.088, .014, 6, 14), mats.trim, 0, -.31, .035, Math.PI / 2);
    if (['zhenyue', 'archer'].includes(charId)) {
      add(knee, new THREE.ExtrudeGeometry((() => {
        const sh = new THREE.Shape(); sh.moveTo(-.105, .08); sh.lineTo(.105, .08); sh.lineTo(.085, -.1); sh.lineTo(0, -.14); sh.lineTo(-.085, -.1); sh.closePath(); return sh;
      })(), { depth: .045, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }), mats.iron, 0, -.14, .09);
      if (charId === 'archer') add(knee, new THREE.TorusGeometry(.105, .036, 7, 16), mats.fur, 0, -.32, .035, Math.PI / 2);
    }
  }

  /* 手臂、关节与手掌 */
  const armPivots = [];
  for (const s of [-1, 1]) {
    const sh = addGroup(root, s * .47 * P.shoulder, 1.57, 0);
    armPivots.push(sh);
    add(sh, new THREE.SphereGeometry(.125, 14, 10), charId === 'zhenyue' ? mats.iron : mats.inner, 0, 0, 0);
    add(sh, new THREE.CapsuleGeometry(.078, .28, 5, 10), charId === 'zhenyue' ? mats.skin : mats.inner, 0, -.22, 0);
    const elbow = addGroup(sh, 0, -.43, 0);
    add(elbow, new THREE.CapsuleGeometry(.067, .25, 5, 10), charId === 'zhenyue' ? mats.skin : mats.inner, 0, -.18, 0);
    add(elbow, new THREE.SphereGeometry(.074, 12, 9), mats.skin, 0, -.38, .01, 0, 0, 0, .9, 1.05, .9);
    sh.userData.elbow = elbow;
  }
  const [leftArm, rightArm] = armPivots;

  /* 默认披风与可摆动衣片，各角色会覆盖材质或尺寸 */
  let cape = flatPanel(root, [[-.46, 0], [.46, 0], [.6, -1.36], [.34, -1.48], [0, -1.38], [-.34, -1.48], [-.6, -1.36]], mats.cloth, 0, 1.66, -.29, .08);
  let rearCloth = add(root, new THREE.PlaneGeometry(.62, 1.05, 5, 9), mats.cloth, 0, 1.02, -.34);
  let leftHem = add(skirtRoot, new THREE.PlaneGeometry(.34, .9, 5, 10), mats.silk, -.26, -.35, .16, .06, .3, -.05);
  let backHem = add(skirtRoot, new THREE.PlaneGeometry(.54, 1.08, 7, 12), mats.silk, 0, -.33, -.34, .11);
  const flowPanels = [leftHem, backHem, cape];

  /* ---------- 通用细节 ---------- */
  const makeHairCap = (width=1) => {
    add(head, new THREE.SphereGeometry(.205, 24, 16, 0, Math.PI * 2, 0, Math.PI * .64), mats.hair, 0, .17, -.045, -.03, 0, 0, .94 * width, 1.08, .96);
  };
  const addBangs = (count=5, length=.13, spread=.15) => {
    for (let i = 0; i < count; i++) {
      const k = count === 1 ? 0 : i / (count - 1) - .5;
      tube(head, [
        [k * spread * 1.2, .31, .08], [k * spread, .25, .17], [k * spread * .82, .25 - length * (.72 + (i % 2) * .25), .19],
      ], .024 + (i % 2) * .006, mats.hair, 7, 5);
    }
  };
  const addPonytail = (length=1.15, radius=.07, side=.04, tailMat=mats.hair) => {
    const tie = addGroup(head, side, .305, -.12);
    add(tie, new THREE.SphereGeometry(.072, 14, 10), tailMat, 0, 0, 0, 0, 0, 0, 1, .8, 1);
    add(tie, new THREE.TorusGeometry(.062, .012, 6, 14), mats.trim, 0, -.025, -.01, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * .035;
      tube(tie, [
        [a, -.02, -.01 + i * .008],
        [a * 1.5 + side, -.34, -.14 - i * .014],
        [a * 1.15, -length * .78, -.16 - i * .02],
        [a * .6, -length, -.07 - i * .01],
      ], radius * (1 - Math.abs(i - 2) * .1), tailMat, 24, 7);
    }
  };
  const addCrossCollar = (mat=mats.trim, width=.13, length=.5, z=.235) => {
    tube(hips, [[-.1, .82, z], [-.04, .65, z + .025], [.06, .45, z]].map(v3), width * .4, mat, 12, 6);
    tube(hips, [[.1, .82, z], [.045, .65, z + .025], [-.06, .45, z]].map(v3), width * .4, mat, 12, 6);
  };
  const addLongSleeves = (opening=.24, material=mats.robe, length=.58) => {
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1, sh = armPivots[i];
      add(sh, new THREE.CylinderGeometry(.105, opening, length, 16, 4, true), material, 0, -.29, -.015, 0, 0, 0, 1.05, 1, 1.12);
      add(sh, new THREE.TorusGeometry(opening - .006, .014, 6, 18), mats.trim, 0, -.29 - length * .5, -.015, Math.PI / 2);
      flatPanel(sh, [[-.12, -.02], [.14, -.02], [.18, -length - .26], [-.07, -length - .2]], material, s * .07, -.13, .015, .02, s * .12, s * .06);
    }
  };
  const addBootGuards = (mat=mats.iron) => {
    for (const hip of legPivots) {
      const knee = hip.children.find((c) => c.isGroup);
      if (!knee) continue;
      add(knee, new THREE.BoxGeometry(.19, .32, .15), mat, 0, -.2, .09);
      add(knee, new THREE.BoxGeometry(.21, .045, .17), mats.trim, 0, -.04, .09);
    }
  };
  const addArmGuards = (mat=mats.iron, fur=false) => {
    for (const sh of armPivots) {
      const elbow = sh.userData.elbow;
      add(elbow, new THREE.CylinderGeometry(.105, .12, .34, 12, 2), mat, 0, -.23, .015);
      for (let k = 0; k < 3; k++) add(elbow, new THREE.TorusGeometry(.105 + k * .006, .01, 5, 16), mats.trim, 0, -.11 - k * .105, .015, Math.PI / 2);
      if (fur) {
        add(sh, new THREE.TorusGeometry(.15, .055, 7, 16), mats.fur, 0, .02, 0, Math.PI / 2, 0, 0, 1, 1, 1.15);
        add(elbow, new THREE.TorusGeometry(.095, .028, 6, 14), mats.fur, 0, -.37, .01, Math.PI / 2);
      }
    }
  };
  const addBelt = (mat=mats.trim, height=.16) => {
    add(hips, new THREE.CylinderGeometry(.3 * P.waist, .31 * P.waist, height, 24, 2), mat, 0, .1, 0);
    add(hips, new THREE.TorusGeometry(.3 * P.waist, .028, 7, 28), mats.gold, 0, .1 + height * .42, 0, Math.PI / 2);
    add(hips, new THREE.TorusGeometry(.305 * P.waist, .018, 6, 28), mats.gold, 0, .1 - height * .42, 0, Math.PI / 2);
  };
  const addRobeSkirt = (profile, material=mats.robe, y=0, openFront=false) => {
    const m = lathe(skirtRoot, profile, material, 34, 0, y, 0);
    if (openFront) m.rotation.y = .06;
    return m;
  };
  const addHandTassel = (parent, x, y, z, colorMat=mats.jade, length=.42) => {
    add(parent, new THREE.OctahedronGeometry(.055, 1), colorMat, x, y, z);
    tube(parent, [[x, y - .04, z], [x + .015, y - length * .55, z + .015], [x - .015, y - length, z]], .012, mats.trim, 12, 5);
  };
  const addSmallPouch = (parent, x, y, z, mat=mats.paper, scale=1) => {
    add(parent, new THREE.SphereGeometry(.085 * scale, 12, 9), mat, x, y, z, 0, 0, 0, .9, 1.15, .62);
    add(parent, new THREE.CylinderGeometry(.04 * scale, .055 * scale, .06 * scale, 10), mats.trim, x, y + .095 * scale, z);
    tube(parent, [[x, y + .11 * scale, z], [x, y + .18 * scale, z - .015]], .009, mats.trim, 5, 4);
  };

  /* ---------- 专属兵器 ---------- */
  const bladeGeo = (length, width, sweep=0, thick=.035) => {
    const shape = new THREE.Shape();
    shape.moveTo(-width * .5, .25);
    shape.lineTo(width * .5, .25);
    shape.quadraticCurveTo(width * .68 + sweep, length * .65, sweep, length);
    shape.quadraticCurveTo(-width * .34 + sweep * .25, length * .7, -width * .5, .25);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thick, bevelEnabled: true, bevelSize: .012, bevelThickness: .01,
      bevelSegments: 2, curveSegments: 10,
    });
    geo.translate(0, 0, -thick / 2);
    return geo;
  };
  const makeSword = (length=2.35, width=.105, sweep=0, bladeMat=mats.steel, trimMat=mats.trim) => {
    const g = new THREE.Group();
    add(g, bladeGeo(length, width, sweep, .034), bladeMat, 0, 0, 0);
    add(g, new THREE.BoxGeometry(.38, .055, .09), trimMat, 0, .235, 0);
    add(g, new THREE.OctahedronGeometry(.045, 0), sweep ? mats.jade : trimMat, 0, .24, .055, 0, 0, 0, 1, .7, .6);
    add(g, new THREE.CylinderGeometry(.035, .04, .42, 10), mats.dark, 0, .01, 0);
    add(g, new THREE.SphereGeometry(.052, 12, 8), trimMat, 0, -.22, 0, 0, 0, 0, 1, .65, 1);
    return g;
  };
  const makeBow = () => {
    const g = new THREE.Group();
    tube(g, [
      [0, -1.05, 0], [.25, -.68, 0], [.18, -.2, 0], [.22, 0, 0],
      [.18, .2, 0], [.25, .68, 0], [0, 1.05, 0],
    ], .034, mats.steel, 26, 8);
    tube(g, [[0, -1.05, 0], [0, 1.05, 0]], .008, mats.trim, 8, 5);
    add(g, new THREE.CylinderGeometry(.042, .042, .3, 10), mats.dark, .21, 0, 0);
    return g;
  };
  const makeStaff = () => {
    const g = new THREE.Group();
    const segs = 6, len = 2.75;
    for (let i = 0; i < segs; i++) {
      const y = .18 + i * (len / segs);
      add(g, new THREE.CylinderGeometry(.043 - (i % 2) * .003, .047, len / segs - .025, 9), i % 2 ? mats.dark : mats.bronze, Math.sin(i * .55) * .015, y, 0, 0, 0, Math.sin(i * .4) * .035);
      add(g, new THREE.TorusGeometry(.052, .012, 6, 14), mats.trim, Math.sin(i * .55) * .015, y + len / segs * .45, 0, Math.PI / 2);
    }
    tube(g, [[.01, 2.72, 0], [.08, 2.93, 0], [.26, 3.01, 0], [.3, 2.84, 0]], .045, mats.bronze, 14, 7);
    add(g, new THREE.OctahedronGeometry(.075, 1), mats.jade, .12, 2.69, 0);
    return g;
  };
  const makeBellStaff = () => {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(.035, .045, 1.85, 10), mats.dark, 0, .86, 0);
    for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(.045, .009, 5, 14), mats.trim, 0, .35 + i * .36, 0, Math.PI / 2);
    tube(g, [[0, 1.72, 0], [-.16, 1.86, 0], [-.29, 1.76, 0], [-.28, 1.57, 0]], .026, mats.trim, 14, 6);
    add(g, new THREE.CylinderGeometry(.21, .34, .48, 18, 2, true), mats.bronze, -.28, 1.39, 0, 0, 0, 0, 1, 1, .86);
    add(g, new THREE.SphereGeometry(.095, 12, 9), mats.bronze, -.28, 1.65, 0);
    add(g, new THREE.SphereGeometry(.055, 9, 7), mats.trim, -.28, 1.07, 0);
    return g;
  };
  let weapon;
  if (charId === 'fuxue') weapon = makeSword(2.28, .1, .015, mats.steel, mats.ice);
  else if (charId === 'zhenyue') weapon = makeSword(2.55, .29, .22, mats.steel, mats.gold);
  else if (charId === 'yaoling') weapon = makeBellStaff();
  else if (charId === 'male') weapon = makeSword(2.42, .115, .025, mats.steel, mats.trim);
  else if (charId === 'archer') weapon = makeBow();
  else weapon = makeStaff();
  let offhand = null;
  if (charId === 'fuxue') offhand = makeSword(2.05, .085, .01, mats.ice, mats.jade);

  /* ---------- 六名主角专属造型 ---------- */
  if (charId === 'fuxue') {
    const a = lathe(hips, [[.25, .08], [.3, .25], [.355, .52], [.31, .79], [.25, .9]], mats.robe, 30, 0, 0, 0, 1, 1, .76);
    add(hips, new THREE.SphereGeometry(.27, 18, 12), mats.robe, 0, .73, .115, 0, 0, 0, 1.05, .82, .55);
    tube(hips, [[0, .75, .28], [0, .54, .31], [0, .31, .29]], .022, mats.jade, 12, 6);
    add(hips, new THREE.OctahedronGeometry(.075, 1), mats.ice, 0, .36, .32, 0, 0, 0, 1, 1.25, .55);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sh = armPivots[i];
      extrudePanel(sh, [[-.04, .08], [.25, .11], [.33, .01], [.2, -.08], [-.03, -.06]], .075, mats.ice, s * .09, .02, 0, 0, s * .1, s * .12);
      extrudePanel(sh, [[-.03, .0], [.24, .015], [.28, -.08], [.13, -.13], [-.03, -.1]], .065, mats.steel, s * .08, -.035, 0, 0, s * .08, s * .14);
      add(sh.userData.elbow, new THREE.CylinderGeometry(.09, .115, .33, 12, 2), mats.iron, 0, -.23, .01);
      add(sh.userData.elbow, new THREE.BoxGeometry(.18, .045, .17), mats.ice, 0, -.31, .02);
    }
    addBelt(mats.iron, .15);
    for (const s of [-1, 1]) {
      add(skirtRoot, new THREE.CylinderGeometry(.12, .145, .14, 12), mats.ice, s * .16, .08, .18, 0, 0, 0, 1, 1, .7);
      addHandTassel(skirtRoot, s * .12, -.03, .285, mats.jade, .38);
      extrudePanel(skirtRoot, [[-.12, .05], [.12, .05], [.23, -.72], [.08, -.83], [-.05, -.7]], .014, mats.silk, s * .32, -.04, .25, 0, s * .25, s * .05, .004);
      tube(skirtRoot, [[s * .14, .02, .3], [s * .26, -.3, .34], [s * .38, -.72, .29]], .012, mats.ice, 12, 5);
    }
    addRobeSkirt([[.28, .09], [.33, -.08], [.44, -.43], [.56, -.77]], mats.robe, 0);
    add(skirtRoot, new THREE.TorusGeometry(.555, .018, 6, 42), mats.ice, 0, -.77, 0, Math.PI / 2);
    flatPanel(skirtRoot, [[-.18, 0], [.18, 0], [.25, -.93], [.08, -1.02], [-.1, -.96], [-.23, -1.01]], mats.silk, 0, -.03, .31, -.05);
    makeHairCap(.96);
    addBangs(6, .12, .15);
    for (const s of [-1, 1]) {
      tube(head, [[s * .155, .23, .02], [s * .19, .02, .025], [s * .17, -.22, .015]], .035, mats.hair, 10, 7);
    }
    addPonytail(1.22, .062, .035);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2, h = .16 + (i % 3) * .055;
      add(head, new THREE.ConeGeometry(.026, h, 6), i % 2 ? mats.ice : mats.jade, Math.sin(a) * .075, .4 + Math.cos(i * 1.8) * .025, Math.cos(a) * .06, Math.sin(a) * .25, 0, Math.sin(a) * .28);
    }
    add(head, new THREE.TorusGeometry(.075, .012, 6, 18), mats.ice, 0, .325, -.08, Math.PI / 2);
    cape.material = mats.silk; cape.visible = false;
    rearCloth.material = mats.silk; rearCloth.scale.set(.78, 1.08, 1);
    leftHem.material = mats.silk; backHem.material = mats.silk;
  }

  if (charId === 'zhenyue') {
    add(hips, new THREE.CylinderGeometry(.37 * P.shoulder, .3 * P.waist, .65, 20, 4), mats.robe, 0, .48, 0);
    for (let r = 0; r < 4; r++) {
      const y = .74 - r * .17, w = .64 - Math.abs(r - 1.5) * .06;
      add(hips, new THREE.BoxGeometry(w, .145, .09), r % 2 ? mats.iron : mats.robe, 0, y, .3 + (r % 2) * .01);
      add(hips, new THREE.BoxGeometry(w * .84, .026, .105), mats.gold, 0, y + .055, .325);
    }
    add(hips, new THREE.SphereGeometry(.1, 16, 12), mats.gold, 0, .18, .36, 0, 0, 0, 1.1, .8, .45);
    for (const s of [-1, 1]) add(hips, new THREE.ConeGeometry(.035, .14, 7), mats.gold, s * .11, .22, .33, 0, 0, s * 1.15);
    addBelt(mats.iron, .19);
    for (const s of [-1, 1]) {
      add(skirtRoot, new THREE.CylinderGeometry(.045, .05, .5, 8), mats.bronze, s * .28, -.03, .285, 0, 0, s * .15);
      addHandTassel(skirtRoot, s * .28, -.23, .31, mats.gold, .34);
      extrudePanel(skirtRoot, [[-.17, .04], [.17, .04], [.2, -.56], [.08, -.7], [-.11, -.63]], .06, mats.iron, s * .29, -.08, .19, .08, s * .25, s * .05);
      tube(skirtRoot, [[s * .08, .0, .3], [s * .17, -.35, .34], [s * .26, -.64, .25]], .014, mats.gold, 12, 6);
    }
    cape = flatPanel(root, [[-.58, 0], [.58, 0], [.68, -1.36], [.5, -1.58], [.28, -1.33], [0, -1.54], [-.26, -1.3], [-.5, -1.57], [-.68, -1.35]], mats.cloth, 0, 1.8, -.34, .1);
    rearCloth = add(root, new THREE.PlaneGeometry(.76, 1.22, 6, 10), mats.cloth, 0, 1.05, -.37, .08);
    leftHem.visible = false; backHem.visible = false;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sh = armPivots[i];
      for (let r = 0; r < 3; r++) {
        extrudePanel(sh, [[-.05, .08], [.32 - r * .035, .12], [.42 - r * .04, .02], [.26 - r * .03, -.08], [-.04, -.05]], .09, r === 0 ? mats.trim : mats.iron, s * .08, .05 - r * .075, 0, 0, s * .08, s * .16);
      }
      const elbow = sh.userData.elbow;
      add(elbow, new THREE.CylinderGeometry(.11, .13, .36, 12, 2), mats.iron, 0, -.23, .015);
      add(elbow, new THREE.BoxGeometry(.2, .06, .2), mats.gold, 0, -.38, .02);
    }
    addArmGuards(mats.iron);
    addBootGuards(mats.iron);
    makeHairCap(1.02);
    addBangs(5, .065, .15);
    addPonytail(.68, .07, .05);
    for (const s of [-1, 1]) add(head, new THREE.BoxGeometry(.105, .025, .025), mats.hair, s * .06, .2, .186, 0, 0, -s * .16);
    for (const s of [-1, 1]) add(head, new THREE.CapsuleGeometry(.008, .12, 4, 7), mats.hair, s * .1, .015, .158, .1, 0, s * .25);
    const backBlade = makeSword(2.85, .34, .14, mats.steel, mats.gold);
    backBlade.position.set(.16, 1.68, -.4); backBlade.rotation.set(.01, 0, -.28); root.add(backBlade);
    tube(root, [[.44, 2.52, -.4], [.24, 2.88, -.43], [.04, 3.15, -.43]], .06, mats.dark, 10, 7);
  }

  if (charId === 'yaoling') {
    add(hips, new THREE.CylinderGeometry(.32 * P.shoulder, .28 * P.waist, .68, 20, 4), mats.robe, 0, .5, 0);
    addCrossCollar(mats.trim, .12, .46, .27);
    addBelt(mats.bronze, .14);
    for (let i = 0; i < 3; i++) {
      const s = i - 1;
      extrudePanel(skirtRoot, [[-.22, .02], [.22, .02], [.3, -.82 - (i % 2) * .12], [.12, -.96], [-.08, -.84], [-.25, -.92]], .012, i === 1 ? mats.robe : mats.cloth, s * .25, -.02, .09 + (1 - Math.abs(s)) * .17, 0, -s * .32, s * .03, .003);
      tube(skirtRoot, [[s * .03, -.08, .3], [s * .12, -.48, .34], [s * .17, -.85, .28]], .011, mats.trim, 12, 5);
    }
    addRobeSkirt([[.3, .08], [.35, -.1], [.46, -.48], [.52, -.83]], mats.robe, 0);
    add(skirtRoot, new THREE.TorusGeometry(.52, .019, 6, 36), mats.trim, 0, -.82, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      flatPanel(skirtRoot, [[-.13, 0], [.13, 0], [.2, -.74], [.02, -.88], [-.18, -.75]], mats.cloth, s * .31, -.05, .16, .04, s * .42);
      addSmallPouch(hips, s * .31, -.02, .2, mats.paper, .9);
    }
    addSmallPouch(hips, -.22, .0, .28, mats.paper, .72);
    /* 兜帽与裂纹面具 */
    add(head, new THREE.SphereGeometry(.23, 24, 18, 0, Math.PI * 2, 0, Math.PI * .75), mats.robe, 0, .14, -.035, -.08, 0, 0, 1.04, 1.12, 1.04);
    add(head, new THREE.CylinderGeometry(.18, .25, .32, 18, 2, true), mats.robe, 0, -.04, -.03, 0, 0, 0, 1, 1, .93);
    extrudePanel(head, [[-.105, .12], [-.07, .16], [.07, .16], [.105, .12], [.09, .02], [.04, -.08], [0, -.1], [-.04, -.08], [-.09, .02]], .035, mats.mask, 0, .105, .195);
    for (const s of [-1, 1]) {
      add(head, new THREE.BoxGeometry(.045, .012, .012), mats.black, s * .038, .13, .222, 0, 0, -s * .12);
      tube(head, [[s * .052, .085, .222], [s * .028, .065, .225], [s * .01, .07, .224]], .006, mats.dark, 5, 4);
    }
    tube(head, [[-.01, .12, .224], [.015, .08, .226], [.008, .03, .224]], .007, mats.dark, 7, 4);
    add(head, new THREE.TorusGeometry(.25, .065, 8, 24), mats.cloth, 0, -.01, -.01, Math.PI / 2, 0, 0, 1.05, 1, 1.1);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8 - .5) * 2.5;
      tube(head, [[Math.sin(ang) * .06, -.23, .12 + Math.cos(ang) * .04], [Math.sin(ang) * .18, -.35, .13 + Math.cos(ang) * .04], [Math.sin(ang) * .24, -.5 - (i % 2) * .05, .13]], .014, mats.cloth, 8, 5);
    }
    /* 背篓、卷轴与符纸 */
    const basket = addGroup(root, -.23, 1.34, -.33, .08, 0, -.12);
    add(basket, new THREE.CylinderGeometry(.19, .15, .46, 14, 4, true), mats.bronze, 0, 0, 0);
    for (let k = 0; k < 5; k++) add(basket, new THREE.TorusGeometry(.17 - k * .006, .011, 5, 16), mats.trim, 0, -.17 + k * .085, 0, Math.PI / 2);
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .043, z = ((i % 3) - 1) * .05;
      add(basket, new THREE.CylinderGeometry(.018, .022, .42 + (i % 2) * .09, 8), i % 2 ? mats.paper : mats.dark, x, .28 + (i % 2) * .03, z, (i % 3 - 1) * .08, 0, (i - 3) * .035);
      if (i % 2 === 0) add(basket, new THREE.PlaneGeometry(.07, .2), mats.talisman, x + .03, .36, z + .02, 0, .3, (i - 3) * .04);
    }
    tube(root, [[-.15, 1.83, -.31], [-.34, 1.66, -.4], [-.42, 1.25, -.34], [-.2, 1.02, -.25]], .014, mats.bronze, 16, 6);
    /* 油纸伞 */
    const umbrella = addGroup(root, -.5, 1.43, -.32, .08, 0, .36);
    tube(umbrella, [[0, -.56, 0], [0, .15, 0], [0, .8, 0], [0, 1.02, 0]], .022, mats.dark, 10, 7);
    add(umbrella, new THREE.ConeGeometry(.47, .2, 24, 1, true), mats.paper, 0, .87, 0);
    add(umbrella, new THREE.SphereGeometry(.036, 10, 7), mats.dark, 0, 1.0, 0);
    for (let i = 0; i < 16; i++) {
      const ang = i / 16 * Math.PI * 2;
      tube(umbrella, [[0, .94, 0], [Math.sin(ang) * .24, .84, Math.cos(ang) * .24], [Math.sin(ang) * .47, .75, Math.cos(ang) * .47]], .006, mats.trim, 8, 4);
    }
    for (const s of [-1, 1]) {
      const sh = s < 0 ? leftArm : rightArm;
      add(sh, new THREE.CylinderGeometry(.1, .2, .54, 16, 3, true), mats.cloth, 0, -.29, -.01, 0, 0, 0, 1, 1, 1.05);
      flatPanel(sh, [[-.1, 0], [.12, 0], [.18, -.72], [.03, -.9], [-.12, -.74]], mats.cloth, s * .07, -.14, .02, .02, s * .12, s * .04);
      add(sh.userData.elbow, new THREE.CylinderGeometry(.078, .105, .32, 10), mats.dark, 0, -.22, .01);
      for (let k = 0; k < 5; k++) add(sh.userData.elbow, new THREE.TorusGeometry(.085, .018, 6, 14), mats.cloth, 0, -.1 - k * .06, .01, Math.PI / 2);
    }
    for (let i = 0; i < 3; i++) {
      const x = .3, y = .06 - i * .11;
      add(hips, new THREE.CylinderGeometry(.032, .07, .09, 12), mats.bronze, x, y, .22);
      add(hips, new THREE.SphereGeometry(.036, 9, 7), mats.trim, x, y - .07, .22);
      tube(hips, [[x, y - .05, .22], [x, y - .18, .23]], .008, mats.dark, 5, 4);
    }
    cape.material = mats.cloth; cape.scale.set(1.12, .92, 1);
    rearCloth.scale.set(.9, .95, 1);
    weapon.rotation.x = -1.05; weapon.scale.setScalar(.88);
  }

  if (charId === 'male') {
    lathe(hips, [[.245, .06], [.31, .26], [.36, .54], [.31, .8], [.25, .92]], mats.robe, 32, 0, 0, 0, 1, 1, .76);
    for (const s of [-1, 1]) {
      add(hips, new THREE.BoxGeometry(.12, .63, .05), mats.trim, s * .08, .55, .265, 0, 0, s * .26);
      extrudePanel(hips, [[-.12, .06], [.13, .06], [.27, -.02], [.2, -.12], [-.08, -.08]], .07, mats.robe, s * .44, .83, -.01, 0, 0, s * .18);
      add(hips, new THREE.TorusGeometry(.11, .014, 6, 16, Math.PI), mats.trim, s * .49, .87, 0, Math.PI / 2, 0, s * .4, 1, 1, 1.3);
    }
    addCrossCollar(mats.trim, .14, .52, .265);
    addBelt(mats.cloth, .17);
    addHandTassel(hips, -.2, -.02, .275, mats.jade, .42);
    addHandTassel(hips, .2, -.02, .275, mats.jade, .34);
    addRobeSkirt([[.28, .05], [.35, -.11], [.47, -.47], [.53, -.78]], mats.robe, 0);
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1;
      extrudePanel(skirtRoot, [[-.2, .02], [.2, .02], [.27, -.82 - (i > 1 ? .08 : 0)], [.08, -.94], [-.12, -.84]], .011, i < 2 ? mats.cloth : mats.silk, s * (i < 2 ? .21 : .38), -.02, i < 2 ? .27 : .09, 0, s * (i < 2 ? .03 : .35), s * .035, .003);
      tube(skirtRoot, [[s * .03, -.08, .31], [s * .12, -.48, .35], [s * .18, -.83, .3]], .012, mats.trim, 12, 5);
    }
    add(skirtRoot, new THREE.TorusGeometry(.53, .018, 6, 42), mats.trim, 0, -.78, 0, Math.PI / 2);
    /* 宽袖与袖口垂片 */
    addLongSleeves(.26, mats.robe, .6);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sh = armPivots[i], elbow = sh.userData.elbow;
      add(sh, new THREE.TorusGeometry(.25, .016, 6, 22), mats.trim, 0, -.58, -.015, Math.PI / 2);
      add(elbow, new THREE.CylinderGeometry(.075, .095, .26, 10), mats.cloth, 0, -.22, .01);
      add(elbow, new THREE.TorusGeometry(.085, .015, 6, 16), mats.jade, 0, -.31, .01, Math.PI / 2);
    }
    makeHairCap(1.0);
    addBangs(5, .14, .15);
    for (const s of [-1, 1]) tube(head, [[s * .155, .25, .0], [s * .2, .02, .0], [s * .18, -.28, -.02]], .036, mats.hair, 12, 7);
    addPonytail(1.08, .072, .045);
    add(head, new THREE.TorusGeometry(.086, .016, 7, 18), mats.jade, .04, .315, -.12, Math.PI / 2);
    add(head, new THREE.BoxGeometry(.045, .14, .055), mats.jade, .04, .4, -.12);
    const scabbard = add(root, new THREE.BoxGeometry(.105, 1.62, .075), mats.dark, .16, 1.19, -.36);
    scabbard.rotation.z = -.34;
    add(root, new THREE.BoxGeometry(.23, .075, .11), mats.trim, .16, 1.98, -.36, 0, 0, -.34);
    add(root, new THREE.OctahedronGeometry(.055, 1), mats.jade, -.12, 2.0, -.36, 0, 0, -.34);
    cape.material = mats.silk; cape.scale.set(.84, .96, 1);
    rearCloth.material = mats.cloth; rearCloth.scale.set(.82, 1.06, 1);
    leftHem.material = mats.silk; backHem.material = mats.silk;
  }

  if (charId === 'archer') {
    add(hips, new THREE.CylinderGeometry(.33, .27, .62, 18, 3), mats.inner, 0, .48, 0);
    addBelt(mats.dark, .17);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      add(hips, new THREE.CylinderGeometry(.035, .04, .45, 8), mats.furDark, s * .26, .05, .265, 0, 0, s * .38);
      tube(hips, [[s * .14, .86, .285], [s * .02, .55, .305], [-s * .16, .22, .285]], .022, mats.dark, 14, 6);
      extrudePanel(skirtRoot, [[-.16, .06], [.17, .06], [.24, -.45], [.08, -.62], [-.12, -.5]], .03, mats.fur, s * .28, -.1, .15, .08, s * .28, s * .08, .01);
      flatPanel(skirtRoot, [[-.14, .02], [.17, .02], [.23, -.64], [.04, -.78], [-.16, -.62]], mats.cloth, s * .14, -.02, .25, .04, s * .08);
    }
    /* 兽毛披肩 */
    add(hips, new THREE.SphereGeometry(.45, 22, 14), mats.fur, 0, .84, -.015, 0, 0, 0, 1.12, .46, .82);
    add(hips, new THREE.TorusGeometry(.34, .11, 9, 28), mats.fur, 0, .86, 0, Math.PI / 2, 0, 0, 1.02, 1.06, 1.12);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, r = .34 + (i % 2) * .055;
      add(hips, new THREE.SphereGeometry(.095, 9, 7), i % 3 ? mats.fur : mats.furDark, Math.sin(a) * r, .81 - (i % 3) * .025, Math.cos(a) * r * .62, 0, 0, 0, 1.05, .8, .8);
    }
    add(hips, new THREE.BoxGeometry(.24, .13, .12), mats.bronze, 0, .92, .32, 0, 0, 0);
    addArmGuards(mats.dark, true);
    addBootGuards(mats.iron);
    for (const hip of legPivots) {
      const knee = hip.children.find((c) => c.isGroup);
      if (knee) add(knee, new THREE.TorusGeometry(.11, .04, 7, 16), mats.fur, 0, -.31, .035, Math.PI / 2);
    }
    /* 尖耳与乱白发 */
    for (const s of [-1, 1]) {
      add(head, new THREE.ConeGeometry(.044, .2, 7), mats.skin, s * .19, .145, -.005, -.15, 0, s * 1.0);
      add(head, new THREE.ConeGeometry(.02, .11, 6), mats.skin, s * .21, .165, .0, -.15, 0, s * 1.0);
      add(head, new THREE.SphereGeometry(.035, 10, 7), mats.iris, s * .061, .149, .19, 0, 0, 0, 1, 1, .5);
    }
    makeHairCap(1.03);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = .08 + (i % 3) * .035, h = .16 + (i % 4) * .035;
      add(head, new THREE.ConeGeometry(.042, h, 6), mats.hair, Math.sin(a) * r, .3 + (i % 2) * .025, Math.cos(a) * r - .02, Math.cos(a) * .65, 0, -Math.sin(a) * .65);
    }
    for (const s of [-1, 1]) tube(head, [[s * .14, .24, .02], [s * .17, .11, .06], [s * .13, .01, .1]], .036, mats.hair, 9, 6);
    /* 箭囊与箭羽 */
    const quiver = addGroup(root, -.28, 1.35, -.29, .28, 0, .32);
    add(quiver, new THREE.CylinderGeometry(.095, .115, .68, 14, 2), mats.dark, 0, 0, 0);
    add(quiver, new THREE.TorusGeometry(.1, .018, 7, 18), mats.fur, 0, .31, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * .038, z = ((i % 3) - 1) * .035;
      add(quiver, new THREE.CylinderGeometry(.009, .011, .72, 6), mats.bronze, x, .42 + (i % 2) * .05, z);
      for (let f = 0; f < 2; f++) flatPanel(quiver, [[-.035, 0], [0, .12], [.035, 0], [0, -.04]], f ? mats.trim : mats.steel, x, .7 + (i % 2) * .05, z, 0, f * Math.PI / 2);
    }
    cape.material = mats.cloth; cape.visible = false;
    rearCloth.visible = false;
    leftHem.visible = false; backHem.visible = false;
    weapon.rotation.x = -1.15; weapon.rotation.z = -.05; weapon.scale.setScalar(.88);
  }

  if (charId === 'master') {
    lathe(hips, [[.27, .06], [.34, .26], [.39, .55], [.34, .82], [.26, .94]], mats.robe, 30, 0, 0, 0, 1, 1, .77);
    addCrossCollar(mats.cloth, .13, .48, .265);
    add(hips, new THREE.BoxGeometry(.12, .68, .045), mats.cloth, 0, .54, .275, 0, 0, -.03);
    addBelt(mats.cloth, .16);
    addRobeSkirt([[.3, .06], [.37, -.1], [.48, -.48], [.55, -.79]], mats.robe, 0);
    for (let i = 0; i < 3; i++) {
      const s = i - 1;
      flatPanel(skirtRoot, [[-.21, .01], [.2, .01], [.29, -.88 - (i % 2) * .1], [.06, -1.0], [-.18, -.86]], mats.cloth, s * .24, -.02, .11 + (1 - Math.abs(s)) * .19, 0, -s * .3);
      tube(skirtRoot, [[s * .04, -.08, .31], [s * .13, -.5, .35], [s * .18, -.88, .29]], .012, mats.trim, 12, 5);
    }
    add(skirtRoot, new THREE.TorusGeometry(.55, .018, 6, 40), mats.trim, 0, -.79, 0, Math.PI / 2);
    addLongSleeves(.28, mats.robe, .62);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sh = armPivots[i], elbow = sh.userData.elbow;
      add(sh, new THREE.TorusGeometry(.265, .018, 6, 22), mats.cloth, 0, -.6, -.015, Math.PI / 2);
      add(elbow, new THREE.CylinderGeometry(.075, .095, .26, 10), mats.cloth, 0, -.3, .01);
      for (let k = 0; k < 4; k++) add(elbow, new THREE.TorusGeometry(.082, .012, 5, 14), mats.trim, 0, -.2 - k * .055, .01, Math.PI / 2);
    }
    makeHairCap(1.02);
    add(head, new THREE.SphereGeometry(.085, 16, 11), mats.hair, 0, .345, -.035, 0, 0, 0, 1.05, .86, 1);
    add(head, new THREE.CylinderGeometry(.012, .014, .34, 8), mats.dark, 0, .36, -.04, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      tube(head, [[s * .13, .26, .05], [s * .19, .1, .0], [s * .21, -.15, -.03], [s * .18, -.5, -.05]], .045, mats.hair, 18, 7);
      add(head, new THREE.ConeGeometry(.035, .18, 7), mats.hair, s * .075, .25, .145, 0, 0, s * .2);
      add(head, new THREE.SphereGeometry(.012, 6, 5), mats.dark, s * .075, .028, .19);
    }
    /* 白须与长鬓 */
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * .032;
      tube(head, [[x, .02, .17], [x * 1.2, -.18, .19], [x * .8, -.4 - (i % 2) * .06, .14], [x * .4, -.61, .1]], .028 + (i === 2 ? .012 : 0), mats.hair, 18, 7);
    }
    tube(head, [[-.035, .062, .193], [-.07, .045, .185], [-.09, .025, .175]], .012, mats.hair, 8, 5);
    tube(head, [[.035, .062, .193], [.07, .045, .185], [.09, .025, .175]], .012, mats.hair, 8, 5);
    /* 酒葫芦 */
    const gourd = addGroup(hips, -.31, .06, .24, 0, 0, .08);
    add(gourd, new THREE.SphereGeometry(.105, 16, 12), mats.bronze, 0, -.07, 0, 0, 0, 0, 1, .9, 1);
    add(gourd, new THREE.SphereGeometry(.075, 14, 10), mats.bronze, 0, .08, 0, 0, 0, 0, 1, .86, 1);
    add(gourd, new THREE.CylinderGeometry(.025, .032, .12, 10), mats.bronze, 0, .19, 0);
    add(gourd, new THREE.TorusGeometry(.052, .012, 6, 14), mats.trim, 0, .125, 0, Math.PI / 2);
    tube(gourd, [[-.01, -.08, 0], [-.1, .08, .03], [-.08, .22, .02]], .011, mats.trim, 10, 5);
    addHandTassel(gourd, -.07, .04, .045, mats.cloth, .28);
    cape.material = mats.silk; cape.visible = false;
    rearCloth.material = mats.robe; rearCloth.scale.set(.9, 1.08, 1);
    leftHem.material = mats.silk; backHem.material = mats.robe;
    weapon.scale.setScalar(.94); weapon.position.x = -.02;
  }

  /* 将兵器装到右手；拂雪的第二柄剑装到左手 */
  if (charId !== 'yaoling') {
    weapon.position.set(0, -.41, .035);
    weapon.rotation.x = weapon.rotation.x || Math.PI * .48;
    weapon.scale.setScalar(charId === 'zhenyue' ? 1.12 : .9);
  } else {
    weapon.position.set(0, -.39, .04);
  }
  rightArm.userData.elbow.add(weapon);
  if (offhand) {
    offhand.position.set(0, -.4, .035);
    offhand.rotation.x = Math.PI * .5;
    offhand.rotation.z = -.05;
    offhand.scale.setScalar(.84);
    leftArm.userData.elbow.add(offhand);
  }

  /* 角色最终轮廓微调 */
  if (charId === 'archer') root.scale.set(1, 1.01, 1);
  for (const m of shadowMeshes) {
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const r = m.geometry.boundingSphere?.radius || 0;
    if (r < .075) m.castShadow = false;
  }
  return {
    root, hips, torso, skirt: skirtRoot, head, legPivots, armPivots,
    weapon, offhand, cape, rearCloth, leftHem, backHem, flowPanels,
    walk: 0, restScale: P.height,
  };
}
