export type Vec3 = [number, number, number];
export type Triangle = { v0: Vec3; v1: Vec3; v2: Vec3 };

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
  if (len === 0) return [0, 0, 1];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function faceNormal(t: Triangle): Vec3 {
  return normalize(cross(sub(t.v1, t.v0), sub(t.v2, t.v0)));
}

function f(n: number): string {
  return n.toFixed(6);
}

export function trianglesToASCIISTL(triangles: Triangle[], name = "part"): string {
  const lines: string[] = [`solid ${name}`];
  for (const t of triangles) {
    const n = faceNormal(t);
    lines.push(
      `  facet normal ${f(n[0])} ${f(n[1])} ${f(n[2])}`,
      `    outer loop`,
      `      vertex ${f(t.v0[0])} ${f(t.v0[1])} ${f(t.v0[2])}`,
      `      vertex ${f(t.v1[0])} ${f(t.v1[1])} ${f(t.v1[2])}`,
      `      vertex ${f(t.v2[0])} ${f(t.v2[1])} ${f(t.v2[2])}`,
      `    endloop`,
      `  endfacet`
    );
  }
  lines.push(`endsolid ${name}`);
  return lines.join("\n");
}

export function downloadSTL(content: string, filename: string): void {
  const blob = new Blob([content], { type: "model/stl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Add a flat quad (2 triangles) from 4 corners, CCW from front
function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3): Triangle[] {
  return [
    { v0: a, v1: b, v2: c },
    { v0: a, v1: c, v2: d },
  ];
}

// Solid box centered at (cx,cy,cz) with size (w,d,h)
export function box(cx: number, cy: number, cz: number, w: number, d: number, h: number): Triangle[] {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy - d / 2, y1 = cy + d / 2;
  const z0 = cz, z1 = cz + h;

  return [
    // Bottom (-Z)
    ...quad([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]),
    // Top (+Z)
    ...quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]),
    // Front (-Y)
    ...quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]),
    // Back (+Y)
    ...quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]),
    // Left (-X)
    ...quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]),
    // Right (+X)
    ...quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]),
  ];
}

// Box positioned by lower-left corner (non-centered variant)
export function boxAt(x: number, y: number, z: number, w: number, d: number, h: number): Triangle[] {
  return box(x + w / 2, y + d / 2, z, w, d, h);
}

// Solid cylinder
export function cylinder(cx: number, cy: number, z: number, r: number, h: number, n = 32): Triangle[] {
  const tris: Triangle[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n;
    const a1 = (2 * Math.PI * (i + 1)) / n;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const bot: Vec3 = [cx, cy, z];
    const top: Vec3 = [cx, cy, z + h];
    // Bottom cap
    tris.push({ v0: bot, v1: [x1, y1, z], v2: [x0, y0, z] });
    // Top cap
    tris.push({ v0: top, v1: [x0, y0, z + h], v2: [x1, y1, z + h] });
    // Side face (2 triangles)
    tris.push({ v0: [x0, y0, z], v1: [x1, y1, z], v2: [x1, y1, z + h] });
    tris.push({ v0: [x0, y0, z], v1: [x1, y1, z + h], v2: [x0, y0, z + h] });
  }
  return tris;
}

// Hollow cylinder (tube wall only, open top + bottom)
export function tube(cx: number, cy: number, z: number, outerR: number, innerR: number, h: number, n = 32): Triangle[] {
  const tris: Triangle[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (2 * Math.PI * i) / n;
    const a1 = (2 * Math.PI * (i + 1)) / n;
    const ox0 = cx + outerR * Math.cos(a0), oy0 = cy + outerR * Math.sin(a0);
    const ox1 = cx + outerR * Math.cos(a1), oy1 = cy + outerR * Math.sin(a1);
    const ix0 = cx + innerR * Math.cos(a0), iy0 = cy + innerR * Math.sin(a0);
    const ix1 = cx + innerR * Math.cos(a1), iy1 = cy + innerR * Math.sin(a1);

    // Bottom annular ring
    tris.push({ v0: [ox0, oy0, z], v1: [ix0, iy0, z], v2: [ix1, iy1, z] });
    tris.push({ v0: [ox0, oy0, z], v1: [ix1, iy1, z], v2: [ox1, oy1, z] });
    // Top annular ring
    tris.push({ v0: [ix0, iy0, z + h], v1: [ox0, oy0, z + h], v2: [ox1, oy1, z + h] });
    tris.push({ v0: [ix0, iy0, z + h], v1: [ox1, oy1, z + h], v2: [ix1, iy1, z + h] });
    // Outer wall
    tris.push({ v0: [ox0, oy0, z], v1: [ox1, oy1, z], v2: [ox1, oy1, z + h] });
    tris.push({ v0: [ox0, oy0, z], v1: [ox1, oy1, z + h], v2: [ox0, oy0, z + h] });
    // Inner wall (flipped)
    tris.push({ v0: [ix0, iy0, z + h], v1: [ix1, iy1, z + h], v2: [ix1, iy1, z] });
    tris.push({ v0: [ix0, iy0, z + h], v1: [ix1, iy1, z], v2: [ix0, iy0, z] });
  }
  return tris;
}

