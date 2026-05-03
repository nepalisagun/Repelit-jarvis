import { useState, useRef, useEffect, useCallback } from "react";
import {
  Printer,
  Download,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Info,
  AlertTriangle,
} from "lucide-react";
import {
  generatePi5Tray,
  generateCameraArm,
  generateL298NTray,
  generateRcBumper,
  downloadSTL,
  type PiTrayParams,
  type CameraArmParams,
  type L298NTrayParams,
  type RcBumperParams,
} from "@/lib/stl-gen";

// ─── Isometric SVG preview ────────────────────────────────────────────────────

type IsoBox = { x: number; y: number; z: number; w: number; d: number; h: number; label?: string };

function isoProject(x: number, y: number, z: number, scale: number) {
  const ix = (x - y) * Math.cos(Math.PI / 6) * scale;
  const iy = (x + y) * Math.sin(Math.PI / 6) * scale - z * scale;
  return { ix, iy };
}

function IsoFace({
  pts,
  shade,
}: {
  pts: [number, number, number][];
  shade: "top" | "left" | "right";
}) {
  const SCALE = 2.5;
  const cx = 200, cy = 160;
  const projected = pts.map(([x, y, z]) => {
    const { ix, iy } = isoProject(x, y, z, SCALE);
    return `${cx + ix},${cy - iy}`;
  });
  const fill =
    shade === "top"
      ? "hsla(180,100%,35%,0.55)"
      : shade === "left"
      ? "hsla(180,100%,20%,0.65)"
      : "hsla(180,100%,25%,0.60)";
  const stroke = "hsla(180,100%,60%,0.4)";
  return (
    <polygon
      points={projected.join(" ")}
      fill={fill}
      stroke={stroke}
      strokeWidth="0.5"
    />
  );
}

function IsoLabel({
  x, y, z, text,
}: {
  x: number; y: number; z: number; text: string;
}) {
  const SCALE = 2.5;
  const cx = 200, cy = 160;
  const { ix, iy } = isoProject(x, y, z, SCALE);
  return (
    <text
      x={cx + ix}
      y={cy - iy - 4}
      fill="hsla(180,100%,80%,0.9)"
      fontSize="7"
      fontFamily="monospace"
      textAnchor="middle"
    >
      {text}
    </text>
  );
}

function renderIsoBox(b: IsoBox, i: number) {
  const { x, y, z, w, d, h } = b;
  const x1 = x + w, y1 = y + d, z1 = z + h;
  return (
    <g key={i}>
      {/* Top face */}
      <IsoFace pts={[[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]]} shade="top" />
      {/* Left face */}
      <IsoFace pts={[[x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1]]} shade="left" />
      {/* Right face */}
      <IsoFace pts={[[x1, y, z], [x1, y1, z], [x1, y1, z1], [x1, y, z1]]} shade="right" />
      {b.label && <IsoLabel x={x + w / 2} y={y + d / 2} z={z1} text={b.label} />}
    </g>
  );
}

function IsometricView({ boxes, title }: { boxes: IsoBox[]; title: string }) {
  return (
    <div className="border border-primary/20 bg-black/30 flex flex-col items-center p-2">
      <div className="text-xs font-mono tracking-widest text-primary/60 mb-2 uppercase">{title}</div>
      <svg viewBox="0 0 400 320" className="w-full max-w-[400px]">
        <rect width="400" height="320" fill="transparent" />
        {boxes.map((b, i) => renderIsoBox(b, i))}
      </svg>
    </div>
  );
}

// ─── Slicer settings panel ───────────────────────────────────────────────────

type SlicerSettings = {
  nozzle: string; bed: string; speed: string; firstLayerSpeed: string;
  layerHeight: string; walls: string; infill: string; supports: string;
  cooling: string; estimatedTime: string; estimatedFilament: string;
};

