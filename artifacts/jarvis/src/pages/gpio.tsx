import { useState, useEffect } from "react";
import { Cpu, Copy, RotateCcw, Check } from "lucide-react";

const LS_KEY = "jarvis-gpio-assignments";

type PinFunction = "power3v3" | "power5v" | "gnd" | "gpio" | "uart" | "i2c" | "spi" | "pwm" | "id";

type Pin = {
  physical: number;
  name: string;
  gpio?: number;
  func: PinFunction;
  altFunctions?: string[];
};

const PINS: Pin[] = [
  { physical: 1, name: "3.3V", func: "power3v3" },
  { physical: 2, name: "5V", func: "power5v" },
  { physical: 3, name: "GPIO 2", gpio: 2, func: "i2c", altFunctions: ["SDA1"] },
  { physical: 4, name: "5V", func: "power5v" },
  { physical: 5, name: "GPIO 3", gpio: 3, func: "i2c", altFunctions: ["SCL1"] },
  { physical: 6, name: "GND", func: "gnd" },
  { physical: 7, name: "GPIO 4", gpio: 4, func: "gpio", altFunctions: ["GPCLK0"] },
  { physical: 8, name: "GPIO 14", gpio: 14, func: "uart", altFunctions: ["TXD"] },
  { physical: 9, name: "GND", func: "gnd" },
  { physical: 10, name: "GPIO 15", gpio: 15, func: "uart", altFunctions: ["RXD"] },
  { physical: 11, name: "GPIO 17", gpio: 17, func: "gpio" },
  { physical: 12, name: "GPIO 18", gpio: 18, func: "pwm", altFunctions: ["PWM0"] },
  { physical: 13, name: "GPIO 27", gpio: 27, func: "gpio" },
  { physical: 14, name: "GND", func: "gnd" },
  { physical: 15, name: "GPIO 22", gpio: 22, func: "gpio" },
  { physical: 16, name: "GPIO 23", gpio: 23, func: "gpio" },
  { physical: 17, name: "3.3V", func: "power3v3" },
  { physical: 18, name: "GPIO 24", gpio: 24, func: "pwm", altFunctions: ["PWM1"] },
  { physical: 19, name: "GPIO 10", gpio: 10, func: "spi", altFunctions: ["MOSI"] },
  { physical: 20, name: "GND", func: "gnd" },
  { physical: 21, name: "GPIO 9", gpio: 9, func: "spi", altFunctions: ["MISO"] },
  { physical: 22, name: "GPIO 25", gpio: 25, func: "pwm", altFunctions: ["PWM1"] },
  { physical: 23, name: "GPIO 11", gpio: 11, func: "spi", altFunctions: ["SCLK"] },
  { physical: 24, name: "GPIO 8", gpio: 8, func: "spi", altFunctions: ["CE0"] },
  { physical: 25, name: "GND", func: "gnd" },
  { physical: 26, name: "GPIO 7", gpio: 7, func: "spi", altFunctions: ["CE1"] },
  { physical: 27, name: "GPIO 0", gpio: 0, func: "id", altFunctions: ["ID_SD"] },
  { physical: 28, name: "GPIO 1", gpio: 1, func: "id", altFunctions: ["ID_SC"] },
  { physical: 29, name: "GPIO 5", gpio: 5, func: "gpio" },
  { physical: 30, name: "GND", func: "gnd" },
  { physical: 31, name: "GPIO 6", gpio: 6, func: "gpio" },
  { physical: 32, name: "GPIO 12", gpio: 12, func: "pwm", altFunctions: ["PWM0"] },
  { physical: 33, name: "GPIO 13", gpio: 13, func: "pwm", altFunctions: ["PWM1"] },
  { physical: 34, name: "GND", func: "gnd" },
  { physical: 35, name: "GPIO 19", gpio: 19, func: "spi", altFunctions: ["MISO1"] },
  { physical: 36, name: "GPIO 16", gpio: 16, func: "gpio" },
  { physical: 37, name: "GPIO 26", gpio: 26, func: "gpio" },
  { physical: 38, name: "GPIO 20", gpio: 20, func: "spi", altFunctions: ["MOSI1"] },
  { physical: 39, name: "GND", func: "gnd" },
  { physical: 40, name: "GPIO 21", gpio: 21, func: "spi", altFunctions: ["SCLK1"] },
];

