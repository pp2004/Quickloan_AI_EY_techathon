import { cn } from "@/lib/utils";

interface TypingIndicatorProps {
  agentName?: string;
  className?: string;
}

export function TypingIndicator({ agentName, className }: TypingIndicatorProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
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
      {agentName && (
        <span className="text-xs text-muted-foreground">{agentName} is typing...</span>
      )}
    </div>
  );
}
