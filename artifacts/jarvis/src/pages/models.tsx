import { useState, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetOllamaModels,
  useGetJarvisStatus,
} from "@workspace/api-client-react";
import {
  Brain,
  Download,
  Trash2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

const SUGGESTED_MODELS = [
  { name: "gemma3", size: "~3.3 GB", desc: "Default — fast, multimodal, good quality" },
  { name: "gemma3:12b", size: "~8.1 GB", desc: "Higher quality, slower — needs 8GB+ RAM" },
  { name: "gemma3:2b", size: "~1.7 GB", desc: "Compact, very fast — limited context" },
  { name: "llava", size: "~4.7 GB", desc: "Alternative vision model" },
  { name: "llava:13b", size: "~8 GB", desc: "Larger LLaVA — more capable" },
  { name: "mistral", size: "~4.1 GB", desc: "Text-only, very fast" },
  { name: "mistral:7b-instruct", size: "~4.1 GB", desc: "Instruction-tuned Mistral" },
  { name: "codellama", size: "~3.8 GB", desc: "Code-focused model" },
  { name: "phi3:mini", size: "~2.2 GB", desc: "Tiny, efficient — phi3 architecture" },
  { name: "qwen2.5:7b", size: "~4.4 GB", desc: "Alibaba — strong reasoning" },
];

type PullEvent =
  | { status: string; total?: number; completed?: number; digest?: string }
  | { error: string };

type PullState = {
  status: string;
  total: number;
  completed: number;
  phase: "idle" | "running" | "done" | "error";
  error?: string;
};

function formatSize(bytes: number): string {
  if (bytes === 0) return "—";
  const gb = bytes / 1e9;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / 1e6;
  return `${mb.toFixed(0)} MB`;
}

export default function ModelsPage() {
  const [pullModel, setPullModel] = useState("");
  const [pullState, setPullState] = useState<PullState>({ status: "", total: 0, completed: 0, phase: "idle" });
  const [deletingModel, setDeletingModel] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const qc = useQueryClient();

  const { data: modelsData, isLoading, refetch } = useGetOllamaModels();
  const { data: status } = useGetJarvisStatus();

  const models = modelsData?.models ?? [];
  const installedNames = new Set(models.map(m => m.name));

  const startPull = useCallback(async (name: string) => {
    if (pullState.phase === "running") return;
    const target = name.trim();
    if (!target) return;

    abortRef.current = new AbortController();
    setPullState({ status: "Connecting...", total: 0, completed: 0, phase: "running" });

    try {
      const res = await fetch("/api/jarvis/models/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: target }),
        signal: abortRef.current.signal,
      });

      if (!res.body) {
        setPullState(s => ({ ...s, phase: "error", error: "No response body" }));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") {
            setPullState(s => ({ ...s, phase: "done", status: "Complete" }));
            void refetch();
            void qc.invalidateQueries({ queryKey: ["/api/jarvis/status"] });
            return;
          }
          try {
            const ev = JSON.parse(raw) as PullEvent;
            if ("error" in ev) {
              setPullState(s => ({ ...s, phase: "error", error: ev.error }));
              return;
            }
            setPullState(s => ({
              ...s,
              status: ev.status ?? s.status,
              total: ev.total ?? s.total,
              completed: ev.completed ?? s.completed,
            }));
          } catch { /* ignore */ }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setPullState(s => ({ ...s, phase: "idle", status: "Cancelled" }));
      } else {
        setPullState(s => ({ ...s, phase: "error", error: (err as Error).message }));
      }
    }
  }, [pullState.phase, refetch, qc]);

  const cancelPull = () => {
    abortRef.current?.abort();
  };

  const deleteModel = async (name: string) => {
    if (deletingModel) return;
    setDeletingModel(name);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/jarvis/models/${encodeURIComponent(name)}`, { method: "DELETE" });
      if (!res.ok) {
        const j = await res.json() as { error?: string };
        setDeleteError(j.error ?? "Delete failed");
      } else {
        void refetch();
        void qc.invalidateQueries({ queryKey: ["/api/jarvis/status"] });
      }
    } catch (err) {
      setDeleteError((err as Error).message);
    } finally {
      setDeletingModel(null);
    }
  };

  const progressPct = pullState.total > 0 ? Math.round((pullState.completed / pullState.total) * 100) : 0;

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-primary/20 shrink-0">
        <Brain className="w-5 h-5 text-primary" />
        <h1 className="font-mono tracking-widest text-sm text-primary uppercase">Model Manager — Ollama</h1>
        <div className="ml-auto flex items-center gap-3">
          <div className={`flex items-center gap-1.5 text-[10px] font-mono tracking-widest ${status?.ollamaReachable ? "text-green-400" : "text-red-400"}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${status?.ollamaReachable ? "bg-green-400 shadow-[0_0_6px_#4ade80]" : "bg-red-400"}`} />
            OLLAMA {status?.ollamaReachable ? "ONLINE" : "OFFLINE"}
          </div>
          <button onClick={() => void refetch()} className="p-1.5 border border-primary/20 hover:bg-primary/10 text-primary/50 hover:text-primary transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left — installed models */}
        <div className="w-[340px] shrink-0 border-r border-primary/20 flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-primary/10 flex items-center justify-between">
            <span className="text-[10px] font-mono tracking-widest text-primary/50 uppercase">Installed Models</span>
            <span className="text-[10px] font-mono text-primary/30">{models.length} model{models.length !== 1 ? "s" : ""}</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading && (
              <div className="p-6 text-center text-xs font-mono text-primary/30">Loading...</div>
            )}
            {!isLoading && models.length === 0 && (
              <div className="p-6 text-center">
                <div className="text-xs font-mono text-primary/30 mb-2">No models installed</div>
                <div className="text-[10px] text-primary/20">Pull a model from the right panel</div>
              </div>
            )}
            {models.map(m => (
              <div key={m.name} className="flex items-center gap-3 px-4 py-3 border-b border-primary/10 hover:bg-primary/5 group">
                <Brain className="w-4 h-4 text-primary/40 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-xs text-primary truncate">{m.name}</div>
                  <div className="text-[10px] text-primary/40 font-mono">{formatSize(m.size)}</div>
                </div>
                {status?.defaultModel === m.name && (
                  <span className="text-[8px] font-mono tracking-widest text-primary border border-primary/30 px-1.5 py-0.5">DEFAULT</span>
                )}
                <button
                  onClick={() => void deleteModel(m.name)}
                  disabled={!!deletingModel}
                  className="opacity-0 group-hover:opacity-100 p-1 text-red-400/70 hover:text-red-400 hover:bg-red-400/10 transition-all disabled:opacity-30"
                  title="Delete model"
                >
                  {deletingModel === m.name
                    ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    : <Trash2 className="w-3.5 h-3.5" />
                  }
                </button>
              </div>
            ))}
          </div>

          {deleteError && (
            <div className="px-4 py-3 border-t border-red-500/20 bg-red-500/5 flex gap-2 items-start">
              <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              <span className="text-[10px] text-red-300/80 font-mono">{deleteError}</span>
            </div>
          )}
        </div>

        {/* Right — pull model */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Pull panel */}
          <div className="border border-primary/20 p-5">
            <div className="font-mono text-xs tracking-widest text-primary uppercase mb-4">Pull a Model</div>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={pullModel}
                onChange={e => setPullModel(e.target.value)}
                onKeyDown={e => e.key === "Enter" && pullState.phase !== "running" && void startPull(pullModel)}
                placeholder="e.g. gemma3  or  llava:13b"
                disabled={pullState.phase === "running"}
                className="flex-1 bg-black/40 border border-primary/30 text-primary text-xs font-mono px-3 py-2 placeholder-primary/20 focus:outline-none focus:border-primary/60 disabled:opacity-40"
              />
              {pullState.phase === "running" ? (
                <button onClick={cancelPull} className="flex items-center gap-2 px-4 py-2 border border-red-500/50 bg-red-500/10 text-red-400 font-mono text-xs hover:bg-red-500/20 transition-colors">
                  <XCircle className="w-3.5 h-3.5" /> CANCEL
                </button>
              ) : (
                <button
                  onClick={() => void startPull(pullModel)}
                  disabled={!pullModel.trim() || !status?.ollamaReachable}
                  className="flex items-center gap-2 px-4 py-2 border border-primary/50 bg-primary/10 text-primary font-mono text-xs hover:bg-primary/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" /> PULL
                </button>
              )}
            </div>

            {/* Progress */}
            {pullState.phase !== "idle" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className={pullState.phase === "error" ? "text-red-400" : "text-primary/70"}>
                    {pullState.phase === "error" ? `ERROR: ${pullState.error}` : pullState.status}
                  </span>
                  {pullState.phase === "running" && pullState.total > 0 && (
                    <span className="text-primary/50">{formatSize(pullState.completed)} / {formatSize(pullState.total)}</span>
                  )}
                  {pullState.phase === "done" && <CheckCircle className="w-3.5 h-3.5 text-green-400" />}
                  {pullState.phase === "error" && <XCircle className="w-3.5 h-3.5 text-red-400" />}
                </div>
                {pullState.total > 0 && pullState.phase === "running" && (
                  <div className="h-1.5 bg-primary/10 w-full">
                    <div
                      className="h-full bg-primary transition-all duration-300 shadow-[0_0_8px_hsla(180,100%,50%,0.5)]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                )}
                {pullState.phase === "running" && pullState.total === 0 && (
                  <div className="h-1.5 bg-primary/10 w-full overflow-hidden">
                    <div className="h-full w-1/3 bg-primary/50 animate-[pulse_1s_ease-in-out_infinite]" />
                  </div>
                )}
                {pullState.phase === "done" && (
                  <div className="flex items-center gap-2 text-[10px] font-mono text-green-400 border border-green-500/20 bg-green-500/5 px-3 py-2">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Model pulled successfully — available in the chat model selector
                  </div>
                )}
              </div>
            )}

            {!status?.ollamaReachable && (
              <div className="flex gap-2 border border-yellow-500/30 bg-yellow-500/5 p-3 mt-2">
                <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                <span className="text-[10px] text-yellow-300/80 font-mono">Ollama is not reachable. Start Ollama on the Pi: <code className="bg-black/40 px-1">ollama serve</code></span>
              </div>
            )}
          </div>

          {/* Suggested models */}
          <div className="border border-primary/20 p-5">
            <div className="font-mono text-xs tracking-widest text-primary uppercase mb-4">Recommended Models</div>
            <div className="grid grid-cols-1 gap-2">
              {SUGGESTED_MODELS.map(m => {
                const installed = installedNames.has(m.name);
                return (
                  <div key={m.name} className="flex items-center gap-3 border border-primary/10 p-3 hover:bg-primary/5 group">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-xs text-primary">{m.name}</span>
                        <span className="text-[9px] font-mono text-primary/30">{m.size}</span>
                        {installed && (
                          <span className="text-[8px] font-mono tracking-widest text-green-400 border border-green-500/30 px-1 py-0.5">INSTALLED</span>
                        )}
                      </div>
                      <div className="text-[10px] text-primary/40">{m.desc}</div>
                    </div>
                    {!installed && (
                      <button
                        onClick={() => { setPullModel(m.name); void startPull(m.name); }}
                        disabled={pullState.phase === "running" || !status?.ollamaReachable}
                        className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 px-3 py-1.5 border border-primary/30 text-primary/60 hover:text-primary hover:border-primary/60 font-mono text-[10px] transition-all disabled:opacity-20"
                      >
                        <Download className="w-3 h-3" /> PULL
                      </button>
                    )}
                    {installed && (
                      <button
                        onClick={() => void deleteModel(m.name)}
                        disabled={!!deletingModel}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-red-400/50 hover:text-red-400 transition-all disabled:opacity-20"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Storage note */}
          <div className="border border-primary/10 p-4 text-[10px] font-mono text-primary/40 space-y-1 leading-relaxed">
            <div className="text-primary/60 mb-2 uppercase tracking-widest">Storage Notes</div>
            <div>› Models are stored in ~/.ollama/models on the Pi</div>
            <div>› Pi 5 (8GB RAM) can comfortably run 7–12B parameter models</div>
            <div>› Models larger than ~5GB may be slow to load on first use</div>
            <div>› Delete unused models to free disk space on your SD card / SSD</div>
            <div className="mt-2">To see disk usage: <code className="bg-black/30 px-1">du -sh ~/.ollama/models</code></div>
          </div>
        </div>
      </div>
    </div>
  );
}
