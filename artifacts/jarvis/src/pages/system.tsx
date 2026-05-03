import { useGetSystemStats, getGetSystemStatsQueryKey } from "@workspace/api-client-react";
import { Activity, Cpu, HardDrive, MemoryStick, Thermometer, Clock } from "lucide-react";

export default function SystemPage() {
  const { data: stats } = useGetSystemStats({
    query: { refetchInterval: 5000, queryKey: getGetSystemStatsQueryKey() },
  });

  const formatBytes = (mb: number) => {
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    return `${(mb / 1024).toFixed(1)} GB`;
  };

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${d}d ${h}h ${m}m ${s}s`;
  };

  const getTempColor = (temp: number) => {
    if (temp < 0) return "text-primary/50";
    if (temp < 60) return "text-green-400";
    if (temp < 80) return "text-yellow-400";
    return "text-red-500";
  };

  return (
    <div className="p-8 min-h-full flex flex-col gap-6">
      <div className="flex items-center gap-4 mb-4">
        <Activity className="w-8 h-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">System Monitor</h1>
        <div className="w-3 h-3 bg-primary rounded-full animate-pulse shadow-[0_0_10px_hsl(var(--primary))]" />
      </div>

      {!stats ? (
        <div className="text-primary/50 tracking-widest animate-pulse">INITIALIZING TELEMETRY...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* CPU Card */}
          <div className="relative p-6 border border-primary/20 bg-background/50 backdrop-blur-sm group" data-testid="card-cpu">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            
            <div className="flex items-center gap-3 mb-4">
              <Cpu className="w-5 h-5 text-primary" />
              <h2 className="text-sm tracking-widest text-primary/70 uppercase">Processor</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="text-xs text-primary/50 tracking-widest mb-1">MODEL</div>
                <div className="text-sm text-primary/90 truncate">{stats.cpuModel}</div>
              </div>
              <div className="flex justify-between">
                <div>
                  <div className="text-xs text-primary/50 tracking-widest mb-1">CORES</div>
                  <div className="text-2xl text-primary font-bold">{stats.cpuCores}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-primary/50 tracking-widest mb-1">LOAD</div>
                  <div className="text-2xl text-primary font-bold">{stats.cpuUsagePercent.toFixed(1)}%</div>
                </div>
              </div>
              <div className="h-2 w-full bg-primary/10 overflow-hidden relative">
                <div 
                  className="absolute top-0 left-0 h-full bg-primary transition-all duration-1000 ease-in-out" 
                  style={{ width: `${stats.cpuUsagePercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Memory Card */}
          <div className="relative p-6 border border-primary/20 bg-background/50 backdrop-blur-sm" data-testid="card-memory">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            
            <div className="flex items-center gap-3 mb-4">
              <MemoryStick className="w-5 h-5 text-primary" />
              <h2 className="text-sm tracking-widest text-primary/70 uppercase">Memory</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between">
                <div>
                  <div className="text-xs text-primary/50 tracking-widest mb-1">USED</div>
                  <div className="text-xl text-primary font-bold">{formatBytes(stats.memUsedMb)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-primary/50 tracking-widest mb-1">TOTAL</div>
                  <div className="text-xl text-primary font-bold">{formatBytes(stats.memTotalMb)}</div>
                </div>
              </div>
              
              <div className="h-2 w-full bg-primary/10 overflow-hidden relative mt-2">
                <div 
                  className="absolute top-0 left-0 h-full bg-primary transition-all duration-1000 ease-in-out" 
                  style={{ width: `${(stats.memUsedMb / stats.memTotalMb) * 100}%` }}
                />
              </div>
              
              <div className="text-xs text-primary/50 tracking-widest text-right">
                FREE: {formatBytes(stats.memFreeMb)}
              </div>
            </div>
          </div>

          {/* Disk Card */}
          <div className="relative p-6 border border-primary/20 bg-background/50 backdrop-blur-sm" data-testid="card-disk">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            
            <div className="flex items-center gap-3 mb-4">
              <HardDrive className="w-5 h-5 text-primary" />
              <h2 className="text-sm tracking-widest text-primary/70 uppercase">Storage</h2>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between">
                <div>
                  <div className="text-xs text-primary/50 tracking-widest mb-1">USED</div>
                  <div className="text-xl text-primary font-bold">{stats.diskUsedGb.toFixed(1)} GB</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-primary/50 tracking-widest mb-1">TOTAL</div>
                  <div className="text-xl text-primary font-bold">{stats.diskTotalGb.toFixed(1)} GB</div>
                </div>
              </div>
              
              <div className="h-2 w-full bg-primary/10 overflow-hidden relative mt-2">
                <div 
                  className="absolute top-0 left-0 h-full bg-primary transition-all duration-1000 ease-in-out" 
                  style={{ width: `${(stats.diskUsedGb / stats.diskTotalGb) * 100}%` }}
                />
              </div>
              
              <div className="text-xs text-primary/50 tracking-widest text-right">
                FREE: {stats.diskFreeGb.toFixed(1)} GB
              </div>
            </div>
          </div>

          {/* Temperature Card */}
          <div className="relative p-6 border border-primary/20 bg-background/50 backdrop-blur-sm" data-testid="card-temp">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            
            <div className="flex items-center gap-3 mb-4">
              <Thermometer className="w-5 h-5 text-primary" />
              <h2 className="text-sm tracking-widest text-primary/70 uppercase">Thermals</h2>
            </div>
            
            <div className="flex items-end gap-2 mt-4">
              <div className={`text-5xl font-bold ${getTempColor(stats.cpuTempC)}`}>
                {stats.cpuTempC === -1 ? "N/A" : stats.cpuTempC.toFixed(1)}
              </div>
              <div className="text-xl text-primary/50 mb-1">°C</div>
            </div>
          </div>

          {/* Uptime Card */}
          <div className="relative p-6 border border-primary/20 bg-background/50 backdrop-blur-sm" data-testid="card-uptime">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            
            <div className="flex items-center gap-3 mb-4">
              <Clock className="w-5 h-5 text-primary" />
              <h2 className="text-sm tracking-widest text-primary/70 uppercase">Uptime</h2>
            </div>
            
            <div className="text-2xl font-bold text-primary mt-6">
              {formatUptime(stats.uptimeSeconds)}
            </div>
          </div>

          {/* Platform/Load Card */}
          <div className="relative p-6 border border-primary/20 bg-background/50 backdrop-blur-sm" data-testid="card-platform">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            
            <div className="space-y-4">
              <div>
                <div className="text-xs text-primary/50 tracking-widest mb-1">HOSTNAME</div>
                <div className="text-lg text-primary font-bold tracking-wider">{stats.hostname}</div>
              </div>
              <div>
                <div className="text-xs text-primary/50 tracking-widest mb-1">PLATFORM</div>
                <div className="text-lg text-primary/80">{stats.platform}</div>
              </div>
              <div>
                <div className="text-xs text-primary/50 tracking-widest mb-1">LOAD AVG (1, 5, 15m)</div>
                <div className="text-lg text-primary/80 font-mono">
                  {stats.loadAvg.map(l => l.toFixed(2)).join(" / ")}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
