"""Run in background Blender with the saved .blend open, in a disposable process."""
from pathlib import Path
import math
import bpy


def snapshot():
    bpy.context.view_layer.update()
    result = {}
    for ob in bpy.context.scene.objects:
        pivot = tuple(ob.matrix_world.translation)
        bounds = ()
        triangles = 0
        if ob.type == "MESH":
            ob.data.calc_loop_triangles()
            triangles = len(ob.data.loop_triangles)
            points = [ob.matrix_world @ v.co for v in ob.data.vertices]
            bounds = tuple(fn(p[k] for p in points) for fn in (min, max) for k in range(3))
        result[ob.name] = (ob.parent.name if ob.parent else None, triangles, pivot + bounds)
    return result


if __name__ == "__main__" and bpy.app.background:
    source = Path(bpy.data.filepath)
    assert source.is_file() and source.suffix == ".blend"
    expected = snapshot()
    assert len(expected) > 40 and any("hinge" in n for n in expected)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source.with_suffix(".glb")))
    actual = snapshot()
    assert expected.keys() == actual.keys(), expected.keys() ^ actual.keys()
    for name, (parent, triangles, dims) in expected.items():
        p, t, d = actual[name]
        assert (parent, triangles) == (p, t), (name, p, t)
        assert len(dims) == len(d) and all(
            math.isclose(a, b, abs_tol=0.00001) for a, b in zip(dims, d)
        ), (name, dims, d)
    print("Round trip passed", len(actual), "objects", sum(v[1] for v in actual.values()), "triangles")
