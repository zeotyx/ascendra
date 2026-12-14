import * as T from "three/webgpu";

// A small lighting scene, never the main scene. One shell per local facade
// and shared vegetation buffers avoid six full-detail city renders.
export function streetProbe(renderer, sky, car) {
  const target = new T.CubeRenderTarget(128, { type: T.HalfFloatType });
  const camera = new T.CubeCamera(0.11, 4000, target);
  const scene = new T.Scene(),
    dome = sky.clone();
  const floor = new T.Mesh(
    new T.PlaneGeometry(460, 460),
    new T.MeshBasicMaterial(),
  );
  floor.rotation.x = -Math.PI * 0.5;
  const walls = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  const leaves = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    alphaTest: 0.3,
  });
  const origin = new T.Vector3(Infinity, 0, 0);
  let group,
    trees = [];
  scene.add(dome, floor, walls);
  return function update(net, land, enabled, daylight) {
    const active = enabled && net;
    if (group !== land.group) {
      for (const tree of trees) {
        scene.remove(tree);
        tree.dispose();
      }
      trees = [];
      group = land.group;
      origin.x = Infinity;
      const map = active ? target.texture : null;
      for (const m of car.reflective) {
        m.envMap = map;
        if (m === car.reflective[0]) m.envMapIntensity = active ? 1.16 : 1.55;
        m.needsUpdate = true;
      }
      for (const mesh of group.children)
        if (mesh.material?.userData.pane || mesh.material?.userData.pavement) {
          mesh.material.envMap = map;
          mesh.material.envMapIntensity = active
            ? mesh.material.userData.pavement
              ? 0.64
              : 1.04
            : 1.2;
          mesh.material.needsUpdate = true;
        }
      if (!active) return;
      const p = [],
        uv = [],
        rgb = [];
      const atlas = group.children.find((o) => o.material?.userData.atlas)
        ?.material.map;
      walls.material.map = atlas;
      walls.material.needsUpdate = true;
      for (const [x, z, u, v, base, top, color] of group.userData.shells) {
        const width = Math.hypot(u - x, v - z);
        for (const [s, t] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 1],
          [1, 0],
          [1, 1],
        ]) {
          p.push(
            T.MathUtils.lerp(x, u, s),
            t ? top : base - 2,
            T.MathUtils.lerp(z, v, s),
          );
          uv.push(
            (s * Math.max(1, Math.round(width / 3.2))) / 4,
            (t * Math.max(1, Math.round((top - base) / 3.55))) / 4,
          );
          rgb.push(color.r, color.g, color.b);
        }
      }
      walls.geometry.dispose();
      walls.geometry = new T.BufferGeometry();
      for (const [name, arr, size] of [
        ["position", p, 3],
        ["uv", uv, 2],
        ["color", rgb, 3],
      ] as const)
        walls.geometry.setAttribute(
          name,
          new T.Float32BufferAttribute(arr, size),
        );
      for (const o of group.children) {
        if (!o.userData.canopy) continue;
        leaves.map = o.material.map;
        const copy = new T.InstancedMesh(o.geometry, leaves, o.count);
        copy.instanceMatrix.array.set(
          o.instanceMatrix.array.subarray(0, o.count * 16),
        );
        trees.push(copy);
        scene.add(copy);
      }
    }
    if (!active || origin.distanceToSquared(car.root.position) < 22 * 22)
      return;
    origin.copy(car.root.position);
    camera.position.copy(origin);
    camera.position.y += 1.24;
    dome.position.copy(origin);
    floor.position.copy(origin);
    floor.position.y -= 0.08;
    floor.material.color.setScalar(0.017 + 0.13 * daylight);
    walls.material.color.setScalar(0.178 + 0.78 * daylight);
    leaves.color.setScalar(0.11 + 0.84 * daylight);
    camera.update(renderer, scene);
  };
}
