import { Router, type Request, type Response } from "express";
import {
  SendRcCommandBody,
  GetRcStatusResponse,
  GetRcQueueResponse,
  SendRcCommandResponse,
  AckRcCommandsResponse,
} from "@workspace/api-zod";

const router = Router();

type RcCommandEntry = {
  direction: string;
  speed: number;
  durationMs?: number;
  vehicleType?: string;
  timestamp: number;
};

const commandQueue: RcCommandEntry[] = [];
let lastCommand: RcCommandEntry | null = null;
let lastQueuePollAt: number | null = null;
let currentVehicleType: "car" | "drone" = "car";

function isVehicleConnected(): boolean {
  if (!lastQueuePollAt) return false;
  return Date.now() - lastQueuePollAt < 5000;
}

router.get("/rc/status", (_req, res: Response) => {
  const data = GetRcStatusResponse.parse({
    vehicleConnected: isVehicleConnected(),
    vehicleType: currentVehicleType,
    lastCommand: lastCommand
      ? {
          direction: lastCommand.direction,
          speed: lastCommand.speed,
          durationMs: lastCommand.durationMs,
          vehicleType: lastCommand.vehicleType,
        }
      : undefined,
    lastCommandAt: lastCommand ? new Date(lastCommand.timestamp).toISOString() : undefined,
    queueDepth: commandQueue.length,
  });
  res.json(data);
});

router.post("/rc/command", (req: Request, res: Response) => {
  const parsed = SendRcCommandBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid command", details: parsed.error.issues });
    return;
  }

  const entry: RcCommandEntry = {
    direction: parsed.data.direction,
    speed: parsed.data.speed,
    durationMs: parsed.data.durationMs,
    vehicleType: parsed.data.vehicleType,
    timestamp: Date.now(),
  };

  if (parsed.data.vehicleType) {
    currentVehicleType = parsed.data.vehicleType as "car" | "drone";
  }

  commandQueue.push(entry);
  lastCommand = entry;

  if (commandQueue.length > 50) {
    commandQueue.splice(0, commandQueue.length - 50);
  }

  const data = SendRcCommandResponse.parse({
    success: true,
    message: `Command '${parsed.data.direction}' at ${parsed.data.speed}% queued`,
  });
  res.json(data);
});

router.get("/rc/queue", (_req, res: Response) => {
  lastQueuePollAt = Date.now();
  const commands = commandQueue.map((c) => ({
    direction: c.direction,
    speed: c.speed,
    durationMs: c.durationMs,
    vehicleType: c.vehicleType,
  }));
  const data = GetRcQueueResponse.parse({ commands });
  res.json(data);
});

router.post("/rc/ack", (_req, res: Response) => {
  commandQueue.length = 0;
  const data = AckRcCommandsResponse.parse({ success: true, message: "Queue cleared" });
  res.json(data);
});

export default router;
