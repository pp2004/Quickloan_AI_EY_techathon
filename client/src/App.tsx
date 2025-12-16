import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AnimatedBackground } from "@/components/AnimatedBackground";

import Chat from "@/pages/chat";
import ChatHistory from "@/pages/chat-history";
import IFSCLookup from "@/pages/ifsc-lookup";
import PincodeLookup from "@/pages/pincode-lookup";
import GlobalPostal from "@/pages/global-postal";
import ConsistencyCheck from "@/pages/consistency-check";
import ContextSummary from "@/pages/context-summary";
import ApiTelemetry from "@/pages/api-telemetry";
import Dashboard from "@/pages/dashboard";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Chat} />
      <Route path="/chat-history" component={ChatHistory} />
      <Route path="/ifsc-lookup" component={IFSCLookup} />
      <Route path="/pincode-lookup" component={PincodeLookup} />
      <Route path="/global-postal" component={GlobalPostal} />
      <Route path="/consistency-check" component={ConsistencyCheck} />
      <Route path="/context-summary" component={ContextSummary} />
      <Route path="/api-telemetry" component={ApiTelemetry} />
      <Route path="/dashboard" component={Dashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const sidebarStyle = {
    "--sidebar-width": "18rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <SidebarProvider style={sidebarStyle as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AnimatedBackground />
              <AppSidebar />
              <SidebarInset className="flex flex-col flex-1">
                <header className="sticky top-0 z-50 flex items-center justify-between gap-4 border-b border-border bg-background/80 backdrop-blur-md px-4 py-2">
                  <div className="flex items-center gap-2">
                    <SidebarTrigger data-testid="button-sidebar-toggle" />
                  </div>
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-hidden">
                  <Router />
                </main>
              </SidebarInset>
            </div>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
