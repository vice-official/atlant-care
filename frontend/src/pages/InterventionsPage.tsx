import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldBan } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { KeyValueRow, PageHeader } from '@/components/visual/PageShell';
import { formatMoney, formatPct } from '@/lib/utils';
import { ActionCode, CaseDetail, DecisionType, PageKey } from '@/types/api';

export function InterventionsPage({
  cases,
  currentCase,
  onSelectCase,
  onSubmitDecision,
  onSimulateSaveError,
  onNavigate,
}: {
  cases: CaseDetail[];
  currentCase: CaseDetail;
  onSelectCase: (c: CaseDetail) => void;
  onSubmitDecision: (
    decision: DecisionType,
    actionCode: ActionCode,
    comment?: string
  ) => Promise<boolean>;
  onSimulateSaveError: () => void;
  onNavigate: (p: PageKey) => void;
}) {
  const [selectedAction, setSelectedAction] = useState<ActionCode>(
    currentCase.recommended_action.action_code
  );
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastErrorDecision, setLastErrorDecision] = useState<DecisionType | null>(null);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedAction(currentCase.recommended_action.action_code);
    setComment('');
    setLastErrorDecision(null);
    setLastSavedMsg(null);
  }, [currentCase.case_id, currentCase.recommended_action.action_code]);

  const allOptions = [currentCase.recommended_action, ...currentCase.alternative_actions];

  async function triggerDecision(decision: DecisionType) {
    setSubmitting(true);
    setLastSavedMsg(null);
    const ok = await onSubmitDecision(decision, selectedAction, comment.trim() || undefined);
    setSubmitting(false);
    if (ok) {
      setLastErrorDecision(null);
      setLastSavedMsg(`Recorded ${decision} (${selectedAction}) for ${currentCase.case_id}.`);
    } else {
      setLastErrorDecision(decision);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Retention Workspace"
        title="Interventions"
        subtitle={`${currentCase.client_name} (${currentCase.case_id}) · Human-in-the-loop decision`}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 border-2 border-primary/30">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{currentCase.recommended_action.title}</CardTitle>
            <Badge variant="low">Recommended</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {currentCase.recommended_action.eligibility_note}
            </p>
            <div>
              <KeyValueRow
                label="Incremental action cost (stand-in)"
                value={formatMoney(currentCase.recommended_action.estimated_cost_usd)}
              />
              <KeyValueRow label="Financial concession" value="Not automatic (blocked by default)" />
              <KeyValueRow
                label="Approval requirement"
                value={currentCase.recommended_action.approval_required}
              />
              {currentCase.concession_block_reason && (
                <KeyValueRow
                  label="Concession guardrail"
                  value={
                    <span className="text-rose-600 dark:text-rose-300 text-xs">
                      {currentCase.concession_block_reason}
                    </span>
                  }
                />
              )}
            </div>

            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Selected action path</label>
                <Select
                  value={selectedAction}
                  onValueChange={(val) => setSelectedAction(val as ActionCode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allOptions.map((opt) => (
                      <SelectItem
                        key={opt.action_code}
                        value={opt.action_code}
                        disabled={Boolean(opt.blocked_reason)}
                      >
                        {opt.title}
                        {opt.blocked_reason ? ' (Blocked)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">
                  Manager note (optional)
                </label>
                <Input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Verification plan, call summary, or escalation context..."
                />
              </div>

              <p className="text-xs text-muted-foreground">
                &ldquo;Approve review&rdquo; records the human investigation path only. It never
                issues a discount or automatically contacts the customer.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button disabled={submitting} onClick={() => triggerDecision('APPROVE_REVIEW')}>
                  <CheckCircle2 className="h-4 w-4" />
                  Approve review
                </Button>
                <Button
                  variant="outline"
                  disabled={submitting}
                  onClick={() => triggerDecision('REJECT')}
                >
                  Reject
                </Button>
                <Button
                  variant="warning"
                  disabled={submitting}
                  onClick={() => triggerDecision('ESCALATE_MANUAL')}
                >
                  Escalate / Manual review
                </Button>
              </div>

              {lastSavedMsg && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/25 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  <span>{lastSavedMsg}</span>
                  <Button variant="link" size="sm" onClick={() => onNavigate('audit')}>
                    Verify in Log
                  </Button>
                </div>
              )}

              {lastErrorDecision && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-500/12 border border-rose-500/25 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                  <span>Decision was not saved. Input preserved — you can retry immediately.</span>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => triggerDecision(lastErrorDecision)}
                  >
                    Retry save
                  </Button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border">
                <button
                  onClick={onSimulateSaveError}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-300 transition-colors"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Simulate save error
                </button>
                <span className="text-xs text-muted-foreground">
                  Demo QA trigger · verifies UX-06 non-destructive retry
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Case M3 economics snapshot (H = 3m)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-xl bg-secondary/45 border border-border p-4">
              <KeyValueRow
                label="Contribution at stake (V₃)"
                value={formatMoney(currentCase.economics.contribution_at_stake_usd)}
              />
              <KeyValueRow
                label="Assumed churn prob (p₀)"
                value={formatPct(currentCase.economics.p0_assumed, 0)}
              />
              <KeyValueRow
                label="Relative effectiveness (e)"
                value={formatPct(currentCase.economics.effectiveness_relative, 0)}
              />
              <KeyValueRow
                label="Absolute uplift (Δp = p₀·e)"
                value={formatPct(currentCase.economics.delta_p_absolute, 2)}
              />
              <KeyValueRow
                label="Incremental cost (C_action)"
                value={formatMoney(currentCase.economics.intervention_cost_usd)}
              />
              <KeyValueRow
                label="Scenario Net Benefit (NB₃)"
                value={
                  <span
                    className={
                      currentCase.economics.net_benefit_usd === null
                        ? 'text-muted-foreground'
                        : currentCase.economics.net_benefit_usd >= 0
                          ? 'text-emerald-600 dark:text-emerald-300 font-bold'
                          : 'text-rose-600 dark:text-rose-300 font-bold'
                    }
                  >
                    {formatMoney(currentCase.economics.net_benefit_usd, 2)}
                  </span>
                }
              />
            </div>

            {currentCase.economics.missing_assumptions.length > 0 && (
              <div className="rounded-lg bg-amber-500/12 border border-amber-500/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                Missing inputs: {currentCase.economics.missing_assumptions.join(', ')}. Net benefit
                is strictly <b>N/A</b> and never fabricated as $0.
              </div>
            )}

            <Button variant="outline" className="w-full" onClick={() => onNavigate('economics')}>
              Open M3 Financial Impact Simulator
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compare intervention options (A2 / M3)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Eligibility &amp; Guardrail</TableHead>
                <TableHead>Stand-in Cost</TableHead>
                <TableHead>Approval</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allOptions.map((opt) => (
                <TableRow key={opt.action_code}>
                  <TableCell className="font-bold text-foreground">{opt.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-md">
                    {opt.eligibility_note}
                    {opt.blocked_reason && (
                      <div className="mt-1 inline-flex items-center gap-1 text-rose-600 dark:text-rose-300 font-semibold">
                        <ShieldBan className="h-3.5 w-3.5" />
                        {opt.blocked_reason}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-semibold tabular-nums">
                    {formatMoney(opt.estimated_cost_usd)}
                  </TableCell>
                  <TableCell className="text-xs">{opt.approval_required}</TableCell>
                  <TableCell>
                    {opt.is_recommended ? (
                      <Badge variant="low">Recommended</Badge>
                    ) : opt.blocked_reason ? (
                      <Badge variant="high">Blocked</Badge>
                    ) : (
                      <Badge variant="neutral">Alternative</Badge>
                    )}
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
