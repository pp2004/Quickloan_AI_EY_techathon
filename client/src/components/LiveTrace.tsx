import { useEffect, useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Activity, CheckCircle2, XCircle, Loader2, Zap } from "lucide-react";

interface ProcessingEvent {
  applicationId: string;
  eventType: string;
  agent?: string;
  stage?: string;
  status: "started" | "completed" | "error";
  message: string;
  timestamp: number;
  latencyMs?: number;
  details?: Record<string, unknown>;
}

interface LiveTraceProps {
  applicationId: string | null;
}

export function LiveTrace({ applicationId }: LiveTraceProps) {
  const [events, setEvents] = useState<ProcessingEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!applicationId) {
      setEvents([]);
      return;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const eventSource = new EventSource(`/api/events/${applicationId}`);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "connected") {
          return;
        }
        setEvents((prev) => [...prev.slice(-50), data]);
      } catch (e) {
        console.error("Error parsing SSE event:", e);
      }
    };

    eventSource.onerror = () => {
      setConnected(false);
    };

    return () => {
      eventSource.close();
      eventSourceRef.current = null;
    };
  }, [applicationId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "started":
        return <Loader2 className="h-3 w-3 animate-spin text-blue-500" />;
      case "completed":
        return <CheckCircle2 className="h-3 w-3 text-green-500" />;
      case "error":
        return <XCircle className="h-3 w-3 text-red-500" />;
      default:
        return <Activity className="h-3 w-3" />;
    }
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "started":
        return "secondary";
      case "completed":
        return "default";
      case "error":
        return "destructive";
      default:
        return "outline";
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  };

  const getEventLabel = (eventType: string) => {
    return eventType
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (!applicationId) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Activity className="h-4 w-4" />
            Live Trace
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground" data-testid="text-no-application">
            Start a conversation to see live processing events
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 flex-shrink-0">
        <CardTitle className="flex items-center justify-between gap-2 text-sm font-medium">
          <span className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Live Trace
          </span>
          <Badge 
            variant={connected ? "default" : "secondary"} 
            className="text-xs"
            data-testid="badge-connection-status"
          >
            {connected ? "Connected" : "Connecting..."}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0">
        <ScrollArea className="h-full px-4 pb-4" ref={scrollRef}>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground p-2" data-testid="text-waiting">
              Waiting for events...
            </p>
          ) : (
            <div className="space-y-2">
              {events.map((event, index) => (
                <div
                  key={`${event.timestamp}-${index}`}
                  className="flex items-start gap-2 p-2 rounded-md bg-muted/50"
                  data-testid={`event-${event.eventType}-${index}`}
                >
                  {getStatusIcon(event.status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge 
                        variant={getStatusVariant(event.status)} 
                        className="text-xs"
                      >
                        {getEventLabel(event.eventType)}
                      </Badge>
                      {event.latencyMs !== undefined && (
                        <span className="text-xs text-muted-foreground">
                          {event.latencyMs}ms
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {event.message}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {formatTime(event.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
