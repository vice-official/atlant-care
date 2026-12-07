import React from 'react';
import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendChart } from '@/components/visual/TrendChart';
import { RiskGauge } from '@/components/visual/RiskGauge';
import { KpiCard, KeyValueRow, PageHeader } from '@/components/visual/PageShell';
import { formatMoney } from '@/lib/utils';
import { CaseDetail } from '@/types/api';

export function Client360Page({
  cases,
  currentCase,
  onSelectCase,
  onReviewIntervention,
}: {
  cases: CaseDetail[];
  currentCase: CaseDetail;
  onSelectCase: (c: CaseDetail) => void;
  onReviewIntervention: () => void;
}) {
  const tenure = currentCase.tenure_months;
  const tenurePct = tenure !== null ? Math.min(100, (tenure / 36) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Customer 360 / ${currentCase.case_id} / ${currentCase.client_id}`}
        title={currentCase.client_name}
        subtitle={
          <span>
            Manager: <b className="text-foreground">{currentCase.assigned_manager}</b> · As-of:{' '}
            <b className="text-foreground">{currentCase.as_of_date}</b> · Mode:{' '}
            <b className="text-foreground">{currentCase.scoring_mode}</b> · Version:{' '}
            <b className="text-foreground">{currentCase.model_version}</b> · Freshness:{' '}
            <b className="text-foreground">{currentCase.data_freshness_hours}h</b>
          </span>
        }
        right={
          <div className="flex flex-wrap gap-1.5">
            {cases.map((c) => (
              <Button
                key={c.case_id}
                size="sm"
                variant={c.case_id === currentCase.case_id ? 'default' : 'outline'}
                onClick={() => onSelectCase(c)}
              >
                {c.demo_tag ?? c.client_id}
              </Button>
            ))}
          </div>
        }
      />

      {currentCase.fallback_reason && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/12 p-4 text-sm font-semibold text-amber-800 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>Fallback / Routing Notice: {currentCase.fallback_reason}</div>
        </div>
      )}

      {currentCase.data_freshness_hours > 24 && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-500/12 p-4 text-sm font-semibold text-rose-700 dark:text-rose-200">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            Stale Source Data Warning: freshness is {currentCase.data_freshness_hours}h (&gt;24h
            threshold). Route to manual review before taking action.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border border-t-[3px] border-t-rose-500 bg-card p-5 shadow-soft">
          <div className="text-xs font-semibold text-muted-foreground mb-2">Risk score</div>
          <RiskGauge
            score={currentCase.risk_score}
            level={currentCase.risk_level}
            caption={
              currentCase.economics.calibration_status === 'UNCALIBRATED_PROXY'
                ? 'Uncalibrated score proxy'
                : 'Scoring unavailable'
            }
          />
        </div>

        <KpiCard
          label="Lifecycle stage"
          value={currentCase.lifecycle_stage}
          sub={
            tenure !== null ? `${tenure} completed months of service` : 'Onboarding date invalid'
          }
          accentClass="border-t-cyan-500"
        />

        <KpiCard
          label="3-month contribution at stake (V₃)"
          value={formatMoney(currentCase.economics.contribution_at_stake_usd)}
          sub={`Basis: ${currentCase.economics.value_basis.replace(/_/g, ' ')}`}
          accentClass="border-t-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Account payment activity</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart
              values={currentCase.activity_series}
              reference={100}
              max={120}
              seriesLabel="Payment activity index"
              referenceLabel="Reference index = 100"
              footnote="Illustrative 6-month trajectory relative to client baseline index."
              accentColor="#0891b2"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Observed signals (Facts first)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Model factors and rule alerts show observed patterns, not proof of churn causation.
            </p>
            <div className="divide-y divide-border/70">
              {currentCase.observed_signals.map((sig) => (
                <div key={sig.signal_id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">{sig.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {sig.source} · {sig.reference_period}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold tabular-nums">
                      {sig.value !== null ? `${sig.value} ${sig.unit}` : 'N/A'}
                    </div>
                    {sig.is_stale && (
                      <Badge variant="medium" className="mt-1">
                        Stale
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {currentCase.missing_sources.length > 0 && (
              <div className="pt-3 border-t border-border space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Missing / Unavailable Data
                </div>
                {currentCase.missing_sources.map((ms) => (
                  <div
                    key={ms.source}
                    className="rounded-lg bg-amber-500/12 border border-amber-500/25 p-2.5 text-xs text-amber-900 dark:text-amber-200"
                  >
                    <b>
                      {ms.source} ({ms.status}):
                    </b>{' '}
                    {ms.note}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Plausible reasons (L1 Framework)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <KeyValueRow
              label="Primary reason resolution"
              value={
                <Badge variant={currentCase.primary_reason === 'UNKNOWN' ? 'medium' : 'neutral'}>
                  {currentCase.primary_reason}
                </Badge>
              }
            />
            {currentCase.conflicting_evidence && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/12 p-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
                Conflicting evidence detected: multiple candidate reasons remain visible; primary
                reason is set to UNKNOWN and automatic discount is blocked.
              </div>
            )}
            {currentCase.candidate_reasons.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">
                No adverse churn hypotheses triggered for this account.
              </p>
            ) : (
              currentCase.candidate_reasons.map((r, idx) => (
                <div
                  key={`${r.category}-${idx}`}
                  className="rounded-xl border border-border bg-secondary/35 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-foreground">{r.category}</span>
                    <Badge
                      variant={r.evidence_grade === 'REPORTED_CONCERN' ? 'medium' : 'neutral'}
                    >
                      {r.evidence_grade}
                    </Badge>
                  </div>
                  <p className="text-sm text-foreground/90">{r.summary}</p>
                  <p className="text-xs text-muted-foreground">Limitation: {r.limitation}</p>
                  <div className="text-[11px] font-mono text-muted-foreground">
                    Signal refs: {r.signal_refs.join(', ')}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer lifecycle &amp; relationship profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <KeyValueRow
              label="Lifecycle stage"
              value={
                <Badge variant={currentCase.lifecycle_stage === 'Second year' ? 'medium' : 'neutral'}>
                  {currentCase.lifecycle_stage}
                </Badge>
              }
            />
            <KeyValueRow
              label="Second-year retention flag"
              value={currentCase.lifecycle_stage === 'Second year' ? 'Yes' : 'No'}
            />
            <div className="py-1">
              <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0e569b] to-[#06b6d4]"
                  style={{ width: `${tenurePct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-muted-foreground mt-1.5">
                <span>0m</span>
                <span>12m</span>
                <span>24m</span>
                <span>36m+</span>
              </div>
            </div>
            <KeyValueRow
              label="Concession approval status"
              value={
                <Badge
                  variant={currentCase.concession_status === 'NOT_REQUESTED' ? 'neutral' : 'high'}
                >
                  {currentCase.concession_status.replace(/_/g, ' ')}
                </Badge>
              }
            />
            <KeyValueRow
              label="Recommended next action"
              value={currentCase.recommended_action.title}
            />
            <div className="pt-2">
              <Button onClick={onReviewIntervention}>
                Review intervention &amp; decide
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Interaction history</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border-l-2 border-cyan-500/50 pl-5 ml-2 space-y-4">
            {currentCase.interactions.map((ev, i) => (
              <div key={i} className="relative">
                <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-cyan-500 ring-4 ring-background" />
                <div className="text-sm font-bold text-foreground">
                  {ev.date} · {ev.title}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{ev.detail}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
