import { Router } from "express";
import os from "os";
import { execSync } from "child_process";
import { readFileSync } from "fs";
import { GetSystemStatsResponse } from "@workspace/api-zod";

const router = Router();

let lastCpuSnapshot: { idle: number; total: number } | null = null;

function getCpuUsagePercent(): number {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    for (const val of Object.values(cpu.times)) {
      total += val;
    }
    idle += cpu.times.idle;
  }
  if (!lastCpuSnapshot) {
    lastCpuSnapshot = { idle, total };
    return 0;
  }
  const idleDiff = idle - lastCpuSnapshot.idle;
  const totalDiff = total - lastCpuSnapshot.total;
  lastCpuSnapshot = { idle, total };
  if (totalDiff === 0) return 0;
  return Math.min(100, Math.max(0, Math.round((1 - idleDiff / totalDiff) * 100)));
}

function getCpuTempC(): number {
  try {
    const raw = readFileSync("/sys/class/thermal/thermal_zone0/temp", "utf-8").trim();
    return Math.round((parseInt(raw, 10) / 1000) * 10) / 10;
  } catch {
    return -1;
  }
}

function getDiskStats(): { totalGb: number; usedGb: number; freeGb: number } {
  try {
    const out = execSync("df -k /", { encoding: "utf-8", timeout: 3000 });
    const parts = out.trim().split("\n")[1]?.split(/\s+/) ?? [];
    const KB = 1024 * 1024;
    return {
      totalGb: Math.round(parseInt(parts[1] ?? "0") / KB * 100) / 100,
      usedGb: Math.round(parseInt(parts[2] ?? "0") / KB * 100) / 100,
      freeGb: Math.round(parseInt(parts[3] ?? "0") / KB * 100) / 100,
    };
  } catch {
    return { totalGb: 0, usedGb: 0, freeGb: 0 };
  }
}

router.get("/system/stats", (_req, res) => {
  const cpus = os.cpus();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const disk = getDiskStats();

  const data = GetSystemStatsResponse.parse({
    cpuModel: cpus[0]?.model ?? "Unknown",
    cpuUsagePercent: getCpuUsagePercent(),
    cpuCores: cpus.length,
    memTotalMb: Math.round(totalMem / (1024 * 1024)),
    memUsedMb: Math.round((totalMem - freeMem) / (1024 * 1024)),
    memFreeMb: Math.round(freeMem / (1024 * 1024)),
    diskTotalGb: disk.totalGb,
    diskUsedGb: disk.usedGb,
    diskFreeGb: disk.freeGb,
    cpuTempC: getCpuTempC(),
    uptimeSeconds: Math.round(os.uptime()),
    platform: os.platform(),
    hostname: os.hostname(),
    loadAvg: os.loadavg(),
  });

  res.json(data);
});

router.get("/system/config", (_req, res) => {
  res.json({
    ollamaUrl: process.env["OLLAMA_URL"] ?? "http://localhost:11434",
    defaultModel: process.env["OLLAMA_DEFAULT_MODEL"] ?? "gemma3",
    fileRoot: process.env["FILE_ROOT"] ?? process.env["HOME"] ?? "/home/pi",
    nodeEnv: process.env["NODE_ENV"] ?? "development",
    hostname: os.hostname(),
    platform: os.platform(),
    networkInterfaces: Object.entries(os.networkInterfaces())
      .flatMap(([iface, addrs]) =>
        (addrs ?? [])
          .filter(a => a.family === "IPv4" && !a.internal)
          .map(a => ({ iface, address: a.address }))
      ),
  });
});

export default router;
