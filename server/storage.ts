import { soapClient } from "./soap-client";
import type { ArrearsRecord, DebtRecord } from "@shared/schema";

export interface IStorage {
  // Arrears Manager methods
  getArrearsRecords(): Promise<ArrearsRecord[]>;

  // Debt Manager methods
  getDebtRecords(): Promise<DebtRecord[]>;
}

export class SOAPStorage implements IStorage {
  private escapeString(s: string): string {
    return String(s ?? "").replace(/'/g, "''");
  }

  // ── Arrears Manager ─────────────────────────────────────────
  async getArrearsRecords(): Promise<ArrearsRecord[]> {
    // TODO: Implement actual SOAP query for arrears data
    return [];
  }

  // ── Debt Manager ────────────────────────────────────────────
  async getDebtRecords(): Promise<DebtRecord[]> {
    // TODO: Implement actual SOAP query for debt data
    return [];
  }
}

export const storage = new SOAPStorage();
