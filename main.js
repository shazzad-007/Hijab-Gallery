const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const waLink = text => `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;

// লিংক ও দাম
document.querySelectorAll('[data-facebook]').forEach(a => a.href = SHOP.facebook);
document.querySelectorAll('[data-whatsapp]').forEach(a => a.href = waLink('আসসালামু আলাইকুম, আমি হিজাব সম্পর্কে জানতে চাই।'));
$('#price').textContent = SHOP.price || 'দাম জানতে মেসেজ করুন';

// অর্ডার ফর্ম -> WhatsApp
$('#orderForm').addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(e.target);
  const msg = `নতুন অর্ডার (Hijab Gallery)\nপণ্য: ${SHOP.product}\nপরিমাণ: ${d.get('qty')}\nনাম: ${d.get('name')}\nমোবাইল: ${d.get('phone')}\nঠিকানা: ${d.get('address')}`;
  location.href = waLink(msg);
});

// ছবির 3D টিল্ট
if (!calm) document.querySelectorAll('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg');
    el.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 10 + 'deg');
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
});

// হিরো: বাতাসে দোলা 3D কাপড় (Three.js)
(function () {
  const canvas = $('#cloth'), hero = $('#home');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (err) { // WebGL না থাকলে পণ্যের ছবি দেখাবে
    canvas.remove();
    hero.style.background = 'linear-gradient(90deg,#262a33 25%,rgba(38,42,51,.35)),url(assets/olive-hijab-wide.jpg) 30% center/cover';
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
  camera.position.z = 12;

  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x20242c, .75));
  const key = new THREE.DirectionalLight(0xffffff, .9); key.position.set(-4, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8764b, .45); rim.position.set(5, -2, 2); scene.add(rim);

  // কাপড়ের বুনন আর অলিভ-থেকে-সবুজ শেড
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const shade = g.createLinearGradient(0, 0, 0, 512);
  shade.addColorStop(0, '#7c8f42'); shade.addColorStop(.6, '#66803a'); shade.addColorStop(1, '#3d5c38');
  g.fillStyle = shade; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > .5 ? 'rgba(255,255,220,.07)' : 'rgba(0,20,0,.11)';
    const x = Math.random() * 512, y = Math.random() * 512;
    if (i % 3) g.fillRect(x, y, 1.5, 12 + Math.random() * 50); else g.fillRect(x, y, 10 + Math.random() * 30, 1);
  }
  const map = new THREE.CanvasTexture(c);

  // পণ্যের ছবির মতো: কাঠের স্ট্যান্ড, দুটি দণ্ডে ঝোলানো হিজাব
  const fabric = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .85 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e2f1c, roughness: .35 });
  const group = new THREE.Group(); scene.add(group);

  function pole(radius, length, x, y, z, flat) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), wood);
    m.position.set(x, y, z); if (flat) m.rotation.z = Math.PI / 2; group.add(m);
  }
  pole(.17, 9, -.35, -1.3, -.55);          // খাড়া খুঁটি
  pole(.08, 2.6, -1.3, 2.7, 0, true);      // বাম দণ্ড
  pole(.08, 2.6, 1.1, 1.75, 0, true);      // ডান দণ্ড

  const lerp = THREE.MathUtils.lerp;
  const parts = [];
  function part(shape) {
    const geo = new THREE.PlaneGeometry(1, 1, 70, 70);
    parts.push({ geo, uv: geo.attributes.uv.array, shape });
    group.add(new THREE.Mesh(geo, fabric));
  }
  // মাঝের U আকৃতির ভাঁজ (u: বাম থেকে ডান, v: কাপড়ের চওড়া)
  part((u, v, t) => {
    const sag = Math.pow(Math.sin(Math.PI * u), .85);
    return [
      lerp(-2.15 + v * 1.2, .65 + v * 1.2, u),
      lerp(2.78, 1.83, u) - sag * (1.5 + 2.4 * (1 - v)) + Math.sin(t * 1.4 + u * 4) * .04 * sag,
      .18 + sag * .45 + Math.sin(v * 28 + u * 2) * (.07 + .09 * sag) + Math.sin(t * 1.5 + u * 5 + v * 3) * .13 * sag
    ];
  });
  // দুই পাশে ঝুলে থাকা প্রান্ত (u: চওড়া, v: ১ উপরে, ০ নিচে)
  [[-2.15, 1.2, 2.78, 5.6], [.65, 1.2, 1.83, 4.6]].forEach(([left, width, top, len], n) => {
    part((u, v, t) => {
      const drop = 1 - v;
      return [
        left + width * u + (u - .5) * drop * .55 + Math.sin(t * 1.1 + n * 2 + drop * 3) * .14 * drop,
        top - len * drop - Math.abs(u - .5) * drop * .3,
        -.1 + Math.sin(u * 24 + drop * 2) * (.09 + .05 * drop) + Math.sin(t * 1.7 + drop * 5 + n) * .2 * drop
      ];
    });
  });

  function wave(t) {
    parts.forEach(({ geo, uv, shape }) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(uv[i * 2], uv[i * 2 + 1], t));
      p.needsUpdate = true;
      geo.computeVertexNormals();
    });
  }

  // ঝরে পড়া পাতা (লোগোর নকশা থেকে)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -.16); leafShape.quadraticCurveTo(.12, 0, 0, .18); leafShape.quadraticCurveTo(-.12, 0, 0, -.16);
  const leafGeo = new THREE.ShapeGeometry(leafShape);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xc8764b, side: THREE.DoubleSide });
  const leaves = Array.from({ length: 26 }, () => {
    const m = new THREE.Mesh(leafGeo, leafMat);
    m.position.set((Math.random() - .5) * 15, (Math.random() - .5) * 10, (Math.random() - .5) * 4);
    m.userData = { speed: .15 + Math.random() * .35, turn: Math.random() * 6 };
    scene.add(m); return m;
  });

  let narrow = false, px = 0;
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    narrow = w <= 800;
    const halfW = Math.tan(THREE.MathUtils.degToRad(17.5)) * 12 * camera.aspect;
    group.position.set(narrow ? 0 : halfW * .45, narrow ? 1.1 : 0, 0);
    group.scale.setScalar(narrow ? Math.min(.55, halfW / 2.6) : Math.min(.95, halfW / 5.8));
  }
  addEventListener('resize', () => { resize(); renderer.render(scene, camera); });
  hero.addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; });
  resize();

  let visible = true, last = 0;
  new IntersectionObserver(([en]) => visible = en.isIntersecting).observe(hero);

  function frame(ms) {
    const t = ms / 1000, dt = Math.min(t - last, .05); last = t;
    if (visible) {
      wave(t);
      group.rotation.y += (px * .8 - group.rotation.y) * .05;
      leaves.forEach(l => {
        l.position.y -= l.userData.speed * dt;
        l.rotation.set(t * .7 + l.userData.turn, t * .5 + l.userData.turn, l.userData.turn);
        if (l.position.y < -5.5) l.position.y = 5.5;
      });
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  }
  if (calm) { wave(1); renderer.render(scene, camera); }
  else requestAnimationFrame(frame);
})();
