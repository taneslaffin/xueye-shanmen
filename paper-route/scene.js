/*
 * PAPERCRAFT SPEC — 纸上山河 · 折卷问道
 * BRIEF      雪后初晴的中国山水纸卷；四方山河印；写实纸艺弹窗；不含战斗、不含现成图片。
 * SUBJECT    玩家控制青衫探路者，沿 S 形纸卷道路走过雪山门阙、古都街坊、江河水脉、边关书阁，
 *            收集山 / 城 / 水 / 卷四印，展开江山时序。
 * STOCK      宣纸底图、棉卡纸构件、牛皮纸折边、半透明棉纸用于雪与云。
 * PALETTE    ground #D8CFB8 · snow #F2E8D2 · mountain #687A75 · blue #466270 · river #4F8C92
 *            deep #2F6570 · seal #B84833 · gold #D8AA5C · ink #302820 · shadow #6C84B0。
 * LIGHT      snow-bright：暖白主光，方位约 52°、高度约 52°；冷蓝补光 27%；雪色蓝紫阴影；灯火少量暖黄。
 * LENS       fov 26° · pitch 47° · focus band 约 40% · max blur 16px@1080p · 近景树与云压住下边缘。
 * FORMAT     16:9 主画幅，1920×1080 / 自适应；390×844 竖屏通过 subject 重定位。
 * GROUND     连续宣纸地图：淡墨晕染、等高线、山河舆图网格、四块撕纸色域、S 形纸路、罗盘与古河道。
 * LAYOUT     路线自右下至左上再折返；四段中心约 (-22,1)、(17,-19)、(-14,-25)、(-24,-45)，
 *            终点图匣 (0,-57)；约 18 类构件、120–200 张实体纸卡。
 * MOTION     沿折痕旋转抬起；上升 0.8s、8–15% 过冲；集印时印章独立折下；环境摆动 0.5–2°。
 * LIFE       纸雪、纸鸟、檐下纸烟、缓慢云影，共四种。
 * TYPES      card / layered stack / slotted cross / box fold / prism fold / printed ground / built ground。
 * SOUND      harness 的纸页翻折与脚步；集印只播放一次短提示，不叠加持续音乐。
 * BANNED     高光、镜面反射、纯黑灰影、照片贴图、乡村示例配色、空心背景、扁平单卡建筑、贴纸白边。
 * QA         overview / key-light / 四区域近景 / 集齐四印后的解锁跳转 / 移动端 9:16。
 */
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';
const __yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));

const C = {
  ground:'#d8d0bc', wash:'#bcc5bd', washBlue:'#becbd0', washWarm:'#d6c8ad',
  snow:'#f2f0e8', snowBlue:'#b9c9d5', snowDeep:'#92a8b8',
  path:'#f3ead6', pathFringe:'#aebcc0', pathGrit:'#827c70',
  river:'#4f8c92', riverDeep:'#2f6570', riverRim:'#edf1e7', foam:'#f2f1e7',
  mountain:'#687a75', mountainLit:'#91a39e', mountainDark:'#466270',
  pine:'#49665f', pineDark:'#304b48', pineLight:'#718d80',
  wood:'#806046', woodDark:'#514035', woodWarm:'#a7784f',
  wall:'#d8c5a4', wallWarm:'#c8a37f', wallCool:'#b7c0bd', wallDark:'#66706d',
  cityRoof:'#a95e45', cityRoofDark:'#754538', cityWall:'#d2be98', cityShade:'#9f8970',
  teal:'#466270', tealDark:'#29444d', tealLight:'#78949b',
  gold:'#d8aa5c', goldDark:'#987342', lamp:'#ffd58a',
  seal:'#b84833', sealDark:'#7c2e27', book:'#31575f', paper:'#e8dcc2',
  stone:'#8f9188', stoneDark:'#606965', cloth:'#d7c6a4', ink:'#302820',
};

const ROUTE = P2.pathLine([
  [10,14],[-2,10],[-15,8],[-22,4],[-23,-3],[-14,-9],[2,-11],[15,-14],
  [22,-21],[17,-29],[3,-33],[-11,-35],[-22,-37],[-25,-44],[-16,-50],[-2,-54],[0,-57],
], { step: .45 });
const pathDist = (x, z) => ROUTE.dist(x, z);
const rnd = P2.rng(2407);
const between = (a, b) => a + rnd() * (b - a);
const shade = (c, k) => P2.shade(c, k);
const rgba = (c, a) => P2.rgba(c, a);
const D = P2.draw2;

const SNOW_MOOD = {
  key:'#fbf0e0', ki:3.1, dir:[-0.80,0.88,0.54], fill:'#a4bbe0', fi:.84,
  sky:'#e8eff8', skyG:'#7d8999', si:.46, leak:'#6c84b0', wrap:.3, glow:.38, lamp:0,
  post:{ exposure:.85, tint:[1.01,1.01,1.03], saturation:.94, greenDesat:.08,
    haze:'#aab4c8', hazeStart:28, hazeEnd:88, hazeAmount:.22, vignette:.035, shadowTint:'#26385f' },
};

const H = createHarness({
  bounds:{ x0:-58, x1:58, z0:-64, z1:30 },
  ground:C.ground, stock:'#eef1f6',
  view:{ pitch:47, dist:72, fov:26, target:[-2,2,3], follow:[-8.6,-8.8] },
  testView:{ dist:38, target:[-18,2.2,-1] },
  play:true, walkArea:{ x0:-35, x1:34, z0:-59, z1:15 },
  subject:[-18,2],
  mood:'snow', moods:{ ...MOODS, snow:SNOW_MOOD },
  light:{ key:'#fbf0e0', keyIntensity:3.1, fill:'#a4bbe0', fillIntensity:.84,
    sky:'#e8eff8', skyIntensity:.46, leak:'#6c84b0', softness:.26, maxPenumbra:1.32 },
  lens:{ haze:'#aab4c8', hazeStart:28, hazeEnd:88, hazeAmount:.22, focusBand:.3, ramp:.3,
    maxBlur:16, tint:[1.01,1.01,1.03], saturation:.94, greenDesat:.08, exposure:.85, contrast:1.16, vignette:.035 },
});
const { walk, flags } = H;

