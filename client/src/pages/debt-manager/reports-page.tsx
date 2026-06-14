import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, BarChart3, Target, TrendingUp, Users } from "lucide-react";

import { DebtAppShell } from "./ui/debt-app-shell";
import { DebtPageHeader } from "./ui/debt-page-header";
import { StatCard } from "./ui/stat-card";

const agentPerformance = [
  { name: "Gareth", collected: 72000, target: 90000, tasks: 18, completion: 80 },
  { name: "J. Smith", collected: 54000, target: 80000, tasks: 15, completion: 68 },
  { name: "T. Ndlovu", collected: 89000, target: 95000, tasks: 21, completion: 94 },
  { name: "L. Maseko", collected: 41000, target: 70000, tasks: 13, completion: 59 },
];

const funnel = [
  { label: "Qualified debtors", value: 128, width: "100%" },
  { label: "Assigned", value: 93, width: "72%" },
  { label: "Contacted", value: 67, width: "52%" },
  { label: "Promise to pay", value: 31, width: "24%" },
  { label: "Recovered", value: 18, width: "14%" },
];

const currency = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

export default function ReportsPage() {
  return (
    <DebtAppShell>
      <DebtPageHeader
        badge="Reports"
        title="Debt collection analytics"
        description="This page gives the operational overview: recovery progress, agent activity, target tracking, and movement through the collection workflow."
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Collected this month"
          value="R256 000"
          helper="+12% vs previous month"
          icon={TrendingUp}
          tone="secondary"
        />
        <StatCard
          label="Open debtors"
          value="128"
          helper="Accounts in active debt workflow"
          icon={Users}
          tone="primary"
        />
        <StatCard
          label="Task completion"
          value="78%"
          helper="Across all active collectors"
          icon={Activity}
          tone="accent"
        />
        <StatCard
          label="Target attainment"
          value="85%"
          helper="Overall monthly recovery progress"
          icon={Target}
          tone="primary"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="rounded-[28px] border border-border/70 bg-card shadow-sm">
          <CardHeader className="p-6">
            <CardTitle className="text-2xl font-semibold tracking-tight">
              Agent performance
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pb-6">
            {agentPerformance.map((agent) => (
              <div
                key={agent.name}
                className="rounded-[22px] border border-border/80 bg-muted/25 p-4"
              >
                <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-foreground">{agent.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {agent.tasks} active tasks
                    </p>
                  </div>

                  <div className="text-sm text-muted-foreground">
                    {currency.format(agent.collected)} /{" "}
                    {currency.format(agent.target)}
                  </div>
                </div>

                <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Target progress</span>
                  <span>{agent.completion}%</span>
                </div>

                <div className="h-2.5 rounded-full bg-border/70">
                  <div
                    className="h-2.5 rounded-full bg-secondary"
                    style={{ width: `${agent.completion}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-[28px] border border-border/70 bg-card shadow-sm">
          <CardHeader className="p-6">
            <CardTitle className="text-2xl font-semibold tracking-tight">
              Workflow funnel
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 px-6 pb-6">
            {funnel.map((stage) => (
              <div key={stage.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">
                    {stage.label}
                  </span>
                  <span className="text-muted-foreground">{stage.value}</span>
                </div>

                <div className="h-3 rounded-full bg-muted">
                  <div
                    className="h-3 rounded-full bg-primary"
                    style={{ width: stage.width }}
                  />
                </div>
              </div>
            ))}

            <div className="rounded-[22px] border border-primary/10 bg-primary/[0.03] p-4">
              <div className="flex items-start gap-3">
                <BarChart3 className="mt-0.5 h-4 w-4 text-primary" />
                <p className="text-sm leading-6 text-muted-foreground">
                  Later this can be connected to live reporting with collection
                  trends, recovery rates, task aging, promise-to-pay conversion,
                  and agent productivity breakdowns.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </DebtAppShell>
  );
}