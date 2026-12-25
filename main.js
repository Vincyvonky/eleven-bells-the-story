// Loads three.js and the two add-ons, turns the scanned models into plain lit materials, then starts the game scripts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { N8AOPass } from 'n8ao';
window.THREE = THREE; window.N8AOPass = N8AOPass;
window.loadProps = async tick => {
  const L = new GLTFLoader(), out = {}, simple = m => { // sheen, transmission and clearcoat are more than a match can show
    const glass = m.transmission > 0 || /glass/i.test(m.name), o = new THREE.MeshStandardMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, aoMap: m.aoMap, color: m.color, roughness: m.roughness, metalness: Math.min(m.metalness, .3), alphaTest: m.alphaTest, side: m.side, transparent: m.transparent || glass, opacity: glass ? .3 : 1, vertexColors: m.vertexColors, alphaMap: m.alphaMap });
    if (m.normalScale) o.normalScale.copy(m.normalScale); if (glass) { o.depthWrite = false; o.map = null; o.color.setRGB(.06, .065, .06); o.roughness = .08; } if (o.map) o.map.anisotropy = 6; if (/Lamp|Metal|mesh_0/i.test(m.name) && !glass) o.color.multiplyScalar(1.1); if (o.transparent && !glass) { o.alphaTest = .5; o.transparent = false; } o.shadowSide = THREE.DoubleSide; return House.lit(o); };
  const cib = window.createImageBitmap; window.createImageBitmap = undefined; // take the plain <img> path: the page may not fetch blob: addresses
  await Promise.all(['sofa', 'form', 'lamp', 'cup', 'plant', 'vase', 'sconce', 'chair', 'pouf'].map(n => L.parseAsync(Uint8Array.from(atob(MODELS[n]), c => c.charCodeAt(0)).buffer, '').then(g => { const kill = []; g.scene.traverse(o => { if (/firefly/i.test(o.name) || o.isLight) kill.push(o); if (o.isMesh) o.material = simple(o.material); }); kill.forEach(o => o.removeFromParent()); out[n] = g.scene; }).catch(e => console.warn('model ' + n, e)).then(tick)));
  window.createImageBitmap = cib; return out;
};
for (const f of ['models.js', 'creature-mesh.js', 'you-mesh.js', 'probes.js', 'motion.js', 'scans.js', 'creature.js', 'you.js', 'gore.js', 'victim.js', 'flesh.js', 'world.js', 'sound.js', 'tale.js', 'game.js']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => f === 'probes.js' ? ok() : no(Error(f)); document.body.append(s); });
