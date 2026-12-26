import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildBody } from './car/body';
import { CarModel } from './car/model';
import { carById } from './car/specs';
import type { CarId } from './career/rules';
import { city } from './world/light';

const W = 360, H = 180;
/** Taken this much larger and shrunk, for smooth edges. */
const FINER = 2;

/**
 * Pictures of cars for the showroom, all taken from the same spot, so that a bigger car looks bigger.
 * The plainer body of the traffic is built for it: it takes a tenth of the time and looks the same this small.
 * One is taken a frame, once it is on the screen, with the game's own renderer, just before the frame is drawn over it.
 */
export class CarPictures {
  private done = new Map<string, HTMLCanvasElement>(); private queue: { id: CarId; color: number; to: HTMLCanvasElement }[] = [];
  private studio: { scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null;
  constructor(private renderer: THREE.WebGLRenderer) {}
  /** The picture is empty at first and appears within a few frames. */
  of(id: CarId, color: number): HTMLCanvasElement {
    const key = `${id} ${color}`; let c = this.done.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; this.done.set(key, c); this.queue.push({ id, color, to: c }); }
    return c;
  }
  /** Takes the next picture that is waiting on the screen, so that a long list costs only what is looked at. */
  update() {
    if (!this.queue.length) return;
    const i = this.queue.findIndex(({ to }) => { const { top, bottom } = to.getBoundingClientRect(); return to.isConnected && bottom > 0 && top < innerHeight; }); if (i < 0) return;
    const [next] = this.queue.splice(i, 1);
    const r = this.renderer, { scene, camera } = (this.studio ??= this.build()), spec = carById(next.id), car = new CarModel(spec, next.color, buildBody(spec, false)), night = city.night.value, exposure = r.toneMappingExposure, view = r.getViewport(new THREE.Vector4()), target = r.getRenderTarget();
    // A small or blurred-down window may be smaller than the picture.
    const full = r.domElement, w = Math.min(W * FINER, full.width, full.height * (W / H)), h = (w * H) / W, k = r.getPixelRatio();
    city.night.value = 0; r.toneMappingExposure = 1; scene.add(car.group); r.setRenderTarget(null); r.setViewport(0, 0, w / k, h / k); r.render(scene, camera);
    const g = next.to.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(full, 0, full.height - h, w, h, 0, 0, W, H);
    scene.remove(car.group); city.night.value = night; r.toneMappingExposure = exposure; r.setViewport(view); r.setRenderTarget(target);
    car.group.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } });
  }
  private build() {
    const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.renderer); scene.background = new THREE.Color(0x31525a); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose();
    const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(4, 7, 5); scene.add(sun);
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, q = g.createRadialGradient(64, 64, 20, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(6, 2.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })));
    const camera = new THREE.PerspectiveCamera(16, W / H, 0.1, 50); camera.position.set(6.6, 2.1, 6.2); camera.lookAt(0, 0.62, 0); return { scene, camera };
  }
}
