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

function renderMarkdown(text: string): JSX.Element[] {
  const lines = text.split('\n');
  const elements: JSX.Element[] = [];
  let unorderedListItems: string[] = [];
  let orderedListItems: string[] = [];

  const processInlineMarkdown = (line: string): JSX.Element => {
    const parts: (string | JSX.Element)[] = [];
    let remaining = line;
    let keyIndex = 0;

    while (remaining.length > 0) {
      const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
      if (boldMatch && boldMatch.index !== undefined) {
        if (boldMatch.index > 0) {
          parts.push(remaining.substring(0, boldMatch.index));
        }
        parts.push(<strong key={keyIndex++}>{boldMatch[1]}</strong>);
        remaining = remaining.substring(boldMatch.index + boldMatch[0].length);
      } else {
        parts.push(remaining);
        break;
      }
    }

    return <>{parts}</>;
  };

  const flushUnorderedList = () => {
    if (unorderedListItems.length > 0) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="list-disc pl-5 space-y-1 my-2">
          {unorderedListItems.map((item, i) => (
            <li key={i}>{processInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      unorderedListItems = [];
    }
  };

  const flushOrderedList = () => {
    if (orderedListItems.length > 0) {
      elements.push(
        <ol key={`ol-${elements.length}`} className="list-decimal pl-5 space-y-1 my-2">
          {orderedListItems.map((item, i) => (
            <li key={i}>{processInlineMarkdown(item)}</li>
          ))}
        </ol>
      );
      orderedListItems = [];
    }
  };

  const flushLists = () => {
    flushUnorderedList();
    flushOrderedList();
  };

  lines.forEach((line, i) => {
    const trimmedLine = line.trim();
    
    if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
      flushOrderedList();
      unorderedListItems.push(trimmedLine.substring(2));
    } else if (trimmedLine.match(/^\d+\.\s/)) {
      flushUnorderedList();
      orderedListItems.push(trimmedLine.replace(/^\d+\.\s/, ''));
    } else {
      flushLists();
      if (trimmedLine === '') {
        elements.push(<br key={`br-${i}`} />);
      } else {
        elements.push(
          <span key={`line-${i}`} className="block">
            {processInlineMarkdown(trimmedLine)}
          </span>
        );
      }
    }
  });

  flushLists();
  return elements;
}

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
          <div className="text-sm" data-testid={`message-content-${message.id}`}>
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              renderMarkdown(message.content)
            )}
          </div>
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
