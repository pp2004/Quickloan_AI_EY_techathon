import { useState, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Mail, Phone, ShieldAlert } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface OTPVerificationDialogProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
  type: 'email' | 'phone';
  value: string;
  applicationId: string;
}

export function OTPVerificationDialog({
  open,
  onClose,
  onVerified,
  type,
  value,
  applicationId,
}: OTPVerificationDialogProps) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  const sendOTP = useCallback(async () => {
    setIsSending(true);
    setError("");
    try {
      const response = await apiRequest("POST", "/api/otp/send", {
        type,
        value,
        applicationId,
      });
      const data = await response.json();
      if (data.success) {
        setOtpSent(true);
      } else {
        setError(data.error || "Failed to send OTP");
      }
    } catch (err) {
      setError("Failed to send OTP. Please try again.");
    } finally {
      setIsSending(false);
    }
  }, [type, value, applicationId]);

  const verifyOTP = useCallback(async () => {
    if (otp.length !== 6) {
      setError("Please enter a 6-digit OTP");
      return;
    }

    setIsVerifying(true);
    setError("");
    try {
      const response = await apiRequest("POST", "/api/otp/verify", {
        type,
        otp,
        applicationId,
      });
      const data = await response.json();
      if (data.verified) {
        onVerified();
        onClose();
      } else {
        setError(data.error || "Invalid OTP");
      }
    } catch (err) {
      setError("Verification failed. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  }, [otp, type, applicationId, onVerified, onClose]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setOtp("");
      setError("");
      setOtpSent(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {type === 'email' ? <Mail className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
            Verify {type === 'email' ? 'Email' : 'Phone Number'}
          </DialogTitle>
          <DialogDescription>
            {otpSent 
              ? `Enter the 6-digit OTP sent to ${value}`
              : `We'll send a verification code to ${value}`
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20">
            <ShieldAlert className="h-4 w-4" />
            <AlertDescription>
              Never share your OTP with anyone, including bank representatives. QuickLoan AI will never ask for your OTP via call or message.
            </AlertDescription>
          </Alert>

          {!otpSent ? (
            <div className="flex flex-col items-center gap-4">
              <p className="text-sm text-muted-foreground text-center">
                Click below to receive your one-time password
              </p>
              <Button 
                onClick={sendOTP} 
                disabled={isSending}
                className="w-full"
                data-testid="button-send-otp"
              >
                {isSending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Send OTP
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <InputOTP
                maxLength={6}
                value={otp}
                onChange={setOtp}
                data-testid="input-otp"
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>

              {error && (
                <p className="text-sm text-destructive" data-testid="text-otp-error">{error}</p>
              )}

              <div className="flex gap-2 w-full">
                <Button 
                  variant="outline" 
                  onClick={sendOTP}
                  disabled={isSending}
                  className="flex-1"
                  data-testid="button-resend-otp"
                >
                  {isSending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Resend
                </Button>
                <Button 
                  onClick={verifyOTP}
                  disabled={isVerifying || otp.length !== 6}
                  className="flex-1"
                  data-testid="button-verify-otp"
                >
                  {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Verify
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
