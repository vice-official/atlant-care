import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { KpiCard, KeyValueRow, PageHeader } from '@/components/visual/PageShell';
import {
  ECONOMICS_CONFIG,
  I5_PORTFOLIO_SCENARIOS,
  calculateEconomics,
  computeArchitectureTco,
} from '@/engine/interventionEngine';
import { formatMoney, formatPct } from '@/lib/utils';

export function EconomicsPage() {
  const [v3, setV3] = useState<number>(ECONOMICS_CONFIG.planningV3Usd);
  const [p0Pct, setP0Pct] = useState<number>(20);
  const [effPct, setEffPct] = useState<number>(15);
  const [actionCost, setActionCost] = useState<number>(50);
  const [discountCost, setDiscountCost] = useState<number>(0);

  const est = useMemo(
    () =>
      calculateEconomics({
        contributionAtStakeUsd: v3,
        p0Assumed: p0Pct / 100,
        effectivenessRelative: effPct / 100,
        interventionCostUsd: actionCost,
        discountCostUsd: discountCost,
        horizonMonths: 3,
      }),
    [v3, p0Pct, effPct, actionCost, discountCost]
  );

  const archBase = useMemo(() => computeArchitectureTco(), []);
  const archEqual = useMemo(
    () => computeArchitectureTco({ reviewsA: 420, reviewsB: 420 }),
    []
  );
  const archB12 = useMemo(
    () => computeArchitectureTco({ reviewMinB: 12 }),
    []
  );

  const actionSensitivity = [
    { name: 'Relationship Review', cost: 50 },
    { name: 'Compliance Follow-up', cost: 150 },
    { name: 'Service Recovery', cost: 200 },
    { name: 'Tariff Review', cost: 500 },
  ];

  const netVal = est.net_benefit_usd;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="M3 Intervention Economics v1.0"
        title="Financial impact"
        subtitle="3-month primary horizon (H = 3). Scenario analysis — relative effectiveness e is an assumption, not a measured causal treatment effect."
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard
          label="Annual discount cap"
          value={formatMoney(ECONOMICS_CONFIG.annualDiscountBudgetUsd)}
          sub="Budget year starts 1 Sep · Case limit"
          accentClass="border-t-cyan-500"
        />
        <KpiCard
          label="Scenario Net Benefit (NB₃)"
          value={formatMoney(netVal, 2)}
          sub={`Δp = ${formatPct(est.delta_p_absolute, 2)} (p₀ × e)`}
          accentClass={netVal !== null && netVal >= 0 ? 'border-t-emerald-500' : 'border-t-rose-500'}
          valueClass={
            netVal === null
              ? 'text-muted-foreground'
              : netVal >= 0
                ? 'text-emerald-600 dark:text-emerald-300'
                : 'text-rose-600 dark:text-rose-300'
          }
        />
        <KpiCard
          label="Break-even effectiveness (e*)"
          value={formatPct(est.break_even_effectiveness, 2)}
          sub="e* = (C_action + C_discount) / (p₀ · V₃)"
          accentClass="border-t-amber-500"
        />
        <KpiCard
          label="24m Arch B Payback"
          value={archBase.paybackMonths !== null ? `${archBase.paybackMonths} mo` : 'N/A'}
          sub={`Saves ${formatMoney(archBase.savingOverHorizon)} vs Arch A`}
          accentClass="border-t-sky-500"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Interactive M3 per-case scenario calculator</CardTitle>
          <CardDescription>
            Formula: NB₃ = V₃ × (p₀ × e) − C_action − C_discount. Defaults reproduce M3 fixture EC-01
            (V₃=$2,850, p₀=20%, e=15%, C=$50 → NB=$35.50).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <label className="space-y-1.5 text-xs font-bold">
              <span>3m Contribution V₃ ($)</span>
              <Input
                type="number"
                min={0}
                value={v3}
                onChange={(e) => setV3(Math.max(0, Number(e.target.value) || 0))}
              />
            </label>
            <label className="space-y-1.5 text-xs font-bold">
              <span>Untreated churn p₀ (%)</span>
              <Input
                type="number"
                min={0}
                max={100}
                value={p0Pct}
                onChange={(e) => setP0Pct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              />
            </label>
            <label className="space-y-1.5 text-xs font-bold">
              <span>Rel. effectiveness e (%)</span>
              <Input
                type="number"
                min={0}
                max={100}
                value={effPct}
                onChange={(e) => setEffPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              />
            </label>
            <label className="space-y-1.5 text-xs font-bold">
              <span>Action cost C_action ($)</span>
              <Input
                type="number"
                min={0}
                value={actionCost}
                onChange={(e) => setActionCost(Math.max(0, Number(e.target.value) || 0))}
              />
            </label>
            <label className="space-y-1.5 text-xs font-bold">
              <span>Concession C_discount ($)</span>
              <Input
                type="number"
                min={0}
                value={discountCost}
                onChange={(e) => setDiscountCost(Math.max(0, Number(e.target.value) || 0))}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div className="rounded-xl bg-secondary/40 border border-border p-4">
              <KeyValueRow
                label="Expected incremental contribution (V₃ · Δp)"
                value={formatMoney(v3 * (p0Pct / 100) * (effPct / 100), 2)}
              />
              <KeyValueRow
                label="Total incremental cost (C_action + C_discount)"
                value={formatMoney(actionCost + discountCost, 2)}
              />
              <KeyValueRow
                label="Max discretionary cost at current (p₀, e)"
                value={formatMoney(v3 * (p0Pct / 100) * (effPct / 100), 2)}
              />
              <KeyValueRow
                label="Budget execution guardrail"
                value={<Badge variant="medium">Blocked until Pricing + Compliance approved</Badge>}
              />
            </div>

            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action (at V₃={formatMoney(v3)}, p₀={p0Pct}%)</TableHead>
                    <TableHead>e=5%</TableHead>
                    <TableHead>e=15%</TableHead>
                    <TableHead>e=30%</TableHead>
                    <TableHead>e*</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {actionSensitivity.map((a) => {
                    const nb = (eFrac: number) => v3 * (p0Pct / 100) * eFrac - a.cost;
                    const be = p0Pct > 0 && v3 > 0 ? a.cost / ((p0Pct / 100) * v3) : null;
                    return (
                      <TableRow key={a.name}>
                        <TableCell className="font-semibold text-xs">
                          {a.name} (${a.cost})
                        </TableCell>
                        {[0.05, 0.15, 0.3].map((ef) => {
                          const val = nb(ef);
                          return (
                            <TableCell
                              key={ef}
                              className={`text-xs font-bold tabular-nums ${
                                val >= 0
                                  ? 'text-emerald-600 dark:text-emerald-300'
                                  : 'text-rose-600 dark:text-rose-300'
                              }`}
                            >
                              {formatMoney(val, 2)}
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {formatPct(be, 2)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle>Architecture cost model (HW5 Zone 5 · 24m TCO)</CardTitle>
            <CardDescription>
              Full operational cost including human review &amp; approval overhead (no double-counting).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Scenario</TableHead>
                  <TableHead>Arch A / mo</TableHead>
                  <TableHead>Arch B / mo</TableHead>
                  <TableHead>Payback</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-semibold text-xs">HW5 Base (620 vs 420)</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(archBase.monthlyA, 2)}</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(archBase.monthlyB, 2)}</TableCell>
                  <TableCell className="font-bold text-emerald-600 dark:text-emerald-300">
                    {archBase.paybackMonths} mo
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-semibold text-xs">Equal workload (420 each)</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(archEqual.monthlyA, 2)}</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(archEqual.monthlyB, 2)}</TableCell>
                  <TableCell className="font-bold text-amber-600 dark:text-amber-300">
                    {archEqual.paybackMonths} mo
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-semibold text-xs">B review 12 min (base vol)</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(archB12.monthlyA, 2)}</TableCell>
                  <TableCell className="tabular-nums">{formatMoney(archB12.monthlyB, 2)}</TableCell>
                  <TableCell className="font-bold text-amber-600 dark:text-amber-300">
                    {archB12.paybackMonths} mo
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground flex flex-wrap justify-between gap-2">
              <span>24m TCO Arch A: <b className="text-foreground">{formatMoney(archBase.tcoA)}</b></span>
              <span>24m TCO Arch B: <b className="text-foreground">{formatMoney(archBase.tcoB)}</b></span>
              <span>Base saving: <b className="text-emerald-600 dark:text-emerald-300">{formatMoney(archBase.savingOverHorizon)}</b></span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>I5 portfolio scenarios (31 Aug 2026 snapshot)</CardTitle>
            <CardDescription>
              6,245 clients · Top 5% capacity = 313 · Research-only estimates before programme TCO.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Scenario (e / cost)</TableHead>
                  <TableHead>Risk 313</TableHead>
                  <TableHead>EV 313</TableHead>
                  <TableHead>Positive EV only</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {I5_PORTFOLIO_SCENARIOS.map((row) => (
                  <TableRow key={row.name}>
                    <TableCell className="font-semibold text-xs">{row.name}</TableCell>
                    <TableCell
                      className={`tabular-nums text-xs font-bold ${
                        row.riskBased313 >= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {formatMoney(row.riskBased313)}
                    </TableCell>
                    <TableCell
                      className={`tabular-nums text-xs font-bold ${
                        row.evBased313 >= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'
                      }`}
                    >
                      {formatMoney(row.evBased313)}
                    </TableCell>
                    <TableCell className="tabular-nums text-xs font-bold text-emerald-600 dark:text-emerald-300">
                      +{formatMoney(row.positiveEvOnly)} ({row.positiveCount})
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="mt-3 text-xs text-muted-foreground">
              Base EV strategy outperforms risk-only ($12,581 vs $6,568); filtering to positive EV
              clients yields $16,304 across 94 clients without wasting capacity on negative-EV offers.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