// ─────────────────────────────────────────────
// Part generators
// ─────────────────────────────────────────────

export type PiTrayParams = {
  wallThickness: number;   // mm, default 2.8
  baseThickness: number;   // mm, default 2.8
  standoffHeight: number;  // mm, default 8.5
  standoffOD: number;      // mm, default 7.5
  standoffID: number;      // mm, default 2.8
  rimHeight: number;       // mm, default 12
  clearance: number;       // mm extra around Pi, default 3
};

export function generatePi5Tray(p: PiTrayParams): string {
  const boardW = 85, boardD = 56;
  const totalW = boardW + 2 * p.clearance + 2 * p.wallThickness;
  const totalD = boardD + 2 * p.clearance + 2 * p.wallThickness;
  const cx = totalW / 2, cy = totalD / 2;

  // Pi 5 hole positions (from board bottom-left corner)
  const piHoles: [number, number][] = [
    [3.5,  3.5],
    [61.5, 3.5],
    [3.5,  52.5],
    [61.5, 52.5],
  ];

  const tris: Triangle[] = [];

  // Base plate
  tris.push(...boxAt(0, 0, 0, totalW, totalD, p.baseThickness));

  // 4 rim walls (each as a thin box)
  // Front wall
  tris.push(...boxAt(0, 0, p.baseThickness, totalW, p.wallThickness, p.rimHeight));
  // Back wall
  tris.push(...boxAt(0, totalD - p.wallThickness, p.baseThickness, totalW, p.wallThickness, p.rimHeight));
  // Left wall
  tris.push(...boxAt(0, p.wallThickness, p.baseThickness, p.wallThickness, totalD - 2 * p.wallThickness, p.rimHeight));
  // Right wall
  tris.push(...boxAt(totalW - p.wallThickness, p.wallThickness, p.baseThickness, p.wallThickness, totalD - 2 * p.wallThickness, p.rimHeight));

  // 4 standoffs at Pi 5 hole positions (offset by wall + clearance)
  const ox = p.wallThickness + p.clearance;
  const oy = p.wallThickness + p.clearance;
  for (const [hx, hy] of piHoles) {
    const scx = ox + hx;
    const scy = oy + hy;
    tris.push(...tube(scx, scy, p.baseThickness, p.standoffOD / 2, p.standoffID / 2, p.standoffHeight));
  }

  return trianglesToASCIISTL(tris, "pi5_tray");
}

export type CameraArmParams = {
  armWidth: number;        // mm, default 14
  armLength: number;       // mm, default 30
  armThickness: number;    // mm, default 4
  tiltAngleDeg: number;    // degrees, default 30
  mountPlateW: number;     // mm, default 34
  mountPlateD: number;     // mm, default 28
  mountPlateT: number;     // mm, default 3.5
  baseW: number;           // mm, default 40
  baseD: number;           // mm, default 18
  baseH: number;           // mm, default 5
};

export function generateCameraArm(p: CameraArmParams): string {
  const tris: Triangle[] = [];
  const tiltRad = (p.tiltAngleDeg * Math.PI) / 180;

  // Flat base (mounts to Pi tray or chassis)
  tris.push(...boxAt(-p.baseW / 2, 0, 0, p.baseW, p.baseD, p.baseH));

  // Mount holes in base (represented as cylindrical pillars around holes)
  for (const bx of [-p.baseW / 2 + 6, p.baseW / 2 - 6]) {
    tris.push(...tube(bx, p.baseD / 2, 0, 4, 1.6, p.baseH));
  }

  // Angled arm - approximated as a rotated box
  // We'll build the arm as a series of stacked boxes along the tilt direction
  const nSegs = 8;
  for (let i = 0; i < nSegs; i++) {
    const t0 = i / nSegs;
    const t1 = (i + 1) / nSegs;
    const y0 = t0 * p.armLength * Math.cos(tiltRad) + p.baseD;
    const y1 = t1 * p.armLength * Math.cos(tiltRad) + p.baseD;
    const z0 = p.baseH + t0 * p.armLength * Math.sin(tiltRad);
    const z1 = p.baseH + t1 * p.armLength * Math.sin(tiltRad);
    const segH = z1 - z0;
    const segD = y1 - y0;
    tris.push(
      ...box(0, y0 + segD / 2, z0, p.armWidth, segD, Math.max(segH, p.armThickness))
    );
  }

  // Camera plate at end of arm
  const plateY = p.armLength * Math.cos(tiltRad) + p.baseD;
  const plateZ = p.baseH + p.armLength * Math.sin(tiltRad);
  tris.push(
    ...box(0, plateY + p.mountPlateD / 2, plateZ, p.mountPlateW, p.mountPlateD, p.mountPlateT)
  );

  // Camera module hole zone indicator pillars (M2 screw holes 21mm apart)
  for (const bx of [-10.5, 10.5]) {
    tris.push(...tube(bx, plateY + p.mountPlateD / 2, plateZ, 3, 1.1, p.mountPlateT));
  }

  return trianglesToASCIISTL(tris, "camera_arm");
}

