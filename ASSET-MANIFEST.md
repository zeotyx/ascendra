# Waterfront asset ledger

All downloaded assets for this pass are local derivatives of [Poly Haven CC0 assets](https://polyhaven.com/license). Download scripts verify the MD5s in the asset records. There is no runtime dependency on Poly Haven. Preserved asset and data credits are in CREDITS.md, public/maps/NOTICE.txt and Reference-Kit/CREDITS.md.

| Source and author | Source detail | Local transformation and role |
| --- | --- | --- |
| [Small Tree 02](https://polyhaven.com/a/tree_small_02), Rico Cilliers | 2,062,487 triangles, 1K material set | Blender decimation to 1,471 stem triangles, original 1K bark diffuse and OpenGL normal. Eight 640² Cycles volume slices plus a full crown. The game packs them into 512² atlas cells. Twenty triangles per close crown and six per far crown. Broadleaf stand-in, not species identification. |
| [Fir Tree 01](https://polyhaven.com/a/fir_tree_01), Rob Tuytel and Rico Cilliers | A and B meshes, 4,176,819 and 2,300,624 triangles, 1K source textures | Cycles baked two orthogonal projections per tree at 512 × 1024, runtime 256 × 512 atlas cells, six triangles per fir. Used at Bled and outside cities. |
| [Grass Ground](https://polyhaven.com/a/grass_ground), Charlotte Baglioni | 1K diffuse, OpenGL normal and ARM | Repeated in two scales across generated non-arid ground, with moisture response. |
| [White Stucco 02](https://polyhaven.com/a/white_stucco_02), Dimitrios Savva | 1K diffuse, OpenGL normal and ARM | Tinted wall finish for alternate building fronts. |

The car remains the project-built assembly. No licensed external Murciélago mesh was found in the accessible Poly Haven catalogue or earlier DCC asset survey. The supplied photos are visual references only. The inferred row of waterfront trees follows the west rail in the general arrangement visible in 07-road0.jpg. It is not a survey of individual trees.
