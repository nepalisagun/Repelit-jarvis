import React from 'react';
import { useGetJarvisStatus, useGetOllamaModels, useHealthCheck } from '@workspace/api-client-react';
import { useJarvisChat } from '@/hooks/use-jarvis-chat';
import { Camera, Mic, Send, Settings, Volume2, VolumeX, Cpu, Activity, Zap, ScanText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const focusOptions = [
  'coding',
  'machine learning',
  'AI',
  'devops',
  'tutorial',
  'tutoring',
  'general overview'
];

export default function Home() {
  const { data: health } = useHealthCheck();
  const { data: status } = useGetJarvisStatus();
  const { data: modelsRes } = useGetOllamaModels();

  const models = modelsRes?.models || [];
  const defaultModel = status?.defaultModel || 'gemma3';
  const selectedModel = models.length > 0 ? models[0].name : defaultModel;

  const {
    messages,
    currentStreamingResponse,
    isStreaming,
    sendMessage,
    isListening,
    toggleListening,
    speakMode,
    setSpeakMode,
    hasSpeechRecognition
  } = useJarvisChat(selectedModel);

  const [inputText, setInputText] = React.useState('');
  const [isCameraActive, setIsCameraActive] = React.useState(false);
  const [focusDialogOpen, setFocusDialogOpen] = React.useState(false);
  const [pendingVisionFrame, setPendingVisionFrame] = React.useState<string | null>(null);
  const [selectedFocus, setSelectedFocus] = React.useState<string>('coding');
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setIsCameraActive(true);
          }
        })
        .catch(err => {
          console.warn('Camera access denied or unavailable', err);
          setIsCameraActive(false);
        });
    }
  }, []);

  const handleCaptureAndAskFocus = () => {
    if (videoRef.current && canvasRef.current && isCameraActive) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setPendingVisionFrame(canvas.toDataURL('image/jpeg').split(',')[1]);
        setFocusDialogOpen(true);
      }
    }
  };

  const handleFocusSubmit = () => {
    if (pendingVisionFrame) {
      sendMessage(`Focus on ${selectedFocus}. Analyze everything visible in real time, but prioritize this area: ${selectedFocus}.`, pendingVisionFrame);
      setPendingVisionFrame(null);
      setFocusDialogOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      sendMessage(inputText);
      setInputText('');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-background text-foreground overflow-hidden">
      <header className="flex items-center justify-between p-4 border-b border-primary/20 bg-background/80 backdrop-blur-sm z-10">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary animate-pulse" />
            <span className="font-bold tracking-widest text-lg">J.A.R.V.I.S.</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground border border-primary/20 px-3 py-1 rounded-sm bg-primary/5">
            <Activity className="w-3 h-3" />
            <span>SYS: {health ? 'ONLINE' : 'OFFLINE'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground border border-primary/20 px-3 py-1 rounded-sm bg-primary/5">
            <Cpu className="w-3 h-3" />
            <span>OLLAMA: {status?.ollamaReachable ? 'CONNECTED' : 'DISCONNECTED'}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs text-primary/70 tracking-widest uppercase">MODEL: {selectedModel}</div>
          <Button variant="outline" size="icon" className="rounded-none border-primary/30 text-primary hover:bg-primary/20" onClick={() => setSpeakMode(!speakMode)} title="Toggle Voice Output">
            {speakMode ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button variant="outline" size="icon" className="rounded-none border-primary/30 text-primary hover:bg-primary/20" title="System Settings">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col p-8 relative z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
          <div className="flex-1 flex flex-col justify-end gap-6 overflow-hidden">
            <div className="flex flex-col gap-4 overflow-y-auto pr-4 custom-scrollbar mb-8 max-h-[40vh] opacity-60">
              {messages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className="text-[10px] text-primary/50 mb-1 uppercase tracking-widest">{msg.role}</div>
                  <div className={`text-sm p-3 max-w-[80%] border ${msg.role === 'user' ? 'border-primary/20 bg-primary/5 text-primary/80' : 'border-secondary bg-secondary/10 text-foreground/80'}`}>
                    {msg.content}
                    {msg.imageBase64 && <div className="mt-2 border border-primary/30 p-1"><img src={`data:image/jpeg;base64,${msg.imageBase64}`} alt="vision" className="max-w-[200px] opacity-80 filter brightness-110 contrast-125 saturate-150 grayscale-50" /></div>}
                  </div>
                </div>
              ))}
            </div>

            <div className="min-h-[120px] mb-8">
              {isStreaming ? (
                <div className="text-2xl md:text-3xl lg:text-4xl text-primary font-bold tracking-wide animate-glitch whitespace-pre-wrap leading-relaxed shadow-primary text-shadow-sm">
                  {currentStreamingResponse}
                  <span className="inline-block w-3 h-[1em] bg-primary ml-1 animate-pulse align-middle" />
                </div>
              ) : messages.length > 0 && messages[messages.length - 1].role === 'assistant' ? (
                <div className="text-2xl md:text-3xl lg:text-4xl text-primary font-bold tracking-wide whitespace-pre-wrap leading-relaxed opacity-90 shadow-primary text-shadow-sm">
                  {messages[messages.length - 1].content}
                </div>
              ) : (
                <div className="text-primary/30 text-2xl font-bold tracking-widest uppercase">WAITING FOR INPUT...</div>
              )}
            </div>
          </div>

          <div className="mt-auto border-t border-primary/20 pt-6">
            <form onSubmit={handleSubmit} className="flex items-center gap-4">
              {hasSpeechRecognition && (
                <Button type="button" onClick={toggleListening} className={`rounded-full w-14 h-14 flex items-center justify-center border-2 border-primary bg-background ${isListening ? 'animate-pulse-glow bg-primary/20 text-primary' : 'text-primary/50 hover:bg-primary/10 hover:text-primary'}`}>
                  <Mic className="w-6 h-6" />
                </Button>
              )}
              <div className="flex-1 relative">
                <div className="hud-bracket hud-bracket-tl -top-1 -left-1" />
                <div className="hud-bracket hud-bracket-br -bottom-1 -right-1" />
                <Input value={inputText} onChange={(e) => setInputText(e.target.value)} placeholder="COMMAND OVERRIDE..." className="w-full bg-primary/5 border-primary/30 text-primary placeholder:text-primary/30 h-14 pl-4 pr-12 text-lg rounded-none font-mono focus-visible:ring-primary focus-visible:ring-offset-0 focus-visible:border-primary" />
                <Button type="submit" disabled={!inputText.trim() || isStreaming} className="absolute right-1 top-1 bottom-1 w-12 rounded-none bg-transparent hover:bg-primary/20 text-primary"><Send className="w-5 h-5" /></Button>
              </div>
            </form>
          </div>
        </div>

        <div className="w-80 lg:w-96 border-l border-primary/20 bg-background/50 backdrop-blur-md p-4 flex flex-col z-20">
          <div className="text-xs text-primary/70 tracking-widest uppercase mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-primary animate-pulse" />
            OPTICAL SENSOR FEED
          </div>
          <div className="relative aspect-video bg-black border border-primary/30 overflow-hidden group">
            <div className="hud-bracket hud-bracket-tl" />
            <div className="hud-bracket hud-bracket-tr" />
            <div className="hud-bracket hud-bracket-bl" />
            <div className="hud-bracket hud-bracket-br" />
            <div className="absolute inset-0 w-full h-[10%] bg-gradient-to-b from-transparent via-primary/30 to-transparent animate-scanline pointer-events-none z-10" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-30">
              <div className="w-full h-[1px] bg-primary" />
              <div className="absolute h-full w-[1px] bg-primary" />
              <div className="absolute w-8 h-8 border border-primary rounded-full" />
            </div>
            <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover filter brightness-110 contrast-125 saturate-150 ${isCameraActive ? 'opacity-80' : 'opacity-0'}`} />
            {!isCameraActive && <div className="absolute inset-0 flex items-center justify-center text-primary/30 text-xs tracking-widest text-center px-4 font-mono z-0">SENSOR OFFLINE / ACCESS DENIED</div>}
            <canvas ref={canvasRef} className="hidden" />
          </div>
          <div className="mt-4">
            <Button onClick={handleCaptureAndAskFocus} disabled={!isCameraActive || isStreaming} variant="outline" className="w-full rounded-none border-primary/30 text-primary hover:bg-primary/20 bg-primary/5 uppercase tracking-widest text-xs">
              <Camera className="w-4 h-4 mr-2" />
              RUN VISUAL ANALYSIS
            </Button>
          </div>
          <div className="mt-auto space-y-4 pt-8">
            <div className="border border-primary/20 p-3 bg-primary/5">
              <div className="text-[10px] text-primary/50 uppercase tracking-widest mb-2">SYSTEM LOAD</div>
              <div className="flex gap-1 h-8 items-end">
                {[...Array(20)].map((_, i) => <div key={i} className="flex-1 bg-primary/60" style={{ height: `${Math.random() * 100}%`, animation: `pulse-glow ${1 + Math.random()}s infinite alternate` }} />)}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Dialog open={focusDialogOpen} onOpenChange={setFocusDialogOpen}>
        <DialogContent className="bg-background border-primary/30 text-foreground">
          <DialogHeader>
            <DialogTitle>What should I focus on?</DialogTitle>
            <DialogDescription>
              Visual analysis can process everything it sees, but for now tell me what matters most.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {focusOptions.map((option) => (
              <Button key={option} type="button" variant={selectedFocus === option ? 'default' : 'outline'} onClick={() => setSelectedFocus(option)} className="capitalize">
                <ScanText className="mr-2 h-4 w-4" />
                {option}
              </Button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setFocusDialogOpen(false)}>Cancel</Button>
            <Button type="button" onClick={handleFocusSubmit}>Analyze</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}