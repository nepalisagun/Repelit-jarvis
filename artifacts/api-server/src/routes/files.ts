import { Router, type Request, type Response } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import {
  ListFilesQueryParams,
  ListFilesResponse,
  DeleteFileQueryParams,
  DeleteFileResponse,
} from "@workspace/api-zod";

const router = Router();

function getFileRoot(): string {
  return process.env["FILE_ROOT"] ?? (process.env["HOME"] ?? "/home/pi");
}

function safePath(requested: string | undefined): string | null {
  const root = path.resolve(getFileRoot());
  const target = path.resolve(root, requested ? requested.replace(/^\/+/, "") : "");
  if (!target.startsWith(root)) return null;
  return target;
}

function formatSize(bytes: number): number {
  return bytes;
}

function getExtension(name: string): string {
  return path.extname(name).toLowerCase().slice(1);
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const dirParam = (req.query["path"] as string | undefined) ?? "";
    const dest = safePath(dirParam);
    if (!dest) return cb(new Error("Invalid path"), "");
    try {
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    } catch (err) {
      cb(err as Error, "");
    }
  },
  filename: (_req, file, cb) => {
    cb(null, file.originalname);
  },
});

const upload = multer({ storage, limits: { fileSize: 500 * 1024 * 1024 } });

router.get("/files/list", (req: Request, res: Response) => {
  const parsed = ListFilesQueryParams.safeParse(req.query);
  const relativePath = parsed.success ? (parsed.data.path ?? "") : "";
  const root = path.resolve(getFileRoot());
  const target = safePath(relativePath);

  if (!target) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  if (!fs.existsSync(target)) {
    res.status(404).json({ error: "Path not found" });
    return;
  }

  const stat = fs.statSync(target);
  if (!stat.isDirectory()) {
    res.status(400).json({ error: "Not a directory" });
    return;
  }

  const names = fs.readdirSync(target);
  const entries = names
    .map((name) => {
      const fullPath = path.join(target, name);
      try {
        const s = fs.statSync(fullPath);
        const relPath = path.relative(root, fullPath);
        return {
          name,
          type: s.isDirectory() ? ("directory" as const) : ("file" as const),
          size: formatSize(s.size),
          modified: s.mtime.toISOString(),
          path: relPath,
          extension: s.isDirectory() ? "" : getExtension(name),
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean) as Array<{
    name: string;
    type: "file" | "directory";
    size: number;
    modified: string;
    path: string;
    extension: string;
  }>;

  entries.sort((a, b) => {
    if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const parentRel = target === root ? "" : path.relative(root, path.dirname(target));

  const data = ListFilesResponse.parse({
    path: path.relative(root, target),
    parent: parentRel,
    entries,
  });

  res.json(data);
});

router.delete("/files/delete", (req: Request, res: Response) => {
  const parsed = DeleteFileQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing path" });
    return;
  }

  const target = safePath(parsed.data.path);
  if (!target) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  if (!fs.existsSync(target)) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  try {
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      fs.rmdirSync(target);
    } else {
      fs.unlinkSync(target);
    }
    const data = DeleteFileResponse.parse({ success: true, message: "Deleted" });
    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Delete failed";
    res.status(500).json({ error: msg });
  }
});

router.post("/files/upload", upload.single("file"), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  const root = path.resolve(getFileRoot());
  const relPath = path.relative(root, req.file.path);
  res.json({
    success: true,
    filename: req.file.originalname,
    path: relPath,
    size: req.file.size,
  });
});

router.get("/files/download", (req: Request, res: Response) => {
  const relPath = req.query["path"] as string | undefined;
  if (!relPath) {
    res.status(400).json({ error: "Missing path" });
    return;
  }
  const target = safePath(relPath);
  if (!target) {
    res.status(403).json({ error: "Access denied" });
    return;
  }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.download(target);
});

export default router;
