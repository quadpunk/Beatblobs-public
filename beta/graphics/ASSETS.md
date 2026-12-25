# High graphics data provenance

The model data were generated for the Beat Blobs Neon Lab from the CC0
Quaternius model packs supplied by the project owner. The originals'
license notices are in this same directory. The game contains baked and
optimized geometry, pose data and locally generated embedded atlases;
it does not fetch models from external sites.

| File | Source and local changes | License |
|---|---|---|
| quaternius-data.js | Ultimate Modular Men (Feb 2022), Casual_2, Casual_Hoodie, Punk and Beach. Optimized meshes, baked poses and clothing variants. | CC0, LICENSE-QUATERNIUS-MODULAR-MEN.txt |
| quaternius-metal-data.js | Same baked crowd, darker Metal clothing palette and atlas. | Same CC0 source |
| quaternius-ibiza-data.js | Same baked crowd, Ibiza clothing palette and atlas. | Same CC0 source |
| dj-data-v10.js | Ultimate Modular Women (Apr 2022), Soldier and Punk; modified hair, hoodie, headphones, clothes and baked DJ animation. | CC0, LICENSE-QUATERNIUS-MODULAR-WOMEN.txt |
| guitarist-data-v13.js | Modular Men Punk; locally created guitar, rig and strumming pose bake. | CC0 model source; original additions |

Publisher: https://quaternius.com/
Source packs:
- [Ultimate Modular Men](https://drive.google.com/drive/folders/1USAAquX2JJWuA2m6zol0KUkFe3UkZ8zX)
- [Ultimate Modular Women](https://drive.google.com/drive/folders/1720N9IGyQHXYvtvZJzazhxtTTlz-y2Vf)

5.22: rounding to six decimal places was evaluated, but only saved about
1.2 KB across the model packages (most large arrays are already compact).
The original files were retained byte-for-byte, including geometry and
embedded PNG/base64 textures. The High LED equalizer textures are generated
by the game at runtime; no third-party art or shader files were added.
