import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TrendChart } from '@/components/visual/TrendChart';
import { AnimatedBar } from '@/components/visual/AnimatedBar';
import { KpiCard, PageHeader } from '@/components/visual/PageShell';
import { riskTone } from '@/components/visual/RiskGauge';
import { CaseDetail, PageKey } from '@/types/api';

export function OverviewPage({
  cases,
  logsCount,
  onOpenCase,
  onNavigate,
}: {
  cases: CaseDetail[];
  logsCount: number;
  onOpenCase: (c: CaseDetail) => void;
  onNavigate: (p: PageKey) => void;
}) {
  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-2xl border border-border border-l-4 border-l-cyan-500 bg-gradient-to-br from-card via-card to-sky-100/75 dark:to-cyan-950/40 p-6 sm:p-8 shadow-soft"
      >
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/12 blur-3xl"
          aria-hidden="true"
        />
        <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/12 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-sky-800 dark:text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          Atlant Bank / Retention Intelligence
        </div>
        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-[#0b3e73] via-[#0d5ca8] to-[#0891b2] dark:from-white dark:via-sky-200 dark:to-cyan-300 bg-clip-text text-transparent">
          Atlant CARE
        </h1>
        <p className="mt-1 text-base font-bold text-primary">
          Customer Analytics &amp; Retention Engine · Better decisions. Stronger relationships.
        </p>
        <p className="mt-2.5 text-sm text-muted-foreground max-w-2xl leading-relaxed">
          An intelligent decision support system for proactive corporate retention, evidence-bounded
          risk analysis, and financially grounded interventions. Automatic concessions are disabled.
        </p>
      </motion.section>

      <PageHeader
        eyebrow="Portfolio Intelligence"
        title="Portfolio overview"
        subtitle="Understand risk. Take the right action."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Active clients (case ref)"
          value="6,200"
          sub="Monthly ceiling: 420 (Arch B) / 620 (Arch A)"
          accentClass="border-t-cyan-500"
        />
        <KpiCard
          label="High-risk clients"
          value="124"
          sub={`Illustrative · ${cases.length} interactive cases loaded`}
          accentClass="border-t-rose-500"
        />
        <KpiCard
          label="Recorded decisions"
          value={logsCount}
          sub="Priority reviews: 38 · Persistent audit log"
          accentClass="border-t-amber-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Portfolio risk trend</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart
              values={[38, 42, 45, 43, 51, 58]}
              reference={40}
              max={80}
              seriesLabel="Priority alerts (count)"
              referenceLabel="Reference = 40 alerts"
              footnote="Illustrative series · Monthly alert counts across active corporate portfolio."
              accentColor="#06b6d4"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Risk distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-3">
            <AnimatedBar label="Low risk" value={72} colorClass="bg-emerald-500" />
            <AnimatedBar label="Medium risk" value={20} colorClass="bg-amber-500" />
            <AnimatedBar label="High risk" value={8} colorClass="bg-rose-500" />
            <p className="pt-4 text-xs text-muted-foreground leading-relaxed">
              Portfolio shares are illustrative snapshot ratios. Top 5% capacity corresponds to 313
              clients in the I5 evaluation snapshot (6,245 active clients as of 31 Aug 2026).
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Priority clients</CardTitle>
          <Button variant="outline" size="sm" onClick={() => onNavigate('portfolio')}>
            View all clients
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Demo Tag</TableHead>
                <TableHead>Tenure</TableHead>
                <TableHead>Risk level</TableHead>
                <TableHead>Primary Reason</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cases.map((c) => (
                <TableRow key={c.case_id}>
                  <TableCell>
                    <div className="font-bold text-foreground">{c.client_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {c.client_id} · {c.case_id}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral" dot={false}>
                      {c.demo_tag ?? 'CASE'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {c.tenure_months !== null ? `${c.tenure_months} months` : 'Unknown'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={riskTone(c.risk_level)}>
                      {c.risk_score !== null ? `${c.risk_level} (${c.risk_score})` : 'UNAVAILABLE'}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">{c.primary_reason}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" onClick={() => onOpenCase(c)}>
                      View
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
