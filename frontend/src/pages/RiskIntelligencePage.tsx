import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendChart } from '@/components/visual/TrendChart';
import { AnimatedBar } from '@/components/visual/AnimatedBar';
import { KpiCard, KeyValueRow, PageHeader } from '@/components/visual/PageShell';

export function RiskIntelligencePage({
  mlDown,
  onToggleMlFailure,
}: {
  mlDown: boolean;
  onToggleMlFailure: () => void;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Early Warning System"
        title="Risk intelligence"
        subtitle="Signals, drivers and emerging patterns across the corporate portfolio."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Payment decline"
          value="−24%"
          sub="Illustrative early-warning signal"
          accentClass="border-t-amber-500"
        />
        <KpiCard
          label="Warning lead time"
          value="27d"
          sub="Median acceptance target (≥27 days)"
          accentClass="border-t-cyan-500"
        />
        <KpiCard
          label="Active scoring engine"
          value={mlDown ? 'Fallback' : 'Rules A'}
          sub={mlDown ? 'Rule-based fallback active' : 'Default production baseline'}
          accentClass="border-t-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Payment activity index</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart
              values={[112, 106, 94, 83, 79, 68]}
              reference={100}
              max={120}
              seriesLabel="Payment activity index"
              referenceLabel="Reference index = 100"
              footnote="Illustrative series · Index relative to prior 3-month reference activity; not raw transaction counts."
              accentColor="#0891b2"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Risk signal prevalence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-2">
            <AnimatedBar label="Payment decline" value={65} colorClass="bg-rose-500" />
            <AnimatedBar label="Service issues" value={42} colorClass="bg-amber-500" />
            <AnimatedBar label="Tariff concerns" value={31} colorClass="bg-sky-500" />
            <p className="pt-3 text-xs text-muted-foreground">
              Illustrative prevalence rates only — not causal estimates of churn reasons.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Data quality &amp; fallback control</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <KeyValueRow label="Structured telemetry" value={<Badge variant="low">Available</Badge>} />
            <KeyValueRow label="CRM evidence coverage" value={<Badge variant="medium">Partial (584 clients)</Badge>} />
            <KeyValueRow label="Uncertain / stale cases" value="Manual review required" />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant={mlDown ? 'warning' : 'outline'} onClick={onToggleMlFailure}>
              <AlertTriangle className="h-4 w-4" />
              {mlDown ? 'Reset simulated ML failure' : 'Simulate model failure'}
            </Button>
          </div>
          {mlDown && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/12 px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-200">
              Model unavailable. Deterministic rule-based fallback (Architecture A) is active and
              insufficient-history cases route to Manual Review.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Signal interpretation</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValueRow label="Payment decline" value="Compare with prior 3 observed months" />
            <KeyValueRow label="Baseline trigger" value="Decline ≥ 30%" />
            <KeyValueRow label="Missing history (<3m)" value="Manual review / unavailable" />
            <p className="mt-3 text-xs text-muted-foreground">
              Severity always depends on client-specific corroborated evidence.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Evidence coverage</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValueRow label="CRM sample" value="584 clients · source pack" />
            <KeyValueRow label="Exit notes" value="Retrospective only (not predictive input)" />
            <KeyValueRow label="Data freshness guardrail" value="Warn & route above 24 hours" />
            <KeyValueRow
              label="Current scoring mode"
              value={mlDown ? 'Rules A fallback' : 'Rules A (default)'}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
