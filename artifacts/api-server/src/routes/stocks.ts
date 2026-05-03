import { Router, type Request, type Response } from "express";
import yahooFinance from "yahoo-finance2";
import {
  GetStockQuotesQueryParams,
  GetStockQuotesResponse,
  GetWatchlistResponse,
  UpdateWatchlistBody,
  UpdateWatchlistResponse,
  AnalyzeMarketBody,
} from "@workspace/api-zod";
import { logger } from "../lib/logger.js";

type QuoteData = {
  symbol?: string;
  shortName?: string;
  longName?: string;
  regularMarketPrice?: number;
  regularMarketPreviousClose?: number;
  regularMarketVolume?: number;
  marketCap?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  marketState?: string;
  currency?: string;
};

const router = Router();

let watchlist: string[] = ["AAPL", "MSFT", "NVDA", "TSLA", "SPY"];

async function safeQuote(symbol: string): Promise<QuoteData | null> {
  try {
    const q = await yahooFinance.quote(symbol);
    return q as unknown as QuoteData;
  } catch {
    try {
      const q = await yahooFinance.quote(symbol, {}, { validateResult: false });
      return q as unknown as QuoteData;
    } catch {
      return null;
    }
  }
}

router.get("/stocks/watchlist", (_req, res: Response) => {
  const data = GetWatchlistResponse.parse({ symbols: watchlist });
  res.json(data);
});

router.put("/stocks/watchlist", (req: Request, res: Response) => {
  const parsed = UpdateWatchlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  watchlist = parsed.data.symbols.map((s) => s.toUpperCase().trim()).filter(Boolean);
  const data = UpdateWatchlistResponse.parse({ symbols: watchlist });
  res.json(data);
});

router.get("/stocks/quotes", async (req: Request, res: Response) => {
  const parsed = GetStockQuotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing symbols parameter" });
    return;
  }

  const symbolList = parsed.data.symbols
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  if (symbolList.length === 0) {
    res.status(400).json({ error: "No symbols provided" });
    return;
  }

  try {
    const results = await Promise.allSettled(symbolList.map((sym) => safeQuote(sym)));

    const quotes = results
      .map((r, i) => {
        if (r.status === "rejected" || r.value === null) {
          logger.warn({ symbol: symbolList[i] }, "Failed to fetch quote");
          return null;
        }
        const q = r.value;
        const price = q.regularMarketPrice ?? 0;
        const prevClose = q.regularMarketPreviousClose ?? price;
        const change = price - prevClose;
        const changePercent = prevClose !== 0 ? (change / prevClose) * 100 : 0;
        return {
          symbol: q.symbol ?? symbolList[i]!,
          shortName: q.shortName ?? q.longName ?? q.symbol ?? symbolList[i]!,
          price,
          previousClose: prevClose,
          change: Math.round(change * 100) / 100,
          changePercent: Math.round(changePercent * 100) / 100,
          volume: q.regularMarketVolume ?? 0,
          marketCap: q.marketCap ?? 0,
          high52w: q.fiftyTwoWeekHigh ?? 0,
          low52w: q.fiftyTwoWeekLow ?? 0,
          marketState: q.marketState ?? "CLOSED",
          currency: q.currency ?? "USD",
        };
      })
      .filter(Boolean);

    const data = GetStockQuotesResponse.parse({
      quotes,
      fetchedAt: new Date().toISOString(),
    });
    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to fetch quotes";
    res.status(502).json({ error: msg });
  }
});

router.post("/stocks/analyze", async (req: Request, res: Response) => {
  const parsed = AnalyzeMarketBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const { symbols, context } = parsed.data;
  const ollamaUrl = process.env["OLLAMA_URL"] ?? "http://localhost:11434";
  const model = process.env["OLLAMA_DEFAULT_MODEL"] ?? "gemma3";

  let quoteSummary = "";
  try {
    const results = await Promise.allSettled(symbols.map((s) => safeQuote(s)));
    const lines = results.map((r, i) => {
      if (r.status === "rejected" || r.value === null) return `${symbols[i]}: unavailable`;
      const q = r.value;
      const price = q.regularMarketPrice ?? 0;
      const prevClose = q.regularMarketPreviousClose ?? price;
      const chg = price - prevClose;
      const chgPct = prevClose ? (chg / prevClose) * 100 : 0;
      return `${q.symbol}: $${price.toFixed(2)} (${chgPct >= 0 ? "+" : ""}${chgPct.toFixed(2)}%)`;
    });
    quoteSummary = lines.join("\n");
  } catch {
    quoteSummary = symbols.join(", ");
  }

  const systemPrompt = `You are JARVIS, a market intelligence analyst. You are precise, factual, and direct. You never provide specific trading advice or financial recommendations. You analyze market conditions, identify trends, and provide risk assessments for informational purposes only. The user must make all final decisions themselves. Do not use emojis.`;

  const userMessage = `Analyze the following market data and provide an intelligence brief. Include observations about momentum, risk factors, sector trends, and any geopolitical considerations.

Current positions being monitored:
${quoteSummary}

${context ? `Additional context provided by operator:\n${context}\n` : ""}

Provide a concise, structured market intelligence brief. Flag any significant risks or opportunities. This is for informational awareness only — no trading decisions will be made automatically.`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    const ollamaRes = await fetch(`${ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        stream: true,
      }),
      signal: AbortSignal.timeout(120000),
    });

    if (!ollamaRes.ok || !ollamaRes.body) {
      res.write(`data: ${JSON.stringify({ error: "Ollama unavailable" })}\n\n`);
      res.end();
      return;
    }

    const reader = ollamaRes.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split("\n").filter((l) => l.trim())) {
        try {
          const p = JSON.parse(line) as { message?: { content?: string }; done?: boolean };
          if (p.message?.content) {
            res.write(`data: ${JSON.stringify({ text: p.message.content })}\n\n`);
          }
          if (p.done) res.write(`data: [DONE]\n\n`);
        } catch {
          // skip malformed lines
        }
      }
    }
    res.end();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Analysis failed";
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

export default router;
