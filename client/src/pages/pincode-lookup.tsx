import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApplicationStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PincodeResponse } from "@shared/schema";
import {
  MapPin,
  Search,
  Check,
  X,
  Info,
  Loader2,
  Link as LinkIcon,
  Clock,
  Building,
} from "lucide-react";

export default function PincodeLookup() {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<PincodeResponse | null>(null);
  const [selectedPO, setSelectedPO] = useState<number | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  
  const { attachToContext, addApiCall } = useApplicationStore();
  const { toast } = useToast();

  const lookupMutation = useMutation({
    mutationFn: async (code: string) => {
      const start = Date.now();
      const response = await apiRequest("GET", `/api/india/pincode/${code}`);
      const data = await response.json() as PincodeResponse;
      const elapsed = Date.now() - start;
      setLatency(elapsed);
      addApiCall({
        endpoint: `/api/india/pincode/${code}`,
        latency: elapsed,
        status: data.valid ? "success" : "error",
        cached: false,
      });
      return data;
    },
    onSuccess: (data) => {
      setResult(data);
      setSelectedPO(null);
      if (!data.valid) {
        toast({
          title: "Invalid PIN Code",
          description: "The PIN code you entered is not valid.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Lookup Failed",
        description: "Unable to verify PIN code. Please try again.",
        variant: "destructive",
      });
      addApiCall({
        endpoint: `/api/india/pincode/${pin}`,
        latency: 0,
        status: "error",
        errorReason: String(error),
      });
    },
  });

  const handleLookup = () => {
    if (pin.length === 6) {
      lookupMutation.mutate(pin);
    }
  };

  const handleAttach = () => {
    if (result && result.valid && selectedPO !== null) {
      const po = result.postOffices[selectedPO];
      attachToContext("pincode", {
        pin: result.pin,
        postOffice: po.name,
        district: po.district,
        state: po.state,
      });
      toast({
        title: "Attached to Context",
        description: "Address details have been added to your application context.",
      });
    }
  };

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
          <MapPin className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            PIN Code Lookup
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-4 h-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs max-w-xs">
                  Looks up Indian postal addresses using the PostalPincode API (postalpincode.in).
                  Select a post office to auto-fill address fields in your application.
                </p>
              </TooltipContent>
            </Tooltip>
          </h1>
          <p className="text-sm text-muted-foreground">
            Lookup Indian postal addresses by PIN code
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 flex-1">
        <Card className="p-4 lg:w-96">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pincode" className="flex items-center gap-2">
                PIN Code
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">6-digit Indian Postal Index Number</p>
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="pincode"
                placeholder="e.g., 110001"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                className="font-mono"
                data-testid="input-pincode"
              />
              <p className="text-xs text-muted-foreground">
                Enter a 6-digit PIN code
              </p>
            </div>

            <Button
              onClick={handleLookup}
              disabled={pin.length !== 6 || lookupMutation.isPending}
              className="w-full gap-2"
              data-testid="button-lookup-pincode"
            >
              {lookupMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Lookup PIN Code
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
          <Card className="flex-1 p-4 flex flex-col">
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
                {result.valid && (
                  <Badge variant="secondary">
                    {result.postOffices.length} post offices
                  </Badge>
                )}
              </div>
              {result.valid && selectedPO !== null && (
                <Button
                  size="sm"
                  className="gap-2"
                  onClick={handleAttach}
                  data-testid="button-attach-pincode"
                >
                  <LinkIcon className="w-4 h-4" />
                  Attach to Chat
                </Button>
              )}
            </div>

            {result.valid && (
              <ScrollArea className="flex-1">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground mb-3">
                    Select a post office to attach to your application:
                  </p>
                  {result.postOffices.map((po, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-md border cursor-pointer transition-colors ${
                        selectedPO === index
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => setSelectedPO(index)}
                      data-testid={`postoffice-${index}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 ${selectedPO === index ? "text-primary" : "text-muted-foreground"}`}>
                          <Building className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{po.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {po.district}, {po.state}
                          </p>
                          {po.branchType && (
                            <Badge variant="secondary" className="mt-1 text-xs">
                              {po.branchType}
                            </Badge>
                          )}
                        </div>
                        {selectedPO === index && (
                          <Check className="w-4 h-4 text-primary" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}

            {!result.valid && (
              <div className="flex-1 flex items-center justify-center text-center text-muted-foreground">
                <div>
                  <X className="w-12 h-12 mx-auto mb-4 text-destructive opacity-50" />
                  <p>The PIN code could not be found</p>
                  <p className="text-sm">Please check and try again</p>
                </div>
              </div>
            )}
          </Card>
        )}

        {!result && (
          <Card className="flex-1 p-4 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <MapPin className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Enter a PIN code to lookup postal addresses</p>
              <p className="text-sm">Results will appear here</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
