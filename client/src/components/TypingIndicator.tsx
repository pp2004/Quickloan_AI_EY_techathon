import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

interface TypingIndicatorProps {
  agentName?: string;
  className?: string;
}

const processingMessages = [
  "Processing your request...",
  "Analyzing your information...",
  "Working on your response...",
  "Almost there...",
];

export function TypingIndicator({ agentName, className }: TypingIndicatorProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (elapsedSeconds > 0 && elapsedSeconds % 5 === 0) {
      setMessageIndex((prev) => Math.min(prev + 1, processingMessages.length - 1));
    }
  }, [elapsedSeconds]);

  const showElapsed = elapsedSeconds >= 3;
  const currentMessage = processingMessages[messageIndex];

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 bg-muted rounded-full px-4 py-2">
          <div 
            className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
            style={{ animationDelay: "0ms" }}
          />
          <div 
            className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
            style={{ animationDelay: "150ms" }}
          />
          <div 
            className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
            style={{ animationDelay: "300ms" }}
          />
        </div>
        <span className="text-xs text-muted-foreground">
          {agentName ? `${agentName} is processing...` : "Processing..."}
        </span>
      </div>
      {showElapsed && (
        <div className="flex items-center gap-2 ml-1">
          <span className="text-xs text-muted-foreground/70">
            {currentMessage} ({elapsedSeconds}s)
          </span>
        </div>
      )}
    </div>
  );
}
