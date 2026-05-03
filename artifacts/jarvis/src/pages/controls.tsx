import { useState, useEffect, useRef } from "react";
import { useSendRcCommand, useGetRcStatus, getGetRcStatusQueryKey } from "@workspace/api-client-react";
import { Gamepad2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, RotateCw, ChevronUp, ChevronDown } from "lucide-react";
import { Slider } from "@/components/ui/slider";

type VehicleMode = "car" | "drone";
type Direction = "forward" | "backward" | "left" | "right" | "up" | "down" | "rotate_left" | "rotate_right" | "stop";

export default function ControlsPage() {
  const [vehicleMode, setVehicleMode] = useState<VehicleMode>("car");
  const [speed, setSpeed] = useState(60);
  const [isHolding, setIsHolding] = useState(false);
  const activeCommandRef = useRef<Direction | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const sendCmd = useSendRcCommand();
  const { data: rcStatus } = useGetRcStatus({
    query: { refetchInterval: 2000, queryKey: getGetRcStatusQueryKey() }
  });

  const sendDirection = (direction: Direction) => {
    sendCmd.mutate({ data: { direction, speed, vehicleType: vehicleMode } });
  };

  const handlePressStart = (dir: Direction) => {
    activeCommandRef.current = dir;
    setIsHolding(true);
    sendDirection(dir);
    intervalRef.current = setInterval(() => {
      sendDirection(dir);
    }, 150);
  };

  const handlePressEnd = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (activeCommandRef.current !== null) {
      sendDirection("stop");
      activeCommandRef.current = null;
      setIsHolding(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return; // Let interval handle repeats
      
      let dir: Direction | null = null;
      if (vehicleMode === "car") {
        if (e.key === "ArrowUp" || e.key === "w") dir = "forward";
        else if (e.key === "ArrowDown" || e.key === "s") dir = "backward";
        else if (e.key === "ArrowLeft" || e.key === "a") dir = "left";
        else if (e.key === "ArrowRight" || e.key === "d") dir = "right";
      } else {
        if (e.key === "w") dir = "forward";
        else if (e.key === "s") dir = "backward";
        else if (e.key === "a") dir = "left";
        else if (e.key === "d") dir = "right";
        else if (e.key === "ArrowUp") dir = "up";
        else if (e.key === "ArrowDown") dir = "down";
        else if (e.key === "ArrowLeft") dir = "rotate_left";
        else if (e.key === "ArrowRight") dir = "rotate_right";
      }

      if (dir) handlePressStart(dir);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      let dir: Direction | null = null;
      if (vehicleMode === "car") {
        if (e.key === "ArrowUp" || e.key === "w") dir = "forward";
        else if (e.key === "ArrowDown" || e.key === "s") dir = "backward";
        else if (e.key === "ArrowLeft" || e.key === "a") dir = "left";
        else if (e.key === "ArrowRight" || e.key === "d") dir = "right";
      } else {
        if (e.key === "w") dir = "forward";
        else if (e.key === "s") dir = "backward";
        else if (e.key === "a") dir = "left";
        else if (e.key === "d") dir = "right";
        else if (e.key === "ArrowUp") dir = "up";
        else if (e.key === "ArrowDown") dir = "down";
        else if (e.key === "ArrowLeft") dir = "rotate_left";
        else if (e.key === "ArrowRight") dir = "rotate_right";
      }

      if (dir && activeCommandRef.current === dir) {
        handlePressEnd();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [vehicleMode, speed]);

  const ControlButton = ({ dir, icon: Icon, className = "" }: { dir: Direction, icon: any, className?: string }) => {
    const isActive = activeCommandRef.current === dir;
    return (
      <button
        data-testid={`btn-${dir}`}
        className={`w-20 h-20 flex items-center justify-center transition-all duration-75 select-none touch-none ${
          isActive 
            ? "bg-primary/30 border-primary shadow-[0_0_15px_hsl(var(--primary)/0.4)] text-primary" 
            : "border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary/80 hover:text-primary"
        } ${className}`}
        onPointerDown={(e) => { e.preventDefault(); handlePressStart(dir); }}
        onPointerUp={(e) => { e.preventDefault(); handlePressEnd(); }}
        onPointerLeave={(e) => { e.preventDefault(); handlePressEnd(); }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Icon className="w-8 h-8 pointer-events-none" />
      </button>
    );
  };

  return (
    <div className="p-8 min-h-full flex flex-col items-center justify-center bg-background select-none">
      <div className="w-full max-w-3xl flex flex-col gap-12 relative">
        <div className="hud-bracket hud-bracket-tl -top-4 -left-4" />
        <div className="hud-bracket hud-bracket-tr -top-4 -right-4" />
        <div className="hud-bracket hud-bracket-bl -bottom-4 -left-4" />
        <div className="hud-bracket hud-bracket-br -bottom-4 -right-4" />

        <div className="flex items-center justify-between border-b border-primary/20 pb-6">
          <div className="flex items-center gap-4">
            <Gamepad2 className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">RC Telemetry</h1>
          </div>
          <div className="flex gap-2">
            <button 
              className={`px-6 py-2 border font-mono tracking-widest text-sm transition-colors ${vehicleMode === "car" ? "bg-primary/20 border-primary text-primary shadow-[0_0_10px_hsl(var(--primary)/0.2)]" : "border-primary/30 bg-transparent text-primary/50"}`}
              onClick={() => setVehicleMode("car")}
            >
              CAR
            </button>
            <button 
              className={`px-6 py-2 border font-mono tracking-widest text-sm transition-colors ${vehicleMode === "drone" ? "bg-primary/20 border-primary text-primary shadow-[0_0_10px_hsl(var(--primary)/0.2)]" : "border-primary/30 bg-transparent text-primary/50"}`}
              onClick={() => setVehicleMode("drone")}
            >
              DRONE
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-12">
          {vehicleMode === "car" ? (
            <div className="grid grid-cols-3 gap-4" data-testid="car-controls">
              <div />
              <ControlButton dir="forward" icon={ArrowUp} className="rounded-t-xl" />
              <div />
              <ControlButton dir="left" icon={ArrowLeft} className="rounded-l-xl" />
              <button
                className="w-20 h-20 rounded-full border-2 border-red-500/50 bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center font-bold tracking-widest text-sm"
                onPointerDown={(e) => { e.preventDefault(); handlePressStart("stop"); }}
                onPointerUp={(e) => { e.preventDefault(); handlePressEnd(); }}
                onPointerLeave={(e) => { e.preventDefault(); handlePressEnd(); }}
              >
                STOP
              </button>
              <ControlButton dir="right" icon={ArrowRight} className="rounded-r-xl" />
              <div />
              <ControlButton dir="backward" icon={ArrowDown} className="rounded-b-xl" />
              <div />
            </div>
          ) : (
            <div className="flex gap-16" data-testid="drone-controls">
              <div className="grid grid-cols-3 gap-4 bg-primary/5 p-4 border border-primary/20">
                <div />
                <ControlButton dir="up" icon={ChevronUp} />
                <div />
                <ControlButton dir="rotate_left" icon={RotateCcw} />
                <div className="flex items-center justify-center text-[10px] text-primary/50 tracking-widest uppercase text-center leading-tight">ALT /<br/>YAW</div>
                <ControlButton dir="rotate_right" icon={RotateCw} />
                <div />
                <ControlButton dir="down" icon={ChevronDown} />
                <div />
              </div>
              
              <div className="flex items-center justify-center">
                <button
                  className="w-24 h-24 rounded-full border-2 border-red-500/50 bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center font-bold tracking-widest text-lg shadow-[0_0_20px_rgba(239,68,68,0.2)]"
                  onPointerDown={(e) => { e.preventDefault(); handlePressStart("stop"); }}
                  onPointerUp={(e) => { e.preventDefault(); handlePressEnd(); }}
                  onPointerLeave={(e) => { e.preventDefault(); handlePressEnd(); }}
                >
                  STOP
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 bg-primary/5 p-4 border border-primary/20">
                <div />
                <ControlButton dir="forward" icon={ArrowUp} />
                <div />
                <ControlButton dir="left" icon={ArrowLeft} />
                <div className="flex items-center justify-center text-[10px] text-primary/50 tracking-widest uppercase text-center leading-tight">PITCH /<br/>ROLL</div>
                <ControlButton dir="right" icon={ArrowRight} />
                <div />
                <ControlButton dir="backward" icon={ArrowDown} />
                <div />
              </div>
            </div>
          )}

          <div className="w-full max-w-md space-y-4">
            <div className="flex justify-between font-mono text-sm tracking-widest text-primary">
              <span>THRUST: {speed}%</span>
            </div>
            <Slider 
              value={[speed]} 
              onValueChange={([v]) => setSpeed(v)} 
              max={100} 
              step={1} 
              className="py-4"
            />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 mt-8 pt-8 border-t border-primary/20 text-xs font-mono tracking-widest text-primary/70 uppercase">
          <div className="border border-primary/20 bg-primary/5 p-3 flex flex-col gap-1">
            <span className="text-primary/40">VEHICLE</span>
            <span className="text-primary">{vehicleMode}</span>
          </div>
          <div className="border border-primary/20 bg-primary/5 p-3 flex flex-col gap-1 relative overflow-hidden">
            <span className="text-primary/40">STATUS</span>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${rcStatus?.vehicleConnected ? "bg-green-500 shadow-[0_0_8px_#22c55e]" : "bg-red-500 shadow-[0_0_8px_#ef4444]"}`} />
              <span className={rcStatus?.vehicleConnected ? "text-green-400" : "text-red-400"}>
                {rcStatus?.vehicleConnected ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
          </div>
          <div className="border border-primary/20 bg-primary/5 p-3 flex flex-col gap-1">
            <span className="text-primary/40">LAST CMD</span>
            <span className="text-primary truncate">{rcStatus?.lastCommand?.direction || "NONE"}</span>
          </div>
          <div className="border border-primary/20 bg-primary/5 p-3 flex flex-col gap-1">
            <span className="text-primary/40">QUEUE</span>
            <span className="text-primary">{rcStatus?.queueDepth || 0} PENDING</span>
          </div>
        </div>
        
        <div className="text-center text-[10px] text-primary/40 tracking-widest font-mono mt-4">
          CONNECT VEHICLE SCRIPT TO <span className="text-primary/60 border border-primary/20 px-1 mx-1">GET /api/rc/queue</span> TO RECEIVE COMMANDS
        </div>
      </div>
    </div>
  );
}
