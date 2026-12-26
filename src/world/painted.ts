import * as THREE from 'three';

/** Gives a geometry a colour of its own, so that parts of many colours can be merged under one material. */
export function paint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex); n.deleteAttribute('uv');
  n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); return n;
}
/** A painted box: length along x, height, width along z, and its centre. */
export const box = (l: number, h: number, w: number, x: number, y: number, z: number, hex: number) => paint(new THREE.BoxGeometry(l, h, w).translate(x, y, z), hex);