export type L298NTrayParams = {
  wallThickness: number;  // mm, default 2.5
  baseThickness: number;  // mm, default 2.5
  rimHeight: number;      // mm, default 6
};

export function generateL298NTray(p: L298NTrayParams): string {
  // L298N board is 43mm × 43mm with holes at corners (3.5mm inset)
  const boardW = 43, boardD = 43;
  const totalW = boardW + 2 * p.wallThickness + 2;
  const totalD = boardD + 2 * p.wallThickness + 2;
  const tris: Triangle[] = [];

  tris.push(...boxAt(0, 0, 0, totalW, totalD, p.baseThickness));

  // Rim
  tris.push(...boxAt(0, 0, p.baseThickness, totalW, p.wallThickness, p.rimHeight));
  tris.push(...boxAt(0, totalD - p.wallThickness, p.baseThickness, totalW, p.wallThickness, p.rimHeight));
  tris.push(...boxAt(0, p.wallThickness, p.baseThickness, p.wallThickness, totalD - 2 * p.wallThickness, p.rimHeight));
  tris.push(...boxAt(totalW - p.wallThickness, p.wallThickness, p.baseThickness, p.wallThickness, totalD - 2 * p.wallThickness, p.rimHeight));

  // Standoff pillars at L298N mounting hole positions
  const off = p.wallThickness + 1;
  for (const [hx, hy] of [[3.5, 3.5], [39.5, 3.5], [3.5, 39.5], [39.5, 39.5]] as [number, number][]) {
    tris.push(...tube(off + hx, off + hy, p.baseThickness, 4.5, 1.5, 6));
  }

  // Wire channel cutout indicators (represented as recessed channels on base bottom)
  // Two channels running along the side for motor cable routing
  for (const cx of [8, totalW - 8]) {
    tris.push(...boxAt(cx - 2, totalD / 2 - 4, 0, 4, 8, p.baseThickness * 0.3));
  }

  return trianglesToASCIISTL(tris, "l298n_tray");
}

export type RcBumperParams = {
  width: number;       // mm, default 100
  height: number;      // mm, default 28
  thickness: number;   // mm, default 5
  lipDepth: number;    // mm, default 12
  cornerR: number;     // mm (approximated by chamfer), default 8
};

export function generateRcBumper(p: RcBumperParams): string {
  const tris: Triangle[] = [];

  // Main bumper bar
  tris.push(...boxAt(-p.width / 2, 0, 0, p.width, p.thickness, p.height));

  // Side mounting lips (bolt onto chassis rails)
  tris.push(...boxAt(-p.width / 2 - p.lipDepth, 0, 2, p.lipDepth, p.thickness, p.height - 4));
  tris.push(...boxAt(p.width / 2, 0, 2, p.lipDepth, p.thickness, p.height - 4));

  // Mounting hole pillars on lips
  for (const lx of [-p.width / 2 - p.lipDepth / 2, p.width / 2 + p.lipDepth / 2]) {
    tris.push(...tube(lx, p.thickness / 2, 2, 4.5, 1.7, p.height - 4));
  }

  // Chamfered top corners (approximated as small angled boxes)
  const cr = Math.min(p.cornerR, p.height / 3);
  tris.push(
    { v0: [-p.width / 2, 0, p.height], v1: [-p.width / 2 + cr, 0, p.height], v2: [-p.width / 2, 0, p.height - cr] },
    { v0: [-p.width / 2, p.thickness, p.height], v1: [-p.width / 2, p.thickness, p.height - cr], v2: [-p.width / 2 + cr, p.thickness, p.height] },
    { v0: [p.width / 2, 0, p.height], v1: [p.width / 2, 0, p.height - cr], v2: [p.width / 2 - cr, 0, p.height] },
    { v0: [p.width / 2, p.thickness, p.height], v1: [p.width / 2 - cr, p.thickness, p.height], v2: [p.width / 2, p.thickness, p.height - cr] },
  );

  return trianglesToASCIISTL(tris, "rc_bumper");
}
