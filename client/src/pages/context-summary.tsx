import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApplicationStore } from "@/lib/store";
import {
  FileText,
  Info,
  User,
  MapPin,
  Building2,
  Shield,
  MessageSquare,
  Clock,
  Download,
  Copy,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ContextSummary() {
  const { applicant, address, bank, validations, chat, auditTrail, exportContext } = useApplicationStore();
  const { toast } = useToast();

  const contextPreview = {
    applicant: Object.keys(applicant).length > 0 ? applicant : null,
    address: Object.keys(address).length > 0 ? address : null,
    bank: Object.keys(bank).length > 0 ? bank : null,
    validations: Object.keys(validations).length > 0 ? validations : null,
    session: {
      id: chat.sessionId,
      messageCount: chat.messages.length,
      currentAgent: chat.currentAgent,
    },
    auditEventCount: auditTrail.length,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(exportContext());
    toast({
      title: "Copied",
      description: "Context JSON copied to clipboard",
    });
  };

  const handleDownload = () => {
    const context = exportContext();
    const blob = new Blob([context], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `loan-context-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sections = [
    {
      title: "Applicant Info",
      icon: User,
      data: applicant,
      color: "text-chart-1",
    },
    {
      title: "Address",
      icon: MapPin,
      data: address,
      color: "text-chart-2",
    },
    {
      title: "Bank Details",
      icon: Building2,
      data: bank,
      color: "text-chart-3",
    },
    {
      title: "Validations",
      icon: Shield,
      data: validations,
      color: "text-chart-4",
    },
  ];

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2">
              Context Summary
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-4 h-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    Shows a summary of all data the AI assistant knows about your application.
                    This context is used to personalize responses and avoid asking redundant questions.
                  </p>
                </TooltipContent>
              </Tooltip>
            </h1>
            <p className="text-sm text-muted-foreground">
              View what information the AI knows about your application
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleCopy}
            data-testid="button-copy-context"
          >
            <Copy className="w-4 h-4" />
            Copy JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleDownload}
            data-testid="button-download-context"
          >
            <Download className="w-4 h-4" />
            Download
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">
        <div className="flex-1 grid gap-4 sm:grid-cols-2 lg:grid-cols-2 auto-rows-min">
          {sections.map((section) => (
            <Card key={section.title} className="p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <section.icon className={`w-4 h-4 ${section.color}`} />
                {section.title}
              </h3>
              {Object.keys(section.data).length > 0 ? (
                <div className="space-y-2 text-sm">
                  {Object.entries(section.data).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-2">
                      <span className="text-muted-foreground capitalize">
                        {key.replace(/([A-Z])/g, " $1").trim()}
                      </span>
                      <span className="font-medium truncate max-w-[150px]">
                        {typeof value === "boolean" ? (value ? "Yes" : "No") : String(value || "-")}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No data collected</p>
              )}
            </Card>
          ))}

          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-chart-5" />
              Chat Session
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Session ID</span>
                <span className="font-medium font-mono text-xs truncate max-w-[120px]">
                  {chat.sessionId.split("-").pop()}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Messages</span>
                <span className="font-medium">{chat.messages.length}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Current Agent</span>
                <Badge variant="secondary" className="text-xs capitalize">
                  {chat.currentAgent}
                </Badge>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Application ID</span>
                <span className="font-medium font-mono text-xs truncate max-w-[120px]">
                  {chat.applicationId?.split("-").pop() || "-"}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Audit Trail
            </h3>
            {auditTrail.length > 0 ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Total Events</span>
                  <span className="font-medium">{auditTrail.length}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                  Recent events:
                </div>
                <div className="space-y-1">
                  {auditTrail.slice(-3).map((event) => (
                    <div key={event.id} className="text-xs p-2 bg-muted/50 rounded">
                      <span className="font-medium">{event.type}</span>
                      <span className="text-muted-foreground ml-2">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No events recorded</p>
            )}
          </Card>
        </div>

        <Card className="lg:w-96 p-4 flex flex-col">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            LLM Context Preview
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-3 h-3 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">
                  This is a redacted preview of the context sent to the AI.
                  Sensitive PII is not included in logs.
                </p>
              </TooltipContent>
            </Tooltip>
          </h3>
          <ScrollArea className="flex-1 rounded border border-border bg-muted/30">
            <pre className="p-3 text-xs font-mono whitespace-pre-wrap">
              {JSON.stringify(contextPreview, null, 2)}
            </pre>
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}
