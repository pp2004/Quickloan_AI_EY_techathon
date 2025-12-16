import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useApplicationStore } from "@/lib/store";
import { History, Trash2, MessageSquare, User, Bot, Info, AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const agentLabels: Record<string, string> = {
  sales: "Sales Agent",
  verification: "Verification Agent",
  underwriting: "Underwriting Agent",
  sanction: "Sanction Agent",
  orchestrator: "AI Assistant",
};

export default function ChatHistory() {
  const { chat, clearMessages } = useApplicationStore();
  const messages = chat.messages;

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2">
              Chat History
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    Your conversation history is stored locally in your browser using Zustand with localStorage persistence.
                    This allows your chat to persist even when navigating between pages or refreshing.
                  </p>
                </TooltipContent>
              </Tooltip>
            </h1>
            <p className="text-sm text-muted-foreground">
              View and manage your conversation with the loan assistant
            </p>
          </div>
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              size="sm"
              className="gap-2"
              disabled={messages.length <= 1}
              data-testid="button-clear-chat"
            >
              <Trash2 className="w-4 h-4" />
              Clear Chat
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-destructive" />
                Clear Chat History?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This will delete all your conversation history and reset your loan application.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={clearMessages}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Clear All
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Card className="flex-1 overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium">Session: {chat.sessionId}</span>
          </div>
          <Badge variant="secondary">
            {messages.length} messages
          </Badge>
        </div>

        <ScrollArea className="h-[calc(100%-60px)]">
          <div className="p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No messages yet</p>
                <p className="text-sm">Start a conversation in the Chat tab</p>
              </div>
            ) : (
              messages.map((message, index) => {
                const isUser = message.role === "user";
                const agentLabel = message.agent ? agentLabels[message.agent] || message.agent : "AI Assistant";

                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
                    data-testid={`history-message-${index}`}
                  >
                    <div
                      className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${
                        isUser ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"
                      }`}
                    >
                      {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>

                    <div className={`flex flex-col gap-1 max-w-[80%] ${isUser ? "items-end" : "items-start"}`}>
                      {!isUser && message.agent && (
                        <Badge variant="secondary" className="text-xs w-fit">
                          {agentLabel}
                        </Badge>
                      )}

                      <div
                        className={`rounded-lg px-4 py-2.5 ${
                          isUser
                            ? "bg-primary text-primary-foreground rounded-br-sm"
                            : "bg-card border border-card-border rounded-bl-sm"
                        }`}
                      >
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      </div>

                      <span className="text-xs text-muted-foreground">
                        {new Date(message.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}