function SlicerPanel({ s }: { s: SlicerSettings }) {
  const rows: [string, string][] = [
    ["Nozzle", s.nozzle],
    ["Bed", s.bed],
    ["Speed", s.speed],
    ["First layer speed", s.firstLayerSpeed],
    ["Layer height", s.layerHeight],
    ["Walls", s.walls],
    ["Infill", s.infill],
    ["Supports", s.supports],
    ["Cooling", s.cooling],
    ["Est. print time", s.estimatedTime],
    ["Est. filament", s.estimatedFilament],
  ];
  return (
    <div className="border border-primary/20 p-3">
      <div className="text-xs font-mono tracking-widest text-primary mb-3 uppercase">K1C / Hyper PLA Settings</div>
      <div className="space-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between text-xs">
            <span className="text-primary/50 font-mono">{k}</span>
            <span className="text-primary/90 font-mono">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Param slider ─────────────────────────────────────────────────────────────

function ParamSlider({
  label, unit, min, max, step, value, onChange,
}: {
  label: string; unit: string; min: number; max: number; step: number;
  value: number; onChange: (v: number) => void;
}) {
  return (
    <div className="mb-3">
      <div className="flex justify-between mb-1">
        <span className="text-xs font-mono text-primary/60 uppercase tracking-wider">{label}</span>
        <span className="text-xs font-mono text-primary">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1 appearance-none bg-primary/20 rounded-none accent-primary cursor-pointer"
      />
      <div className="flex justify-between text-[9px] text-primary/30 font-mono mt-0.5">
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  );
}

// ─── Part definitions ─────────────────────────────────────────────────────────

type Part = {
  id: string;
  label: string;
  description: string;
  notes: string[];
  warning?: string;
};

const PARTS: Part[] = [
  {
    id: "pi5-tray",
    label: "Pi 5 Tray",
    description: "Mounting tray for Raspberry Pi 5 with standoffs at official Pi 5 hole positions (3.5 / 61.5mm × 3.5 / 52.5mm). Fits onto RC chassis with M3 bolts through base corners.",
    notes: [
      "Standoffs use 2.8mm inner hole — tap M2.5 or use self-tapping M2.5 screws",
      "Print base-down with no supports",
      "After printing, press-fit M2.5 brass heat inserts into standoffs for stronger joints",
      "Total tray height = base + standoff + Pi height ≈ 20–25mm",
    ],
  },
  {
    id: "camera-arm",
    label: "Camera Arm",
    description: "Tilted arm and plate for Raspberry Pi Camera V3 (25×24mm PCB) or V2. The tilt angle controls the camera's view angle from horizontal.",
    notes: [
      "Mount holes on plate are 2.5mm — use M2 × 5mm self-tapping screws",
      "Print with arm pointing up; add supports only if tilt > 45°",
      "For drone use: increase arm thickness to 6mm and use PETG or ASA",
      "Glue foam tape between camera PCB and plate to dampen vibration",
    ],
  },
  {
    id: "l298n-tray",
    label: "L298N Driver Tray",
    description: "Mounting tray for the L298N dual H-bridge motor driver module (43×43mm PCB). Includes standoff pillars at board mounting holes.",
    notes: [
      "Standoffs drilled at 3mm accept M3 self-tapping screws",
      "Wire channel notches on the sides help route motor cables neatly",
      "Mount to chassis rail using M3 bolts through base flange holes",
      "Keeps L298N elevated to allow airflow — it runs warm under load",
    ],
  },
  {
    id: "rc-bumper",
    label: "RC Car Bumper",
    description: "Front bumper guard for RC car chassis up to 100mm wide. Side mounting lips bolt onto chassis rails. Chamfered corners reduce snag points.",
    notes: [
      "Width parameter should match your chassis rail-to-rail distance",
      "Print lip holes in 1.7mm — drill to 3.3mm and use M3 bolts",
      "For harder hits: increase thickness to 8–10mm and use PETG",
      "Leave 3–5mm gap between bumper and body shell for flex absorption",
    ],
    warning: "Hyper PLA has moderate impact resistance. For aggressive off-road use, switch to PETG or TPU for this part.",
  },
];

// ─── Main page ────────────────────────────────────────────────────────────────

export default function PrintPage() {
  const [activeId, setActiveId] = useState("pi5-tray");

  // Pi5 Tray params
  const [trayWall, setTrayWall] = useState(2.8);
  const [trayBase, setTrayBase] = useState(2.8);
  const [trayStandoffH, setTrayStandoffH] = useState(8.5);
  const [trayStandoffOD, setTrayStandoffOD] = useState(7.5);
  const [trayRimH, setTrayRimH] = useState(12);

  // Camera arm params
  const [armLength, setArmLength] = useState(30);
  const [armWidth, setArmWidth] = useState(14);
  const [armThickness, setArmThickness] = useState(4);
  const [armTilt, setArmTilt] = useState(30);

  // L298N tray
  const [l298nWall, setL298nWall] = useState(2.5);
  const [l298nRim, setL298nRim] = useState(6);

  // RC Bumper
  const [bumperWidth, setBumperWidth] = useState(100);
  const [bumperHeight, setBumperHeight] = useState(28);
  const [bumperThick, setBumperThick] = useState(5);
  const [bumperLip, setBumperLip] = useState(12);

  const part = PARTS.find(p => p.id === activeId)!;

  const getPiTrayBoxes = useCallback((): IsoBox[] => {
    const w = 85 + 2 * 3 + 2 * trayWall;
    const d = 56 + 2 * 3 + 2 * trayWall;
    const boxes: IsoBox[] = [
      { x: 0, y: 0, z: 0, w, d, h: trayBase, label: "BASE" },
      { x: 0, y: 0, z: trayBase, w, d: trayWall, h: trayRimH },
      { x: 0, y: d - trayWall, z: trayBase, w, d: trayWall, h: trayRimH },
      { x: 0, y: trayWall, z: trayBase, w: trayWall, d: d - 2 * trayWall, h: trayRimH },
      { x: w - trayWall, y: trayWall, z: trayBase, w: trayWall, d: d - 2 * trayWall, h: trayRimH },
    ];
    const off = trayWall + 3;
    for (const [hx, hy] of [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]]) {
      boxes.push({ x: off + hx - trayStandoffOD / 2, y: off + hy - trayStandoffOD / 2, z: trayBase, w: trayStandoffOD, d: trayStandoffOD, h: trayStandoffH, label: "M2.5" });
    }
    return boxes;
  }, [trayWall, trayBase, trayRimH, trayStandoffH, trayStandoffOD]);

  const getCameraArmBoxes = useCallback((): IsoBox[] => {
    const boxes: IsoBox[] = [
      { x: -20, y: 0, z: 0, w: 40, d: 18, h: 5, label: "BASE" },
    ];
    const tiltRad = (armTilt * Math.PI) / 180;
    const nSegs = 5;
    for (let i = 0; i < nSegs; i++) {
      const t0 = i / nSegs;
      const t1 = (i + 1) / nSegs;
      const y0 = t0 * armLength * Math.cos(tiltRad) + 18;
      const y1 = t1 * armLength * Math.cos(tiltRad) + 18;
      const z0 = 5 + t0 * armLength * Math.sin(tiltRad);
      boxes.push({ x: -armWidth / 2, y: y0, z: z0, w: armWidth, d: Math.max(y1 - y0, 1), h: Math.max(armThickness, 2) });
    }
    const plateY = armLength * Math.cos(tiltRad) + 18;
    const plateZ = 5 + armLength * Math.sin(tiltRad);
    boxes.push({ x: -17, y: plateY, z: plateZ, w: 34, d: 28, h: 3.5, label: "CAM PLATE" });
    return boxes;
  }, [armLength, armWidth, armThickness, armTilt]);

  const getL298NBoxes = useCallback((): IsoBox[] => {
    const totalW = 43 + 2 * l298nWall + 2;
    const totalD = 43 + 2 * l298nWall + 2;
    return [
      { x: 0, y: 0, z: 0, w: totalW, d: totalD, h: 2.5, label: "BASE" },
      { x: 0, y: 0, z: 2.5, w: totalW, d: l298nWall, h: l298nRim },
      { x: 0, y: totalD - l298nWall, z: 2.5, w: totalW, d: l298nWall, h: l298nRim },
      { x: 0, y: l298nWall, z: 2.5, w: l298nWall, d: totalD - 2 * l298nWall, h: l298nRim },
      { x: totalW - l298nWall, y: l298nWall, z: 2.5, w: l298nWall, d: totalD - 2 * l298nWall, h: l298nRim },
      { x: l298nWall + 1, y: l298nWall + 1, z: 2.5, w: 7, d: 7, h: 6, label: "STOF" },
      { x: l298nWall + 35, y: l298nWall + 1, z: 2.5, w: 7, d: 7, h: 6, label: "STOF" },
      { x: l298nWall + 1, y: l298nWall + 35, z: 2.5, w: 7, d: 7, h: 6 },
      { x: l298nWall + 35, y: l298nWall + 35, z: 2.5, w: 7, d: 7, h: 6 },
    ];
  }, [l298nWall, l298nRim]);

  const getBumperBoxes = useCallback((): IsoBox[] => [
    { x: -bumperWidth / 2, y: 0, z: 0, w: bumperWidth, d: bumperThick, h: bumperHeight, label: "BUMPER" },
    { x: -bumperWidth / 2 - bumperLip, y: 0, z: 2, w: bumperLip, d: bumperThick, h: bumperHeight - 4, label: "LIP" },
    { x: bumperWidth / 2, y: 0, z: 2, w: bumperLip, d: bumperThick, h: bumperHeight - 4, label: "LIP" },
  ], [bumperWidth, bumperThick, bumperHeight, bumperLip]);

  function getBoxes(): IsoBox[] {
    if (activeId === "pi5-tray") return getPiTrayBoxes();
    if (activeId === "camera-arm") return getCameraArmBoxes();
    if (activeId === "l298n-tray") return getL298NBoxes();
    if (activeId === "rc-bumper") return getBumperBoxes();
    return [];
  }

  function handleDownload() {
    let stl = "";
    let filename = "";

    if (activeId === "pi5-tray") {
      const p: PiTrayParams = { wallThickness: trayWall, baseThickness: trayBase, standoffHeight: trayStandoffH, standoffOD: trayStandoffOD, standoffID: 2.8, rimHeight: trayRimH, clearance: 3 };
      stl = generatePi5Tray(p);
      filename = `jarvis-pi5-tray-wall${trayWall}-stof${trayStandoffH}.stl`;
    } else if (activeId === "camera-arm") {
      const p: CameraArmParams = { armWidth, armLength, armThickness, tiltAngleDeg: armTilt, mountPlateW: 34, mountPlateD: 28, mountPlateT: 3.5, baseW: 40, baseD: 18, baseH: 5 };
      stl = generateCameraArm(p);
      filename = `jarvis-camera-arm-${armTilt}deg-${armLength}mm.stl`;
    } else if (activeId === "l298n-tray") {
      const p: L298NTrayParams = { wallThickness: l298nWall, baseThickness: 2.5, rimHeight: l298nRim };
      stl = generateL298NTray(p);
      filename = `jarvis-l298n-tray.stl`;
    } else if (activeId === "rc-bumper") {
      const p: RcBumperParams = { width: bumperWidth, height: bumperHeight, thickness: bumperThick, lipDepth: bumperLip, cornerR: 8 };
      stl = generateRcBumper(p);
      filename = `jarvis-rc-bumper-${bumperWidth}mm.stl`;
    }

    if (stl) downloadSTL(stl, filename);
  }

  const slicerByPart: Record<string, SlicerSettings> = {
    "pi5-tray": {
      nozzle: "230–233°C", bed: "60°C", speed: "220 mm/s", firstLayerSpeed: "50 mm/s",
      layerHeight: "0.2mm", walls: "3–4", infill: "25% Cubic", supports: "None",
      cooling: "100% from layer 3", estimatedTime: "2.5–3h", estimatedFilament: "~22g",
    },
    "camera-arm": {
      nozzle: "232–235°C", bed: "60°C", speed: "200 mm/s", firstLayerSpeed: "45 mm/s",
      layerHeight: "0.15mm", walls: "4", infill: "40% Gyroid", supports: "Only if tilt >45°",
      cooling: "100% from layer 2", estimatedTime: "1–1.5h", estimatedFilament: "~9g",
    },
    "l298n-tray": {
      nozzle: "230°C", bed: "60°C", speed: "240 mm/s", firstLayerSpeed: "50 mm/s",
      layerHeight: "0.2mm", walls: "3", infill: "20% Cubic", supports: "None",
      cooling: "100% from layer 3", estimatedTime: "45min–1h", estimatedFilament: "~10g",
    },
    "rc-bumper": {
      nozzle: "232°C", bed: "60°C", speed: "200 mm/s", firstLayerSpeed: "45 mm/s",
      layerHeight: "0.2mm", walls: "4", infill: "35% Gyroid", supports: "None",
      cooling: "100% from layer 2", estimatedTime: "1–2h", estimatedFilament: "~18g",
    },
  };

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-primary/20">
        <Printer className="w-5 h-5 text-primary" />
        <h1 className="font-mono tracking-widest text-sm text-primary uppercase">3D Print Studio — K1C / Hyper PLA</h1>
        <div className="ml-auto text-[10px] font-mono text-primary/40 tracking-widest">CREALITY K1C · HYPER PLA · ORCA SLICER</div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left — Part selector */}
        <div className="w-44 shrink-0 border-r border-primary/20 overflow-y-auto">
          <div className="p-3 border-b border-primary/10">
            <div className="text-[10px] font-mono tracking-widest text-primary/40 uppercase">Select Part</div>
          </div>
          {PARTS.map(p => (
            <button
              key={p.id}
              onClick={() => setActiveId(p.id)}
              className={`w-full text-left px-4 py-3 border-l-2 transition-colors ${activeId === p.id ? "border-primary bg-primary/10 text-primary" : "border-transparent text-primary/40 hover:text-primary hover:bg-primary/5"}`}
            >
              <div className="font-mono text-xs tracking-wider uppercase">{p.label}</div>
            </button>
          ))}
          <div className="p-3 mt-2 border-t border-primary/10">
            <div className="text-[9px] font-mono text-primary/30 leading-relaxed">
              STL files are generated in your browser — no server needed. Open in Orca Slicer or Creality Print 5.
            </div>
          </div>
        </div>

        {/* Center — Preview + Info */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <IsometricView boxes={getBoxes()} title={`${part.label} — Isometric Preview`} />

          <div className="border border-primary/20 p-4">
            <div className="font-mono text-xs tracking-wider text-primary uppercase mb-2">{part.label}</div>
            <p className="text-xs text-primary/60 leading-relaxed mb-3">{part.description}</p>
            <div className="space-y-1.5">
              {part.notes.map((n, i) => (
                <div key={i} className="flex gap-2 text-xs text-primary/60">
                  <Info className="w-3 h-3 text-primary/40 shrink-0 mt-0.5" />
                  <span>{n}</span>
                </div>
              ))}
            </div>
            {part.warning && (
              <div className="flex gap-2 border border-yellow-500/30 bg-yellow-500/5 p-2 mt-3">
                <AlertTriangle className="w-3 h-3 text-yellow-400 shrink-0 mt-0.5" />
                <span className="text-[11px] text-yellow-300/70">{part.warning}</span>
              </div>
            )}
          </div>

          <SlicerPanel s={slicerByPart[activeId]!} />
        </div>

        {/* Right — Parameters + Download */}
        <div className="w-64 shrink-0 border-l border-primary/20 overflow-y-auto p-4 space-y-4">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-primary/40 uppercase mb-3">Parameters</div>

            {activeId === "pi5-tray" && (
              <>
                <ParamSlider label="Wall Thickness" unit="mm" min={2} max={5} step={0.2} value={trayWall} onChange={setTrayWall} />
                <ParamSlider label="Base Thickness" unit="mm" min={2} max={5} step={0.2} value={trayBase} onChange={setTrayBase} />
                <ParamSlider label="Rim Height" unit="mm" min={8} max={20} step={0.5} value={trayRimH} onChange={setTrayRimH} />
                <ParamSlider label="Standoff Height" unit="mm" min={5} max={15} step={0.5} value={trayStandoffH} onChange={setTrayStandoffH} />
                <ParamSlider label="Standoff Outer Ø" unit="mm" min={5} max={10} step={0.5} value={trayStandoffOD} onChange={setTrayStandoffOD} />
              </>
            )}

            {activeId === "camera-arm" && (
              <>
                <ParamSlider label="Arm Length" unit="mm" min={15} max={60} step={1} value={armLength} onChange={setArmLength} />
                <ParamSlider label="Arm Width" unit="mm" min={8} max={24} step={1} value={armWidth} onChange={setArmWidth} />
                <ParamSlider label="Arm Thickness" unit="mm" min={3} max={10} step={0.5} value={armThickness} onChange={setArmThickness} />
                <ParamSlider label="Tilt Angle" unit="°" min={0} max={60} step={1} value={armTilt} onChange={setArmTilt} />
              </>
            )}

            {activeId === "l298n-tray" && (
              <>
                <ParamSlider label="Wall Thickness" unit="mm" min={1.5} max={5} step={0.2} value={l298nWall} onChange={setL298nWall} />
                <ParamSlider label="Rim Height" unit="mm" min={4} max={14} step={0.5} value={l298nRim} onChange={setL298nRim} />
              </>
            )}

            {activeId === "rc-bumper" && (
              <>
                <ParamSlider label="Width" unit="mm" min={60} max={160} step={2} value={bumperWidth} onChange={setBumperWidth} />
                <ParamSlider label="Height" unit="mm" min={16} max={50} step={1} value={bumperHeight} onChange={setBumperHeight} />
                <ParamSlider label="Thickness" unit="mm" min={3} max={12} step={0.5} value={bumperThick} onChange={setBumperThick} />
                <ParamSlider label="Lip Depth" unit="mm" min={6} max={24} step={1} value={bumperLip} onChange={setBumperLip} />
              </>
            )}
          </div>

          <div className="border-t border-primary/20 pt-4 space-y-2">
            <button
              onClick={handleDownload}
              className="w-full flex items-center justify-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 text-primary font-mono tracking-widest text-xs py-3 transition-colors"
            >
              <Download className="w-4 h-4" />
              DOWNLOAD STL
            </button>
            <div className="text-[9px] font-mono text-primary/30 text-center leading-relaxed">
              ASCII STL · Ready for Orca Slicer or Creality Print 5
            </div>
          </div>

          <div className="border border-primary/10 p-3 space-y-2">
            <div className="text-[10px] font-mono tracking-widest text-primary/40 uppercase">After Printing</div>
            {activeId === "pi5-tray" && (
              <ul className="space-y-1">
                {["Drill standoffs with 2.5mm bit", "Tap M2.5 or use self-tapping screws", "Drill base corner holes 3.3mm for M3 bolts"].map(s => (
                  <li key={s} className="text-[10px] text-primary/50 flex gap-1.5"><span className="text-primary">›</span>{s}</li>
                ))}
              </ul>
            )}
            {activeId === "camera-arm" && (
              <ul className="space-y-1">
                {["Drill camera plate holes 2.2mm", "Use M2×5 self-tapping screws", "Glue 2mm foam tape to camera back face"].map(s => (
                  <li key={s} className="text-[10px] text-primary/50 flex gap-1.5"><span className="text-primary">›</span>{s}</li>
                ))}
              </ul>
            )}
            {activeId === "l298n-tray" && (
              <ul className="space-y-1">
                {["Drill standoffs 3mm", "Use M3 self-tapping screws", "Ensure L298N heat tab has airflow clearance"].map(s => (
                  <li key={s} className="text-[10px] text-primary/50 flex gap-1.5"><span className="text-primary">›</span>{s}</li>
                ))}
              </ul>
            )}
            {activeId === "rc-bumper" && (
              <ul className="space-y-1">
                {["Drill lip holes 3.3mm", "Use M3×10 bolts + nyloc nuts", "Optional: add foam strip to front face"].map(s => (
                  <li key={s} className="text-[10px] text-primary/50 flex gap-1.5"><span className="text-primary">›</span>{s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
