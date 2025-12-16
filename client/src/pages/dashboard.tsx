import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  Users, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  TrendingUp,
  IndianRupee,
  Activity,
  ArrowLeft
} from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface MetricsSummary {
  total: number;
  approved: number;
  rejected: number;
  inProgress: number;
  pending: number;
  approvalRate: number;
  totalApprovedAmount: number;
  avgCreditScore: number;
}

interface FunnelData {
  funnel: { stage: string; count: number; percentage: number }[];
  rejected: number;
}

interface TimeseriesData {
  timeseries: { date: string; applications: number; approved: number; rejected: number }[];
}

interface RejectionData {
  rejectionReasons: { reason: string; count: number }[];
  total: number;
}

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useQuery<MetricsSummary>({
    queryKey: ["/api/metrics/summary"],
  });

  const { data: funnel, isLoading: funnelLoading } = useQuery<FunnelData>({
    queryKey: ["/api/metrics/funnel"],
  });

  const { data: timeseries, isLoading: timeseriesLoading } = useQuery<TimeseriesData>({
    queryKey: ["/api/metrics/timeseries"],
  });

  const { data: rejections, isLoading: rejectionsLoading } = useQuery<RejectionData>({
    queryKey: ["/api/metrics/rejection-reasons"],
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold" data-testid="text-dashboard-title">Analytics Dashboard</h1>
              <p className="text-sm text-muted-foreground">QuickLoan AI Performance Metrics</p>
            </div>
          </div>
          <Badge variant="outline" className="gap-1">
            <Activity className="h-3 w-3" />
            Live
          </Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="card-total-applications">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold">{summary?.total || 0}</div>
              )}
              <p className="text-xs text-muted-foreground">All time applications</p>
            </CardContent>
          </Card>

          <Card data-testid="card-approved">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold text-green-600">{summary?.approved || 0}</div>
              )}
              <p className="text-xs text-muted-foreground">
                {summary?.approvalRate || 0}% approval rate
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-rejected">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold text-red-600">{summary?.rejected || 0}</div>
              )}
              <p className="text-xs text-muted-foreground">Total rejections</p>
            </CardContent>
          </Card>

          <Card data-testid="card-in-progress">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold text-yellow-600">{summary?.inProgress || 0}</div>
              )}
              <p className="text-xs text-muted-foreground">Active applications</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card data-testid="card-total-disbursed">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Approved Amount</CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <div className="text-2xl font-bold">
                  Rs. {(summary?.totalApprovedAmount || 0).toLocaleString()}
                </div>
              )}
              <p className="text-xs text-muted-foreground">Total sanctioned amount</p>
            </CardContent>
          </Card>

          <Card data-testid="card-avg-credit">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Credit Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {summaryLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold">{summary?.avgCreditScore || 0}</div>
              )}
              <p className="text-xs text-muted-foreground">Average applicant score</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card data-testid="card-funnel-chart">
            <CardHeader>
              <CardTitle>Conversion Funnel</CardTitle>
              <CardDescription>Application progression through stages</CardDescription>
            </CardHeader>
            <CardContent>
              {funnelLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={funnel?.funnel || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="stage" type="category" width={100} />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        `${value} (${funnel?.funnel?.find(f => f.count === value)?.percentage || 0}%)`,
                        "Applications"
                      ]}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-timeseries-chart">
            <CardHeader>
              <CardTitle>Application Trends</CardTitle>
              <CardDescription>Last 7 days activity</CardDescription>
            </CardHeader>
            <CardContent>
              {timeseriesLoading ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={timeseries?.timeseries || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(date) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="applications" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      name="Applications"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="approved" 
                      stroke="hsl(142.1 76.2% 36.3%)" 
                      strokeWidth={2}
                      name="Approved"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="rejected" 
                      stroke="hsl(0 84.2% 60.2%)" 
                      strokeWidth={2}
                      name="Rejected"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <Card data-testid="card-rejection-reasons">
          <CardHeader>
            <CardTitle>Top Rejection Reasons</CardTitle>
            <CardDescription>Analysis of declined applications</CardDescription>
          </CardHeader>
          <CardContent>
            {rejectionsLoading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : rejections?.rejectionReasons && rejections.rejectionReasons.length > 0 ? (
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="w-full md:w-1/2">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={rejections.rejectionReasons}
                        dataKey="count"
                        nameKey="reason"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ reason, count }) => `${count}`}
                      >
                        {rejections.rejectionReasons.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full md:w-1/2 space-y-2">
                  {rejections.rejectionReasons.map((reason, index) => (
                    <div key={reason.reason} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-sm" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="text-sm">{reason.reason}</span>
                      </div>
                      <Badge variant="secondary">{reason.count}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No rejection data available yet
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
