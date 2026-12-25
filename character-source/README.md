# Character Source

These Three.js character files were copied from the local `12bb` project at the user's request.

- `geometry.js` defines the shared procedural geometry and material helpers.
- `bears.js` builds the two character meshes and their articulated parts.
- `motion.js` contains the source pose system used when baking the GLB clips.

`../bake.mjs` provides the build adapter and exports the supported room animations. Shader-only contour meshes are omitted from the GLB because glTF cannot store the source custom shader. Character surface geometry and materials are retained.

The original character rights remain with their respective rights holders.
