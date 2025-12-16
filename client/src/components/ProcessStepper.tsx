import type { ProcessStage } from "@shared/schema";
import { Check, Loader2, Circle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProcessStepperProps {
  stages: ProcessStage[];
  className?: string;
}

export function ProcessStepper({ stages, className }: ProcessStepperProps) {
  return (
    <div className={cn("w-full", className)}>
      <div className="hidden md:flex items-center justify-between gap-2">
        {stages.map((stage, index) => (
          <div key={stage.id} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-2 flex-1">
              <div
                className={cn(
                  "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300",
                  stage.status === "completed" && "bg-chart-2 border-chart-2 text-white",
                  stage.status === "active" && "bg-primary border-primary text-primary-foreground animate-pulse",
                  stage.status === "pending" && "bg-muted border-muted-foreground/30 text-muted-foreground",
                  stage.status === "error" && "bg-destructive border-destructive text-destructive-foreground"
                )}
                data-testid={`stage-icon-${stage.id}`}
              >
                {stage.status === "completed" && <Check className="w-5 h-5" />}
                {stage.status === "active" && <Loader2 className="w-5 h-5 animate-spin" />}
                {stage.status === "pending" && <Circle className="w-4 h-4" />}
                {stage.status === "error" && <AlertCircle className="w-5 h-5" />}
              </div>
              <div className="text-center">
                <p
                  className={cn(
                    "text-xs font-medium transition-colors",
                    stage.status === "completed" && "text-chart-2",
                    stage.status === "active" && "text-primary",
                    stage.status === "pending" && "text-muted-foreground",
                    stage.status === "error" && "text-destructive"
                  )}
                  data-testid={`stage-name-${stage.id}`}
                >
                  {stage.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 max-w-[100px] truncate">
                  {stage.description}
                </p>
              </div>
            </div>
            {index < stages.length - 1 && (
              <div
                className={cn(
                  "h-0.5 flex-1 mx-2 transition-colors duration-300",
                  stages[index + 1].status !== "pending" ? "bg-chart-2" : "bg-muted"
                )}
              />
            )}
          </div>
        ))}
      </div>

      <div className="md:hidden flex flex-col gap-3">
        {stages.map((stage, index) => (
          <div key={stage.id} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-300",
                  stage.status === "completed" && "bg-chart-2 border-chart-2 text-white",
                  stage.status === "active" && "bg-primary border-primary text-primary-foreground animate-pulse",
                  stage.status === "pending" && "bg-muted border-muted-foreground/30 text-muted-foreground",
                  stage.status === "error" && "bg-destructive border-destructive text-destructive-foreground"
                )}
              >
                {stage.status === "completed" && <Check className="w-4 h-4" />}
                {stage.status === "active" && <Loader2 className="w-4 h-4 animate-spin" />}
                {stage.status === "pending" && <Circle className="w-3 h-3" />}
                {stage.status === "error" && <AlertCircle className="w-4 h-4" />}
              </div>
              {index < stages.length - 1 && (
                <div
                  className={cn(
                    "w-0.5 h-8 mt-1 transition-colors duration-300",
                    stages[index + 1].status !== "pending" ? "bg-chart-2" : "bg-muted"
                  )}
                />
              )}
            </div>
            <div className="flex-1 pt-1">
              <p
                className={cn(
                  "text-sm font-medium transition-colors",
                  stage.status === "completed" && "text-chart-2",
                  stage.status === "active" && "text-primary",
                  stage.status === "pending" && "text-muted-foreground",
                  stage.status === "error" && "text-destructive"
                )}
              >
                {stage.name}
              </p>
              <p className="text-xs text-muted-foreground">{stage.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
