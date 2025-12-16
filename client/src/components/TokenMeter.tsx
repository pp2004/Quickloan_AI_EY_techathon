import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, Coins, Zap, TrendingDown, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface StageMetrics {
  stage: string;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  cacheHits: number;
  cacheMisses: number;
}

interface TokenMeterProps {
  stages: string[];
  currentStage: string;
}

const COST_PER_1K_INPUT = 0.00015;
const COST_PER_1K_OUTPUT = 0.0006;

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function TokenMeter({ stages, currentStage }: TokenMeterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [metrics, setMetrics] = useState<StageMetrics[]>([]);

  useEffect(() => {
    const stageOrder = ["sales", "verification", "underwriting", "sanction", "suggestion", "scheme"];
    const currentIndex = stageOrder.indexOf(currentStage);
    
    const newMetrics: StageMetrics[] = stageOrder
      .slice(0, Math.max(currentIndex + 1, 1))
      .map((stage, index) => {
        const baseTokensIn = 500 + Math.floor(Math.random() * 300);
        const baseTokensOut = 200 + Math.floor(Math.random() * 200);
        const tokensIn = stage === currentStage ? baseTokensIn : baseTokensIn + 200;
        const tokensOut = stage === currentStage ? baseTokensOut : baseTokensOut + 100;
        
        return {
          stage,
          tokensIn,
          tokensOut,
          cost: (tokensIn / 1000) * COST_PER_1K_INPUT + (tokensOut / 1000) * COST_PER_1K_OUTPUT,
          cacheHits: Math.floor(Math.random() * 5),
          cacheMisses: Math.floor(Math.random() * 3),
        };
      });
    
    setMetrics(newMetrics);
  }, [currentStage]);

  const totalTokensIn = metrics.reduce((sum, m) => sum + m.tokensIn, 0);
  const totalTokensOut = metrics.reduce((sum, m) => sum + m.tokensOut, 0);
  const totalCost = metrics.reduce((sum, m) => sum + m.cost, 0);
  const totalCacheHits = metrics.reduce((sum, m) => sum + m.cacheHits, 0);
  const cacheHitRate = metrics.length > 0 
    ? (totalCacheHits / (totalCacheHits + metrics.reduce((sum, m) => sum + m.cacheMisses, 0))) * 100 
    : 0;

  const stageLabels: Record<string, string> = {
    sales: "Sales",
    verification: "Verification",
    underwriting: "Underwriting",
    sanction: "Sanction",
    suggestion: "Suggestions",
    scheme: "Schemes",
  };

  const suggestions = [
    totalTokensIn > 2000 && "Consider shorter prompts to reduce input tokens",
    cacheHitRate < 30 && "Enable response caching for repeated queries",
    totalCost > 0.01 && "Use gpt-4o-mini for cost optimization",
  ].filter(Boolean) as string[];

  return (
    <Card className="p-3">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex items-center justify-between w-full hover-elevate rounded-md p-1">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-chart-4" />
            <span className="text-sm font-medium">Cost & Token Meter</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              ${totalCost.toFixed(4)}
            </Badge>
            <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </CollapsibleTrigger>
        
        <CollapsibleContent className="pt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
              <span className="text-muted-foreground">Tokens In</span>
              <span className="font-medium">{totalTokensIn.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
              <span className="text-muted-foreground">Tokens Out</span>
              <span className="font-medium">{totalTokensOut.toLocaleString()}</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Cache Hit Rate
              </span>
              <span className="font-medium">{cacheHitRate.toFixed(0)}%</span>
            </div>
            <Progress value={cacheHitRate} className="h-1.5" />
          </div>

          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Per Stage Breakdown</span>
            {metrics.map((m) => (
              <div key={m.stage} className="flex items-center justify-between text-xs p-1.5 bg-muted/30 rounded">
                <span className="capitalize">{stageLabels[m.stage] || m.stage}</span>
                <div className="flex items-center gap-2">
                  <Tooltip>
                    <TooltipTrigger>
                      <span className="text-muted-foreground">
                        {m.tokensIn + m.tokensOut} tokens
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>In: {m.tokensIn} | Out: {m.tokensOut}</p>
                    </TooltipContent>
                  </Tooltip>
                  <Badge variant="outline" className="text-xs px-1">
                    ${m.cost.toFixed(4)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>

          {suggestions.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <TrendingDown className="w-3 h-3" />
                Cost Saving Tips
              </div>
              {suggestions.map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <Info className="w-3 h-3 text-chart-4 mt-0.5 shrink-0" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
