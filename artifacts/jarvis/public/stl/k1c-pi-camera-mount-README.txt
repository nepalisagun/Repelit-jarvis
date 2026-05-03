JARVIS K1C Pi Camera Mount

This project is a parametric OpenSCAD model for a compact Raspberry Pi 5 tray + camera mount.

Files:
- k1c-pi-camera-mount.scad

How to export STL:
1. Open the SCAD file in OpenSCAD.
2. Press F6 to render.
3. File -> Export -> Export as STL.

Recommended K1C Hyper PLA settings:
- Nozzle: 230-235 C
- Bed: 60 C
- Layer height: 0.2 mm
- Walls: 4
- Infill: 30-40%
- Speed: 200-260 mm/s
- Cooling: 100% after layer 3
- Supports: off for base, on only if you modify the camera arm
- Brim: 3 mm if using a large adhesive pad or in a warm enclosure

Print orientation:
- Flat base on bed
- Camera arm facing upward

Mounting:
- Raspberry Pi 5 standoffs use 2.8 mm holes
- Camera plate uses 3.2 mm holes for M3 hardware

Notes:
- Designed as a compact starter mount, not a crash-rated drone frame part.
- For drone use, consider PETG/ASA instead of PLA for higher vibration and heat tolerance.
