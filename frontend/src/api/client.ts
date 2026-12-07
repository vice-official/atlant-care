import { CaseDetail, DecisionPayload, DecisionRecord } from '@/types/api';
import { MOCK_CASES } from './mockData';
import { resolveScoringMode } from '@/engine/interventionEngine';

const API_MODE = import.meta.env.VITE_API_MODE ?? 'mock';
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1';
const LOG_KEY = 'atlant-care-audit-log-v2';

let mlSimulatedDown = false;
let simulateSaveFailure = false;

export function getApiMode(): string {
  return API_MODE;
}

export function getSimulateSaveFailure(): boolean {
  return simulateSaveFailure;
}

export function setSimulateSaveFailure(val: boolean): void {
  simulateSaveFailure = val;
}

export function getSimulateMlFailure(): boolean {
  return mlSimulatedDown;
}

export async function setSimulateMlFailure(val: boolean): Promise<void> {
  mlSimulatedDown = val;
  if (API_MODE === 'live') {
    await fetch(`${API_URL}/system/simulate-fallback?enabled=${val}`, {
      method: 'POST',
    });
  }
}

export async function fetchCases(): Promise<CaseDetail[]> {
  if (API_MODE === 'live') {
    const res = await fetch(`${API_URL}/cases`);
    if (!res.ok) throw new Error('Failed to load cases');
    return res.json();
  }

  return MOCK_CASES.map((c) => {
    if (!mlSimulatedDown || c.scoring_mode === 'MANUAL_REVIEW') return c;
    const fb = resolveScoringMode({
      mlAvailable: false,
      mlGatesPassed: false,
      paymentHistoryMonths: c.payment_history_months,
      isDataStale: c.data_freshness_hours > 24,
    });
    return {
      ...c,
      scoring_mode: fb.mode,
      fallback_reason: fb.fallbackReason,
    };
  });
}

export async function fetchDecisionLog(): Promise<DecisionRecord[]> {
  if (API_MODE === 'live') {
    const res = await fetch(`${API_URL}/decisions`);
    if (!res.ok) throw new Error('Failed to load decision log');
    return res.json();
  }
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
  } catch {
    return [];
  }
}

export async function submitDecision(
  caseItem: CaseDetail,
  payload: DecisionPayload
): Promise<DecisionRecord> {
  if (simulateSaveFailure) {
    throw new Error(
      'Not saved: persistence failure simulated. Your entered decision is preserved — retry.'
    );
  }

  if (API_MODE === 'live') {
    const res = await fetch(`${API_URL}/cases/${caseItem.case_id}/decisions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Not saved: backend failed to persist decision.');
    return res.json();
  }

  const record: DecisionRecord = {
    ...payload,
    decision_id: `DEC-${Date.now()}`,
    case_id: caseItem.case_id,
    client_name: caseItem.client_name,
    as_of_date: caseItem.as_of_date,
    scoring_mode: caseItem.scoring_mode,
    model_version: caseItem.model_version,
    concession_status: caseItem.concession_status,
    created_at: new Date().toISOString(),
  };

  const current: DecisionRecord[] = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
  localStorage.setItem(LOG_KEY, JSON.stringify([record, ...current]));
  return record;
}

export function clearLocalDecisionLog(): void {
  localStorage.removeItem(LOG_KEY);
}
