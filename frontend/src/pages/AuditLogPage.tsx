import React from 'react';
import { Trash2 } from 'lucide-react';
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
import { KeyValueRow, PageHeader } from '@/components/visual/PageShell';
import { DecisionRecord } from '@/types/api';

export function AuditLogPage({
  logs,
  apiMode,
  onClearLocal,
}: {
  logs: DecisionRecord[];
  apiMode: string;
  onClearLocal: () => void;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit & Control"
        title="Decision log"
        subtitle="Transparent human manager decisions, model versions, and system fallback events."
        right={
          apiMode === 'mock' && logs.length > 0 ? (
            <Button variant="outline" size="sm" onClick={onClearLocal}>
              <Trash2 className="h-3.5 w-3.5" />
              Clear local demo log
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Activity history ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Case / Client</TableHead>
                <TableHead>Decision &amp; Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>As-of / Mode / Version</TableHead>
                <TableHead>Concession</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    No decisions recorded yet. Open Interventions or Client 360 to record a review.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((l) => (
                  <TableRow key={l.decision_id}>
                    <TableCell>
                      <div className="font-bold text-foreground">{l.client_name}</div>
                      <div className="text-xs text-muted-foreground">{l.case_id}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-foreground">{l.decision}</div>
                      <div className="text-xs font-mono text-muted-foreground">{l.action_code}</div>
                      {l.comment && (
                        <div className="text-xs text-foreground/80 mt-0.5">{l.comment}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">{l.actor}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {l.as_of_date} · {l.scoring_mode} · {l.model_version}
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">{l.concession_status.replace(/_/g, ' ')}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {new Date(l.created_at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader><CardTitle>Session audit summary</CardTitle></CardHeader>
          <CardContent>
            <KeyValueRow label="Recorded events" value={logs.length} />
            <KeyValueRow label="Persistence mode" value={apiMode === 'live' ? 'SQLite Backend' : 'Local browser demo storage'} />
            <KeyValueRow label="Actor" value="RM-07 · Demo stand-in" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Governance policy</CardTitle></CardHeader>
          <CardContent>
            <KeyValueRow label="Automatic discounts" value={<Badge variant="high">Disabled</Badge>} />
            <KeyValueRow label="Decision ownership" value="Relationship manager" />
            <KeyValueRow label="Model fallback" value="Rule-based (Architecture A)" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
