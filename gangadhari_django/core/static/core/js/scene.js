import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";

const barFill = document.querySelector("#loader .bar-fill");

function finishLoading() {
  if (barFill) barFill.style.width = "100%";
  clearTimeout(window.__loaderFailSafe);
  setTimeout(() => window.__hideLoader && window.__hideLoader(), 300);
}

// Everything below can fail for reasons that have nothing to do with our
// code (CDN blocked, no WebGL, corrupt model, offline). None of that should
// ever leave someone staring at the loader — catch it and reveal the page.
try {
  const canvas = document.getElementById("hero-canvas");

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090705, 0.045);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0.3, 9);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // ---- lighting: temple-fire palette ----
  const key = new THREE.PointLight(0xffb066, 220, 40, 2);
  key.position.set(4, 5, 6);
  scene.add(key);

  const ember = new THREE.PointLight(0xff5a1a, 140, 30, 2);
  ember.position.set(-5, -2, 4);
  scene.add(ember);

  const rim = new THREE.PointLight(0xc9a24d, 90, 30, 2);
  rim.position.set(0, -4, -5);
  scene.add(rim);

  const ambient = new THREE.AmbientLight(0x2a1c10, 1.1);
  scene.add(ambient);

  // ---- ember particles ----
  const particleCount = 260;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xff8a3d,
    size: 0.045,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  let gada = null;
  let targetRotY = 0;
  let pointerX = 0;
  let pointerY = 0;

  const loader = new OBJLoader();
  const modelBase = window.STATIC_BASE || "./";
  loader.load(
    `${modelBase}assets/models/gada.obj`,
    (object) => {
      try {
        const box = new THREE.Box3().setFromObject(object);
        const size = new THREE.Vector3();
        box.getSize(size);

        const maxAxis = Math.max(size.x, size.y, size.z) || 1;
        const scale = 5.6 / maxAxis;

        // Apply scale + rotation FIRST, then measure where the model
        // actually ended up and recenter — measuring/centering before
        // rotating gets it wrong whenever the mesh isn't symmetric around
        // its own local origin (true here: mace head at one end, handle
        // at the other), which was pushing the model out of frame.
        object.scale.setScalar(scale);
        object.rotation.z = Math.PI;
        object.rotation.x = 0.08;
        object.updateMatrixWorld(true);

        const centeredBox = new THREE.Box3().setFromObject(object);
        const center = new THREE.Vector3();
        centeredBox.getCenter(center);
        object.position.sub(center);

        object.traverse((child) => {
          if (child.isMesh) {
            child.material = new THREE.MeshStandardMaterial({
              color: 0xc9a24d,
              metalness: 0.92,
              roughness: 0.32,
              emissive: 0x2a1002,
              emissiveIntensity: 0.4,
            });
            child.castShadow = false;
          }
        });

        gada = object;
        scene.add(object);
      } catch (err) {
        console.error("Gada model loaded but failed to prepare", err);
      }
      finishLoading();
    },
    (xhr) => {
      if (barFill) {
        // If the server doesn't report a content-length, lengthComputable
        // is false and we'd otherwise sit at 0% the whole time — nudge the
        // bar forward anyway so it reads as "working", not "frozen".
        const pct = xhr.lengthComputable
          ? Math.min(96, (xhr.loaded / xhr.total) * 100)
          : Math.min(90, parseFloat(barFill.style.width || "0") + 6);
        barFill.style.width = pct + "%";
      }
    },
    (err) => {
      console.error("Could not load gada.obj", err);
      finishLoading();
    }
  );

  window.addEventListener("pointermove", (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  // ---- scroll behavior: shrink the full-screen hero gada into a small
  // floating orb that follows the page, spinning a little faster as you
  // scroll. On narrow screens it just fades out instead, so it never sits
  // over content thumbs need to tap. ----
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroEl = document.querySelector(".hero");
  const BADGE = { size: 92, margin: 28 };
  let scrollSpin = 0;
  let lastScrollY = window.scrollY;
  let curRect = { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight, radius: 0 };

  function heroHeight() {
    return heroEl ? heroEl.offsetHeight : window.innerHeight;
  }

  function targetRect(progress) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const badgeLeft = vw - BADGE.size - BADGE.margin;
    const badgeTop = vh - BADGE.size - BADGE.margin;
    return {
      top: lerp(0, badgeTop, progress),
      left: lerp(0, badgeLeft, progress),
      width: lerp(vw, BADGE.size, progress),
      height: lerp(vh, BADGE.size, progress),
      radius: lerp(0, 50, progress),
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function scrollProgress() {
    const denom = Math.max(1, heroHeight() * 0.75);
    return Math.min(1, Math.max(0, window.scrollY / denom));
  }

  const isNarrow = () => window.innerWidth < 700;

  window.addEventListener("scroll", () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    if (!reduceMotion) scrollSpin += dy * 0.0016;
  }, { passive: true });

  window.addEventListener("resize", () => {
    curRect = targetRect(scrollProgress());
  });

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    if (gada) {
      targetRotY += reduceMotion ? 0.0015 : 0.0035;
      gada.rotation.y = targetRotY + scrollSpin + pointerX * 0.25;
      gada.position.y = reduceMotion ? 0 : Math.sin(t * 0.6) * 0.15;
      gada.rotation.x = 0.08 + pointerY * 0.08;
    }
    // scroll spin decays back toward 0 so it reads as a reaction, not a runaway
    scrollSpin *= 0.92;

    particles.rotation.y = t * 0.015;
    camera.position.x += (pointerX * 0.6 - camera.position.x) * 0.02;
    camera.position.y += (0.3 - pointerY * 0.3 - camera.position.y) * 0.02;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);

    // Position the canvas element itself (CSS box, not the WebGL buffer) —
    // cheap to update every frame since it's just compositing, not layout.
    if (canvas) {
      if (isNarrow()) {
        canvas.classList.remove("pinned");
        canvas.classList.toggle("hidden-mobile", scrollProgress() > 0.05);
        canvas.style.top = "0px";
        canvas.style.left = "0px";
        canvas.style.width = "100vw";
        canvas.style.height = "100vh";
        canvas.style.borderRadius = "0px";
      } else {
        canvas.classList.remove("hidden-mobile");
        const target = targetRect(scrollProgress());
        const ease = reduceMotion ? 1 : 0.18;
        curRect.top += (target.top - curRect.top) * ease;
        curRect.left += (target.left - curRect.left) * ease;
        curRect.width += (target.width - curRect.width) * ease;
        curRect.height += (target.height - curRect.height) * ease;
        curRect.radius += (target.radius - curRect.radius) * ease;
        canvas.style.top = curRect.top + "px";
        canvas.style.left = curRect.left + "px";
        canvas.style.width = curRect.width + "px";
        canvas.style.height = curRect.height + "px";
        canvas.style.borderRadius = curRect.radius + "%";
        canvas.classList.toggle("pinned", scrollProgress() > 0.6);
      }
    }
  }
  animate();
} catch (err) {
  console.error("3D hero could not start", err);
  finishLoading();
}
