import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useApplicationStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { IFSCResponse } from "@shared/schema";
import {
  Building2,
  Search,
  Check,
  X,
  Info,
  Loader2,
  Link as LinkIcon,
  Clock,
} from "lucide-react";

export default function IFSCLookup() {
  const [ifsc, setIfsc] = useState("");
  const [result, setResult] = useState<IFSCResponse | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  
  const { attachToContext, addApiCall } = useApplicationStore();
  const { toast } = useToast();

  const lookupMutation = useMutation({
    mutationFn: async (code: string) => {
      const start = Date.now();
      const response = await apiRequest("GET", `/api/india/ifsc/${code}`);
      const data = await response.json() as IFSCResponse;
      const elapsed = Date.now() - start;
      setLatency(elapsed);
      addApiCall({
        endpoint: `/api/india/ifsc/${code}`,
        latency: elapsed,
        status: data.valid ? "success" : "error",
        cached: false,
      });
      return data;
    },
    onSuccess: (data) => {
      setResult(data);
      if (!data.valid) {
        toast({
          title: "Invalid IFSC",
          description: "The IFSC code you entered is not valid.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Lookup Failed",
        description: "Unable to verify IFSC code. Please try again.",
        variant: "destructive",
      });
      addApiCall({
        endpoint: `/api/india/ifsc/${ifsc}`,
        latency: 0,
        status: "error",
        errorReason: String(error),
      });
    },
  });

  const handleLookup = () => {
    if (ifsc.length === 11) {
      lookupMutation.mutate(ifsc.toUpperCase());
    }
  };

  const handleAttach = () => {
    if (result && result.valid) {
      attachToContext("ifsc", {
        ifsc: result.ifsc,
        bankName: result.bankName,
        branch: result.branch,
        city: result.city,
        state: result.state,
        micr: result.micr,
      });
      toast({
        title: "Attached to Context",
        description: "Bank details have been added to your application context.",
      });
    }
  };

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
          <Building2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            IFSC Lookup
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-4 h-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs max-w-xs">
                  Verifies Indian bank IFSC codes using the Razorpay IFSC API (ifsc.razorpay.com).
                  This is used for disbursal setup to ensure your bank details are correct.
                </p>
              </TooltipContent>
            </Tooltip>
          </h1>
          <p className="text-sm text-muted-foreground">
            Verify bank IFSC codes for disbursal setup
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 flex-1">
        <Card className="p-4 lg:w-96">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ifsc" className="flex items-center gap-2">
                IFSC Code
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">11-character Indian Financial System Code</p>
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="ifsc"
                placeholder="e.g., SBIN0001234"
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                maxLength={11}
                className="font-mono"
                data-testid="input-ifsc"
              />
              <p className="text-xs text-muted-foreground">
                Enter an 11-character IFSC code
              </p>
            </div>

            <Button
              onClick={handleLookup}
              disabled={ifsc.length !== 11 || lookupMutation.isPending}
              className="w-full gap-2"
              data-testid="button-lookup-ifsc"
            >
              {lookupMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Lookup IFSC
            </Button>

            {latency !== null && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>API Latency: {latency}ms</span>
              </div>
            )}
          </div>
        </Card>

        {result && (
          <Card className="flex-1 p-4">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">Lookup Result</h2>
                {result.valid ? (
                  <Badge variant="default" className="bg-chart-2 gap-1">
                    <Check className="w-3 h-3" />
                    Valid
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="gap-1">
                    <X className="w-3 h-3" />
                    Invalid
                  </Badge>
                )}
              </div>
              {result.valid && (
                <Button
                  size="sm"
                  className="gap-2"
                  onClick={handleAttach}
                  data-testid="button-attach-ifsc"
                >
                  <LinkIcon className="w-4 h-4" />
                  Attach to Chat
                </Button>
              )}
            </div>

            {result.valid && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Bank Name</Label>
                  <p className="font-medium" data-testid="text-bank-name">{result.bankName}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-muted-foreground">Branch</Label>
                  <p className="font-medium" data-testid="text-branch">{result.branch}</p>
                </div>
                {result.address && (
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-muted-foreground">Address</Label>
                    <p className="font-medium">{result.address}</p>
                  </div>
                )}
                {result.city && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">City</Label>
                    <p className="font-medium">{result.city}</p>
                  </div>
                )}
                {result.state && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">State</Label>
                    <p className="font-medium">{result.state}</p>
                  </div>
                )}
                {result.micr && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">MICR Code</Label>
                    <p className="font-medium font-mono">{result.micr}</p>
                  </div>
                )}
                {result.contact && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground">Contact</Label>
                    <p className="font-medium">{result.contact}</p>
                  </div>
                )}
              </div>
            )}

            {!result.valid && (
              <div className="text-center py-8 text-muted-foreground">
                <X className="w-12 h-12 mx-auto mb-4 text-destructive opacity-50" />
                <p>The IFSC code could not be found</p>
                <p className="text-sm">Please check and try again</p>
              </div>
            )}
          </Card>
        )}

        {!result && (
          <Card className="flex-1 p-4 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Enter an IFSC code to lookup bank details</p>
              <p className="text-sm">Results will appear here</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
