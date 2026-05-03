import { useState, useRef } from "react";
import { useGetStockQuotes, useGetWatchlist, useUpdateWatchlist, getGetStockQuotesQueryKey, getGetWatchlistQueryKey } from "@workspace/api-client-react";
import { TrendingUp, TrendingDown, Activity, Plus, X, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";

export default function MarketPage() {
  const queryClient = useQueryClient();
  const { data: wlData } = useGetWatchlist({
    query: { queryKey: getGetWatchlistQueryKey() }
  });
  
  const updateWatchlist = useUpdateWatchlist();
  const symbols = wlData?.symbols ?? ['AAPL', 'MSFT', 'NVDA', 'TSLA', 'SPY'];

  const { data: quotesData } = useGetStockQuotes(
    { symbols: symbols.join(',') },
    { query: { refetchInterval: 30000, queryKey: getGetStockQuotesQueryKey({ symbols: symbols.join(',') }), enabled: symbols.length > 0 } }
  );

  const [newSymbol, setNewSymbol] = useState("");
  const [analysisContext, setAnalysisContext] = useState("");
  const [streamingAnalysis, setStreamingAnalysis] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAddSymbol = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSymbol.trim()) return;
    const sym = newSymbol.trim().toUpperCase();
    if (!symbols.includes(sym)) {
      updateWatchlist.mutate({ data: { symbols: [...symbols, sym] } }, {
        onSuccess: () => {
          setNewSymbol("");
          queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        }
      });
    }
  };

  const handleRemoveSymbol = (sym: string) => {
    updateWatchlist.mutate({ data: { symbols: symbols.filter(s => s !== sym) } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
      }
    });
  };

  const formatLargeNumber = (num: number) => {
    if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toString();
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setStreamingAnalysis("");
    
    try {
      const res = await fetch("/api/stocks/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbols, context: analysisContext })
      });

      if (!res.ok) throw new Error("Failed to analyze");
      if (!res.body) throw new Error("No body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                setStreamingAnalysis(prev => prev + data.content);
              }
            } catch (e) {
              // ignore parse errors for chunks
            }
          }
        }
      }
    } catch (e) {
      setStreamingAnalysis("ANALYSIS FAILED. PLEASE RETRY.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-8 min-h-full flex flex-col lg:flex-row gap-8">
      {/* Watchlist Panel */}
      <div className="flex-1 flex flex-col gap-6">
        <div className="flex items-center gap-4 mb-2">
          <Activity className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">Market Watch</h1>
        </div>

        <form onSubmit={handleAddSymbol} className="flex gap-2">
          <Input 
            value={newSymbol} 
            onChange={e => setNewSymbol(e.target.value)} 
            placeholder="ADD SYMBOL..." 
            className="w-48 bg-primary/5 border-primary/30 text-primary uppercase font-mono rounded-none focus-visible:ring-primary focus-visible:ring-offset-0 focus-visible:border-primary"
            data-testid="input-symbol"
          />
          <Button type="submit" variant="outline" className="rounded-none border-primary/30 hover:bg-primary/20 text-primary" data-testid="btn-add-symbol">
            <Plus className="w-4 h-4" />
          </Button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {quotesData?.quotes.map(quote => {
            const isPositive = quote.change >= 0;
            const ColorClass = isPositive ? "text-green-400" : "text-red-400";
            const MarketStateColor = quote.marketState === "REGULAR" ? "text-green-400" : quote.marketState === "CLOSED" ? "text-primary/50" : "text-yellow-400";
            
            // Calculate 52w range position
            let rangePercent = 50;
            if (quote.low52w && quote.high52w) {
              rangePercent = ((quote.price - quote.low52w) / (quote.high52w - quote.low52w)) * 100;
              rangePercent = Math.max(0, Math.min(100, rangePercent));
            }

            return (
              <div key={quote.symbol} className="relative p-4 border border-primary/20 bg-background/50 backdrop-blur-sm group" data-testid={`quote-${quote.symbol}`}>
                <div className="hud-bracket hud-bracket-tl" />
                <div className="hud-bracket hud-bracket-tr" />
                <div className="hud-bracket hud-bracket-bl" />
                <div className="hud-bracket hud-bracket-br" />
                
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute top-2 right-2 w-6 h-6 opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10 z-10"
                  onClick={() => handleRemoveSymbol(quote.symbol)}
                >
                  <X className="w-3 h-3" />
                </Button>

                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-xl font-bold text-primary tracking-widest">{quote.symbol}</h3>
                    <div className="text-xs text-primary/50 truncate max-w-[120px]" title={quote.shortName}>{quote.shortName}</div>
                  </div>
                  <div className={`text-xs font-mono tracking-widest px-1.5 py-0.5 border border-current ${MarketStateColor}`}>
                    {quote.marketState}
                  </div>
                </div>

                <div className="my-4">
                  <div className="text-3xl font-mono text-primary font-bold">
                    ${quote.price.toFixed(2)}
                  </div>
                  <div className={`flex items-center gap-1 font-mono text-sm mt-1 ${ColorClass}`}>
                    {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    <span>{isPositive ? "+" : ""}{quote.change.toFixed(2)} ({isPositive ? "+" : ""}{quote.changePercent.toFixed(2)}%)</span>
                  </div>
                </div>

                <div className="flex justify-between text-xs font-mono text-primary/50 mt-4 mb-2">
                  <span>VOL: {quote.volume ? formatLargeNumber(quote.volume) : 'N/A'}</span>
                  <span>CAP: {quote.marketCap ? formatLargeNumber(quote.marketCap) : 'N/A'}</span>
                </div>

                {quote.low52w && quote.high52w && (
                  <div className="mt-2">
                    <div className="flex justify-between text-[10px] font-mono text-primary/40 mb-1">
                      <span>{quote.low52w.toFixed(2)}</span>
                      <span>52W RANGE</span>
                      <span>{quote.high52w.toFixed(2)}</span>
                    </div>
                    <div className="h-1 bg-primary/10 relative">
                      <div className="absolute top-0 bottom-0 w-1 bg-primary transform -translate-x-1/2" style={{ left: `${rangePercent}%` }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Analysis Panel */}
      <div className="w-full lg:w-[400px] xl:w-[500px] flex flex-col gap-4 border-l border-primary/20 pl-8 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none -z-10" />
        
        <div className="flex items-center gap-3 mb-2">
          <Globe className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold tracking-widest uppercase text-primary">Intelligence</h2>
        </div>

        <div className="flex-1 flex flex-col gap-4 min-h-[500px]">
          <div className="relative">
            <div className="hud-bracket hud-bracket-tl -top-1 -left-1" />
            <div className="hud-bracket hud-bracket-tr -top-1 -right-1" />
            <Textarea 
              value={analysisContext}
              onChange={e => setAnalysisContext(e.target.value)}
              placeholder="ENTER GEOPOLITICAL CONTEXT, NEWS, OR MARKET CONDITIONS FOR ANALYSIS..."
              className="h-32 bg-primary/5 border-primary/30 text-primary/90 font-mono text-sm resize-none rounded-none focus-visible:ring-primary focus-visible:ring-offset-0 focus-visible:border-primary"
              data-testid="input-context"
            />
          </div>

          <Button 
            onClick={handleAnalyze} 
            disabled={isAnalyzing || symbols.length === 0}
            className="w-full rounded-none border border-primary bg-primary/20 hover:bg-primary/30 text-primary tracking-widest font-bold h-12 shadow-[0_0_10px_hsl(var(--primary)/0.2)]"
            data-testid="btn-analyze"
          >
            {isAnalyzing ? "ANALYZING..." : "RUN ANALYSIS"}
          </Button>

          <div className="flex-1 border border-primary/20 bg-background/80 p-4 relative overflow-y-auto custom-scrollbar">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/50" />
            
            <div className="text-[10px] text-primary/50 tracking-widest mb-4">
              ANALYSIS OUTPUT 
              {isAnalyzing && <span className="ml-2 inline-block w-2 h-2 bg-primary rounded-full animate-pulse" />}
            </div>
            
            <div className="font-mono text-sm leading-relaxed text-primary/90 whitespace-pre-wrap">
              {streamingAnalysis || (
                <span className="text-primary/30">AWAITING INTELLIGENCE REQUEST...</span>
              )}
            </div>
            
            {isAnalyzing && (
              <span className="inline-block w-2 h-[1em] bg-primary ml-1 animate-pulse align-middle" />
            )}
          </div>
        </div>

        <div className="text-[9px] text-primary/40 tracking-widest font-mono text-justify opacity-60">
          INTELLIGENCE ONLY — NO TRADING DECISIONS ARE MADE AUTOMATICALLY. HUMAN REVIEW REQUIRED. DATA MAY BE DELAYED.
        </div>
      </div>
    </div>
  );
}
