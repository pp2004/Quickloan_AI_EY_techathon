import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, CheckCircle, XCircle, Mail, Phone } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface OtpInputProps {
  type: "email" | "phone";
  value: string;
  applicationId: string;
  onVerified: () => void;
  onCancel: () => void;
}

export function OtpInput({ type, value, applicationId, onVerified, onCancel }: OtpInputProps) {
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "verifying" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const sendOtp = async () => {
    setStatus("sending");
    setErrorMessage("");
    try {
      await apiRequest("POST", "/api/otp/send", {
        type,
        value,
        applicationId,
      });
      setStatus("sent");
    } catch {
      setStatus("error");
      setErrorMessage("Failed to send OTP. Please try again.");
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) {
      setErrorMessage("Please enter a 6-digit OTP");
      return;
    }
    
    setStatus("verifying");
    setErrorMessage("");
    try {
      const response = await apiRequest("POST", "/api/otp/verify", {
        type,
        otp,
        applicationId,
      });
      const result = await response.json();
      
      if (result.verified) {
        setStatus("success");
        setTimeout(() => {
          onVerified();
        }, 1000);
      } else {
        setStatus("sent");
        setErrorMessage(result.error || "Invalid OTP. Please try again.");
      }
    } catch {
      setStatus("sent");
      setErrorMessage("Verification failed. Please try again.");
    }
  };

  const Icon = type === "email" ? Mail : Phone;
  const label = type === "email" ? "Email" : "Phone";

  return (
    <Card className="p-4 bg-accent/30 space-y-4">
      <div className="flex items-center gap-2">
        <Icon className="w-5 h-5 text-primary" />
        <span className="font-medium">Verify your {label}</span>
      </div>
      
      <p className="text-sm text-muted-foreground">
        {status === "idle" && `Click the button below to receive a verification code at ${value}`}
        {status === "sending" && `Sending verification code to ${value}...`}
        {status === "sent" && `Enter the 6-digit code sent to ${value}`}
        {status === "verifying" && "Verifying your code..."}
        {status === "success" && `${label} verified successfully!`}
      </p>

      {status === "idle" && (
        <Button onClick={sendOtp} className="w-full" data-testid="button-send-otp">
          Send OTP to my {label.toLowerCase()}
        </Button>
      )}

      {status === "sending" && (
        <Button disabled className="w-full">
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Sending...
        </Button>
      )}

      {(status === "sent" || status === "verifying") && (
        <div className="space-y-3">
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="Enter 6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            disabled={status === "verifying"}
            className="text-center text-lg tracking-widest"
            data-testid="input-otp"
          />
          <div className="flex gap-2">
            <Button
              onClick={verifyOtp}
              disabled={status === "verifying" || otp.length !== 6}
              className="flex-1"
              data-testid="button-verify-otp"
            >
              {status === "verifying" ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                "Verify"
              )}
            </Button>
            <Button variant="outline" onClick={sendOtp} disabled={status === "verifying"} data-testid="button-resend-otp">
              Resend
            </Button>
          </div>
        </div>
      )}

      {status === "success" && (
        <div className="flex items-center gap-2 text-chart-2">
          <CheckCircle className="w-5 h-5" />
          <span className="font-medium">Verified successfully!</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 text-destructive text-sm">
          <XCircle className="w-4 h-4" />
          <span>{errorMessage}</span>
        </div>
      )}

      {status !== "success" && (
        <Button variant="ghost" onClick={onCancel} className="w-full text-muted-foreground" data-testid="button-cancel-otp">
          Cancel
        </Button>
      )}
    </Card>
  );
}
