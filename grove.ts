import * as T from "three/webgpu";

// Cycles renders in two orthogonal directions. Each slab carries only the
// foliage in that part of the crown so the gaps move past one another.
export let grove: any;
export async function prepareGrove() {
  const loader = new T.TextureLoader();
  const [images, stem, wood, bark] = await Promise.all([
    Promise.all(
      [
        ...Array.from({ length: 9 }, (_, i) => "layer" + i),
        ...Array.from({ length: 4 }, (_, i) => "fir" + i),
      ].map(async (name) => {
        const img = new Image();
        img.src = "/trees/" + name + ".webp";
        await img.decode();
        return img;
      }),
    ),
    fetch("/trees/stem.json").then((r) => r.json()),
    loader.loadAsync("/trees/stem-diff.jpg"),
    loader.loadAsync("/trees/stem-nor_gl.jpg"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext("2d");
  const rects = images.map((img, i) => {
    const x = i < 9 ? (i % 3) * 512 : (i - 9) * 512;
    const y = i < 9 ? Math.floor(i / 3) * 512 : 1536;
    const width = i < 9 ? 512 : 256;
    c.drawImage(img, x, y, width, 512);
    return [x, y, width];
  });
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = wood.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  for (const t of [wood, bark]) t.wrapS = t.wrapT = T.RepeatWrapping;
  grove = { atlas, wood, bark, rects, stem };
}
export function botanicalGeometry(style) {
  if (style === "bole") {
    const geo = new T.BufferGeometry();
    const data = new T.InterleavedBuffer(new Float32Array(grove.stem), 8);
    geo.setAttribute("position", new T.InterleavedBufferAttribute(data, 3, 0));
    geo.setAttribute("normal", new T.InterleavedBufferAttribute(data, 3, 3));
    geo.setAttribute("uv", new T.InterleavedBufferAttribute(data, 2, 6));
    return geo;
  }
  const pts = [],
    uv = [],
    norm = [],
    idx = [];
  function slab(frame, angle, depth, width, height, y, z) {
    const [u, v, w] = grove.rects[frame];
    const offset = pts.length / 3,
      a = Math.cos(angle),
      b = Math.sin(angle);
    for (const [s, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const x = (s - 0.5) * width;
      pts.push(x * a + depth * b, y + t * height, z + depth * a - x * b);
      uv.push((u + 2 + (w - 4) * s) / 2048, 1 - (v + 510 - 508 * t) / 2048);
      // Round the light response over the crown, not over each flat slice.
      const n = new T.Vector3(
        a * (s - 0.5) + 0.52 * b,
        0.25 + 0.5 * t,
        0.52 * a - b * (s - 0.5),
      ).normalize();
      norm.push(n.x, n.y, n.z);
    }
    for (const i of [0, 1, 2, 0, 2, 3]) idx.push(i + offset);
  }
  if (style === "branchVolume") {
    slab(8, 0.74, 0, 4.6, 4.7, 0.1, 0.58);
    slab(8, -0.81, 0, 4.35, 4.58, 0.22, 0.58);
    for (let i = 0; i < 8; i++)
      slab(
        i,
        i < 4 ? 0 : Math.PI / 2,
        (1.5 - (i % 4)) * 1.275,
        5.1,
        5.1,
        -0.17,
        0.58,
      );
  } else if (style === "farCrown") {
    for (let i = 0; i < 3; i++)
      slab(8, (i * Math.PI) / 3, 0, 5.1, 5.1, -0.17, 0.58);
  } else {
    for (let i = 0; i < 3; i++)
      slab(
        (style === "alpineA" ? 9 : 11) + (i % 2),
        (i * Math.PI) / 3,
        0,
        0.5,
        1,
        -0.01,
        0,
      );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}
