import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApplicationStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { GlobalPostalResponse } from "@shared/schema";
import {
  Globe,
  Search,
  Check,
  X,
  Info,
  Loader2,
  Link as LinkIcon,
  Clock,
  MapPin,
} from "lucide-react";

const countries = [
  { code: "us", name: "United States" },
  { code: "gb", name: "United Kingdom" },
  { code: "de", name: "Germany" },
  { code: "fr", name: "France" },
  { code: "ca", name: "Canada" },
  { code: "au", name: "Australia" },
  { code: "in", name: "India" },
  { code: "sg", name: "Singapore" },
  { code: "ae", name: "UAE" },
];

export default function GlobalPostal() {
  const [country, setCountry] = useState("us");
  const [postalCode, setPostalCode] = useState("");
  const [result, setResult] = useState<GlobalPostalResponse | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  
  const { attachToContext, addApiCall } = useApplicationStore();
  const { toast } = useToast();

  const lookupMutation = useMutation({
    mutationFn: async ({ country, code }: { country: string; code: string }) => {
      const start = Date.now();
      const response = await apiRequest("GET", `/api/global/postal/${country}/${code}`);
      const data = await response.json() as GlobalPostalResponse;
      const elapsed = Date.now() - start;
      setLatency(elapsed);
      addApiCall({
        endpoint: `/api/global/postal/${country}/${code}`,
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
          title: "Invalid Postal Code",
          description: "The postal code you entered is not valid.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Lookup Failed",
        description: "Unable to verify postal code. Please try again.",
        variant: "destructive",
      });
      addApiCall({
        endpoint: `/api/global/postal/${country}/${postalCode}`,
        latency: 0,
        status: "error",
        errorReason: String(error),
      });
    },
  });

  const handleLookup = () => {
    if (postalCode.trim()) {
      lookupMutation.mutate({ country, code: postalCode });
    }
  };

  const handleAttach = (placeIndex: number) => {
    if (result && result.valid && result.places[placeIndex]) {
      const place = result.places[placeIndex];
      attachToContext("global-postal", {
        country: result.country.toUpperCase(),
        postalCode: result.postalCode,
        city: place.name,
        state: place.state,
      });
      toast({
        title: "Attached to Context",
        description: "Location details have been added to your application context.",
      });
    }
  };

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
          <Globe className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            Global Postal Lookup
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-4 h-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs max-w-xs">
                  International postal code lookup using the Zippopotam API (zippopotam.us).
                  Useful for NRI or non-India applicants to verify their address.
                </p>
              </TooltipContent>
            </Tooltip>
          </h1>
          <p className="text-sm text-muted-foreground">
            International postal code verification for NRI applicants
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 flex-1">
        <Card className="p-4 lg:w-96">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="country" className="flex items-center gap-2">
                Country
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Select the country for postal code lookup</p>
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger data-testid="select-country">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="postal" className="flex items-center gap-2">
                Postal Code
              </Label>
              <Input
                id="postal"
                placeholder="e.g., 10001"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="font-mono"
                data-testid="input-postal-code"
              />
            </div>

            <Button
              onClick={handleLookup}
              disabled={!postalCode.trim() || lookupMutation.isPending}
              className="w-full gap-2"
              data-testid="button-lookup-postal"
            >
              {lookupMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Lookup Postal Code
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
                {result.valid && (
                  <Badge variant="secondary">
                    {result.places.length} places
                  </Badge>
                )}
              </div>
            </div>

            {result.valid && (
              <div className="space-y-3">
                {result.places.map((place, index) => (
                  <div
                    key={index}
                    className="p-3 rounded-md border border-border"
                    data-testid={`place-${index}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{place.name}</p>
                          {place.state && (
                            <p className="text-sm text-muted-foreground">
                              {place.state} {place.stateCode ? `(${place.stateCode})` : ""}
                            </p>
                          )}
                          {place.latitude && place.longitude && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Lat: {place.latitude}, Long: {place.longitude}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        onClick={() => handleAttach(index)}
                      >
                        <LinkIcon className="w-3 h-3" />
                        Attach
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!result.valid && (
              <div className="text-center py-8 text-muted-foreground">
                <X className="w-12 h-12 mx-auto mb-4 text-destructive opacity-50" />
                <p>The postal code could not be found</p>
                <p className="text-sm">Please check and try again</p>
              </div>
            )}
          </Card>
        )}

        {!result && (
          <Card className="flex-1 p-4 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Globe className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select a country and enter a postal code</p>
              <p className="text-sm">Results will appear here</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
