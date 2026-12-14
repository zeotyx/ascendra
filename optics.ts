import { saturation } from "./climate";
import * as T from "three/webgpu";
import { mrt, normalView, output, pass, roughness, vec4, mix } from "three/tsl";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { ssr } from "three/addons/tsl/display/SSRNode.js";

// Keep the prefiltered environment on misses and limit the screen term to
// glossy surfaces. Pack roughness alongside normals to save an attachment.
export function optics(renderer, scene, camera) {
  const beauty = pass(scene, camera);
  beauty.setMRT(mrt({ output, surface: vec4(normalView, roughness) }));
  const color = beauty.getTextureNode(),
    depth = beauty.getTextureNode("depth"),
    surface = beauty.getTextureNode("surface");
  const contact = ao(depth, surface, camera);
  contact.resolutionScale = 0.5;
  contact.radius.value = 0.62;
  contact.thickness.value = 0.52;
  contact.samples.value = 12;
  const reflected = ssr(color, depth, surface as unknown as T.Node<"vec3">, {
    camera,
    metalnessNode: surface.a.smoothstep(0.22, 0.44).oneMinus().mul(saturation),
    roughnessNode: surface.a,
    reflectNonMetals: false,
    binaryRefine: true,
  });
  reflected.resolutionScale = 0.5;
  reflected.maxDistance.value = 19;
  reflected.thickness.value = 0.22;
  reflected.quality.value = 0.48;
  const shaded = color.rgb.mul(mix(0.49, 1, contact.getTextureNode().r));
  const indirect = reflected.rgb.mul(
    surface.a.smoothstep(0.12, 0.43).oneMinus().mul(0.32).mul(saturation),
  );
  const pipeline = new T.RenderPipeline(renderer);
  pipeline.outputNode = vec4(shaded.add(indirect), 1);
  return pipeline;
}
