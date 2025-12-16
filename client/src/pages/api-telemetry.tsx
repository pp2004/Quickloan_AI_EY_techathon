import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApplicationStore } from "@/lib/store";
import {
  Activity,
  Info,
  Trash2,
  Clock,
  Check,
  X,
  Loader2,
  Zap,
  TrendingUp,
} from "lucide-react";

export default function ApiTelemetry() {
  const { apiCalls, clearApiCalls } = useApplicationStore();

  const successCount = apiCalls.filter((c) => c.status === "success").length;
  const errorCount = apiCalls.filter((c) => c.status === "error").length;
  const avgLatency = apiCalls.length > 0
    ? Math.round(apiCalls.reduce((sum, c) => sum + c.latency, 0) / apiCalls.length)
    : 0;

  const sortedCalls = [...apiCalls].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2">
              API Telemetry
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    Real-time monitoring of all API calls made during your session.
                    Shows endpoint, latency, status, and caching information.
                  </p>
                </TooltipContent>
              </Tooltip>
            </h1>
            <p className="text-sm text-muted-foreground">
              Live monitoring of API calls and performance
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={clearApiCalls}
          disabled={apiCalls.length === 0}
          data-testid="button-clear-telemetry"
        >
          <Trash2 className="w-4 h-4" />
          Clear
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Zap className="w-4 h-4" />
            <span className="text-sm">Total Calls</span>
          </div>
          <p className="text-2xl font-bold">{apiCalls.length}</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-chart-2 mb-1">
            <Check className="w-4 h-4" />
            <span className="text-sm">Success</span>
          </div>
          <p className="text-2xl font-bold">{successCount}</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-destructive mb-1">
            <X className="w-4 h-4" />
            <span className="text-sm">Errors</span>
          </div>
          <p className="text-2xl font-bold">{errorCount}</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <TrendingUp className="w-4 h-4" />
            <span className="text-sm">Avg Latency</span>
          </div>
          <p className="text-2xl font-bold">{avgLatency}ms</p>
        </Card>
      </div>

      <Card className="flex-1 overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex items-center justify-between gap-4">
          <h2 className="font-semibold">API Call Timeline</h2>
          <Badge variant="secondary">
            {apiCalls.length} calls
          </Badge>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4">
            {sortedCalls.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No API calls recorded</p>
                <p className="text-sm">Use the lookup tools to make API calls</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedCalls.map((call) => (
                  <div
                    key={call.id}
                    className="p-3 rounded-md border border-border"
                    data-testid={`api-call-${call.id}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {call.status === "success" && (
                            <Check className="w-4 h-4 text-chart-2" />
                          )}
                          {call.status === "error" && (
                            <X className="w-4 h-4 text-destructive" />
                          )}
                          {call.status === "pending" && (
                            <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
                          )}
                        </div>
                        <div>
                          <p className="font-mono text-sm break-all">{call.endpoint}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge
                              variant={call.status === "success" ? "default" : "destructive"}
                              className={call.status === "success" ? "bg-chart-2" : ""}
                            >
                              {call.status}
                            </Badge>
                            {call.cached && (
                              <Badge variant="secondary">cached</Badge>
                            )}
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {call.latency}ms
                            </span>
                          </div>
                          {call.errorReason && (
                            <p className="text-xs text-destructive mt-1">
                              {call.errorReason}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(call.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </Card>
    </div>
  );
}