const FUNC_COLORS: Record<PinFunction, string> = {
  power3v3: "border-yellow-400/60 bg-yellow-400/15 text-yellow-300",
  power5v:  "border-red-400/60 bg-red-400/15 text-red-300",
  gnd:      "border-zinc-600/60 bg-zinc-800/60 text-zinc-400",
  gpio:     "border-primary/50 bg-primary/10 text-primary",
  uart:     "border-purple-400/60 bg-purple-400/10 text-purple-300",
  i2c:      "border-blue-400/60 bg-blue-400/10 text-blue-300",
  spi:      "border-orange-400/60 bg-orange-400/10 text-orange-300",
  pwm:      "border-green-400/60 bg-green-400/15 text-green-300",
  id:       "border-zinc-500/40 bg-zinc-700/20 text-zinc-500",
};

const FUNC_LABELS: Record<PinFunction, string> = {
  power3v3: "3.3V",
  power5v:  "5V",
  gnd:      "GND",
  gpio:     "GPIO",
  uart:     "UART",
  i2c:      "I²C",
  spi:      "SPI",
  pwm:      "PWM",
  id:       "ID",
};

const JARVIS_RC_PINS: Record<number, string> = {
  17: "L298N IN1 (Motor A →)",
  18: "L298N IN2 (Motor A ←)",
  22: "L298N IN3 (Motor B →)",
  23: "L298N IN4 (Motor B ←)",
  25: "L298N ENA (Motor A PWM)",
  24: "L298N ENB (Motor B PWM)",
  12: "Servo Steering (PWM0)",
  8:  "UART → Flight Controller TX",
  10: "UART → Flight Controller RX",
};

const DEFAULT_CUSTOM: Record<number, string> = { ...JARVIS_RC_PINS };

function loadFromStorage(): Record<number, string> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as Record<number, string>;
  } catch { /* ignore */ }
  return { ...DEFAULT_CUSTOM };
}

