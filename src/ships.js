/**
 * Visitor ships that cruise past the galaxy — a friendly nod to the Hail
 * Mary: a long white hull with a spin ring, radiator fins and a glowing
 * drive. Click one as it flies by and it delivers a brand-new nebula to
 * the Nebula Vault.
 */

import * as THREE from 'three';
import { makeGlowTexture } from './textures.js';

export function createShipFleet(scene, { maxShips = 2, onSpawn } = {}) {
  const fleet = new THREE.Group();
  scene.add(fleet);

  // Soft lighting so the hulls read as solid metal against the stars.
  // The galaxy and the gas clouds are unlit shaders and sprites, so this
  // light only touches the ships.
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
  sun.position.set(30, 46, 18);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x8090c0, 0.85));

  const glowTexture = makeGlowTexture();

  const hullMaterial = new THREE.MeshLambertMaterial({
    color: 0xe8edf5,
    emissive: 0x1a2233,
  });
  const darkMaterial = new THREE.MeshLambertMaterial({
    color: 0x9aa6bd,
    emissive: 0x0e1220,
  });
  const accentMaterial = new THREE.MeshLambertMaterial({
    color: 0x7fe8ff,
    emissive: 0x2e8fb0,
  });
  // Invisible but raycastable — a generous click target around the ship.
  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const geometries = {
    hull: new THREE.CylinderGeometry(0.5, 0.58, 6.6, 20),
    nose: new THREE.ConeGeometry(0.5, 1.7, 20),
    collar: new THREE.TorusGeometry(0.53, 0.05, 10, 32),
    ring: new THREE.TorusGeometry(1.55, 0.09, 12, 48),
    pod: new THREE.SphereGeometry(0.17, 10, 8),
    fin: new THREE.BoxGeometry(0.05, 2.5, 1.9),
    nozzle: new THREE.CylinderGeometry(0.32, 0.52, 0.7, 16),
    hit: new THREE.SphereGeometry(3.1, 12, 10),
  };

  function buildShip() {
    const group = new THREE.Group();

    const hull = new THREE.Mesh(geometries.hull, hullMaterial);
    hull.rotation.x = Math.PI / 2;
    group.add(hull);

    const nose = new THREE.Mesh(geometries.nose, darkMaterial);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 3.3 + 0.85;
    group.add(nose);

    const collar = new THREE.Mesh(geometries.collar, accentMaterial);
    collar.position.z = 2.3;
    group.add(collar);

    // The spin ring, with little pods so you can see it turning.
    const ring = new THREE.Group();
    const hoop = new THREE.Mesh(geometries.ring, darkMaterial);
    ring.add(hoop);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const pod = new THREE.Mesh(geometries.pod, accentMaterial);
      pod.position.set(Math.cos(angle) * 1.55, Math.sin(angle) * 1.55, 0);
      ring.add(pod);
    }
    ring.position.z = 0.5;
    group.add(ring);

    // Radiator fins near the tail, like flat panels off the hull.
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2 + 0.5;
      const fin = new THREE.Mesh(geometries.fin, darkMaterial);
      fin.position.set(Math.cos(angle) * 1.45, Math.sin(angle) * 1.45, -1.9);
      fin.rotation.z = angle;
      group.add(fin);
    }

    const nozzle = new THREE.Mesh(geometries.nozzle, darkMaterial);
    nozzle.rotation.x = -Math.PI / 2;
    nozzle.position.z = -3.3 - 0.35;
    group.add(nozzle);

    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0x7fe8ff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const engineGlow = new THREE.Sprite(glowMaterial);
    engineGlow.position.z = -3.8;
    engineGlow.scale.set(2.6, 2.6, 1);
    group.add(engineGlow);

    const plumeMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xbfefff,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const plume = new THREE.Sprite(plumeMaterial);
    plume.position.z = -5.4;
    plume.scale.set(1.1, 3.6, 1);
    group.add(plume);

    const hit = new THREE.Mesh(geometries.hit, hitMaterial);
    group.add(hit);

    const ship = {
      group,
      ring,
      engineGlow,
      glowMaterial,
      plume,
      plumeMaterial,
      hit,
      active: false,
      life: 0,
      maxLife: 1,
      boosting: false,
      phase: 0,
      velocity: new THREE.Vector3(),
    };
    hit.userData.shipRef = ship;
    return ship;
  }

  const ships = [];
  for (let i = 0; i < maxShips; i++) {
    const ship = buildShip();
    ship.group.visible = false;
    fleet.add(ship.group);
    ships.push(ship);
  }

  let nextSpawnAt = 5.5;
  // 0 disables new spawns; otherwise a multiplier on the gap between ships.
  let spawnEvery = 1;
  const lookTarget = new THREE.Vector3();

  function setCadence(multiplier) {
    spawnEvery = multiplier;
  }

  function spawn() {
    const ship = ships.find((item) => !item.active);
    if (!ship) return;

    const angle = Math.random() * Math.PI * 2;
    const radius = 44 + Math.random() * 20;
    ship.group.position.set(
      Math.cos(angle) * radius,
      -8 + Math.random() * 18,
      Math.sin(angle) * radius,
    );

    // Fly roughly tangent to the galaxy with a slight inward drift, so
    // every pass crosses the disc where you can see it.
    ship.velocity
      .set(-Math.sin(angle), 0, Math.cos(angle))
      .multiplyScalar(Math.random() < 0.5 ? 1 : -1)
      .addScaledVector(ship.group.position.clone().normalize(), -(0.16 + Math.random() * 0.3))
      .normalize()
      .multiplyScalar(9 + Math.random() * 5);

    ship.active = true;
    ship.life = 0;
    ship.maxLife = 9 + Math.random() * 5;
    ship.boosting = false;
    ship.phase = Math.random() * Math.PI * 2;
    ship.group.visible = true;
    ship.glowMaterial.opacity = 0.9;
    ship.plumeMaterial.opacity = 0.75;

    onSpawn?.();
  }

  /** Send a caught ship zooming off-screen. */
  function boost(ship) {
    if (!ship?.active || ship.boosting) return;
    ship.boosting = true;
    ship.life = Math.max(ship.life, ship.maxLife - 1.1);
    ship.maxLife = ship.life + 1.1;
  }

  function update(dt, elapsed) {
    if (spawnEvery > 0 && elapsed >= nextSpawnAt) {
      spawn();
      nextSpawnAt = elapsed + (40 + Math.random() * 30) * spawnEvery;
    }

    for (const ship of ships) {
      if (!ship.active) continue;

      ship.life += dt;
      const progress = ship.life / ship.maxLife;
      if (progress >= 1) {
        ship.active = false;
        ship.boosting = false;
        ship.group.visible = false;
        continue;
      }

      const speed = ship.boosting ? 5.5 : 1;
      ship.group.position.addScaledVector(ship.velocity, dt * speed);

      lookTarget.copy(ship.group.position).add(ship.velocity);
      ship.group.lookAt(lookTarget);
      // A gentle banking roll, like it is carving through space.
      ship.group.rotateZ(Math.sin(elapsed * 0.6 + ship.phase) * 0.13);

      ship.ring.rotation.z += dt * (ship.boosting ? 5 : 1.7);

      // The drive flickers; a caught ship burns bright.
      const flicker = 0.82 + Math.sin(elapsed * (ship.boosting ? 34 : 13) + ship.phase) * 0.18;
      ship.glowMaterial.opacity = (ship.boosting ? 1 : 0.9) * flicker;
      ship.plumeMaterial.opacity = (ship.boosting ? 0.95 : 0.75) * flicker;
      const plumeLength = ship.boosting ? 6.2 : 3.6;
      ship.plume.scale.set(ship.boosting ? 1.5 : 1.1, plumeLength, 1);
    }
  }

  return {
    group: fleet,
    ships,
    update,
    spawn,
    boost,
    setCadence,
    // Only ships on screen are catchable; three.js raycasts invisible meshes too.
    get hitTargets() {
      return ships.filter((ship) => ship.active).map((ship) => ship.hit);
    },
  };
}
