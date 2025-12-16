import { useRef, useEffect } from "react";
import type { ChatMessage as ChatMessageType, ProcessStage } from "@shared/schema";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { TypingIndicator } from "./TypingIndicator";
import { QuickReplyButtons } from "./QuickReplyButtons";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ChatInterfaceProps {
  messages: ChatMessageType[];
  stages: ProcessStage[];
  isTyping: boolean;
  currentAgent?: string;
  onSendMessage: (message: string) => void;
  disabled?: boolean;
  className?: string;
}

const agentLabels: Record<string, string> = {
  orchestrator: "AI Assistant",
  sales: "Sales Agent",
  verification: "Verification Agent",
  underwriting: "Underwriting Agent",
  sanction: "Sanction Agent",
};

export function ChatInterface({
  messages,
  isTyping,
  currentAgent,
  onSendMessage,
  disabled = false,
  className,
}: ChatInterfaceProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessage = messages[messages.length - 1];
  const quickReplies = lastMessage?.quickReplies;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleQuickReply = (option: string) => {
    onSendMessage(option);
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <ScrollArea className="flex-1 px-4" ref={scrollRef}>
        <div className="py-4 space-y-4">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isTyping && (
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-accent text-accent-foreground shrink-0">
                <span className="text-xs font-medium">AI</span>
              </div>
              <TypingIndicator
                agentName={currentAgent ? agentLabels[currentAgent] : undefined}
              />
            </div>
          )}
        </div>
      </ScrollArea>
      <div className="border-t border-border bg-background/80 backdrop-blur-sm p-4 space-y-3">
        {quickReplies && quickReplies.length > 0 && !isTyping && (
          <QuickReplyButtons
            options={quickReplies}
            onSelect={handleQuickReply}
            disabled={disabled || isTyping}
          />
        )}
        <ChatInput
          onSend={onSendMessage}
          disabled={disabled || isTyping}
          placeholder="Type your message..."
        />
      </div>
    </div>
  );
}
