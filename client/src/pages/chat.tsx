import { useCallback, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ChatMessage, ChatResponse } from "@shared/schema";
import { ChatInterface } from "@/components/ChatInterface";
import { ProcessStepper } from "@/components/ProcessStepper";
import { LiveTrace } from "@/components/LiveTrace";
import { OtpInput } from "@/components/OtpInput";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { apiRequest } from "@/lib/queryClient";
import { useApplicationStore } from "@/lib/store";
import { Shield, Clock, ArrowRight, Info } from "lucide-react";

export default function Chat() {
  const {
    chat,
    addMessage,
    setThinking,
    setApplicationId,
    setApplication,
    setStages,
    setCurrentAgent,
    validations,
    bank,
    address,
  } = useApplicationStore();

  const [otpRequest, setOtpRequest] = useState<{ type: "email" | "phone"; value: string } | null>(null);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/chat", {
        message,
        applicationId: chat.applicationId,
      });
      return await response.json() as ChatResponse;
    },
    onMutate: () => {
      setThinking(true);
    },
    onSuccess: (data) => {
      addMessage(data.message);
      setStages(data.stages);
      setCurrentAgent(data.currentAgent);
      if (data.application) {
        setApplication(data.application);
        setApplicationId(data.application.id);
      }
      if (data.requiresOtp) {
        setOtpRequest(data.requiresOtp);
      }
      setThinking(false);
    },
    onError: () => {
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: "I apologize, but I encountered an issue. Please try again or contact support if the problem persists.",
        agent: "orchestrator",
        timestamp: Date.now(),
      };
      addMessage(errorMessage);
      setThinking(false);
    },
  });

  const handleOtpVerified = useCallback(() => {
    setOtpRequest(null);
    const successMessage: ChatMessage = {
      id: `otp-verified-${Date.now()}`,
      role: "assistant",
      content: `Your ${otpRequest?.type === "email" ? "email" : "phone number"} has been verified successfully! Let me continue with your verification.`,
      agent: "verification",
      timestamp: Date.now(),
    };
    addMessage(successMessage);
    chatMutation.mutate("I have verified my " + (otpRequest?.type || "email"));
  }, [otpRequest, addMessage, chatMutation]);

  const handleOtpCancel = useCallback(() => {
    setOtpRequest(null);
  }, []);

  const handleSendMessage = useCallback(
    (content: string) => {
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content,
        timestamp: Date.now(),
      };
      addMessage(userMessage);
      chatMutation.mutate(content);
    },
    [chatMutation, addMessage]
  );

  const contextChips = [];
  if (validations.pinValidated) {
    contextChips.push({ label: "PIN Verified", color: "bg-chart-2" });
  }
  if (validations.ifscValidated) {
    contextChips.push({ label: "IFSC Verified", color: "bg-chart-2" });
  }
  if (address.state) {
    contextChips.push({ label: `State: ${address.state}`, color: "bg-chart-1" });
  }
  if (bank.bankName) {
    contextChips.push({ label: bank.bankName, color: "bg-chart-1" });
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border bg-card/50">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <ProcessStepper stages={chat.stages} />
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1 text-muted-foreground cursor-help">
                <Info className="w-4 h-4" />
                <span className="text-xs">Stage tracker</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs max-w-xs">
                Shows your progress through the loan application process. Each stage is handled by a specialized AI agent.
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
        {contextChips.length > 0 && (
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="text-xs text-muted-foreground">Context:</span>
            {contextChips.map((chip, i) => (
              <Badge key={i} variant="secondary" className={`text-xs ${chip.color} text-white`}>
                {chip.label}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 min-h-0 overflow-hidden">
        <Card className="flex-1 flex flex-col min-h-[400px] lg:min-h-0 overflow-hidden">
          <ChatInterface
            messages={chat.messages}
            stages={chat.stages}
            isTyping={chat.isThinking}
            currentAgent={chat.currentAgent}
            onSendMessage={handleSendMessage}
            disabled={chat.isThinking || otpRequest !== null}
            className="flex-1"
          />
          {otpRequest && chat.applicationId && (
            <div className="p-4 border-t border-border">
              <OtpInput
                type={otpRequest.type}
                value={otpRequest.value}
                applicationId={chat.applicationId}
                onVerified={handleOtpVerified}
                onCancel={handleOtpCancel}
              />
            </div>
          )}
        </Card>

        <aside className="hidden lg:flex flex-col gap-4 w-80">
          <div className="h-64">
            <LiveTrace applicationId={chat.applicationId || null} />
          </div>

          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4 text-chart-2" />
              Why QuickLoan AI?
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="w-3 h-3 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    QuickLoan uses multi-agent AI to process loans faster with automated verification and underwriting.
                  </p>
                </TooltipContent>
              </Tooltip>
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>AI-powered instant decisions</span>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>No paperwork hassle</span>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Competitive interest rates</span>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <ArrowRight className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>Flexible repayment options</span>
              </li>
            </ul>
          </Card>

          {chat.application && (
            <Card className="p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                Application Status
              </h3>
              <div className="space-y-2 text-sm">
                {chat.application.fullName && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium truncate">{chat.application.fullName}</span>
                  </div>
                )}
                {chat.application.requestedAmount && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Requested</span>
                    <span className="font-medium">
                      Rs. {chat.application.requestedAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                {chat.application.approvedAmount && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Approved</span>
                    <span className="font-medium text-chart-2">
                      Rs. {chat.application.approvedAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                {chat.application.interestRate && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Interest Rate</span>
                    <span className="font-medium">{chat.application.interestRate}% p.a.</span>
                  </div>
                )}
                {chat.application.emi && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Monthly EMI</span>
                    <span className="font-medium">
                      Rs. {chat.application.emi.toLocaleString()}
                    </span>
                  </div>
                )}
                {chat.application.creditScore && (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Credit Score</span>
                    <span className={`font-medium ${chat.application.creditScore >= 700 ? "text-chart-2" : chat.application.creditScore >= 600 ? "text-chart-4" : "text-destructive"}`}>
                      {chat.application.creditScore}
                    </span>
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card className="p-4 bg-accent/30">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-chart-2" />
              <span className="text-sm font-medium">100% Secure</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Your data is encrypted with bank-grade security. We never share your information.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
