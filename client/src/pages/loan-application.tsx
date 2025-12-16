import { useState, useCallback, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import type { ChatMessage, ProcessStage, LoanApplication, ChatResponse } from "@shared/schema";
import { ChatInterface } from "@/components/ChatInterface";
import { ProcessStepper } from "@/components/ProcessStepper";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LiveTrace } from "@/components/LiveTrace";
import { OTPVerificationDialog } from "@/components/OTPVerificationDialog";
import { TokenMeter } from "@/components/TokenMeter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useApplicationStore } from "@/lib/store";
import { Wallet, Shield, Clock, ArrowRight, BarChart3 } from "lucide-react";

const initialStages: ProcessStage[] = [
  { id: "sales", name: "Requirements", description: "Collecting loan details", status: "pending", agent: "sales" },
  { id: "verification", name: "KYC Verification", description: "Verifying identity", status: "pending", agent: "verification" },
  { id: "underwriting", name: "Credit Check", description: "Evaluating eligibility", status: "pending", agent: "underwriting" },
  { id: "sanction", name: "Loan Offer", description: "Generating approval", status: "pending", agent: "sanction" },
  { id: "suggestion", name: "Recommendations", description: "Bank & scheme suggestions", status: "pending", agent: "suggestion" },
];

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: "Hello! Welcome to QuickLoan AI. I'm here to help you get a personal loan approved in minutes, not days.\n\nI'll guide you through the entire process:\n\n1. First, let's understand your loan requirements\n2. Then, we'll verify your identity (KYC)\n3. Next, we'll check your credit eligibility\n4. Finally, you'll receive your loan offer!\n\nLet's get started! What is the loan amount you're looking for?",
  agent: "sales",
  timestamp: Date.now(),
  quickReplies: ["Rs. 1,00,000", "Rs. 2,50,000", "Rs. 5,00,000", "Rs. 10,00,000"],
};

export default function LoanApplication() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [stages, setStages] = useState<ProcessStage[]>(initialStages);
  const [applicationId, setApplicationId] = useState<string | undefined>();
  const [currentAgent, setCurrentAgent] = useState<string>("sales");
  const [application, setApplication] = useState<LoanApplication | undefined>();
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [otpRequest, setOtpRequest] = useState<{ type: 'email' | 'phone'; value: string } | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  
  const { syncFromApplication, setStages: setStoreStages, setCurrentAgent: setStoreAgent, setApplication: setStoreApplication } = useApplicationStore();

  useEffect(() => {
    if (application) {
      syncFromApplication(application);
      setStoreApplication(application);
    }
  }, [application, syncFromApplication, setStoreApplication]);

  useEffect(() => {
    setStoreStages(stages);
    setStoreAgent(currentAgent);
  }, [stages, currentAgent, setStoreStages, setStoreAgent]);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/chat", {
        message,
        applicationId,
      });
      return await response.json() as ChatResponse;
    },
    onSuccess: (data) => {
      setMessages((prev) => [...prev, data.message]);
      setStages(data.stages);
      setCurrentAgent(data.currentAgent);
      if (data.application) {
        setApplication(data.application);
        setApplicationId(data.application.id);
      }
      if (data.requiresOtp) {
        setOtpRequest(data.requiresOtp);
        setPendingMessage(null);
        setOtpDialogOpen(true);
      }
    },
    onError: (error) => {
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content: "I apologize, but I encountered an issue. Please try again or contact support if the problem persists.",
        agent: "orchestrator",
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    },
  });

  const handleOtpVerified = useCallback(() => {
    setOtpDialogOpen(false);
    setOtpRequest(null);
    const successMessage: ChatMessage = {
      id: `otp-verified-${Date.now()}`,
      role: "assistant",
      content: "Your verification was successful. Let's continue with your application.",
      agent: currentAgent,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, successMessage]);
  }, [currentAgent]);

  const handleSendMessage = useCallback(
    (content: string) => {
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage]);
      chatMutation.mutate(content);
    },
    [chatMutation]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <AnimatedBackground />
      
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">QuickLoan AI</h1>
              <p className="text-xs text-muted-foreground">Instant Personal Loans</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard">
              <Button variant="outline" size="sm" className="gap-2" data-testid="button-dashboard">
                <BarChart3 className="w-4 h-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Button>
            </Link>
            {application?.status === "approved" && (
              <Badge variant="default" className="bg-chart-2 text-white">
                Approved
              </Badge>
            )}
            {application?.status === "rejected" && (
              <Badge variant="destructive">Rejected</Badge>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col max-w-7xl mx-auto w-full">
        <div className="px-4 py-4 border-b border-border bg-card/50">
          <ProcessStepper stages={stages} />
        </div>

        <div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 min-h-0">
          <Card className="flex-1 flex flex-col min-h-[500px] lg:min-h-0 overflow-hidden">
            <ChatInterface
              messages={messages}
              stages={stages}
              isTyping={chatMutation.isPending}
              currentAgent={currentAgent}
              onSendMessage={handleSendMessage}
              disabled={chatMutation.isPending}
              className="flex-1"
            />
          </Card>

          <aside className="hidden lg:flex flex-col gap-4 w-80">
            <div className="h-64">
              <LiveTrace applicationId={applicationId || null} />
            </div>

            <Card className="p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-chart-2" />
                Why QuickLoan AI?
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

            {application && (
              <Card className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  Application Status
                </h3>
                <div className="space-y-2 text-sm">
                  {application.fullName && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Name</span>
                      <span className="font-medium">{application.fullName}</span>
                    </div>
                  )}
                  {application.requestedAmount && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Requested</span>
                      <span className="font-medium">
                        Rs. {application.requestedAmount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {application.approvedAmount && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Approved</span>
                      <span className="font-medium text-chart-2">
                        Rs. {application.approvedAmount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {application.interestRate && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Interest Rate</span>
                      <span className="font-medium">{application.interestRate}% p.a.</span>
                    </div>
                  )}
                  {application.emi && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Monthly EMI</span>
                      <span className="font-medium">
                        Rs. {application.emi.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {application.creditScore && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Credit Score</span>
                      <span className={`font-medium ${application.creditScore >= 700 ? "text-chart-2" : application.creditScore >= 600 ? "text-chart-4" : "text-destructive"}`}>
                        {application.creditScore}
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            )}

            <TokenMeter stages={stages.map(s => s.id)} currentStage={currentAgent} />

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
      </main>

      <footer className="border-t border-border bg-card/50 py-4">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-muted-foreground">
          <p>QuickLoan AI - Powered by Multi-Agent AI Technology</p>
          <p className="mt-1">Demo application for educational purposes only</p>
        </div>
      </footer>

      {otpRequest && applicationId && (
        <OTPVerificationDialog
          open={otpDialogOpen}
          onClose={() => setOtpDialogOpen(false)}
          onVerified={handleOtpVerified}
          type={otpRequest.type}
          value={otpRequest.value}
          applicationId={applicationId}
        />
      )}
    </div>
  );
}
