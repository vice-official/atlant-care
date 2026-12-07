import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { KpiCard, KeyValueRow, PageHeader } from '@/components/visual/PageShell';
import { riskTone } from '@/components/visual/RiskGauge';
import { CaseDetail } from '@/types/api';

export function PortfolioPage({
  cases,
  onOpenCase,
}: {
  cases: CaseDetail[];
  onOpenCase: (c: CaseDetail) => void;
}) {
  const [riskFilter, setRiskFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    if (riskFilter === 'ALL') return cases;
    return cases.filter((c) => c.risk_level === riskFilter);
  }, [cases, riskFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Customer Management"
        title="Client portfolio"
        subtitle="Prioritised review queue for relationship managers. Selecting a client opens the exact matching case ID."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Review capacity"
          value="420"
          sub="Monthly ceiling for Architecture B (620 for A)"
          accentClass="border-t-cyan-500"
        />
        <KpiCard
          label="High priority"
          value="38"
          sub="Illustrative queue slice"
          accentClass="border-t-rose-500"
        />
        <KpiCard
          label="Reviewed"
          value="16"
          sub="Current monthly cycle"
          accentClass="border-t-emerald-500"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <CardTitle>Customer queue</CardTitle>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground">Risk filter</span>
            <div className="w-44">
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger aria-label="Risk filter">
                  <SelectValue placeholder="All levels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All levels</SelectItem>
                  <SelectItem value="HIGH">High risk</SelectItem>
                  <SelectItem value="MEDIUM">Medium risk</SelectItem>
                  <SelectItem value="LOW">Low risk</SelectItem>
                  <SelectItem value="UNAVAILABLE">Unavailable</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client &amp; IDs</TableHead>
                <TableHead>Assigned RM</TableHead>
                <TableHead>Lifecycle</TableHead>
                <TableHead>Risk priority</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.case_id}>
                  <TableCell>
                    <div className="font-bold text-foreground">{c.client_name}</div>
                    <div className="text-xs text-muted-foreground">
                      {c.client_id} / {c.case_id}
                    </div>
                  </TableCell>
                  <TableCell>{c.assigned_manager}</TableCell>
                  <TableCell>
                    {c.lifecycle_stage}
                    {c.tenure_months !== null ? ` (${c.tenure_months}m)` : ''}
                  </TableCell>
                  <TableCell>
                    <Badge variant={riskTone(c.risk_level)}>
                      {c.risk_score !== null ? `${c.risk_level} · ${c.risk_score}/100` : 'UNAVAILABLE'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {c.scoring_mode}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => onOpenCase(c)}>
                      Open Case
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Queue policy</CardTitle>
        </CardHeader>
        <CardContent>
          <KeyValueRow label="Scoring date" value="31 Aug 2026 · Demo snapshot" />
          <KeyValueRow label="Assigned manager" value="RM-07 · Stand-in" />
          <KeyValueRow label="Ranking rule" value="Risk score descending (EV secondary arm in pilot)" />
          <KeyValueRow label="Review limit" value="420 unique cases / month (B) · 620 / month (A)" />
        </CardContent>
      </Card>
    </div>
  );
}
