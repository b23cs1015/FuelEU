export interface ComplianceSnapshot {
  shipId: string;
  year: number;
  cbGco2eq: number;
}

export interface BankEntry {
  id: number;
  shipId: string;
  year: number;
  amountGco2eq: number;
}

export interface PoolMemberInput {
  shipId: string;
  cb: number;
}

export interface PoolMemberResult {
  shipId: string;
  cbBefore: number;
  cbAfter: number;
}
