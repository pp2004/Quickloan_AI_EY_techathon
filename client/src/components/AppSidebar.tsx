import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useApplicationStore } from "@/lib/store";
import {
  MessageSquare,
  History,
  Building2,
  MapPin,
  Globe,
  AlertTriangle,
  FileText,
  Activity,
  BarChart3,
  Wallet,
  Trash2,
  Download,
  RefreshCcw,
  Info,
} from "lucide-react";

const mainMenuItems = [
  {
    title: "Chat",
    url: "/",
    icon: MessageSquare,
    description: "Main loan application chat interface powered by multi-agent AI",
  },
  {
    title: "Chat History",
    url: "/chat-history",
    icon: History,
    description: "View and manage your conversation history with the loan assistant",
  },
];

const toolsMenuItems = [
  {
    title: "IFSC Lookup",
    url: "/ifsc-lookup",
    icon: Building2,
    description: "Verify bank IFSC codes using Razorpay API for disbursal setup",
  },
  {
    title: "PIN Code Lookup",
    url: "/pincode-lookup",
    icon: MapPin,
    description: "Lookup Indian postal addresses using PostalPincode API",
  },
  {
    title: "Global Postal",
    url: "/global-postal",
    icon: Globe,
    description: "International postal lookup using Zippopotam API",
  },
  {
    title: "Consistency Check",
    url: "/consistency-check",
    icon: AlertTriangle,
    description: "Validate PIN vs IFSC location consistency to detect mismatches",
  },
];

const insightsMenuItems = [
  {
    title: "Context Summary",
    url: "/context-summary",
    icon: FileText,
    description: "View what information the AI knows about your application",
  },
  {
    title: "API Telemetry",
    url: "/api-telemetry",
    icon: Activity,
    description: "Live monitoring of all API calls and their performance",
  },
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: BarChart3,
    description: "Analytics dashboard showing application metrics and stats",
  },
];

function InfoIcon({ description }: { description: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 opacity-50 hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <Info className="h-3 w-3" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-xs">
        <p className="text-xs">{description}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function AppSidebar() {
  const [location] = useLocation();
  const { chat, resetApplication, exportContext } = useApplicationStore();

  const handleExport = () => {
    const context = exportContext();
    const blob = new Blob([context], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `loan-context-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Sidebar data-testid="sidebar-main">
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight">QuickLoan AI</h1>
            <p className="text-xs text-muted-foreground">Instant Personal Loans</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center gap-2">
            Application
            <Badge variant="secondary" className="text-xs">
              {chat.messages.length - 1} msgs
            </Badge>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span className="flex-1">{item.title}</span>
                      <InfoIcon description={item.description} />
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Verification Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {toolsMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span className="flex-1">{item.title}</span>
                      <InfoIcon description={item.description} />
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Insights</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {insightsMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span className="flex-1">{item.title}</span>
                      <InfoIcon description={item.description} />
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 gap-2"
                  onClick={handleExport}
                  data-testid="button-export-context"
                >
                  <Download className="w-3 h-3" />
                  Export
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Download application context as JSON</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 gap-2"
                  onClick={resetApplication}
                  data-testid="button-reset-application"
                >
                  <RefreshCcw className="w-3 h-3" />
                  Reset
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Clear all data and start fresh</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
