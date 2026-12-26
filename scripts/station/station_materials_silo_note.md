# Silo / Heavy Armor style (SpaceY lunar delivery)

Style reference from procedural Blender shaders:
- **Hull armor**: high metalness (~0.9), panel seams, scorch soot, edge chips, regolith dust in crevices
- **Hazard stripes**: yellow/black industrial bands with paint chips to bare metal
- **Beacons**: amber neon emission (~strength 18)
- **Moon ground**: grey regolith, high roughness, crater noise bump

Applied in Three.js backup scene (`rocket-animation-backup.js`):
- Square silo hatch with thick collar, ribs, hazard strips, amber corner beacons, subsurface glow
- Dark scorched pad, titanium corner chips
- Orbital white/titanium station
- Camera looking down from lunar orbit onto the shaft
- Squadron trails from the hatch toward Earth

To rebuild station.glb with heavier look, bump materials in `station_build.py`:
```
M_HULL = make_mat("hull", (0.20, 0.22, 0.25), 0.92, 0.55)  # scorched titanium
M_DARK = make_mat("dark_metal", (0.08, 0.08, 0.09), 0.7, 0.7)
M_CLAW = make_mat("claw_steel", (0.55, 0.58, 0.62), 0.95, 0.22)
```
Then re-export station.glb.
