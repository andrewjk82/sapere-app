import * as T from 'three';
import { createHero } from './model.js';

// Share one context across the shop, profile, roster, and live buddy.
// Static thumbnails release their geometry immediately after painting.
let renderer;
const scene = new T.Scene();
scene.add(new T.HemisphereLight(0xfffaff, 0xd7c5fc, 1.65));
for (const [x, y, z, i] of [
  [4, 6, 5, 2],
  [-4, 3, -3, 3],
]) {
  const light = new T.DirectionalLight(0xfff5ef, i);
  light.position.set(x, y, z);
  scene.add(light);
}
// Bound thumbnail work per frame; live previews retain their own frame loop.
const queue = new Set();
let scheduled = false;
function drain(now) {
  scheduled = false;
  const start = performance.now();
  for (const draw of queue) {
    queue.delete(draw);
    draw(now);
    if (performance.now() - start > 7) break;
  }
  if (queue.size) schedule();
}
function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(drain);
}
const camera = new T.OrthographicCamera();
export function mount(
  canvas,
  { look, view, mood, active, interactive, guard, rear, walkPet },
  fallback,
) {
  let model,
    frame,
    closed = false,
    visible = false,
    yaw = rear ? Math.PI : -0.14,
    drag = null,
    last = -100;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = active && !reduced;
  const context = canvas.getContext('2d');
  const closeup = view === 'head' && look.species !== 'flame';
  const size = interactive ? 720 : active ? 272 : 160;
  const start = performance.now();
  function release() {
    queue.delete(draw);
    model?.dispose();
    model = null;
    cancelAnimationFrame(frame);
  }
  function draw(now) {
    if (closed || !visible) return;
    if (animate) frame = requestAnimationFrame(draw);
    if (now - last < (drag === null ? 33 : 15)) return;
    last = now;
    try {
      if (!renderer) renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      if (renderer.getContext().isContextLost()) throw Error('WebGL context lost');
      if (!model) model = createHero(look, mood, guard);
      const t = animate ? (now - start) / 1000 : 1;
      const win = mood === 'cheer' ? (reduced ? 1 : Math.sin(Math.PI * Math.min(1, t / 1.25)) ** 2) : 0;
      model.update(t, win, animate && (walkPet || interactive) && view !== 'head');
      model.root.rotation.y = yaw;
      const tall = look.head !== 'none';
      // The wardrobe has no victory jump. Reserve extra room only for wide flight paths.
      const stage = interactive && view === 'full' && mood !== 'cheer';
      const flying = ['bee', 'dragon', 'owl', 'unicorn'].includes(look.pet);
      const normalRadius = stage
        ? Math.max(tall ? 2.79 : 2.52, flying ? 2.96 : look.pet !== 'none' || look.back !== 'none' ? 2.67 : 0)
        : (closeup ? (tall ? 1.79 : 1.39) : view === 'head' ? 2.22 : tall ? 2.94 : 2.65)
          + (interactive && look.pet !== 'none' ? 0.29 : 0);
      const wide = look.species === 'flame' && look.flameWing && look.flameWing !== 'none';
      const radius = wide ? Math.max(normalRadius, 2.86) : normalRadius;
      Object.assign(camera, { left: -radius, right: radius, top: radius, bottom: -radius });
      camera.updateProjectionMatrix();
      const y = stage ? (tall ? 0.39 : 0.12) : closeup ? (tall ? 1.31 : 1.11) : 0.22;
      camera.position.set(0, y + 0.69, 9);
      camera.lookAt(0, y, 0);
      if (renderer.domElement.width !== size) renderer.setSize(size, size, false);
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      scene.add(model.root);
      try {
        renderer.render(scene, camera);
      } finally {
        scene.remove(model.root);
      }
      context.clearRect(0, 0, size, size);
      context.drawImage(renderer.domElement, 0, 0);
      if (!animate && !interactive) release();
    } catch (error) {
      release();
      closed = true;
      fallback(error);
    }
  }
  const invalidate = () => {
    if (!animate && visible) {
      cancelAnimationFrame(frame);
      last = -100;
      frame = requestAnimationFrame(draw);
    }
  };
  if (interactive) {
    canvas.onpointerdown = (e) => {
      drag = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (drag !== null) {
        yaw += (e.clientX - drag) * 0.014;
        drag = e.clientX;
        invalidate();
      }
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
    canvas.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
        e.preventDefault();
        yaw = e.key === 'Home' ? 0 : yaw + (e.key === 'ArrowLeft' ? -0.28 : 0.28);
        invalidate();
      }
    };
    canvas.ondblclick = () => {
      yaw = 0;
      invalidate();
    };
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !closed) {
      cancelAnimationFrame(frame);
      last = -100;
      if (active) frame = requestAnimationFrame(draw);
      else {
        queue.add(draw);
        schedule();
      }
    } else release();
  });
  observer.observe(canvas);
  return () => {
    closed = true;
    observer.disconnect();
    release();
    canvas.onpointerdown =
      canvas.onpointermove =
      canvas.onlostpointercapture =
      canvas.onkeydown =
      canvas.ondblclick =
        null;
  };
}
