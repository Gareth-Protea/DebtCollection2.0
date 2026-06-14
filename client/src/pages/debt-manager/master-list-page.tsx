import { useMemo, useState } from "react";
import {
  Download,
  Filter,
  GitBranch,
  Landmark,
  Mail,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { DebtAppShell } from "./ui/debt-app-shell";
import { DebtPageHeader } from "./ui/debt-page-header";
import {
  MasterWorkflowBoard,
  type MasterDebtorRow,
  type WorkflowStatus,
} from "./ui/master-workflow-board";
import { StatCard } from "./ui/stat-card";

type StatusFilter = "ALL" | WorkflowStatus;

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface DebtCaseRow {
  DebtCaseID: number | string;
  AccountNo: string;
  ComplexID?: string | null;
  ComplexName?: string | null;
  DebtorName: string;
  ContactPhone?: string | null;
  ContactEmail?: string | null;
  ProteaAmount?: number | string | null;
  LandlordAmount?: number | string | null;
  TotalOutstanding?: number | string | null;
  TerminationDate?: string | null;
  DebtorQualifiedDate?: string | null;
  CurrentStatusID?: number | string | null;
  CurrentStatusName?: string | null;
  StatusStartedAt?: string | null;
  CurrentOwnerAgentID?: number | string | null;
  CurrentOwnerName?: string | null;
  Priority?: "Low" | "Medium" | "High" | "Critical" | string | null;
  RecommendedPath?: "ITC" | "LEGAL" | "ARRANGEMENT" | "PAID" | string | null;
  InvoiceSent?: boolean | number | string | null;
  InvoiceSentAt?: string | null;
  FinalDemandSent?: boolean | number | string | null;
  FinalDemandSentAt?: string | null;
  Reminder7DueAt?: string | null;
  Reminder14DueAt?: string | null;
  ResolutionType?: string | null;
  ArrangementActive?: boolean | number | string | null;
  PaymentReceived?: boolean | number | string | null;
  PaymentReceivedAt?: string | null;
  EscalatedToSuperior?: boolean | number | string | null;
  CreatedAt?: string | null;
  UpdatedAt?: string | null;
  DaysSinceTermination?: number | string | null;
  InternalNotes?: string | null;
}

interface StatusFilterCardProps {
  label: string;
  helper: string;
  count: number;
  isActive: boolean;
  accentClass: string;
  onClick: () => void;
}

function StatusFilterCard({
  label,
  helper,
  count,
  isActive,
  accentClass,
  onClick,
}: StatusFilterCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-[24px] border p-4 text-left transition-all duration-200 ${
        isActive
          ? "border-primary/20 bg-primary/[0.04] shadow-sm"
          : "border-border/70 bg-card hover:-translate-y-0.5 hover:border-primary/15 hover:shadow-sm"
      }`}
    >
      <div className={`absolute left-0 top-0 h-full w-1.5 ${accentClass}`} />

      <div className="space-y-2 pl-2">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="text-2xl font-semibold tracking-tight text-foreground">
          {count}
        </p>
        <p className="text-xs text-muted-foreground">{helper}</p>
      </div>
    </button>
  );
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asBool(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true";
  }
  return false;
}

function normalizeText(value?: string | null): string {
  return (value ?? "").trim().toLowerCase();
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatShortDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function mapPriority(priority?: string | null): "High" | "Medium" | "Low" {
  const normalized = normalizeText(priority);
  if (normalized === "critical" || normalized === "high") return "High";
  if (normalized === "low") return "Low";
  return "Medium";
}

function mapWorkflowStatus(row: DebtCaseRow): WorkflowStatus {
  const status = normalizeText(row.CurrentStatusName);
  const recommended = normalizeText(row.RecommendedPath);

  if (status === "unassigned") return "UNASSIGNED";
  if (status === "first_contact" || status === "invoice_due") return "FIRST_CONTACT";
  if (status === "reminder_7d") return "REMINDER_7D";
  if (status === "reminder_14d" || status === "final_demand") return "REMINDER_14D";
  if (status === "resolution" || status === "escalation_manager") return "RESOLUTION";
  if (status === "arrangement") return "ARRANGEMENT";
  if (status === "paid") return "PAID";
  if (status === "legal") return "LEGAL";

  if (status === "itc") return "ITC";
  if (status === "itc_legal") {
    return recommended === "legal" ? "LEGAL" : "ITC";
  }

  if (asBool(row.PaymentReceived)) return "PAID";
  return "UNASSIGNED";
}

function getNextActionDue(row: DebtCaseRow, workflowStatus: WorkflowStatus): string {
  switch (workflowStatus) {
    case "UNASSIGNED":
      return "Assign collector and start first contact";
    case "FIRST_CONTACT":
      return asBool(row.InvoiceSent)
        ? "Confirm receipt and monitor payment"
        : "Send invoice and make first contact";
    case "REMINDER_7D":
      return row.Reminder7DueAt
        ? `7-day follow-up due ${formatShortDate(row.Reminder7DueAt)}`
        : "7-day reminder cycle running";
    case "REMINDER_14D":
      return row.Reminder14DueAt
        ? `14-day decision due ${formatShortDate(row.Reminder14DueAt)}`
        : "Final demand cycle running";
    case "RESOLUTION":
      return "Choose ITC, legal, arrangement, or paid";
    case "ITC":
      return "Monitor ITC route progress";
    case "LEGAL":
      return "Monitor legal handover";
    case "ARRANGEMENT":
      return "Track arrangement compliance";
    case "PAID":
      return "Case recovered and ready to close";
    default:
      return "Review case";
  }
}

function getLastActionLabel(row: DebtCaseRow, workflowStatus: WorkflowStatus): string {
  if (asBool(row.PaymentReceived) && row.PaymentReceivedAt) {
    return `Payment received ${formatShortDate(row.PaymentReceivedAt)}`;
  }

  if (asBool(row.FinalDemandSent) && row.FinalDemandSentAt) {
    return `Final demand sent ${formatShortDate(row.FinalDemandSentAt)}`;
  }

  if (asBool(row.InvoiceSent) && row.InvoiceSentAt) {
    return `Invoice sent ${formatShortDate(row.InvoiceSentAt)}`;
  }

  switch (workflowStatus) {
    case "UNASSIGNED":
      return "Debtor qualified from arrears";
    case "FIRST_CONTACT":
      return "Ready for outreach";
    case "REMINDER_7D":
      return "Invoice and contact stage completed";
    case "REMINDER_14D":
      return "7-day cycle completed";
    case "RESOLUTION":
      return "Waiting periods completed";
    case "ITC":
      return "Escalated to ITC";
    case "LEGAL":
      return "Escalated to legal";
    case "ARRANGEMENT":
      return "Arrangement activated";
    case "PAID":
      return "Recovered";
    default:
      return "Updated";
  }
}

function exportDebtorsCsv(rows: MasterDebtorRow[]) {
  const headers = [
    "Debtor",
    "Account Number",
    "Contact Name",
    "Phone",
    "Email",
    "Area",
    "Days Since Termination",
    "Outstanding Balance",
    "Assigned To",
    "Priority",
    "Workflow Status",
    "Next Action",
    "Last Action",
    "Recommended Path",
  ];

  const csvRows = rows.map((row) => [
    row.name,
    row.accountNumber,
    row.contactName,
    row.phone,
    row.email,
    row.area,
    String(row.daysSinceTermination),
    String(row.outstandingBalance),
    row.assignedTo ?? "",
    row.priority,
    row.workflowStatus,
    row.nextActionDue,
    row.lastActionLabel,
    row.recommendedPath ?? "",
  ]);

  const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const csvContent = [headers, ...csvRows]
    .map((line) => line.map((cell) => escapeCell(cell)).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "debt-master-list.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function MasterListPage() {
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");

  const casesQuery = useQuery({
    queryKey: ["debt-manager", "cases"],
    queryFn: () =>
      apiRequest<ApiResponse<DebtCaseRow[]>>("/api/debt-manager/cases"),
  });

  const rawCases = casesQuery.data?.data ?? [];

  const masterDebtors = useMemo<MasterDebtorRow[]>(() => {
    return rawCases.map((row) => {
      const workflowStatus = mapWorkflowStatus(row);

      return {
        id: String(row.DebtCaseID),
        name: row.DebtorName,
        accountNumber: row.AccountNo,
        contactName: row.DebtorName,
        phone: row.ContactPhone ?? "No phone loaded",
        email: row.ContactEmail ?? "No email loaded",
        area: row.ComplexName ?? "Unknown area",
        daysSinceTermination: asNumber(row.DaysSinceTermination),
        outstandingBalance: asNumber(row.TotalOutstanding),
        assignedTo: row.CurrentOwnerName ?? null,
        priority: mapPriority(row.Priority),
        workflowStatus,
        nextActionDue: getNextActionDue(row, workflowStatus),
        lastActionLabel: getLastActionLabel(row, workflowStatus),
        recommendedPath:
          normalizeText(row.RecommendedPath) === "legal" ? "LEGAL" : "ITC",
      };
    });
  }, [rawCases]);

  const totalDebtOutstanding = useMemo(
    () =>
      masterDebtors.reduce((sum, debtor) => sum + debtor.outstandingBalance, 0),
    [masterDebtors],
  );

  const assignedCount = masterDebtors.filter((item) => item.assignedTo).length;

  const activeFlowCount = masterDebtors.filter(
    (item) =>
      item.workflowStatus !== "UNASSIGNED" &&
      item.workflowStatus !== "PAID" &&
      item.workflowStatus !== "ARRANGEMENT",
  ).length;

  const highValueCount = masterDebtors.filter(
    (item) => item.outstandingBalance >= 50000,
  ).length;

  const statusCounts: Record<WorkflowStatus, number> = {
    UNASSIGNED: masterDebtors.filter((item) => item.workflowStatus === "UNASSIGNED").length,
    FIRST_CONTACT: masterDebtors.filter((item) => item.workflowStatus === "FIRST_CONTACT").length,
    REMINDER_7D: masterDebtors.filter((item) => item.workflowStatus === "REMINDER_7D").length,
    REMINDER_14D: masterDebtors.filter((item) => item.workflowStatus === "REMINDER_14D").length,
    RESOLUTION: masterDebtors.filter((item) => item.workflowStatus === "RESOLUTION").length,
    ITC: masterDebtors.filter((item) => item.workflowStatus === "ITC").length,
    LEGAL: masterDebtors.filter((item) => item.workflowStatus === "LEGAL").length,
    ARRANGEMENT: masterDebtors.filter((item) => item.workflowStatus === "ARRANGEMENT").length,
    PAID: masterDebtors.filter((item) => item.workflowStatus === "PAID").length,
  };

  const filterCards = [
    {
      key: "ALL" as StatusFilter,
      label: "All",
      helper: "Show entire register",
      count: masterDebtors.length,
      accentClass: "bg-primary",
    },
    {
      key: "UNASSIGNED" as StatusFilter,
      label: "Unassigned",
      helper: "Ready for allocation",
      count: statusCounts.UNASSIGNED,
      accentClass: "bg-muted-foreground",
    },
    {
      key: "FIRST_CONTACT" as StatusFilter,
      label: "First Contact",
      helper: "Contact and invoice",
      count: statusCounts.FIRST_CONTACT,
      accentClass: "bg-primary",
    },
    {
      key: "REMINDER_7D" as StatusFilter,
      label: "Reminder 7D",
      helper: "Early reminder cycle",
      count: statusCounts.REMINDER_7D,
      accentClass: "bg-accent",
    },
    {
      key: "REMINDER_14D" as StatusFilter,
      label: "Reminder 14D",
      helper: "Final reminder cycle",
      count: statusCounts.REMINDER_14D,
      accentClass: "bg-[hsl(24,92%,56%)]",
    },
    {
      key: "RESOLUTION" as StatusFilter,
      label: "Resolution",
      helper: "Decision point",
      count: statusCounts.RESOLUTION,
      accentClass: "bg-primary",
    },
    {
      key: "ITC" as StatusFilter,
      label: "ITC",
      helper: "Credit route",
      count: statusCounts.ITC,
      accentClass: "bg-secondary",
    },
    {
      key: "LEGAL" as StatusFilter,
      label: "Legal",
      helper: "Escalated cases",
      count: statusCounts.LEGAL,
      accentClass: "bg-destructive",
    },
    {
      key: "ARRANGEMENT" as StatusFilter,
      label: "Arrangement",
      helper: "Payment plans",
      count: statusCounts.ARRANGEMENT,
      accentClass: "bg-[hsl(45,96%,58%)]",
    },
    {
      key: "PAID" as StatusFilter,
      label: "Paid",
      helper: "Recovered accounts",
      count: statusCounts.PAID,
      accentClass: "bg-secondary",
    },
  ];

  const visibleDebtors =
    activeFilter === "ALL"
      ? masterDebtors
      : masterDebtors.filter((item) => item.workflowStatus === activeFilter);

  const isLoading = casesQuery.isLoading;
  const hasError = casesQuery.isError;

  return (
    <DebtAppShell>
      <DebtPageHeader
        badge="Master list"
        title="All debtors"
        description="This is the main debtor operations workspace. Scan the full debtor register, filter by workflow stage, and open individual cases for detailed action."
        actions={
          <>
            <Button
              variant="outline"
              className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
            >
              <Filter className="mr-2 h-4 w-4" />
              Live filters
            </Button>

            <Button
              className="bg-white text-primary hover:bg-white/90"
              onClick={() => exportDebtorsCsv(visibleDebtors)}
              disabled={!visibleDebtors.length}
            >
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </>
        }
      />

      {isLoading ? (
        <section className="rounded-[28px] border border-border/70 bg-card p-8 text-center shadow-sm">
          <p className="text-sm text-muted-foreground">
            Loading debtor master list...
          </p>
        </section>
      ) : hasError ? (
        <section className="rounded-[28px] border border-destructive/20 bg-destructive/5 p-8 text-center shadow-sm">
          <p className="font-medium text-destructive">
            Could not load the debtor master list.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Check the backend case endpoint and SOAP service, then refresh the page.
          </p>
        </section>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total debt outstanding"
              value={formatCurrency(totalDebtOutstanding)}
              helper="Total value across all debtor accounts"
              icon={Landmark}
              tone="primary"
            />
            <StatCard
              label="Total debtors"
              value={String(masterDebtors.length)}
              helper="All qualifying debtor accounts"
              icon={Users}
              tone="primary"
            />
            <StatCard
              label="Assigned cases"
              value={String(assignedCount)}
              helper="Currently owned by agents"
              icon={Mail}
              tone="secondary"
            />
            <StatCard
              label="High-value cases"
              value={String(highValueCount)}
              helper="Balances above R50 000"
              icon={GitBranch}
              tone="accent"
            />
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-foreground">
                  Status filters
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Click a stage to filter the debtor table by workflow status.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeFlowCount > 0 ? (
                  <span className="rounded-full bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
                    Active flow: {activeFlowCount}
                  </span>
                ) : null}
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  Current filter:{" "}
                  {activeFilter === "ALL"
                    ? "All"
                    : filterCards.find((item) => item.key === activeFilter)?.label}
                </span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {filterCards.map((item) => (
                <StatusFilterCard
                  key={item.key}
                  label={item.label}
                  helper={item.helper}
                  count={item.count}
                  isActive={activeFilter === item.key}
                  accentClass={item.accentClass}
                  onClick={() => setActiveFilter(item.key)}
                />
              ))}
            </div>
          </section>

          <MasterWorkflowBoard
            debtors={masterDebtors}
            activeFilter={activeFilter}
            onClearFilter={() => setActiveFilter("ALL")}
          />
        </>
      )}
    </DebtAppShell>
  );
}