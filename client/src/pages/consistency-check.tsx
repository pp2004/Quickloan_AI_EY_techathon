import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useApplicationStore } from "@/lib/store";
import {
  AlertTriangle,
  Check,
  X,
  Info,
  MapPin,
  Building2,
  RefreshCcw,
  AlertCircle,
} from "lucide-react";

export default function ConsistencyCheck() {
  const { address, bank, validations, setValidations } = useApplicationStore();

  const checks = [];
  const issues: string[] = [];

  if (address.state && bank.state) {
    const statesMatch = address.state.toLowerCase() === bank.state.toLowerCase();
    checks.push({
      label: "State Match",
      passed: statesMatch,
      description: statesMatch
        ? `Both address and bank are in ${address.state}`
        : `Address is in ${address.state} but bank is in ${bank.state}`,
    });
    if (!statesMatch) {
      issues.push(`State mismatch: Address (${address.state}) vs Bank (${bank.state})`);
    }
  }

  if (address.city && bank.city) {
    const citiesMatch = address.city.toLowerCase() === bank.city.toLowerCase();
    checks.push({
      label: "City Match",
      passed: citiesMatch,
      description: citiesMatch
        ? `Both address and bank are in ${address.city}`
        : `Address is in ${address.city} but bank is in ${bank.city}`,
    });
    if (!citiesMatch) {
      issues.push(`City mismatch: Address (${address.city}) vs Bank (${bank.city})`);
    }
  }

  if (validations.pinValidated) {
    checks.push({
      label: "PIN Code Validated",
      passed: true,
      description: `PIN code ${address.pin} has been verified`,
    });
  }

  if (validations.ifscValidated) {
    checks.push({
      label: "IFSC Validated",
      passed: true,
      description: `IFSC code ${bank.ifsc} has been verified`,
    });
  }

  const hasData = Object.keys(address).length > 0 || Object.keys(bank).length > 0;
  const allPassed = checks.length > 0 && checks.every((c) => c.passed);

  const handleSaveFlags = () => {
    setValidations({
      geoMismatchFlags: issues,
      lastCheckedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10 text-primary">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            Consistency Checker
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-4 h-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs max-w-xs">
                  Validates that your PIN code location matches your bank branch location.
                  Mismatches may indicate errors or potential fraud, and are flagged for review.
                </p>
              </TooltipContent>
            </Tooltip>
          </h1>
          <p className="text-sm text-muted-foreground">
            Validate PIN vs IFSC location consistency
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 flex-1">
        <div className="flex flex-col gap-4 lg:w-96">
          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Address Data
            </h3>
            {Object.keys(address).length > 0 ? (
              <div className="space-y-2 text-sm">
                {address.pin && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">PIN Code</span>
                    <span className="font-medium font-mono">{address.pin}</span>
                  </div>
                )}
                {address.postOffice && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Post Office</span>
                    <span className="font-medium">{address.postOffice}</span>
                  </div>
                )}
                {address.district && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">District</span>
                    <span className="font-medium">{address.district}</span>
                  </div>
                )}
                {address.state && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">State</span>
                    <span className="font-medium">{address.state}</span>
                  </div>
                )}
                {address.city && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">City</span>
                    <span className="font-medium">{address.city}</span>
                  </div>
                )}
                {validations.pinValidated && (
                  <Badge variant="default" className="bg-chart-2 gap-1 mt-2">
                    <Check className="w-3 h-3" />
                    Verified
                  </Badge>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No address data. Use PIN Code Lookup to add address information.
              </p>
            )}
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-primary" />
              Bank Data
            </h3>
            {Object.keys(bank).length > 0 ? (
              <div className="space-y-2 text-sm">
                {bank.ifsc && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">IFSC</span>
                    <span className="font-medium font-mono">{bank.ifsc}</span>
                  </div>
                )}
                {bank.bankName && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Bank</span>
                    <span className="font-medium">{bank.bankName}</span>
                  </div>
                )}
                {bank.branch && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Branch</span>
                    <span className="font-medium">{bank.branch}</span>
                  </div>
                )}
                {bank.city && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">City</span>
                    <span className="font-medium">{bank.city}</span>
                  </div>
                )}
                {bank.state && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">State</span>
                    <span className="font-medium">{bank.state}</span>
                  </div>
                )}
                {validations.ifscValidated && (
                  <Badge variant="default" className="bg-chart-2 gap-1 mt-2">
                    <Check className="w-3 h-3" />
                    Verified
                  </Badge>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No bank data. Use IFSC Lookup to add bank information.
              </p>
            )}
          </Card>
        </div>

        <Card className="flex-1 p-4">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="font-semibold">Consistency Results</h2>
            {hasData && checks.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="gap-2"
                onClick={handleSaveFlags}
                data-testid="button-save-flags"
              >
                <RefreshCcw className="w-4 h-4" />
                Save Flags
              </Button>
            )}
          </div>

          {!hasData ? (
            <div className="text-center py-12 text-muted-foreground">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No data to validate</p>
              <p className="text-sm">Use the IFSC and PIN Code lookup tools first</p>
            </div>
          ) : checks.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Not enough data to compare</p>
              <p className="text-sm">Add both address and bank data to run checks</p>
            </div>
          ) : (
            <div className="space-y-4">
              {allPassed && (
                <div className="p-4 rounded-md bg-chart-2/10 border border-chart-2/30">
                  <div className="flex items-center gap-2 text-chart-2">
                    <Check className="w-5 h-5" />
                    <span className="font-medium">All checks passed</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Your address and bank location data are consistent.
                  </p>
                </div>
              )}

              {!allPassed && issues.length > 0 && (
                <div className="p-4 rounded-md bg-destructive/10 border border-destructive/30">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="font-medium">Issues detected</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Please review the mismatches below and confirm which is correct.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                {checks.map((check, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-md border ${
                      check.passed ? "border-chart-2/30 bg-chart-2/5" : "border-destructive/30 bg-destructive/5"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {check.passed ? (
                        <Check className="w-4 h-4 text-chart-2" />
                      ) : (
                        <X className="w-4 h-4 text-destructive" />
                      )}
                      <span className="font-medium">{check.label}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 ml-6">
                      {check.description}
                    </p>
                  </div>
                ))}
              </div>

              {validations.lastCheckedAt && (
                <p className="text-xs text-muted-foreground">
                  Last checked: {new Date(validations.lastCheckedAt).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
