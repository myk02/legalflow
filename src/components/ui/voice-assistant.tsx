import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, MicOff, Volume2, VolumeX, MessageSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceAssistantProps {
  onCommand?: (command: string) => void;
  className?: string;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  onCommand,
  className,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(false);
  const [volume, setVolume] = useState(0);
  const [responses, setResponses] = useState<string[]>([]);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const volumeInterval = useRef<NodeJS.Timeout | null>(null);

  // Voice commands for legal practice management
  const commands = {
    navigation: {
      "go to dashboard": "/dashboard",
      "show clients": "/clients",
      "open matters": "/matters",
      "time entry": "/billing",
      "view reports": "/reports",
      "open calendar": "/calendar",
    },
    actions: {
      "create new matter": () => window.location.href = "/matters/new",
      "add new client": () => window.location.href = "/clients/new",
      "start timer": () => {},
      "stop timer": () => {},
      "export data": () => {},
    },
    queries: {
      "what is my revenue": "Your current revenue is showing in the dashboard KPIs.",
      "how many active matters": "You can see your active matters count in the matters section.",
      "billable hours this month": "Check your time tracking reports for detailed billable hours.",
      "outstanding invoices": "Your outstanding invoice amount is displayed in the dashboard.",
    }
  };

  useEffect(() => {
    // Check for speech recognition support
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      setIsSupported(true);
      
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onstart = () => {
        setIsListening(true);
        startVolumeMonitoring();
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
        stopVolumeMonitoring();
      };
      
      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript) {
          setTranscript(finalTranscript);
          processCommand(finalTranscript.toLowerCase().trim());
        }
      };
    }

    // Check for speech synthesis support
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      stopVolumeMonitoring();
    };
  }, []);

  const startVolumeMonitoring = () => {
    // Simulate volume levels for visual feedback
    volumeInterval.current = setInterval(() => {
      setVolume(Math.random() * 100);
    }, 100);
  };

  const stopVolumeMonitoring = () => {
    if (volumeInterval.current) {
      clearInterval(volumeInterval.current);
      volumeInterval.current = null;
    }
    setVolume(0);
  };

  const processCommand = (command: string) => {
    let responseText = "I didn't understand that command.";
    let actionTaken = false;

    // Check navigation commands
    for (const [phrase, path] of Object.entries(commands.navigation)) {
      if (command.includes(phrase)) {
        window.location.href = path;
        responseText = `Navigating to ${phrase}`;
        actionTaken = true;
        break;
      }
    }

    // Check action commands
    if (!actionTaken) {
      for (const [phrase, action] of Object.entries(commands.actions)) {
        if (command.includes(phrase)) {
          if (typeof action === 'function') {
            action();
          }
          responseText = `Executing: ${phrase}`;
          actionTaken = true;
          break;
        }
      }
    }

    // Check query commands
    if (!actionTaken) {
      for (const [phrase, response] of Object.entries(commands.queries)) {
        if (command.includes(phrase)) {
          responseText = response;
          actionTaken = true;
          break;
        }
      }
    }

    // Add response to history
    setResponses(prev => [...prev, responseText].slice(-3)); // Keep last 3 responses

    // Speak the response
    if (synthRef.current) {
      const utterance = new SpeechSynthesisUtterance(responseText);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      synthRef.current.speak(utterance);
    }

    // Call external command handler
    if (onCommand) {
      onCommand(command);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setTranscript("");
      recognitionRef.current.start();
    }
  };

  const toggleVisibility = () => {
    setIsVisible(!isVisible);
    if (isListening && !isVisible) {
      recognitionRef.current?.stop();
    }
  };

  if (!isSupported) {
    return null; // Don't render if not supported
  }

  return (
    <>
      {/* Floating Action Button */}
      <motion.div
        className={cn("hidden lg:block fixed bottom-6 right-6 z-50", className)}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 2, type: "spring", stiffness: 300 }}
      >
        <Button
          size="lg"
          onClick={toggleVisibility}
          className={cn(
            "h-14 w-14 rounded-full shadow-2xl transition-all duration-300",
            isListening 
              ? "bg-red-500 hover:bg-red-600 animate-pulse" 
              : "bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600",
            ""
          )}
        >
          {isListening ? (
            <MicOff className="h-6 w-6 text-white" />
          ) : (
            <Mic className="h-6 w-6 text-white" />
          )}
        </Button>
      </motion.div>

      {/* Voice Assistant Panel */}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="fixed bottom-24 right-6 z-40 w-80"
          >
            <Card className="border-2 border-primary/20 bg-card/95 backdrop-blur-xl shadow-2xl">
              <CardContent className="p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-3 h-3 rounded-full",
                      isListening ? "bg-red-500 animate-pulse" : "bg-green-500"
                    )} />
                    <span className="font-semibold">Legal Assistant</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={toggleVisibility}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Volume Visualizer */}
                {isListening && (
                  <div className="mb-4 flex items-center gap-1 justify-center">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <motion.div
                        key={i}
                        className="w-1 bg-blue-500 rounded-full"
                        animate={{
                          height: [4, Math.random() * 20 + 4, 4],
                        }}
                        transition={{
                          duration: 0.5,
                          repeat: Infinity,
                          delay: i * 0.1,
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Current Transcript */}
                {transcript && (
                  <div className="mb-4 p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground mb-1">You said:</p>
                    <p className="text-sm font-medium">"{transcript}"</p>
                  </div>
                )}

                {/* Recent Responses */}
                {responses.length > 0 && (
                  <div className="mb-4 space-y-2">
                    <p className="text-sm text-muted-foreground">Recent responses:</p>
                    {responses.map((response, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="p-2 bg-primary/10 rounded text-xs"
                      >
                        {response}
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Controls */}
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={toggleListening}
                    className={cn(
                      "flex-1",
                      isListening 
                        ? "bg-red-500 hover:bg-red-600" 
                        : "bg-primary hover:bg-primary/90"
                    )}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="h-4 w-4 mr-2" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4 mr-2" />
                        Listen
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setResponses([])}
                  >
                    Clear
                  </Button>
                </div>

                {/* Quick Commands */}
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-2">Try saying:</p>
                  <div className="space-y-1">
                    <p className="text-xs">"Go to dashboard"</p>
                    <p className="text-xs">"Show my revenue"</p>
                    <p className="text-xs">"Create new matter"</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// Speech recognition types are declared globally in src/vite-env.d.ts.

export default VoiceAssistant;