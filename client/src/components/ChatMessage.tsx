import type { ChatMessage as ChatMessageType } from "@shared/schema";
import { cn } from "@/lib/utils";
import { DocumentPreview } from "./DocumentPreview";
import { Bot, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  message: ChatMessageType;
  className?: string;
}

const agentLabels: Record<string, string> = {
  orchestrator: "AI Assistant",
  sales: "Sales Agent",
  verification: "Verification Agent",
  underwriting: "Underwriting Agent",
  sanction: "Sanction Agent",
};

export function ChatMessage({ message, className }: ChatMessageProps) {
  const isUser = message.role === "user";
  const agentLabel = message.agent ? agentLabels[message.agent] || message.agent : "AI Assistant";

  return (
    <div
      className={cn(
        "flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300",
        isUser ? "flex-row-reverse" : "flex-row",
        className
      )}
      data-testid={`message-${message.id}`}
    >
      <div
        className={cn(
          "flex items-center justify-center w-8 h-8 rounded-full shrink-0",
          isUser ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"
        )}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>
      <div className={cn("flex flex-col gap-1 max-w-[80%]", isUser && "items-end")}>
        {!isUser && message.agent && (
          <Badge variant="secondary" className="text-xs w-fit">
            {agentLabel}
          </Badge>
        )}
        <div
          className={cn(
            "rounded-lg px-4 py-2.5",
            isUser
              ? "bg-primary text-primary-foreground rounded-br-sm"
              : "bg-card border border-card-border rounded-bl-sm"
          )}
        >
          <p className="text-sm whitespace-pre-wrap" data-testid={`message-content-${message.id}`}>
            {message.content}
          </p>
        </div>
        {message.documentUrl && message.documentType && (
          <DocumentPreview
            url={message.documentUrl}
            type={message.documentType}
            className="mt-2"
          />
        )}
        <span className="text-xs text-muted-foreground mt-1">
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      </div>
    </div>
  );
}
