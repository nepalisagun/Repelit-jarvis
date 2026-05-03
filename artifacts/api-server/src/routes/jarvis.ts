import { Router, type IRouter, type Request, type Response } from "express";
import {
  GetJarvisStatusResponse,
  GetOllamaModelsResponse,
  SendChatMessageBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getOllamaUrl(): string {
  return process.env["OLLAMA_URL"] ?? "http://localhost:11434";
}

function getDefaultModel(): string {
  return process.env["OLLAMA_DEFAULT_MODEL"] ?? "gemma3";
}

router.get("/jarvis/status", async (req: Request, res: Response) => {
  const ollamaUrl = getOllamaUrl();
  const defaultModel = getDefaultModel();

  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      const data = GetJarvisStatusResponse.parse({
        ollamaReachable: false,
        ollamaUrl,
        models: [],
        defaultModel,
      });
      res.json(data);
      return;
    }

    const json = (await response.json()) as { models?: Array<{ name: string }> };
    const models = (json.models ?? []).map((m) => m.name);

    const data = GetJarvisStatusResponse.parse({
      ollamaReachable: true,
      ollamaUrl,
      models,
      defaultModel,
    });
    res.json(data);
  } catch {
    const data = GetJarvisStatusResponse.parse({
      ollamaReachable: false,
      ollamaUrl,
      models: [],
      defaultModel,
    });
    res.json(data);
  }
});

router.get("/jarvis/models", async (req: Request, res: Response) => {
  const ollamaUrl = getOllamaUrl();

  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      const data = GetOllamaModelsResponse.parse({ models: [] });
      res.json(data);
      return;
    }

    const json = (await response.json()) as {
      models?: Array<{ name: string; size: number }>;
    };
    const models = (json.models ?? []).map((m) => ({
      name: m.name,
      size: m.size ?? 0,
    }));

    const data = GetOllamaModelsResponse.parse({ models });
    res.json(data);
  } catch {
    const data = GetOllamaModelsResponse.parse({ models: [] });
    res.json(data);
  }
});

router.post("/jarvis/chat", async (req: Request, res: Response) => {
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { messages, model, stream = true } = parsed.data;
  const ollamaUrl = getOllamaUrl();
  const modelName = model ?? getDefaultModel();

  const ollamaMessages = messages.map((msg) => {
    if (msg.imageBase64) {
      return {
        role: msg.role,
        content: msg.content,
        images: [msg.imageBase64],
      };
    }
    return {
      role: msg.role,
      content: msg.content,
    };
  });

  if (stream) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    try {
      const ollamaResponse = await fetch(`${ollamaUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          messages: ollamaMessages,
          stream: true,
        }),
        signal: AbortSignal.timeout(120000),
      });

      if (!ollamaResponse.ok) {
        const errText = await ollamaResponse.text();
        res.write(`data: ${JSON.stringify({ error: errText })}\n\n`);
        res.end();
        return;
      }

      if (!ollamaResponse.body) {
        res.write(`data: ${JSON.stringify({ error: "No response body" })}\n\n`);
        res.end();
        return;
      }

      const reader = ollamaResponse.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter((l) => l.trim());

        for (const line of lines) {
          try {
            const parsed = JSON.parse(line) as {
              message?: { content?: string };
              done?: boolean;
              error?: string;
            };

            if (parsed.error) {
              res.write(`data: ${JSON.stringify({ error: parsed.error })}\n\n`);
              continue;
            }

            if (parsed.message?.content) {
              res.write(`data: ${JSON.stringify({ text: parsed.message.content })}\n\n`);
            }

            if (parsed.done) {
              res.write(`data: [DONE]\n\n`);
            }
          } catch {
            // skip malformed lines
          }
        }
      }

      res.end();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      if (!res.headersSent) {
        res.status(500).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  } else {
    try {
      const ollamaResponse = await fetch(`${ollamaUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelName,
          messages: ollamaMessages,
          stream: false,
        }),
        signal: AbortSignal.timeout(120000),
      });

      if (!ollamaResponse.ok) {
        const errText = await ollamaResponse.text();
        res.status(502).json({ error: errText });
        return;
      }

      const json = (await ollamaResponse.json()) as {
        message?: { content?: string };
      };
      res.json({ text: json.message?.content ?? "" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      res.status(500).json({ error: message });
    }
  }
});

router.post("/jarvis/models/pull", async (req: Request, res: Response) => {
  const { model } = req.body as { model?: string };
  if (!model || typeof model !== "string" || !model.trim()) {
    res.status(400).json({ error: "model name required" });
    return;
  }
  const ollamaUrl = getOllamaUrl();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  try {
    const ollamaResponse = await fetch(`${ollamaUrl}/api/pull`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: model.trim(), stream: true }),
      signal: AbortSignal.timeout(600000),
    });

    if (!ollamaResponse.ok || !ollamaResponse.body) {
      const errText = await ollamaResponse.text().catch(() => "Connection failed");
      res.write(`data: ${JSON.stringify({ error: errText })}\n\n`);
      res.end();
      return;
    }

    const reader = ollamaResponse.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n").filter((l) => l.trim());
      for (const line of lines) {
        try {
          const parsed = JSON.parse(line) as Record<string, unknown>;
          res.write(`data: ${JSON.stringify(parsed)}\n\n`);
        } catch { /* skip */ }
      }
    }
    res.write(`data: [DONE]\n\n`);
    res.end();
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
  }
});

router.delete("/jarvis/models/:name", async (req: Request, res: Response) => {
  const { name } = req.params as { name: string };
  if (!name) {
    res.status(400).json({ error: "model name required" });
    return;
  }
  const ollamaUrl = getOllamaUrl();

  try {
    const ollamaResponse = await fetch(`${ollamaUrl}/api/delete`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
      signal: AbortSignal.timeout(15000),
    });

    if (!ollamaResponse.ok) {
      const errText = await ollamaResponse.text();
      res.status(502).json({ error: errText });
      return;
    }

    res.json({ success: true, deleted: name });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: message });
  }
});

export default router;
