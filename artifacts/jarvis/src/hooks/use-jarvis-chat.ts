import { useState, useRef, useCallback, useEffect } from 'react';
import { ChatMessage } from '@workspace/api-client-react';

// @ts-ignore
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const INITIAL_PROMPT: ChatMessage = {
  role: 'system',
  content: 'You are JARVIS, an advanced AI assistant. You are precise, calm, and highly capable. You assist the user with intelligence and efficiency. You do not use emojis. Your responses are clear and direct.'
};

export function useJarvisChat(model: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_PROMPT]);
  const [currentStreamingResponse, setCurrentStreamingResponse] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakMode, setSpeakMode] = useState(false);
  
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          sendMessage(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [model]); // Need to recreate if we want to capture current model, or use a ref for model

  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error(e);
      }
    }
  }, [isListening]);

  const speakText = useCallback((text: string) => {
    if (!speakMode || !('speechSynthesis' in window)) return;
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    // Try to find an English male voice to sound like JARVIS
    const voices = window.speechSynthesis.getVoices();
    const jarvisVoice = voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('male')) 
                        || voices.find(v => v.lang.startsWith('en'))
                        || voices[0];
    
    if (jarvisVoice) {
      utterance.voice = jarvisVoice;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 0.9;
    
    window.speechSynthesis.speak(utterance);
  }, [speakMode]);

  const sendMessage = useCallback(async (content: string, imageBase64?: string) => {
    if (!content.trim() && !imageBase64) return;
    
    const userMessage: ChatMessage = { role: 'user', content, imageBase64 };
    
    // Update local state immediately
    setMessages(prev => [...prev, userMessage]);
    setIsStreaming(true);
    setCurrentStreamingResponse('');

    try {
      const messagesToSend = [...messages, userMessage];
      const payload = {
        messages: messagesToSend,
        model: model,
        stream: true
      };

      const response = await fetch('/api/jarvis/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok || !response.body) {
        throw new Error('Network response was not ok');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let fullResponse = '';

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.replace('data: ', '').trim();
              if (dataStr === '[DONE]') continue;
              
              try {
                // If it's pure text, append it
                // Or if it's JSON encoded text chunks depending on the API spec
                // Assuming it sends raw text or simple JSON with a text field
                // Based on standard Ollama SSE: `data: {"model":"...","created_at":"...","message":{"role":"assistant","content":"hello"}}`
                // But the instructions say "data: {text}" lines
                const data = JSON.parse(dataStr);
                const textChunk = data.message?.content || data.response || data.text || dataStr;
                fullResponse += textChunk;
                setCurrentStreamingResponse(prev => prev + textChunk);
              } catch (e) {
                // If not valid JSON, it might just be the raw text
                fullResponse += dataStr;
                setCurrentStreamingResponse(prev => prev + dataStr);
              }
            }
          }
        }
      }

      const assistantMessage: ChatMessage = { role: 'assistant', content: fullResponse };
      setMessages(prev => [...prev, assistantMessage]);
      speakText(fullResponse);

    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = { role: 'assistant', content: 'SYSTEM ERROR: Connection to core systems lost.' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsStreaming(false);
      setCurrentStreamingResponse('');
    }
  }, [messages, model, speakMode, speakText]);

  return {
    messages: messages.filter(m => m.role !== 'system'), // Hide system prompt from UI
    currentStreamingResponse,
    isStreaming,
    sendMessage,
    isListening,
    toggleListening,
    speakMode,
    setSpeakMode,
    hasSpeechRecognition: !!SpeechRecognition
  };
}