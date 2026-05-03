import { useState, useRef } from "react";
import { useListFiles, useDeleteFile, getListFilesQueryKey } from "@workspace/api-client-react";
import { FolderOpen, File, Image, FileText, FileVideo, FileAudio, Archive, Upload, RefreshCw, Trash2, Download, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

export default function FilesPage() {
  const [currentPath, setCurrentPath] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: listing, isLoading, refetch } = useListFiles(
    { path: currentPath },
    { query: { queryKey: getListFilesQueryKey({ path: currentPath }), enabled: true } }
  );

  const deleteMutation = useDeleteFile();

  const handleNavigate = (newPath: string) => {
    setCurrentPath(newPath);
  };

  const handleBreadcrumbClick = (index: number) => {
    if (index === -1) {
      setCurrentPath("");
    } else {
      const parts = currentPath.split("/").filter(Boolean);
      const newPath = parts.slice(0, index + 1).join("/");
      setCurrentPath(newPath);
    }
  };

  const handleDelete = (path: string) => {
    if (confirm(`Delete ${path}? This action cannot be undone.`)) {
      deleteMutation.mutate(
        { params: { path } },
        {
          onSuccess: () => {
            toast({ title: "File deleted" });
            refetch();
          },
          onError: () => {
            toast({ title: "Delete failed", variant: "destructive" });
          }
        }
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`/api/files/upload?path=${encodeURIComponent(currentPath)}`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        toast({ title: "Upload complete" });
        refetch();
      } else {
        toast({ title: "Upload failed", variant: "destructive" });
      }
    } catch (err) {
      toast({ title: "Upload failed", variant: "destructive" });
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const getFileIcon = (ext: string) => {
    const e = ext.toLowerCase().replace(".", "");
    if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(e)) return Image;
    if (["mp4", "webm", "mkv", "avi"].includes(e)) return FileVideo;
    if (["mp3", "wav", "ogg", "flac"].includes(e)) return FileAudio;
    if (["zip", "tar", "gz", "rar"].includes(e)) return Archive;
    if (["txt", "md", "csv", "json"].includes(e)) return FileText;
    return File;
  };

  const parts = currentPath.split("/").filter(Boolean);

  const folders = listing?.entries.filter(e => e.type === "directory") || [];
  const files = listing?.entries.filter(e => e.type === "file") || [];

  return (
    <div className="p-8 min-h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <FolderOpen className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-widest uppercase text-primary">File Server</h1>
        </div>
        
        <div className="flex gap-4">
          <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          <Button 
            variant="outline" 
            className="rounded-none border-primary/30 text-primary hover:bg-primary/20"
            onClick={() => fileInputRef.current?.click()}
            data-testid="btn-upload"
          >
            <Upload className="w-4 h-4 mr-2" /> UPLOAD
          </Button>
          <Button 
            variant="outline" 
            size="icon"
            className="rounded-none border-primary/30 text-primary hover:bg-primary/20"
            onClick={() => refetch()}
            data-testid="btn-refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 p-4 border border-primary/20 bg-background/50 backdrop-blur-sm text-sm font-mono text-primary/80 overflow-x-auto custom-scrollbar whitespace-nowrap">
        <button onClick={() => handleBreadcrumbClick(-1)} className="hover:text-primary transition-colors cursor-pointer tracking-widest uppercase data-testid='breadcrumb-root'">ROOT</button>
        {parts.map((part, i) => (
          <div key={i} className="flex items-center gap-2">
            <ChevronRight className="w-4 h-4 text-primary/30" />
            <button onClick={() => handleBreadcrumbClick(i)} className="hover:text-primary transition-colors cursor-pointer tracking-widest uppercase" data-testid={`breadcrumb-${part}`}>{part}</button>
          </div>
        ))}
      </div>

      {isLoading && !listing ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 opacity-50 pointer-events-none">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-20 bg-primary/5 border border-primary/20 animate-pulse" />
          ))}
        </div>
      ) : (!folders.length && !files.length) ? (
        <div className="flex-1 flex items-center justify-center border border-primary/20 bg-primary/5 border-dashed">
          <div className="text-primary/50 tracking-widest uppercase">DIRECTORY EMPTY</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 content-start">
          {folders.map(folder => (
            <div 
              key={folder.path} 
              onClick={() => handleNavigate(folder.path)}
              className="relative p-4 border border-primary/20 bg-background/50 hover:bg-primary/10 transition-colors cursor-pointer group flex items-center gap-4"
              data-testid={`folder-${folder.name}`}
            >
              <div className="hud-bracket hud-bracket-tl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="hud-bracket hud-bracket-br opacity-0 group-hover:opacity-100 transition-opacity" />
              <FolderOpen className="w-8 h-8 text-primary/70 group-hover:text-primary" />
              <div className="flex-1 truncate text-primary/90 group-hover:text-primary font-bold tracking-wide">
                {folder.name}
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10 -mr-2"
                onClick={(e) => { e.stopPropagation(); handleDelete(folder.path); }}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}

          {files.map(file => {
            const Icon = getFileIcon(file.extension);
            return (
              <div 
                key={file.path} 
                className="relative p-4 border border-primary/20 bg-background/50 hover:bg-primary/5 transition-colors group flex items-center gap-4"
                data-testid={`file-${file.name}`}
              >
                <Icon className="w-8 h-8 text-primary/50" />
                <div className="flex-1 min-w-0">
                  <div className="truncate text-primary/80 font-medium">{file.name}</div>
                  <div className="text-xs text-primary/40 tracking-widest flex gap-4 mt-1">
                    <span>{formatSize(file.size)}</span>
                    <span className="truncate">{new Date(file.modified).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a href={`/api/files/download?path=${encodeURIComponent(file.path)}`} download>
                    <Button variant="ghost" size="icon" className="hover:text-primary hover:bg-primary/10">
                      <Download className="w-4 h-4" />
                    </Button>
                  </a>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(file.path)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