/* ---------------- 宣纸地图：四色地域、山河线稿、纸路与古罗盘 ---------------- */
const RIVER = [
  [-42,-21],[-34,-19.5],[-26,-20.5],[-19,-22.5],[-13,-25],[-8,-27.5],[-3,-30],
  [-5,-33],[-12,-32],[-20,-29.5],[-29,-27],[-37,-26.5],[-43,-25.5],
];
const blob = (cx, cz, rx, rz, n=30) => Array.from({ length:n }, (_, i) => {
  const a = i / n * Math.PI * 2;
  const w = 1 + .08 * Math.sin(a * 3 + cx * .1) + .05 * Math.cos(a * 5 + cz * .13);
  return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w];
});
let riverInside = null;
H.printGround(({ g, ppu, X, Z, rnd:gr, washes, torn, bandOf, line, drifts }) => {
  washes([C.wash, C.washBlue, C.washBlue, C.washWarm, C.wash]);
  /* 四段地域：撕纸边界而不是硬色块 */
  torn(blob(-21, 1, 16, 10), rgba(C.snowBlue, .54), 'rgba(255,252,243,.86)');
  torn(blob(-20, 2, 13.5, 7.4), rgba(C.snow, .70));
  torn(blob(16, -17, 17, 12), rgba(C.cityWall, .52), 'rgba(255,247,226,.82)');
  torn(blob(17, -18, 13, 8.5), rgba(C.wallWarm, .38));
  torn(blob(-25, -44, 17, 10.5), rgba(C.wallWarm, .44), 'rgba(255,248,231,.78)');
  torn(blob(-23, -45, 12, 6.5), rgba(C.cloth, .4));

  /* 舆图底纹：等高线、经纬格与旧河道 */
  g.save();
  g.strokeStyle = rgba(C.ink, .075); g.lineWidth = .10 * ppu;
  for (let row = 0; row < 23; row++) {
    g.beginPath();
    const baseZ = -61 + row * 3.75;
    for (let x = -57; x <= 57; x += .6) {
      const z = baseZ + Math.sin(x * .11 + row * .73) * 1.15 + Math.sin(x * .23 + row * .31) * .42;
      if (x === -57) g.moveTo(X(x), Z(z)); else g.lineTo(X(x), Z(z));
    }
    g.stroke();
  }
  g.strokeStyle = rgba(C.ink, .045); g.lineWidth = .08 * ppu;
  for (let x = -52; x <= 52; x += 9.5) { g.beginPath(); g.moveTo(X(x), Z(-63)); g.lineTo(X(x), Z(29)); g.stroke(); }
  for (let z = -60; z <= 27; z += 9.5) { g.beginPath(); g.moveTo(X(-56), Z(z)); g.lineTo(X(56), Z(z)); g.stroke(); }
  g.restore();

  /* 江河水脉：连续撕纸水面与浅色浪纹 */
  riverInside = H.__waterTool ? null : null;
  H.__riverPoly = RIVER;
  const waterTool = H._water;
  /* printGround 的 tools 中没有暴露给闭包外部，这里用同样的撕纸层序手绘 */
  torn(RIVER.map(([x,z]) => [x * 1.045 + .5, z * 1.1 - .5]), C.riverRim);
  torn(RIVER, C.river, 'rgba(238,246,236,.85)');
  const deepRiver = RIVER.map(([x,z]) => [x * .965 - .45, z * .82 - 1.3]);
  torn(deepRiver, rgba(C.riverDeep, .78), 'rgba(0,0,0,0)');
  g.save();
  g.strokeStyle = rgba(C.foam, .86); g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = -38 + gr() * 32, z = -30 + gr() * 8.5, len = .55 + gr() * 1.0;
    g.lineWidth = (.08 + gr() * .05) * ppu;
    g.beginPath(); g.moveTo(X(x - len / 2), Z(z)); g.quadraticCurveTo(X(x), Z(z - .22), X(x + len / 2), Z(z)); g.stroke();
  }
  g.restore();

  /* S 形纸路：浅色主体、蓝灰毛边、内部细碎纸屑 */
  torn(bandOf(ROUTE.pts, 1.72), C.pathFringe, 'rgba(246,242,226,.72)');
  torn(bandOf(ROUTE.pts, 1.42), C.path, 'rgba(255,251,238,.92)');
  g.save();
  for (let i = 0; i < ROUTE.pts.length; i += 2) {
    const [x, z] = ROUTE.pts[i];
    const [nx, nz] = ROUTE.pts[Math.min(ROUTE.pts.length - 1, i + 1)];
    const tx = nx - x, tz = nz - z, n = Math.hypot(tx, tz) || 1, px = -tz / n, pz = tx / n;
    for (let k = 0; k < 3; k++) {
      const off = (gr() - .5) * 2.2, along = gr() * 1.2;
      const xx = x + px * off + tx / n * along, zz = z + pz * off + tz / n * along;
      g.fillStyle = gr() < .55 ? rgba(C.pathGrit, .42) : rgba('#fffaf0', .75);
      g.beginPath(); g.ellipse(X(xx), Z(zz), (.08 + gr() * .08) * ppu, .06 * ppu, gr() * 3, 0, 7); g.fill();
    }
  }
  g.restore();

  /* 雪粒、草籽、朱砂路标集中成簇 */
  drifts((px, py) => {
    const dark = gr() < .5;
    g.fillStyle = dark ? rgba(C.snowDeep, .42) : rgba('#ffffff', .78);
    g.beginPath(); g.arc(px, py, 1.1 + gr() * 1.8, 0, 7); g.fill();
  }, { n: 170 });

  /* 古舆图罗盘 */
  const rx = 1.5, rz = -21;
  g.save(); g.translate(X(rx), Z(rz));
  g.strokeStyle = rgba(C.ink, .2); g.fillStyle = rgba(C.seal, .55); g.lineWidth = .11 * ppu;
  for (const r of [3.7, 2.5, 1.3]) { g.beginPath(); g.arc(0, 0, r * ppu, 0, 7); g.stroke(); }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, l = (i % 2 ? 3.1 : 4.2) * ppu;
    g.beginPath(); g.moveTo(Math.cos(a) * .4 * ppu, Math.sin(a) * .4 * ppu);
    g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.stroke();
    if (i % 2 === 0) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a + .16) * 2.5 * ppu, Math.sin(a + .16) * 2.5 * ppu);
      g.lineTo(Math.cos(a) * 3.2 * ppu, Math.sin(a) * 3.2 * ppu); g.closePath(); g.fill();
    }
  }
  g.restore();

  /* 路线方向小朱砂印 */
  for (const [x, z, text] of [[-22,7,'山'],[5,-11,'城'],[-6,-30,'水'],[-24,-39,'卷'],[-1,-53,'图']]) {
    g.save(); g.translate(X(x), Z(z));
    g.strokeStyle = rgba(C.seal, .5); g.lineWidth = .12 * ppu; g.strokeRect(-.75 * ppu, -.75 * ppu, 1.5 * ppu, 1.5 * ppu);
    g.fillStyle = rgba(C.seal, .48); g.font = `700 ${1.05 * ppu}px "Songti SC",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 0, .04 * ppu); g.restore();
  }
});

await __yieldFrame();
/* ---------------- 轮廓与印刷：全部由本世界自己设计 ---------------- */
const peakPts = (w, h, lean=.12) => {
  const p = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 1; i < 24; i++) {
    const t = i / 24, x = w / 2 - t * w, k = Math.max(0, 1 - Math.abs(x / (w / 2) - lean));
    p.push([x, h * Math.pow(k, 1.42) * (.94 + .06 * Math.sin(t * 14))]);
  }
  p.push([-w / 2, 0]);
  return P2.roughen(p, rnd, .08);
};
const pinePts = (w, h) => P2.fromDrawing((g) => {
  D.rect(g, -w * .075, 0, w * .15, h * .66, .04);
  for (let k = 0; k < 4; k++) {
    const ww = w * (.54 - k * .095), y = h * (.13 + k * .185);
    D.poly(g, [[-ww / 2, y], [0, y + h * .34], [ww / 2, y]]);
  }
}, { w, h, name:'snow pine' });
const rockPts = (w, h) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes:4, depth:.11 }), rnd, .07);
const bushPts = (w, h) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes:9, depth:.16 }), rnd, .06);
const reedPts = (w, h) => P2.roughen([
  [-w * .45, 0], [w * .45, 0], [w * .34, h * .56], [w * .27, h * .34],
  [w * .16, h * .86], [w * .08, h * .38], [0, h], [-w * .1, h * .42],
  [-w * .21, h * .82], [-w * .3, h * .36], [-w * .39, h * .58],
], rnd, .035);
const lanternPts = (w, h) => P2.fromDrawing((g) => {
  D.rect(g, -w * .12, 0, w * .24, h * .16, .03);
  D.rect(g, -w * .055, h * .14, w * .11, h * .56, .025);
  D.rect(g, -w * .26, h * .62, w * .52, h * .27, .08);
  D.poly(g, [[-w * .34, h * .86], [0, h], [w * .34, h * .86]]);
}, { w, h, name:'stone lamp' });
const stelePts = (w, h) => P2.fromDrawing((g) => {
  D.rect(g, -w * .44, 0, w * .88, h * .12, .04);
  D.rect(g, -w * .36, h * .1, w * .72, h * .78, .08);
  D.ell(g, 0, h * .83, w * .36, h * .14);
}, { w, h, name:'stele' });
const bannerPts = (w, h) => P2.fromDrawing((g) => {
  D.rect(g, -w * .055, 0, w * .11, h, .025);
  D.poly(g, [[w * .04, h * .9], [w * .68, h * .84], [w * .61, h * .38], [w * .45, h * .2], [w * .04, h * .3]]);
}, { w, h, name:'border banner' });
const boatPts = (w, h) => P2.fromDrawing((g) => {
  D.poly(g, [[-w * .52, h * .2], [w * .48, h * .2], [w * .34, 0], [-w * .35, 0]]);
  D.rect(g, -w * .025, h * .17, w * .05, h * .66);
  D.poly(g, [[w * .02, h * .37], [w * .02, h * .82], [w * .42, h * .27]]);
}, { w, h, name:'river boat' });
const scrollPts = (w, h) => P2.fromDrawing((g) => {
  D.rect(g, -w * .34, h * .14, w * .68, h * .7, .08);
  D.ell(g, -w * .35, h * .49, w * .1, h * .16);
  D.ell(g, w * .35, h * .49, w * .1, h * .16);
  D.rect(g, -w * .095, 0, w * .19, h * .2, .03);
}, { w, h, name:'map scroll' });
const sealPts = () => P2.shape.roundedRect(1.42, 1.42, .12, 8);
const cloudPts = (w, h) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes:7, depth:.19 }), rnd, .06);

const paintMountain = (P) => {
  const { box, g, U } = P;
  P.gradient(shade(C.mountainLit, .05), shade(C.mountainDark, -.04), .42); P.felt(.85);
  P.layer((gg) => {
    const cx = (box.x0 + box.x1) / 2, cap = box.y0 + box.h * .63;
    gg.beginPath(); gg.moveTo(cx - box.w * .31, cap); gg.lineTo(cx - box.w * .14, box.y0 + box.h * .91);
    gg.lineTo(cx + box.w * .02, box.y1); gg.lineTo(cx + box.w * .18, box.y0 + box.h * .87);
    gg.lineTo(cx + box.w * .34, cap + box.h * .02); gg.lineTo(cx + box.w * .14, cap + box.h * .08);
    gg.lineTo(cx - box.w * .02, cap + box.h * .02); gg.lineTo(cx - box.w * .16, cap + box.h * .1); gg.closePath(); gg.fill();
  }, C.snow, { lip:.8, depth:.75 });
  P.layer((gg) => {
    gg.beginPath(); gg.moveTo(box.x0 + box.w * .57, box.y0 + box.h * .46); gg.lineTo(box.x1, box.y0);
    gg.lineTo(box.x0 + box.w * .55, box.y0); gg.closePath(); gg.fill();
  }, shade(C.mountainDark, -.20), { lip:.42, depth:.64 });
  P.marks('tick', { color: shade(C.mountainDark, -.35), alpha:.32, size:.055, angle:.9, region:box, density:.6 });
  P.innerShade(shade(C.mountainDark, -.55), { alpha:.34, blurPx:10 });
};
const paintPine = (P) => {
  const { box, g, U } = P;
  P.gradient(C.pineDark, C.pine, .46); P.felt(.8);
  for (let k = 0; k < 4; k++) {
    const y = box.y0 + box.h * (.12 + k * .18), ww = box.w * (.9 - k * .155), cx = (box.x0 + box.x1) / 2;
    P.layer((gg) => {
      gg.beginPath(); gg.moveTo(cx, y + box.h * .33); gg.lineTo(cx - ww / 2, y); gg.lineTo(cx + ww / 2, y); gg.closePath(); gg.fill();
    }, k % 2 ? shade(C.pine, -.04) : C.pine, { lip:.72, depth:.73 });
    P.layer((gg) => {
      gg.beginPath(); gg.moveTo(cx, y + box.h * .31); gg.lineTo(cx - ww * .31, y + box.h * .14);
      gg.lineTo(cx - ww * .13, y + box.h * .18); gg.lineTo(cx, y + box.h * .29);
      gg.lineTo(cx + ww * .14, y + box.h * .17); gg.lineTo(cx + ww * .32, y + box.h * .13); gg.closePath(); gg.fill();
    }, C.snow, { lip:.82, depth:.78 });
  }
  P.marks('hatch', { color: rgba(C.ink, .38), alpha:.5, size:.055, angle:.55, region:{ x0:box.x0 + box.w*.14, x1:box.x1 - box.w*.14, y0:box.y0, y1:box.y1 } });
  P.innerShade(shade(C.pineDark, -.5), { alpha:.32, blurPx:9 });
};
const paintRock = (P) => {
  const { box, U } = P;
  P.gradient(shade(C.stone, .18), C.stoneDark, .45); P.felt(.9);
  P.layer((g) => {
    g.beginPath(); g.moveTo(box.x0 + box.w * .52, box.y0); g.lineTo(box.x1, box.y0);
    g.lineTo(box.x0 + box.w * .74, box.y0 + box.h * .74); g.lineTo(box.x0 + box.w * .46, box.y0 + box.h * .58); g.closePath(); g.fill();
  }, C.stoneDark, { lip:.45, depth:.66 });
  P.layer((g) => {
    g.beginPath(); g.moveTo(box.x0 + box.w * .12, box.y0 + box.h * .73);
    g.quadraticCurveTo(box.x0 + box.w * .34, box.y1 + .1, box.x0 + box.w * .58, box.y0 + box.h * .82);
    g.lineTo(box.x0 + box.w * .48, box.y0 + box.h * .68); g.lineTo(box.x0 + box.w * .3, box.y0 + box.h * .75); g.closePath(); g.fill();
  }, C.snow, { lip:.78, depth:.76 });
  P.marks('dot', { color: rgba(C.ink, .32), alpha:.45, size:.04, density:.55, region:box });
};
const paintBush = (P) => {
  const { box } = P;
  P.gradient(shade(C.pineLight, .08), C.pineDark, .42); P.felt(.95);
  P.layer((g) => {
    g.beginPath(); g.ellipse(box.x0 + box.w * .48, box.y0 + box.h * .6, box.w * .24, box.h * .25, -.15, 0, 7); g.fill();
    g.beginPath(); g.ellipse(box.x0 + box.w * .67, box.y0 + box.h * .67, box.w * .17, box.h * .18, .1, 0, 7); g.fill();
  }, C.snow, { lip:.68, depth:.76 });
  P.marks('dot', { color: rgba(C.seal, .65), alpha:.6, size:.055, density:.22, region:box });
  P.innerShade(shade(C.pineDark, -.5), { alpha:.3, blurPx:8 });
};
const paintReed = (P) => {
  const { box } = P;
  P.gradient(shade(C.tealLight, .1), shade(C.tealDark, -.05), .5); P.felt(.7);
  for (let i = 0; i < 5; i++) P.layer((g) => {
    const x = box.x0 + box.w * (.2 + i * .15), top = box.y0 + box.h * (.62 + (i % 3) * .12);
    g.beginPath(); g.ellipse(x, top, box.w * .045, box.h * .09, .1, 0, 7); g.fill();
  }, C.sealDark, { lip:.45, depth:.68 });
  P.innerShade(shade(C.tealDark, -.4), { alpha:.24, blurPx:7 });
};
const paintLantern = (P) => {
  const { box, g } = P;
  P.gradient(shade(C.stone, .12), C.stoneDark, .55); P.felt(.7);
  P.marks('brick', { color: rgba(C.ink, .45), alpha:.44, size:.07, region:{ ...box, y1:box.y0 + box.h * .38 } });
  P.layer((g) => g.fillRect(box.x0 + box.w * .25, box.y0 + box.h * .62, box.w * .5, box.h * .25), C.lamp, { lip:.86, depth:.83 });
  P.glow((gc) => gc.fillRect(box.x0 + box.w * .3, box.y0 + box.h * .66, box.w * .4, box.h * .17));
  P.layer((g) => g.fillRect(box.x0 + box.w * .18, box.y0 + box.h * .54, box.w * .64, box.h * .07), C.woodDark, { lip:.55, depth:.85 });
  P.innerShade(shade(C.stoneDark, -.5), { alpha:.26, blurPx:7 });
};
const paintStele = (P) => {
  const { box, g } = P;
  P.gradient(shade(C.stone, .14), C.stoneDark, .48); P.felt(.9);
  P.layer((g) => g.fillRect(box.x0 + box.w * .29, box.y0 + box.h * .27, box.w * .42, box.h * .52), C.seal, { lip:.75, depth:.78 });
  P.layer((g) => g.fillRect(box.x0 + box.w * .37, box.y0 + box.h * .38, box.w * .26, box.h * .26), C.gold, { lip:.68, depth:.84 });
  P.marks('tick', { color: rgba(C.ink, .4), alpha:.45, size:.05, angle:1.2, region:box, density:.5 });
  P.innerShade(shade(C.stoneDark, -.45), { alpha:.28, blurPx:8 });
};
const paintBanner = (P) => {
  const { box, g } = P;
  P.gradient(shade(C.wood, .05), C.woodDark, .55); P.felt(.8);
  const x0 = box.x0 + box.w * .12, x1 = box.x1, y0 = box.y0 + box.h * .3, y1 = box.y0 + box.h * .92;
  P.layer((g) => g.fillRect(x0, y0, x1 - x0, y1 - y0), C.seal, { lip:.82, depth:.73 });
  P.layer((g) => g.fillRect(x0 + (x1 - x0) * .18, y0 + (y1 - y0) * .2, (x1 - x0) * .22, (y1 - y0) * .58), C.gold, { lip:.65, depth:.8 });
  P.marks('stripe', { color: rgba(C.paper, .6), alpha:.65, size:.08, region:{ x0, x1, y0, y1 } });
  P.innerShade(shade(C.sealDark, -.42), { alpha:.3, blurPx:8 });
};
const paintBoat = (P) => {
  const { box, g } = P;
  P.gradient(shade(C.wood, .1), C.woodDark, .52); P.felt(.85);
  P.layer((g) => {
    const x0 = box.x0 + box.w * .52, x1 = box.x1 - box.w * .08;
    g.beginPath(); g.moveTo(x0, box.y0 + box.h * .37); g.lineTo(x0, box.y0 + box.h * .84); g.lineTo(x1, box.y0 + box.h * .29); g.closePath(); g.fill();
  }, C.paper, { lip:.77, depth:.74 });
  P.layer((g) => g.fillRect(box.x0 + box.w * .13, box.y0 + box.h * .22, box.w * .7, box.h * .055), C.teal, { lip:.68, depth:.82 });
  P.marks('plank', { color: rgba(C.ink, .4), alpha:.45, size:.06, region:box });
  P.innerShade(shade(C.woodDark, -.45), { alpha:.28, blurPx:7 });
};
const paintScroll = (P) => {
  const { box, g } = P;
  P.gradient("#f5ead2", "#d9c7a5", .45); P.felt(.85);
  P.layer((g) => g.fillRect(box.x0 + box.w * .17, box.y0 + box.h * .23, box.w * .23, box.h * .58), C.book, { lip:.72, depth:.74 });
  P.layer((g) => {
    g.beginPath(); g.arc(box.x0 + box.w * .15, box.y0 + box.h * .52, box.w * .075, 0, 7); g.fill();
    g.beginPath(); g.arc(box.x0 + box.w * .85, box.y0 + box.h * .52, box.w * .075, 0, 7); g.fill();
  }, C.gold, { lip:.74, depth:.82 });
  P.marks('stripe', { color: rgba(C.ink, .22), alpha:.5, size:.055, region:{ x0:box.x0 + box.w*.2, x1:box.x1 - box.w*.16, y0:box.y0 + box.h*.3, y1:box.y0 + box.h*.76 } });
  P.innerShade("#6b5840", { alpha:.25, blurPx:8 });
};
const paintSeal = (P) => {
  const { box, g } = P;
  P.gradient(shade(C.seal, .08), C.sealDark, .42); P.felt(.7);
  P.layer((g) => {
    const x = (box.x0 + box.x1) / 2, y = (box.y0 + box.y1) / 2, r = Math.min(box.w, box.h) * .31;
    g.strokeStyle = C.gold; g.lineWidth = Math.max(2, box.w * .045);
    g.strokeRect(x - r, y - r, r * 2, r * 2);
    g.beginPath(); g.moveTo(x - r * .6, y + r * .45); g.lineTo(x, y - r * .58); g.lineTo(x + r * .6, y + r * .45);
    g.moveTo(x - r * .38, y + r * .08); g.lineTo(x + r * .38, y + r * .08); g.stroke();
  }, C.gold, { lip:.82, depth:.8 });
  P.marks('dot', { color: rgba(C.paper, .42), alpha:.55, size:.04, density:.35, region:box });
};
const paintCloud = (P) => {
  const { box } = P;
  P.gradient("#fffaf0", "#d8e0e1", .42); P.felt(.9);
  P.layer((g) => {
    g.beginPath(); g.ellipse(box.x0 + box.w * .52, box.y0 + box.h * .68, box.w * .24, box.h * .2, 0, 0, 7); g.fill();
  }, "#f7f4eb", { lip:.72, depth:.76 });
  P.innerShade("#7f909f", { alpha:.2, blurPx:10 });
};

const makeWallPaint = ({ base, beam=C.woodDark, trim=C.teal, windows=2, brick=false, lattice=false }) => (P) => {
  const { box, g } = P;
  P.gradient(shade(base, .09), shade(base, -.10), .48); P.felt(.9);
  if (brick) P.marks('brick', { color: rgba(shade(base, -.5), .64), alpha:.55, size:.075, region:box });
  else P.marks('plank', { color: rgba(shade(base, -.38), .46), alpha:.48, size:.065, vertical:true, region:box });
  P.layer((g) => {
    g.fillRect(box.x0, box.y0, box.w, box.h * .11);
    g.fillRect(box.x0, box.y0 + box.h * .51, box.w, box.h * .065);
    g.fillRect(box.x0, box.y0 + box.h * .86, box.w, box.h * .075);
  }, beam, { lip:.76, depth:.76 });
  for (let i = 0; i < windows; i++) {
    const ww = Math.min(box.w * .16, box.h * .24), wh = Math.min(box.h * .25, ww * 1.35);
    const x = box.x0 + box.w * (i + 1) / (windows + 1) - ww / 2, y = box.y0 + box.h * .59;
    P.layer((g) => g.fillRect(x - ww * .12, y - wh * .12, ww * 1.24, wh * 1.24), beam, { lip:.6, depth:.8 });
    P.layer((g) => g.fillRect(x, y, ww, wh), C.lamp, { lip:.74, depth:.84 });
    P.glow((gc) => gc.fillRect(x + ww * .08, y + wh * .08, ww * .84, wh * .84));
    if (lattice) P.draw((g) => {
      g.strokeStyle = rgba(beam, .8); g.lineWidth = Math.max(1, ww * .06);
      g.beginPath(); g.moveTo(x + ww * .5, y); g.lineTo(x + ww * .5, y + wh);
      g.moveTo(x, y + wh * .5); g.lineTo(x + ww, y + wh * .5); g.stroke();
    });
  }
  P.innerShade(shade(base, -.58), { alpha:.3, blurPx:10 });
};
const paintRoof = ({ base=C.cityRoof, dark=C.cityRoofDark, snow=true }) => (P) => {
  const { box, g } = P;
  P.gradient(shade(base, .11), shade(base, -.12), .42); P.felt(.8);
  P.marks('scallop', { color: rgba(dark, .7), alpha:.62, size:.12, region:box });
  P.layer((g) => g.fillRect(box.x0, box.y0 + box.h * .12, box.w, box.h * .055), dark, { lip:.55, depth:.68 });
  P.layer((g) => g.fillRect(box.x0, box.y0 + box.h * .47, box.w, box.h * .045), dark, { lip:.5, depth:.72 });
  if (snow) P.layer((g) => g.fillRect(box.x0 + box.w * .08, box.y1 - box.h * .15, box.w * .84, box.h * .11), C.snow, { lip:.85, depth:.84 });
  P.innerShade(shade(dark, -.52), { alpha:.3, blurPx:9 });
};
const paintGable = ({ base=C.cityWall, dark=C.woodDark }) => (P) => {
  const { box } = P;
  P.gradient(shade(base, .07), shade(base, -.1), .45); P.felt(.8);
  P.marks('plank', { color: rgba(dark, .55), alpha:.55, size:.07, vertical:true, region:box });
  P.innerShade(shade(base, -.55), { alpha:.28, blurPx:9 });
};
const paintGateFront = (P) => {
  const { box, g } = P;
  P.gradient("#778684", "#515f61", .45); P.felt(.85);
  P.marks('brick', { color: rgba(C.ink, .52), alpha:.58, size:.105, region:box });
  P.layer((g) => {
    g.fillRect(box.x0, box.y0 + box.h * .76, box.w, box.h * .07);
    g.fillRect(box.x0 + box.w * .12, box.y0 + box.h * .39, box.w * .055, box.h * .45);
    g.fillRect(box.x1 - box.w * .175, box.y0 + box.h * .39, box.w * .055, box.h * .45);
  }, C.woodDark, { lip:.7, depth:.76 });
  for (const x of [box.x0 + box.w * .23, box.x1 - box.w * .23]) {
    const ww = box.w * .1, wh = box.h * .17, y = box.y0 + box.h * .52;
    P.layer((g) => g.fillRect(x - ww * .65, y - wh * .18, ww * 1.3, wh * 1.36), C.woodDark, { lip:.65, depth:.8 });
    P.layer((g) => g.fillRect(x - ww * .46, y, ww * .92, wh), C.lamp, { lip:.78, depth:.86 });
    P.glow((gc) => gc.fillRect(x - ww * .38, y + wh * .08, ww * .76, wh * .84));
  }
  P.layer((g) => g.fillRect(box.x0 + box.w * .34, box.y0 + box.h * .84, box.w * .32, box.h * .095), C.book, { lip:.75, depth:.84 });
  P.layer((g) => g.fillRect(box.x0 + box.w * .4, box.y0 + box.h * .86, box.w * .2, box.h * .04), C.gold, { lip:.7, depth:.88 });
  P.innerShade("#1d2f33", { alpha:.32, blurPx:10 });
};

/* ---------------- 共享印刷与放置 ---------------- */
const PINES = Array.from({ length: 4 }, (_, i) => {
  const w = 4.0 + i * .35, h = 6.1 + i * .48;
  return { pts:pinePts(w, h), paint:paintPine, material:null };
});
PINES.forEach((p) => { p.material = H.printed(p.pts, p.paint, { res:.78, cross:true }); });
const PEAKS = Array.from({ length: 3 }, (_, i) => {
  const pts = peakPts(11 + i * 2.4, 8.2 + i * 1.3, .1 + i * .04);
  return { pts, material:H.printed(pts, paintMountain, { res:.7 }) };
});
const ROCKS = Array.from({ length: 3 }, (_, i) => {
  const pts = rockPts(3.1 + i * .5, 1.7 + i * .23);
  return { pts, material:H.printed(pts, paintRock, { res:.8 }) };
});
const BUSHES = Array.from({ length: 3 }, (_, i) => {
  const pts = bushPts(3.2 + i * .45, 1.65 + i * .18);
  return { pts, material:H.printed(pts, paintBush, { res:.8 }) };
});
const REEDS = [{ pts:reedPts(2.2, 2.8), material:null }];
REEDS[0].material = H.printed(REEDS[0].pts, paintReed, { res:.8, cross:false });
const LANTERN = { pts:lanternPts(1.25, 3.25), material:null };
LANTERN.material = H.printed(LANTERN.pts, paintLantern, { res:.8, cross:true });
const STELE = { pts:stelePts(1.7, 3.6), material:null };
STELE.material = H.printed(STELE.pts, paintStele, { res:.8, cross:'half' });
const BANNER = { pts:bannerPts(1.5, 4.4), material:null };
BANNER.material = H.printed(BANNER.pts, paintBanner, { res:.76, cross:true });
const BOAT = { pts:boatPts(3.4, 2.2), material:null };
BOAT.material = H.printed(BOAT.pts, paintBoat, { res:.8 });
const SCROLL = { pts:scrollPts(4.2, 2.7), material:null };
SCROLL.material = H.printed(SCROLL.pts, paintScroll, { res:.85 });
const CLOUD = { pts:cloudPts(7.8, 2.25), material:null };
CLOUD.material = H.printed(CLOUD.pts, paintCloud, { res:.65 });
const SEALM = { pts:sealPts(), material:null };
SEALM.material = H.printed(SEALM.pts, paintSeal, { res:1, cross:false });

function placeVariant(arr, x, z, { scale=1, yaw=null, cross=false, sway=.5, solid=0, rise=1 } = {}) {
  const v = arr[0] || arr;
  const sx = scale * (arr.length > 1 ? .92 + rnd() * .16 : 1);
  const yy = yaw === null ? null : yaw + (rnd() - .5) * .16;
  return H.popup(v.pts, null, { x, z, yaw:yy, scale:sx, cross, materials:v.material, sway, solid, order:rise });
}
function placePine(x, z, scale=1) {
  const v = PINES[Math.floor(rnd() * PINES.length)];
  return H.popup(v.pts, null, { x, z, scale, cross:true, materials:v.material, sway:.75, solid:.36 * scale });
}
function placePeak(x, z, scale=1, yaw=0) {
  const v = PEAKS[Math.floor(rnd() * PEAKS.length)];
  return H.popup(v.pts, null, { x, z, scale, yaw, materials:v.material, order:.2 });
}
function placeRock(x, z, scale=1) {
  const v = ROCKS[Math.floor(rnd() * ROCKS.length)];
  return H.popup(v.pts, null, { x, z, scale, materials:v.material, sway:0, solid:.34 * scale });
}
function placeBush(x, z, scale=1) {
  const v = BUSHES[Math.floor(rnd() * BUSHES.length)];
  return H.popup(v.pts, null, { x, z, scale, materials:v.material, sway:.55 });
}
function placeReed(x, z, scale=1) {
  return H.popup(REEDS[0].pts, null, { x, z, scale, materials:REEDS[0].material, sway:.8 });
}
function placeLantern(x, z, scale=1) {
  const h = H.popup(LANTERN.pts, null, { x, z, scale, cross:true, materials:LANTERN.material, sway:.12, solid:.22 * scale });
  H.glowing(h.group); H.lamp(x, 2.3 * scale, z, .85 * scale, 9); return h;
}
function placeBanner(x, z, scale=1, yaw=0) {
  return H.popup(BANNER.pts, null, { x, z, yaw, scale, cross:true, materials:BANNER.material, sway:.66, solid:.16 * scale });
}
function placeStele(x, z, scale=1, yaw=0) {
  return H.popup(STELE.pts, null, { x, z, yaw, scale, cross:'half', materials:STELE.material, sway:0, solid:.34 * scale });
}
function placeCloud(x, z, scale=1, yaw=0) {
  return H.popup(CLOUD.pts, null, { x, z, yaw, scale, materials:CLOUD.material, sway:.18, order:.05 });
}

/* ---------------- 折叠建筑 ---------------- */
const CHIMNEYS = [];
function addHouse(x, z, { w=4.8, d=3.8, h=3.2, roofH=2.1, yaw=0, style='city', seed=1 } = {}) {
  const roofBase = style === 'city' ? C.cityRoof : style === 'river' ? C.teal : C.cityRoof;
  const roofDark = style === 'city' ? C.cityRoofDark : style === 'river' ? C.tealDark : C.woodDark;
  const wallBase = style === 'city' ? C.cityWall : style === 'river' ? C.book : C.wallCool;
  const wallPaint = makeWallPaint({ base:wallBase, beam:C.woodDark, trim:C.teal, windows:w > 4.3 ? 2 : 1, brick:style !== 'city', lattice:style === 'river' });
  const node = boxFold({
    w, d, wallH:h, roofH, paper:H.paper, seed,
    paints:{
      front:wallPaint,
      gable:paintGable({ base:wallBase, dark:C.woodDark }),
      roof:paintRoof({ base:roofBase, dark:roofDark, snow:true }),
    },
    print:H.cardOpts(x, z, 1, null, .72),
  });
  const handle = H.popup(null, null, { node, height:h + roofH, x, z, yaw, solid:Math.max(w, d) * .38 });
  H.glowing(handle.group);
  CHIMNEYS.push([x + .8, h + roofH * .72, z - .25]);
  return handle;
}
function addPavilion(x, z, { r=3.15, h=5.0, roofH=2.6, yaw=0, seed=31, kind='book' } = {}) {
  const wallBase = kind === 'book' ? C.book : C.teal;
  const roofBase = kind === 'book' ? C.sealDark : C.cityRoof;
  const w=r*1.95, d=r*1.62;
  const node = boxFold({
    w, d, wallH:h, roofH, overhang:.28, paper:H.paper, seed,
    paints:{
      front:makeWallPaint({ base:wallBase, beam:C.woodDark, trim:C.gold, windows:3, lattice:true }),
      gable:paintGable({ base:shade(wallBase, -.06), dark:C.woodDark }),
      roof:paintRoof({ base:roofBase, dark:shade(roofBase, -.28), snow:true }),
    },
    print:H.cardOpts(x, z, 1, null, .72),
  });
  const handle = H.popup(null, null, { node, height:h + roofH, x, z, yaw, solid:Math.min(w, d) * .42 });
  H.glowing(handle.group);
  return handle;
}
function addWall(x, z, { w=8, d=1.7, h=2.5, yaw=0, seed=41 } = {}) {
  const node = boxFold({
    w, d, wallH:h, roofH:.48, overhang:.1, paper:H.paper, seed,
    paints:{
      front:makeWallPaint({ base:C.stone, beam:C.stoneDark, trim:C.snow, windows:0, brick:true }),
      gable:paintGable({ base:C.stone, dark:C.stoneDark }),
      roof:paintRoof({ base:C.stoneDark, dark:shade(C.stoneDark, -.22), snow:true }),
    },
    print:H.cardOpts(x, z, 1, null, .7),
  });
  const handle = H.popup(null, null, { node, height:h, x, z, yaw, solid:Math.min(w, d) * .58 });
  return handle;
}

/* ---------------- 第一段：雪山门阙 ---------------- */
const GATE = new H.THREE.Group();
{
  const arch = [[-1.55, 0], [1.55, 0], [1.55, 3.05], [1.03, 3.78], [0, 4.3], [-1.03, 3.78], [-1.55, 3.05]];
  const gateNode = boxFold({
    w:8.6, d:4.4, wallH:5.8, roofH:2.55, overhang:.34, paper:H.paper, seed:71,
    paints:{ front:paintGateFront, gable:paintGable({ base:C.stone, dark:C.woodDark }), roof:paintRoof({ base:C.tealDark, dark:"#21363b", snow:true }) },
    holes:{ front:[arch] }, print:H.cardOpts(-22, 1.5, 1, null, .7),
  });
  const gate = H.popup(null, null, { node:gateNode, height:8.35, x:-22, z:1.5, yaw:.04 });
  H.glowing(gate.group);
  placeLantern(-27.0, 3.1, 1.15); placeLantern(-17.0, 3.1, 1.15);
  placeBanner(-30.2, 4.8, 1.02, .12); placeBanner(-13.8, 4.3, 1.0, -.12);
  placeStele(-29.0, -2.6, 1.02, .16); placeStele(-14.6, -3.0, .92, -.12);
  for (const [x,z,s] of [[-36,8,1.15],[-33,1,1.05],[-35,-6,1.28],[-10,5,.92],[-7,-3,1.08],[-37,-12,1.18],[-9,-9,.96],[4,4,1.15]]) placePine(x,z,s);
  for (const [x,z,s] of [[-31,8,.9],[-31,-7,1.05],[-13,-7,.86],[-39,3,1.1],[-5,8,.82]]) placeRock(x,z,s);
  for (const [x,z,s] of [[-34,4,.92],[-28,-8,.88],[-12,2,.82],[-6,2,1.02],[-39,-3,.96],[2,1,.9]]) placeBush(x,z,s);
  for (const [x,z,s] of [[-16,8,1.1],[-25,7.5,.95],[-38,1,1.2]]) placeReed(x,z,s);
  for (const [x,z,s,yaw] of [[-43,-31,1.25,0],[-31,-37,1.1,.1],[-18,-51,.8,-.1],[-44,2,1.45,-.1],[-38,-16,1.1,.08]]) placePeak(x,z,s,yaw);
}

await __yieldFrame();
/* ---------------- 第二段：古都街坊 ---------------- */
{
  addHouse(10.2, -18.0, { w:5.3, d:4.1, h:3.55, roofH:2.2, yaw:.14, style:'city', seed:101 });
  addHouse(27.2, -15.4, { w:4.7, d:3.8, h:3.2, roofH:2.05, yaw:-.19, style:'city', seed:103 });
  addHouse(28.0, -25.6, { w:5.1, d:4.0, h:3.45, roofH:2.25, yaw:.18, style:'city', seed:107 });
  addHouse(8.7, -28.2, { w:4.4, d:3.5, h:3.05, roofH:1.95, yaw:-.12, style:'city', seed:109 });
  addWall(6.0, -20.5, { w:7.2, d:1.45, h:2.25, yaw:.46, seed:113 });
  addWall(24.4, -10.5, { w:8.0, d:1.45, h:2.3, yaw:.08, seed:115 });
  for (const [x,z,s] of [[6.4,-12.8,.95],[13.0,-23.5,1.05],[22.0,-25.0,1.0],[30.4,-19.3,.95],[16.2,-9.1,.92],[3.8,-22.3,.9]]) {
    const h = H.popup(SCROLL.pts, null, { x, z, scale:s, materials:SCROLL.material, yaw:(rnd()-.5)*.35, sway:.25 });
  }
  for (const [x,z] of [[6.8,-15.2],[18.2,-20.4],[30.0,-10.6],[12.5,-27.2],[25.0,-29.5]]) placeLantern(x,z,.95);
  for (const [x,z,y] of [[3.7,-11.8,.12],[11.2,-23,.18],[29.7,-19.6,-.15],[19.0,-8.3,.2]]) placeBanner(x,z,.94,y);
  for (const [x,z,s] of [[3.5,-18,1.05],[32.5,-24.5,1.12],[4.8,-31,1.08],[31.2,-8.2,.92],[17.2,-32.0,1.12],[35.0,-29.2,1.2]]) placePine(x,z,s);
  for (const [x,z,s] of [[5.5,-24.0,.8],[32.4,-18.2,.9],[5.0,-14.3,.76],[34.0,-10.0,.95]]) placeRock(x,z,s);
  for (const [x,z,s] of [[8.5,-24.6,.82],[25.6,-27.2,.8],[33.4,-21.5,.9],[7.2,-9.8,.76]]) placeBush(x,z,s);
}

await __yieldFrame();
/* ---------------- 第三段：江河水脉 ---------------- */
{
  const riverPoly = RIVER;
  /* 水量边界按撕纸内缩近似阻挡，纸桥无需跨过路线 */
  const inRiver = (x, z) => {
    let c = false;
    for (let i = 0, j = riverPoly.length - 1; i < riverPoly.length; j = i++) {
      const [xi, zi] = riverPoly[i], [xj, zj] = riverPoly[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  walk.block((x, z) => inRiver(x, z));
  for (const [x,z,s,yaw] of [[-34,-23.4,.92,.1],[-27,-22.6,.82,-.12],[-19,-25.2,.88,.16],[-12,-28.2,.76,-.08]]) {
    H.popup(BOAT.pts, null, { x, z, scale:s, yaw, materials:BOAT.material, sway:.42, order:.8 });
  }
  for (const [x,z,s] of [[-39,-20.5,1.0],[-31,-18.8,.9],[-23,-19.4,1.04],[-15,-21.2,1.08],[-8,-25.4,.94],[-4,-32.2,1.05],[-16,-33.0,1.0],[-27,-30.1,1.06],[-38,-27.8,.92]]) placeReed(x,z,s);
  for (const [x,z,s] of [[-36,-27.8,1.0],[-25,-31.1,1.12],[-10,-34.5,.92],[-2,-27.5,.84],[-31,-34.0,1.18],[-4,-19.0,.92]]) placeRock(x,z,s);
  for (const [x,z,s] of [[-38,-17.2,.95],[-29,-17.2,.78],[-19,-17.5,.88],[-7,-22.0,.8],[-10,-35.8,.85],[-32,-32.8,1.0],[-3,-17.2,.9]]) placeBush(x,z,s);
  for (const [x,z,s] of [[-37,-29.8,1.12],[-29,-34.5,1.05],[-19,-35.8,1.15],[-4,-21.2,.95],[4,-27.0,1.06],[-33,-13.4,1.08]]) placePine(x,z,s);
  addPavilion(-33.2, -23.0, { r:2.65, h:4.2, roofH:2.25, yaw:.12, seed:131, kind:'river' });
  for (const [x,z] of [[-29.0,-30.5],[-8.0,-33.7]]) placeLantern(x,z,.94);
  for (const [x,z,s,yaw] of [[-44,-48,1.25,0],[-21,-57,1.1,.1],[18,-58,1.28,-.08],[-45,-39,1.0,.06],[39,-49,1.3,.08]]) placePeak(x,z,s,yaw);
  for (const [x,z,s] of [[-40,-45,1.05],[-5,-58,1.12],[36,-53,1.2]]) placeCloud(x,z,s);
}

await __yieldFrame();
/* ---------------- 第四段：边关书阁 ---------------- */
let bookPavilion = null;
{
  addWall(-38.2, -42.4, { w:9.6, d:1.9, h:2.75, yaw:.08, seed:151 });
  addWall(-10.0, -43.4, { w:8.8, d:1.9, h:2.65, yaw:-.08, seed:153 });
  addWall(-35.2, -36.2, { w:8.2, d:1.65, h:2.35, yaw:1.12, seed:155 });
  bookPavilion = addPavilion(6.8, -51.2, { r:3.45, h:5.25, roofH:2.75, yaw:-.12, seed:157, kind:'book' });
  for (const [x,z,s,y] of [[6.8,-54.3,1.06,-.06],[-27.5,-41.2,1.0,.08],[-9.8,-48.6,.96,-.08],[-18.8,-54.6,.92,.04]]) placeBanner(x,z,s,y);
  for (const [x,z,s,y] of [[-28.8,-47.0,1.05,.1],[-19.8,-51.8,1.0,-.08],[-7.2,-50.2,.98,.04],[12.2,-48.5,.94,-.06]]) placeStele(x,z,s,y);
  for (const [x,z,s] of [[-40,-52,1.2],[-37,-47,1.05],[-34,-55,1.32],[-12,-56,1.1],[-4,-60,1.22],[13,-57,1.26],[18,-46,1.02],[25,-55,1.2],[30,-47,1.08]]) placePine(x,z,s);
  for (const [x,z,s] of [[-36,-49,1.05],[-22,-56,1.0],[-13,-40,1.05],[-2,-44,1.02],[16,-48,.96],[24,-50,1.08]]) placeRock(x,z,s);
  for (const [x,z,s] of [[-32,-51,.88],[-25,-55,.86],[-18,-42,.82],[-6,-45,.86],[1,-49,.9],[12,-46,.78],[20,-53,.86]]) placeBush(x,z,s);
  /* 终点图匣 */
  const atlasScroll = H.popup(SCROLL.pts, null, { x:-0.6, z:-58.2, scale:1.42, materials:SCROLL.material, yaw:.02, sway:.2, order:.7 });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    H.popup(SEALM.pts, null, { x:-0.6 + Math.sin(a) * 2.0, z:-57.7 + Math.cos(a) * .6, scale:.44, materials:SEALM.material, order:.8 + i * .01 });
  }
  for (const [x,z] of [[-6.0,-53.5],[4.0,-56.2]]) placeLantern(x,z,.98);
}

await __yieldFrame();
/* 通用远景山峰与底边大构件：把镜头四周补满 */
for (const [x,z,s,yaw] of [[-49,-58,1.55,0],[-36,-61,1.45,.05],[-21,-63,1.25,0],[-5,-64,1.3,-.04],[12,-63,1.35,.04],[29,-62,1.45,0],[45,-58,1.55,-.05],[52,-43,1.25,.08],[-52,-37,1.25,-.06]]) placePeak(x,z,s,yaw);
for (const [x,z,s,yaw] of [[-50,-47,1.2,0],[-43,-56,1.25,0],[-27,-60,1.05,0],[20,-62,1.15,0],[38,-57,1.35,0],[50,-50,1.35,0]]) placeCloud(x,z,s,yaw);
for (const [x,z,s] of [[-49,-7,1.7],[-46,10,1.5],[48,7,1.6],[51,-14,1.65],[45,-34,1.45],[-48,-57,1.45],[48,-58,1.45]]) placePine(x,z,s);

/* ---------------- 青衫探路者：13 张卡片的 3D 纸偶 ---------------- */
function makeScholar() {
  const root = new H.THREE.Group(), body = new H.THREE.Group(); root.add(body);
  const PROFILE = -Math.PI / 2, T = .05, GAP = .03, SIDE = .01;
  const card = ([pts, paint], seed, { x=0, y=0, z=0, ry=0, parent=body, back='mirror', name='', cut=null }={}) => {
    const m = makeCard(pts, { paint, paper:H.paper, thickness:T, edgeWidth:.04, pxPerUnit:64, seed, back, folds:[], geomPts:cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e,[x,y]) => ({ x0:Math.min(e.x0,x), x1:Math.max(e.x1,x), y0:Math.min(e.y0,y), y1:Math.max(e.y1,y) }), { x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k=1) => [[lo,1],[hi,-1]].reduce((poly,[v,s]) => {
    const out=[], ok=p=>s*(p[k]-v)>=0;
    poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length];if(ok(a))out.push(a);if(ok(a)!==ok(b)){const t=(v-a[k])/(b[k]-a[k]);out.push(k?[a[0]+(b[0]-a[0])*t,v]:[v,a[1]+(b[1]-a[1])*t]);}});
    return out;
  }, pts);
  const plain = c => P => { P.gradient(P2.shade(c,.08), P2.shade(c,-.1), .5); P.felt(); P.innerShade(P2.shade(c,-.5), { alpha:.25, blurPx:8 }); };
  const robe='#456c72', robeSide='#365b62', collar='#f0e4c9', cap='#233c44', trousers='#354a56', skin='#efd5b3', hair='#2c2521', sash='#b84833';
  const Z={ cap:.16, face:.08, body:0, legs:-.16 };
  const torso = P2.drawnPiece((g,ink) => {
    g.fillStyle=ink(robe); D.rect(g,-.38,0,.76,1.3,.22);
    g.fillStyle=ink(collar); D.poly(g,[[-.27,1.3],[.27,1.3],[.1,1.08],[-.1,1.08]]);
    g.fillStyle=ink(sash); D.rect(g,-.39,.47,.78,.14,.03);
    g.fillStyle=ink(C.gold,'print'); D.ell(g,.02,.54,.045,.045);
    g.fillStyle=ink('#30565c','print'); D.rect(g,-.28,.72,.17,.24,.04); D.rect(g,.11,.78,.16,.18,.04);
    g.fillStyle=ink(C.gold,'print'); D.ell(g,-.19,.89,.035,.035); D.ell(g,.19,.75,.035,.035);
    g.fillStyle=ink('#24474e','print'); D.rect(g,-.38,.16,.76,.04); D.rect(g,-.02,.18,.04,.28);
  }, { w:.85,h:1.32,name:'robe front' });
  const torsoY=.78, tx=ext(torso), torsoTop=torsoY+tx.y1;
  card(torso,401,{ y:torsoY,z:Z.body,back:plain(P2.shade(robe,-.08)),name:'robe front' });
  const sidePiece = P2.drawnPiece((g,ink)=>{
    g.fillStyle=ink(robeSide); D.rect(g,-.24,0,.48,1.26,.18);
    g.fillStyle=ink(sash,'print'); D.rect(g,-.25,.47,.5,.13,.03);
    g.fillStyle=ink('#24464d','print'); D.rect(g,-.02,.06,.04,1.1);
  },{ w:.55,h:1.32,name:'robe side' });
  const TORSO=.32, sideZ=behind(sidePiece,Z.body), bodyBack=Z.body-T/2-GAP-TORSO;
  card(sidePiece,402,{ y:.8,z:sideZ,ry:PROFILE,name:'robe side',cut:band(sidePiece[0],bodyBack-sideZ,9,0) });
  const legFront=i=>P2.drawnPiece((g,ink)=>{ g.fillStyle=ink(trousers); D.rect(g,-.1,.18,.2,.8,.05); g.fillStyle=ink('#1f2c32'); D.rect(g,-.12,0,.24,.22,.07); g.fillStyle=ink(C.gold,'print'); D.rect(g,-.1,.69,.2,.035); },{w:.3,h:1,name:`leg ${i}`});
  const legSide=i=>P2.drawnPiece((g,ink)=>{ g.fillStyle=ink(P2.shade(trousers,-.08)); D.rect(g,-.1,.18,.2,.8,.05); g.fillStyle=ink('#1f2c32'); D.rect(g,-.1,0,.3,.22,.08); },{w:.45,h:1,name:`leg ${i} side`});
  const hipX=ext(legFront(0)).x1+T/2+SIDE;
  const legs=[-hipX,hipX].map((x,i)=>{
    const hip=new H.THREE.Group();hip.position.set(x,.95,Z.legs);body.add(hip);
    const side=legSide(i);card(legFront(i),410+i,{y:-.97,parent:hip,name:`leg ${i}`});
    card(side,420+i,{y:-.97,z:behind(side,0),ry:PROFILE,parent:hip,name:`leg ${i} side`});return hip;
  });
  const face=P2.drawnPiece((g,ink)=>{
    g.fillStyle=ink(skin);D.ell(g,0,.38,.36,.38);
    g.fillStyle=ink(hair,'print');D.rect(g,-.3,.5,.6,.12,.06);
    g.fillStyle=ink('#291d18','print');D.ell(g,-.12,.35,.04,.05);D.ell(g,.12,.35,.04,.05);
    g.fillStyle=ink('#d5906a','print');D.ell(g,-.22,.27,.018,.018);D.ell(g,.22,.27,.018,.018);
    g.fillStyle=ink('#783e35','print');D.rect(g,-.065,.17,.13,.028,.012);
  },{w:.8,h:.8,name:'face'});
  card(face,404,{y:1.9,z:Z.face,back:plain(hair),name:'face'});
  const capY=2.45, headY=1.88;
  const headSide=P2.drawnPiece((g,ink)=>{
    g.fillStyle=ink(P2.shade(skin,-.04));D.ell(g,0,.38,.34,.38);
    g.fillStyle=ink(hair);D.ell(g,-.12,.44,.24,.32);
    g.fillStyle=ink('#dcb391','print');D.ell(g,.02,.36,.06,.08);
    g.fillStyle=ink('#291d18','print');D.ell(g,.22,.35,.03,.045);
  },{w:.75,h:.8,name:'head side'});
  const headSideZ=behind(headSide,Z.face), headBack=headSideZ+ext(headSide).x0;
  card(headSide,405,{y:headY,z:headSideZ,ry:PROFILE,name:'head side',cut:band(headSide[0],torsoTop+GAP-headY,capY-GAP-headY)});
  const capPiece=c=>P2.drawnPiece((g,ink)=>{
    g.fillStyle=ink(c);D.rect(g,-.3,0,.6,.3,.13);
    g.fillStyle=ink(C.gold,'print');D.rect(g,-.32,.05,.64,.07,.02);
    g.fillStyle=ink(shade(c,.15));D.ell(g,0,.32,.16,.1);
    g.fillStyle=ink(C.seal,'print');D.rect(g,.1,.03,.05,.28,.02);
  },{w:.74,h:.5,name:'scholar cap'});
  card(capPiece(cap),406,{y:capY,z:Z.cap,name:'cap'});
  const capSide=capPiece(shade(cap,-.05));card(capSide,407,{y:capY,z:behind(capSide,Z.face),ry:PROFILE,name:'cap side'});
  const armArt=(c,name)=>P2.drawnPiece((g,ink)=>{ g.fillStyle=ink(c);D.rect(g,-.1,.14,.2,.66,.09);g.fillStyle=ink(collar);D.rect(g,-.1,.12,.2,.09,.04);g.fillStyle=ink(skin);D.ell(g,0,.08,.09,.08); },{w:.3,h:.85,name});
  const shoulderX=tx.x1+ext(armArt(robe,'arm')).x1+SIDE;
  const arms=[-shoulderX,shoulderX].map((x,i)=>{
    const sh=new H.THREE.Group();sh.position.set(x,2.0,Z.body);body.add(sh);
    const side=armArt(robeSide,`arm ${i} side`);
    card(armArt(robe,`arm ${i}`),430+i,{y:-.8,parent:sh,name:`arm ${i}`});
    card(side,440+i,{y:-.8,z:behind(side,0),ry:PROFILE,parent:sh,name:`arm ${i} side`});return sh;
  });
  const legLen=.97*1.25, stepLen=1.2, R=stepLen/(2*legLen);
  const leg=(ph,gait)=>{const u=(ph/Math.PI)%2,A=gait*R;if(u>=1)return A*(3-2*u);const e=u*u*(3-2*u);return A*(2*e-1);};
  root.userData.stride=(walked,gait)=>{
    const ph=walked/stepLen*Math.PI,l0=leg(ph,gait),l1=leg(ph+Math.PI,gait);
    legs[0].rotation.x=-l0;legs[1].rotation.x=-l1;
    arms[0].rotation.x=l0*.64;arms[1].rotation.x=l1*.64;
    body.position.y=Math.abs(Math.sin(ph))*.045*gait;
  };
  return root;
}
const scholarDoll=makeScholar();
const hero=H.popup(null,null,{ node:scholarDoll,height:3.15,x:10,z:13.3,scale:1.24,sway:.16,order:0 });
H.setHero(hero,{ stride:scholarDoll.userData.stride, step:1.2 });

/* ---------------- 四枚山河印与交互 ---------------- */
const SEAL_DEFS=[
  { id:'山', name:'山印', place:'雪山门阙', x:-28.6, z:-.4 },
  { id:'城', name:'城印', place:'古都街坊', x:29.2, z:-19.8 },
  { id:'水', name:'水印', place:'江河水脉', x:-14.2, z:-32.8 },
  { id:'卷', name:'卷印', place:'边关书阁', x:-29.4, z:-48.4 },
];
function loadSeals() {
  try { const a=JSON.parse(localStorage.getItem('snowgate.paper.seals')||'[]'); return new Set(Array.isArray(a)?a:[]); }
  catch(e){ return new Set(); }
}
const collected=loadSeals();
for (const s of SEAL_DEFS) {
  H.popup(SEALM.pts,null,{
    x:s.x,z:s.z,scale:1.12,yaw:(rnd()-.5)*.26,materials:SEALM.material,sway:.12,
    order:.95,
  });
  s.handle=H.hinges[H.hinges.length-1];
  H.popup(stelePts(2.2,2.4),paintStele,{x:s.x,z:s.z-.2,scale:.78,yaw:(rnd()-.5)*.18,sway:0,solid:.25,order:.9});
}

await __yieldFrame();
/* ---------------- 纸上生命 ---------------- */
const life=createLife({scene:H.scene,camera:H.camera,heroHeight:H.heroHeight,seed:73,wind:[.58,.18]});
life.fallers({ count:64, cut:'flake', colors:['#f8f3e8','#e8edf0','#cfdbe3'], size:[.17,.32], fall:[.52,1.0], wind:.42, land:7 });
life.flock({ size:4, every:28, cross:16, height:3.5, colors:['#f7f1e6','#ced9df'], day:1, night:.25 });
life.puffs({ at:CHIMNEYS.slice(0,8), perEmitter:2, life:4.2, rise:.42, size:[.18,.4], drift:.28, colors:['#f5eee0','#e6e7e1'] });
life.cloudShadows({ count:3, size:[12,21], alpha:.105, speed:.48, color:'#4e6077' });

/* ---------------- HUD / 印章交互 ---------------- */
const loadingEl=document.getElementById('paperLoading');
const promptEl=document.getElementById('paperPrompt');
const toastEl=document.getElementById('paperToast');
const completeEl=document.getElementById('paperComplete');
const hintBtn=document.getElementById('paperHint');
const hintPanel=document.getElementById('paperHintPanel');
const hintList=document.getElementById('paperHintList');
const HINT_KEY='snowgate.paper.hint.used';
const SEAL_HINTS={
  山:'藏在雪山门阙左侧的折纸门楼与石灯旁。',
  城:'在古都街坊东侧，红墙屋檐与市集纸旗之间。',
  水:'位于江河水脉西岸，跨过纸桥后靠左寻找。',
  卷:'藏在边关书阁最深处，烽台与旗幡附近。',
};
let hintUsed=false;
try{hintUsed=localStorage.getItem(HINT_KEY)==='1';}catch(e){hintUsed=false;}
let toastTimer=0, lastPrompt=-1;
function toast(text){
  toastEl.textContent=text;toastEl.classList.add('on');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('on'),1700);
}
function saveSeals(){
  try{localStorage.setItem('snowgate.paper.seals',JSON.stringify([...collected]));}catch(e){}
}
function syncHud(){
  document.querySelectorAll('.seal-slot[data-seal]').forEach(el=>el.classList.toggle('on',collected.has(el.dataset.seal)));
  const done=collected.size===SEAL_DEFS.length;
  completeEl.classList.toggle('on',done && !sessionStorage.getItem('snowgate.paper.stay'));
  syncHintButton();
}
function syncHintButton(){
  if(!hintBtn)return;
  const done=collected.size===SEAL_DEFS.length;
  hintBtn.disabled=done||hintUsed;
  hintBtn.textContent=done?'已集齐':(hintUsed?'已提示':'提示');
  hintBtn.title=done?'四枚山河印已全部集齐':(hintUsed?'本次提示机会已使用':'查看山河印位置指引（每位玩家一次）');
}
function compassWord(dx,dz){
  const angle=Math.atan2(dx,-dz)*180/Math.PI;
  const index=((Math.round(angle/45)%8)+8)%8;
  return ['北','东北','东','东南','南','西南','西','西北'][index];
}
function buildHintMarkup(){
  const p=hero.group.position;
  return SEAL_DEFS.map(s=>{
    const done=collected.has(s.id);
    let detail;
    if(done){
      detail=s.place+' · 已经取得';
    }else{
      const dx=s.x-p.x,dz=s.z-p.z;
      const distance=Math.max(1,Math.round(Math.hypot(dx,dz)));
      detail=s.place+' · 从当前位置向'+compassWord(dx,dz)+'约 '+distance+' 米。'+SEAL_HINTS[s.id];
    }
    return '<div class="paper-hint-row'+(done?' done':'')+'">'+
      '<span class="hint-seal">'+s.id+'</span>'+
      '<div><b>'+s.name+' · '+s.place+'</b><span>'+detail+'</span></div></div>';
  }).join('');
}
function useHint(){
  if(hintUsed||collected.size===SEAL_DEFS.length)return false;
  hintUsed=true;
  try{localStorage.setItem(HINT_KEY,'1');}catch(e){}
  hintList.innerHTML=buildHintMarkup();
  hintPanel.classList.add('on');
  hintPanel.setAttribute('aria-hidden','false');
  syncHintButton();
  return true;
}
function closeHint(){
  hintPanel.classList.remove('on');
  hintPanel.setAttribute('aria-hidden','true');
}
function nearestSeal(max=5.2){
  const p=hero.group.position;let best=null,bd=max;
  for(const s of SEAL_DEFS){if(collected.has(s.id))continue;const d=Math.hypot(p.x-s.x,p.z-s.z);if(d<bd){bd=d;best=s;}}
  return best;
}
function updatePrompt(){
  const s=nearestSeal();
  const key=s?s.id:'';
  if(key===lastPrompt)return;lastPrompt=key;
  if(s){promptEl.querySelector('span').textContent='盖下【'+s.name+'】 · '+s.place;promptEl.classList.add('on');}
  else promptEl.classList.remove('on');
}
function collectNearest(){
  if(collected.size===SEAL_DEFS.length){completeEl.classList.remove('hidden');completeEl.classList.add('on');return true;}
  const s=nearestSeal();
  if(!s){toast('再靠近山河印一些');return false;}
  collected.add(s.id);saveSeals();
  try{H.fold(s.handle,false,0);}catch(e){}
  syncHud();updatePrompt();
  const done=collected.size===SEAL_DEFS.length;
  if(done){
    try{
      localStorage.setItem('snowgate.atlas.route.paper','1');
      localStorage.setItem('snowgate.atlas.unlocked','1');
      sessionStorage.removeItem('snowgate.paper.stay');
    }catch(e){}
    toast('四印集齐 · 江山图卷已展');
    setTimeout(()=>completeEl.classList.add('on'),650);
  }else toast('得印 · '+s.id+'　'+collected.size+' / 4');
  return true;
}
function openAtlas(){
  try{
    localStorage.setItem('snowgate.paper.seals',JSON.stringify(SEAL_DEFS.map(s=>s.id)));
    localStorage.setItem('snowgate.atlas.route.paper','1');
    localStorage.setItem('snowgate.atlas.unlocked','1');
    sessionStorage.setItem('snowgate.atlas.from','paper');
  }catch(e){}
  if(window.SnowgateNav) window.SnowgateNav.go('../atlas.html?from=paper');
  else location.href='../atlas.html?from=paper';
}
document.getElementById('btnFoldPaper').addEventListener('click',()=>window.__papercraft?.toggle?.());
promptEl.addEventListener('click',collectNearest);
hintBtn.addEventListener('click',useHint);
document.getElementById('paperHintClose').addEventListener('click',closeHint);
document.getElementById('paperHintConfirm').addEventListener('click',closeHint);
hintPanel.addEventListener('click',e=>{if(e.target===hintPanel)closeHint();});
/* 手机触控：虚拟摇杆 + 盖印按钮 */
const paperStick=document.getElementById('paperStick');
const paperKnob=document.getElementById('paperKnob');
const paperInteract=document.getElementById('paperInteract');
let paperStickPointer=null;
function updatePaperStick(e){
  const r=paperStick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(e.clientX-cx)/(r.width*.42),dy=(e.clientY-cy)/(r.height*.42);
  const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;}
  paperKnob.style.transform=`translate(calc(-50% + ${(dx*34).toFixed(1)}px), calc(-50% + ${(dy*34).toFixed(1)}px))`;
  window.__papercraft?.steer?.(Math.abs(dx)>.15?dx:0,Math.abs(dy)>.15?dy:0);
}
function clearPaperStick(){
  paperStickPointer=null;paperStick.classList.remove('active');
  paperKnob.style.transform='translate(-50%,-50%)';
  window.__papercraft?.steer?.(null,null);
}
paperStick.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation();paperStickPointer=e.pointerId;paperStick.classList.add('active');
  try{paperStick.setPointerCapture(e.pointerId);}catch(_){}
  updatePaperStick(e);
});
paperStick.addEventListener('pointermove',e=>{
  if(e.pointerId!==paperStickPointer)return;
  e.preventDefault();e.stopPropagation();updatePaperStick(e);
});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])paperStick.addEventListener(evt,e=>{
  if(paperStickPointer!==null&&e.pointerId!==paperStickPointer)return;
  e.preventDefault();e.stopPropagation();clearPaperStick();
});
paperInteract.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();collectNearest();});
document.getElementById('btnOpenAtlas').addEventListener('click',openAtlas);
document.getElementById('btnStayPaper').addEventListener('click',()=>{
  try{sessionStorage.setItem('snowgate.paper.stay','1');}catch(e){}
  completeEl.classList.remove('on');
});
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&hintPanel.classList.contains('on')){closeHint();return;}
  if(e.code==='KeyE'&&!e.repeat)collectNearest();
});

H.onStep((time,dt)=>{
  life.update(dt,H.target);
  if(Math.floor(time*8)!==Math.floor((time-.016)*8)){updatePrompt();}
});
H.onRestart(()=>life.reset(H.target));
life.reset(H.target);

/* ---------------- 启动 ---------------- */
if(flags.TEST){
  placePine(-16.5,-.2,1.05);placeLantern(-19.2,1.2,1.05);placeStele(-22.4,-.2,.9);
}
await __yieldFrame();
H.start();
for(const s of SEAL_DEFS){if(collected.has(s.id)){try{H.fold(s.handle,false,0);}catch(e){}}}
syncHud();lastPrompt=-1;updatePrompt();
requestAnimationFrame(()=>{
  setTimeout(()=>loadingEl.classList.add('done'),260);
  setTimeout(()=>{loadingEl.style.display='none';},1200);
});

window.__paperRoute={
  seals:SEAL_DEFS, collected, collectNearest, openAtlas,
  useHint, closeHint, get hintUsed(){return hintUsed;},
  get hero(){return hero.group.position;},
  completeAll(){
    for(const s of SEAL_DEFS)if(!collected.has(s.id))collected.add(s.id);
    saveSeals();localStorage.setItem('snowgate.atlas.route.paper','1');localStorage.setItem('snowgate.atlas.unlocked','1');
    for(const s of SEAL_DEFS){try{H.fold(s.handle,false,0);}catch(e){}}
    syncHud();updatePrompt();return collected.size;
  },
  guide:{ points:ROUTE.pts, seals:SEAL_DEFS.map(s=>({id:s.id,x:s.x,z:s.z})) },
  ready:true,
};
