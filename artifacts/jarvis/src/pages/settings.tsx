import { useState, useEffect } from "react";
import { useGetSystemStats, useGetJarvisStatus } from "@workspace/api-client-react";
import {
  Settings,
  Wifi,
  Check,
  Copy,
  RefreshCw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
} from "lucide-react";

const LS_PREFS_KEY = "jarvis-prefs";

type Prefs = {
  preferredModel: string;
  ttsEnabled: boolean;
  sttLang: string;
};

const DEFAULT_PREFS: Prefs = {
  preferredModel: "",
  ttsEnabled: false,
  sttLang: "en-US",
};

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(LS_PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch { /* ignore */ }
  return { ...DEFAULT_PREFS };
}

type ServerConfig = {
  ollamaUrl: string;
  defaultModel: string;
  fileRoot: string;
  nodeEnv: string;
  hostname: string;
  platform: string;
  networkInterfaces: { iface: string; address: string }[];
};

function Row({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between py-2.5 border-b border-primary/10 last:border-0">
      <span className="text-[10px] text-primary/50 font-mono tracking-widest uppercase shrink-0 w-40">{label}</span>
      <span className={`text-xs text-primary/80 text-right ${mono ? "font-mono" : ""}`}>{value || "—"}</span>
    </div>
  );
}

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-1.5 text-[10px] font-mono tracking-widest px-2 py-1 border ${ok ? "border-green-500/30 bg-green-500/5 text-green-400" : "border-red-500/30 bg-red-500/5 text-red-400"}`}>
      {ok ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
      {label}
    </div>
  );
}

function CopyableUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex items-center gap-2 border border-primary/20 bg-black/30 px-3 py-2">
      <span className="font-mono text-xs text-primary flex-1 truncate">{url}</span>
      <button onClick={copy} className="text-primary/40 hover:text-primary transition-colors shrink-0">
        {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [config, setConfig] = useState<ServerConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [testingOllama, setTestingOllama] = useState(false);
  const [ollamaTestResult, setOllamaTestResult] = useState<"ok" | "fail" | null>(null);

  const { data: stats } = useGetSystemStats();
  const { data: status, refetch: refetchStatus } = useGetJarvisStatus();

  useEffect(() => {
    void fetch("/api/system/config")
      .then(r => r.json())
      .then((d: unknown) => setConfig(d as ServerConfig))
      .catch(() => {/* ignore */})
      .finally(() => setConfigLoading(false));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LS_PREFS_KEY, JSON.stringify(prefs));
    } catch { /* ignore */ }
  }, [prefs]);

  const testOllama = async () => {
    setTestingOllama(true);
    setOllamaTestResult(null);
    try {
      const r = await fetch("/api/jarvis/status", { signal: AbortSignal.timeout(6000) });
      const d = await r.json() as { ollamaReachable?: boolean };
      setOllamaTestResult(d.ollamaReachable ? "ok" : "fail");
    } catch {
      setOllamaTestResult("fail");
    } finally {
      setTestingOllama(false);
      void refetchStatus();
    }
  };

  const networkUrls: string[] = config?.networkInterfaces.map(n => `http://${n.address}/`) ?? [];

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-primary/20 shrink-0">
        <Settings className="w-5 h-5 text-primary" />
        <h1 className="font-mono tracking-widest text-sm text-primary uppercase">Settings & Configuration</h1>
        <div className="ml-auto flex gap-2">
          <StatusBadge ok={!!stats} label="API" />
          <StatusBadge ok={!!status?.ollamaReachable} label="OLLAMA" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">

          {/* Server config */}
          <section className="border border-primary/20 p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="font-mono text-xs tracking-widest text-primary uppercase">Server Configuration</div>
              <div className="text-[9px] font-mono text-primary/30 border border-primary/20 px-1.5 py-0.5">Read from environment variables</div>
            </div>

            {configLoading ? (
              <div className="text-xs font-mono text-primary/30 animate-pulse">Loading...</div>
            ) : config ? (
              <div>
                <Row label="Ollama URL" value={config.ollamaUrl} />
                <Row label="Default Model" value={config.defaultModel} />
                <Row label="File Root" value={config.fileRoot} />
                <Row label="Hostname" value={config.hostname} />
                <Row label="Platform" value={config.platform} />
                <Row label="Node Env" value={config.nodeEnv} />
              </div>
            ) : (
              <div className="text-xs font-mono text-red-400/70">Failed to load config from API server</div>
            )}

            <div className="mt-4 border border-primary/10 bg-primary/5 p-3">
              <div className="text-[9px] font-mono text-primary/50 leading-relaxed">
                To change these values, edit your environment variables or systemd service file and restart the API server. On the Pi:{" "}
                <code className="bg-black/40 px-1">sudo systemctl edit jarvis-api</code>{" "}
                or set variables in your shell before running <code className="bg-black/40 px-1">pnpm --filter @workspace/api-server run dev</code>.
              </div>
            </div>
          </section>

          {/* Ollama test */}
          <section className="border border-primary/20 p-5">
            <div className="font-mono text-xs tracking-widest text-primary uppercase mb-4">Ollama Connection</div>
            <div className="flex items-center gap-4 mb-4">
              <div className={`flex items-center gap-2 text-xs font-mono ${status?.ollamaReachable ? "text-green-400" : "text-red-400"}`}>
                <div className={`w-2 h-2 rounded-full ${status?.ollamaReachable ? "bg-green-400 shadow-[0_0_6px_#4ade80]" : "bg-red-400"}`} />
                {status?.ollamaReachable ? "CONNECTED" : "DISCONNECTED"}
              </div>
              <button
                onClick={testOllama}
                disabled={testingOllama}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-primary/30 hover:bg-primary/10 text-primary font-mono text-[10px] transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`w-3 h-3 ${testingOllama ? "animate-spin" : ""}`} />
                TEST CONNECTION
              </button>
              {ollamaTestResult && (
                <span className={`text-[10px] font-mono ${ollamaTestResult === "ok" ? "text-green-400" : "text-red-400"}`}>
                  {ollamaTestResult === "ok" ? "✓ Reachable" : "✗ Unreachable"}
                </span>
              )}
            </div>

            {status?.models && status.models.length > 0 && (
              <div>
                <div className="text-[10px] font-mono text-primary/40 mb-2 uppercase tracking-wider">Installed Models</div>
                <div className="flex flex-wrap gap-2">
                  {status.models.map(m => (
                    <span key={m} className={`text-[10px] font-mono px-2 py-1 border ${m === status.defaultModel ? "border-primary bg-primary/15 text-primary" : "border-primary/20 text-primary/60"}`}>
                      {m}{m === status.defaultModel ? " ★" : ""}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!status?.ollamaReachable && (
              <div className="flex gap-2 border border-yellow-500/30 bg-yellow-500/5 p-3 mt-3">
                <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                <div className="text-[10px] text-yellow-300/80 font-mono space-y-1">
                  <div>Ollama is not reachable. On the Pi:</div>
                  <code className="block bg-black/30 px-2 py-1 mt-1">ollama serve</code>
                  <div className="mt-1">Then set OLLAMA_URL env var to point to it (default: http://localhost:11434)</div>
                </div>
              </div>
            )}
          </section>

          {/* User preferences */}
          <section className="border border-primary/20 p-5">
            <div className="font-mono text-xs tracking-widest text-primary uppercase mb-4">User Preferences</div>
            <div className="text-[9px] font-mono text-primary/30 mb-4 border border-primary/10 bg-primary/5 px-3 py-2">
              Stored in browser localStorage — persist across sessions on this device
            </div>

            <div className="space-y-4">
              {/* Preferred model */}
              <div>
                <label className="block text-[10px] font-mono text-primary/50 uppercase tracking-wider mb-1.5">Preferred Model Override</label>
                <input
                  type="text"
                  value={prefs.preferredModel}
                  onChange={e => setPrefs(p => ({ ...p, preferredModel: e.target.value }))}
                  placeholder={`Leave blank to use server default (${config?.defaultModel ?? "gemma3"})`}
                  className="w-full bg-black/40 border border-primary/30 text-primary text-xs font-mono px-3 py-2 placeholder-primary/20 focus:outline-none focus:border-primary/60"
                />
                <div className="text-[9px] font-mono text-primary/30 mt-1">This overrides the server default for the chat model selector</div>
              </div>

              {/* STT language */}
              <div>
                <label className="block text-[10px] font-mono text-primary/50 uppercase tracking-wider mb-1.5">Voice Input Language</label>
                <select
                  value={prefs.sttLang}
                  onChange={e => setPrefs(p => ({ ...p, sttLang: e.target.value }))}
                  className="w-full bg-black/60 border border-primary/30 text-primary text-xs font-mono px-3 py-2 focus:outline-none focus:border-primary/60"
                >
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="de-DE">German</option>
                  <option value="fr-FR">French</option>
                  <option value="es-ES">Spanish</option>
                  <option value="ja-JP">Japanese</option>
                  <option value="zh-CN">Chinese (Simplified)</option>
                  <option value="ko-KR">Korean</option>
                </select>
              </div>

              {/* TTS toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-mono text-primary/50 uppercase tracking-wider">Voice Output (TTS) Default</div>
                  <div className="text-[9px] font-mono text-primary/30 mt-0.5">Whether TTS is on by default when the chat page loads</div>
                </div>
                <button
                  onClick={() => setPrefs(p => ({ ...p, ttsEnabled: !p.ttsEnabled }))}
                  className={`relative w-10 h-5 border transition-colors ${prefs.ttsEnabled ? "border-primary bg-primary/30" : "border-primary/30 bg-black/40"}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 border transition-all ${prefs.ttsEnabled ? "left-[20px] border-primary bg-primary" : "left-0.5 border-primary/40 bg-primary/20"}`} />
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <Check className="w-3 h-3 text-green-400" />
              <span className="text-[10px] font-mono text-green-400/70">Preferences auto-saved to localStorage</span>
            </div>
          </section>

          {/* Network access */}
          <section className="border border-primary/20 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Wifi className="w-4 h-4 text-primary" />
              <div className="font-mono text-xs tracking-widest text-primary uppercase">Network Access</div>
            </div>

            <div className="space-y-3">
              {networkUrls.length > 0 ? (
                <>
                  <div className="text-[10px] font-mono text-primary/50 mb-2">Access JARVIS from any device on your network:</div>
                  {networkUrls.map(url => (
                    <CopyableUrl key={url} url={url} />
                  ))}
                </>
              ) : (
                <div className="text-[10px] font-mono text-primary/30">
                  {configLoading ? "Loading network info..." : "No non-loopback interfaces found — running in Replit dev environment?"}
                </div>
              )}

              <div className="text-[10px] font-mono text-primary/30 leading-relaxed">
                Current browser URL (copy to share):
              </div>
              <CopyableUrl url={window.location.origin + "/"} />

              <div className="border border-primary/10 bg-primary/5 p-3 space-y-1.5 mt-2">
                <div className="flex gap-2 text-[10px] text-primary/50 font-mono">
                  <Info className="w-3 h-3 text-primary/40 shrink-0 mt-0.5" />
                  <span>Microphone and camera require HTTPS or localhost in Chrome/Edge. For LAN access with mic+camera, set up Caddy with TLS or add the Pi IP to Chrome's insecure origins allowlist.</span>
                </div>
              </div>
            </div>
          </section>

          {/* System info summary */}
          <section className="border border-primary/20 p-5">
            <div className="font-mono text-xs tracking-widest text-primary uppercase mb-4">System Summary</div>
            {stats ? (
              <div>
                <Row label="Hostname" value={stats.hostname} />
                <Row label="Platform" value={stats.platform} />
                <Row label="CPU" value={`${stats.cpuModel} (${stats.cpuCores} cores)`} />
                <Row label="Memory" value={`${Math.round(stats.memTotalMb / 1024)} GB total`} />
                <Row label="CPU Temp" value={stats.cpuTempC < 0 ? "N/A" : `${stats.cpuTempC}°C`} />
                <Row label="Uptime" value={`${Math.floor(stats.uptimeSeconds / 3600)}h ${Math.floor((stats.uptimeSeconds % 3600) / 60)}m`} />
                <Row label="Load Avg" value={stats.loadAvg.map(n => n.toFixed(2)).join(" / ")} />
              </div>
            ) : (
              <div className="text-xs font-mono text-primary/30 animate-pulse">Loading system stats...</div>
            )}
          </section>

          {/* Quick links */}
          <section className="border border-primary/10 p-4">
            <div className="font-mono text-[10px] tracking-widest text-primary/50 uppercase mb-3">Quick Links</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["Model Manager", "/models"],
                ["GPIO Pin Map", "/gpio"],
                ["Script Studio", "/scripts"],
                ["3D Print Studio", "/print"],
                ["Documentation", "/docs"],
                ["System Monitor", "/system"],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="flex items-center gap-2 px-3 py-2 border border-primary/20 hover:bg-primary/10 hover:border-primary/40 text-primary/50 hover:text-primary font-mono text-[10px] transition-colors"
                >
                  <span>→</span>{label}
                </a>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
