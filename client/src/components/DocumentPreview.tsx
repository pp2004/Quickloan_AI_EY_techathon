import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileText, Download, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

interface DocumentPreviewProps {
  url: string;
  type: "pdf" | "image";
  title?: string;
  className?: string;
}

export function DocumentPreview({ url, type, title, className }: DocumentPreviewProps) {
  const handleDownload = () => {
    window.open(url, "_blank");
  };

  return (
    <Card className={cn("p-3 max-w-xs", className)}>
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
          <FileText className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" data-testid="document-title">
            {title || (type === "pdf" ? "Sanction Letter.pdf" : "Document")}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {type === "pdf" ? "PDF Document" : "Image"}
          </p>
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownload}
          className="flex-1 gap-1"
          data-testid="button-download-document"
        >
          <Download className="w-3 h-3" />
          Download
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDownload}
          data-testid="button-view-document"
        >
          <ExternalLink className="w-3 h-3" />
        </Button>
      </div>
    </Card>
  );
}