export default function GpioPage() {
  const [customLabels, setCustomLabels] = useState<Record<number, string>>(loadFromStorage);
  const [selected, setSelected] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [copied, setCopied] = useState(false);
  const [showFilter, setShowFilter] = useState<PinFunction | "all">("all");

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(customLabels));
    } catch { /* ignore */ }
  }, [customLabels]);

  const selectPin = (gpio: number) => {
    if (selected === gpio) {
      setSelected(null);
    } else {
      setSelected(gpio);
      setEditLabel(customLabels[gpio] ?? "");
    }
  };

  const saveLabel = () => {
    if (selected === null) return;
    setCustomLabels(prev => {
      const next = { ...prev };
      if (editLabel.trim()) {
        next[selected] = editLabel.trim();
      } else {
        delete next[selected];
      }
      return next;
    });
    setSelected(null);
  };

  const resetAll = () => {
    setCustomLabels({ ...DEFAULT_CUSTOM });
    setSelected(null);
  };

  const exportConfig = () => {
    const lines = ["# JARVIS GPIO Pin Assignments", "# Generated by JARVIS GPIO Map", ""];
    for (const pin of PINS) {
      if (pin.gpio !== undefined && customLabels[pin.gpio]) {
        lines.push(`GPIO ${pin.gpio.toString().padStart(2, " ")} (Pin ${pin.physical.toString().padStart(2, " ")}): ${customLabels[pin.gpio]}`);
      }
    }
    const text = lines.join("\n");
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredPins = PINS.filter(p => showFilter === "all" || p.func === showFilter);

  const renderPin = (pin: Pin, side: "left" | "right") => {
    const isAssigned = pin.gpio !== undefined && !!customLabels[pin.gpio];
    const isSelected = pin.gpio !== undefined && selected === pin.gpio;
    const isJarvisDefault = pin.gpio !== undefined && !!JARVIS_RC_PINS[pin.gpio];
    const label = pin.gpio !== undefined ? customLabels[pin.gpio] : undefined;

    const colorClass = FUNC_COLORS[pin.func];
    const canClick = pin.gpio !== undefined;

    const pinDot = (
      <div
        onClick={() => canClick && selectPin(pin.gpio!)}
        className={`
          flex items-center justify-center w-7 h-7 border text-[9px] font-mono font-bold transition-all
          ${colorClass}
          ${canClick ? "cursor-pointer hover:brightness-125" : "cursor-default"}
          ${isSelected ? "ring-1 ring-primary ring-offset-1 ring-offset-black scale-110" : ""}
          ${isAssigned ? "shadow-[0_0_6px_hsla(180,100%,50%,0.3)]" : ""}
        `}
        title={pin.name + (label ? ` — ${label}` : "")}
      >
        {pin.physical}
      </div>
    );

    const nameDisplay = (
      <div className={`flex flex-col ${side === "right" ? "items-start" : "items-end"} min-w-0`}>
        <span className="text-[10px] font-mono text-primary/70 truncate max-w-[90px]">{pin.name}</span>
        {pin.altFunctions && (
          <span className="text-[8px] font-mono text-primary/30">{pin.altFunctions.join(" / ")}</span>
        )}
        {label && (
          <span className="text-[9px] font-mono text-primary/90 truncate max-w-[110px]">{label}</span>
        )}
      </div>
    );

    return (
      <div key={pin.physical} className={`flex items-center gap-2 ${side === "right" ? "flex-row" : "flex-row-reverse"} ${isSelected ? "bg-primary/5" : ""}`}>
        {nameDisplay}
        {pinDot}
      </div>
    );
  };

  const pairCount = 20;
  const pairs: [Pin, Pin][] = [];
  for (let i = 0; i < pairCount; i++) {
    pairs.push([PINS[i * 2]!, PINS[i * 2 + 1]!]);
  }

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-primary/20 shrink-0">
        <Cpu className="w-5 h-5 text-primary" />
        <h1 className="font-mono tracking-widest text-sm text-primary uppercase">GPIO Pin Map — Raspberry Pi 5</h1>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={resetAll} className="flex items-center gap-1.5 px-3 py-1.5 border border-primary/20 hover:bg-primary/10 text-primary/50 hover:text-primary font-mono text-[10px] transition-colors">
            <RotateCcw className="w-3 h-3" /> RESET
          </button>
          <button onClick={exportConfig} className="flex items-center gap-1.5 px-3 py-1.5 border border-primary/30 hover:bg-primary/10 text-primary font-mono text-[10px] transition-colors">
            {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
            {copied ? "COPIED" : "COPY CONFIG"}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Pin diagram */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Filter bar */}
          <div className="flex flex-wrap gap-2 mb-5">
            {(["all", ...Object.keys(FUNC_LABELS)] as ("all" | PinFunction)[]).map(f => (
              <button
                key={f}
                onClick={() => setShowFilter(f)}
                className={`px-2.5 py-1 text-[9px] font-mono tracking-wider border transition-colors ${showFilter === f ? "border-primary bg-primary/20 text-primary" : "border-primary/20 text-primary/40 hover:border-primary/40 hover:text-primary/60"}`}
              >
                {f === "all" ? "ALL" : FUNC_LABELS[f]}
              </button>
            ))}
          </div>

          {/* 40-pin header diagram */}
          <div className="border border-primary/20 p-5 inline-block min-w-0">
            <div className="text-[9px] font-mono text-primary/30 mb-4 uppercase tracking-widest">40-Pin GPIO Header (click GPIO pins to assign labels)</div>

            {/* Connector housing */}
            <div className="border border-primary/20 bg-black/20 px-3 py-2 mb-1">
              <div className="text-[8px] font-mono text-primary/20 text-center tracking-widest">USB-C POWER ↑ · CORNER OF BOARD</div>
            </div>

            <div className="flex flex-col gap-1">
              {pairs.map(([leftPin, rightPin], rowIdx) => {
                if (showFilter !== "all" && leftPin.func !== showFilter && rightPin.func !== showFilter) return null;
                return (
                  <div key={rowIdx} className="flex items-center justify-center gap-2 py-0.5">
                    <div className="w-[180px]">{renderPin(leftPin, "left")}</div>
                    <div className="h-px w-3 bg-primary/20" />
                    <div className="w-[180px]">{renderPin(rightPin, "right")}</div>
                  </div>
                );
              })}
            </div>

            <div className="border border-primary/20 bg-black/20 px-3 py-2 mt-1">
              <div className="text-[8px] font-mono text-primary/20 text-center tracking-widest">PIN 39/40 END</div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-5 flex flex-wrap gap-3">
            {(Object.entries(FUNC_LABELS) as [PinFunction, string][]).map(([f, label]) => (
              <div key={f} className={`flex items-center gap-1.5 px-2 py-1 border text-[9px] font-mono ${FUNC_COLORS[f]}`}>
                <div className="w-2 h-2 rounded-full bg-current opacity-70" />
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Right panel */}
        <div className="w-72 shrink-0 border-l border-primary/20 overflow-y-auto p-4 space-y-4">
          {/* Edit panel */}
          {selected !== null ? (
            <div className="border border-primary/30 p-4">
              <div className="font-mono text-[10px] tracking-widest text-primary/60 uppercase mb-3">
                Assign Label — GPIO {selected}
              </div>
              <input
                autoFocus
                type="text"
                value={editLabel}
                onChange={e => setEditLabel(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") saveLabel(); if (e.key === "Escape") setSelected(null); }}
                placeholder="e.g. Motor A Forward"
                className="w-full bg-black/40 border border-primary/30 text-primary text-xs font-mono px-3 py-2 placeholder-primary/20 focus:outline-none focus:border-primary/60 mb-3"
              />
              <div className="flex gap-2">
                <button onClick={saveLabel} className="flex-1 py-2 border border-primary/50 bg-primary/10 text-primary font-mono text-[10px] hover:bg-primary/20">SAVE</button>
                <button onClick={() => setSelected(null)} className="px-3 py-2 border border-primary/20 text-primary/40 font-mono text-[10px] hover:text-primary">CANCEL</button>
              </div>
              <div className="text-[9px] text-primary/30 font-mono mt-2">Leave blank to clear the label</div>
            </div>
          ) : (
            <div className="border border-primary/10 p-4 text-[10px] font-mono text-primary/40">
              Click any GPIO pin in the diagram to assign it a label for your wiring plan.
            </div>
          )}

          {/* JARVIS RC defaults */}
          <div className="border border-primary/20 p-4">
            <div className="font-mono text-[10px] tracking-widest text-primary uppercase mb-3">JARVIS RC Default Pins</div>
            <div className="space-y-2">
              {Object.entries(JARVIS_RC_PINS).map(([gpio, desc]) => {
                const pin = PINS.find(p => p.gpio === Number(gpio));
                return (
                  <div key={gpio} className="flex items-start gap-2 text-[10px] font-mono">
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-primary border border-primary/30 px-1">GPIO {gpio}</span>
                      <span className="text-primary/30">P{pin?.physical}</span>
                    </div>
                    <span className="text-primary/50 leading-relaxed">{desc}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assigned pins summary */}
          <div className="border border-primary/20 p-4">
            <div className="font-mono text-[10px] tracking-widest text-primary uppercase mb-3">
              Assigned Pins ({Object.keys(customLabels).length})
            </div>
            {Object.keys(customLabels).length === 0 ? (
              <div className="text-[10px] text-primary/30">None assigned</div>
            ) : (
              <div className="space-y-1.5">
                {Object.entries(customLabels).map(([gpio, label]) => {
                  const pin = PINS.find(p => p.gpio === Number(gpio));
                  return (
                    <div key={gpio} className="text-[10px] font-mono flex items-start gap-2">
                      <span className="text-primary/50 shrink-0">GPIO {gpio}</span>
                      <span className="text-primary/80 leading-relaxed">{label}</span>
                      <button
                        onClick={() => { setCustomLabels(prev => { const n = { ...prev }; delete n[Number(gpio)]; return n; }); }}
                        className="ml-auto text-primary/20 hover:text-red-400 transition-colors shrink-0"
                      >×</button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick ref */}
          <div className="border border-primary/10 p-4 space-y-2 text-[10px] font-mono text-primary/40">
            <div className="text-primary/60 uppercase tracking-widest mb-2">Quick Reference</div>
            <div>› Max 3.3V output per GPIO pin: 16mA</div>
            <div>› Total 3.3V GPIO current: 50mA</div>
            <div>› PWM hardware: GPIO 12, 13, 18, 19 (Pi 5)</div>
            <div>› SPI0: GPIO 8–11, SPI1: GPIO 16–21</div>
            <div>› I²C1: GPIO 2 (SDA), 3 (SCL)</div>
            <div>› UART0 (console): GPIO 14 (TX), 15 (RX)</div>
            <div>› Never connect 5V to a GPIO pin — it will damage the Pi</div>
          </div>
        </div>
      </div>
    </div>
  );
}
