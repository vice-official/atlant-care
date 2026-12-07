import React, { useMemo, useState } from 'react';
import { Building2, ArrowUpRight, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { riskTone } from './RiskGauge';
import { CaseDetail } from '@/types/api';

export function SearchCommandDialog({
  open,
  onOpenChange,
  cases,
  onSelectCase,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cases: CaseDetail[];
  onSelectCase: (c: CaseDetail) => void;
}) {
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.client_name.toLowerCase().includes(q) ||
        c.client_id.toLowerCase().includes(q) ||
        c.case_id.toLowerCase().includes(q) ||
        (c.demo_tag && c.demo_tag.toLowerCase().includes(q))
    );
  }, [cases, query]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
    >
      <DialogContent className="p-0 gap-0">
        <DialogTitle className="sr-only">Search clients</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5 pr-12">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matches.length > 0) {
                e.preventDefault();
                onSelectCase(matches[0]);
                onOpenChange(false);
                setQuery('');
              }
            }}
            placeholder="Search by client name, ID, case ID, or tag…"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2.5 space-y-1">
          <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Clients · Demo &amp; Review Queue ({matches.length})
          </div>
          {matches.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No matching clients found.
            </div>
          ) : (
            matches.map((c) => (
              <button
                key={c.case_id}
                onClick={() => {
                  onSelectCase(c);
                  onOpenChange(false);
                  setQuery('');
                }}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-secondary/80 transition-colors group"
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground truncate">
                    {c.client_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {c.client_id} · {c.case_id}
                  </div>
                </div>
                <Badge variant={riskTone(c.risk_level)}>
                  {c.risk_score !== null ? `${c.risk_level} ${c.risk_score}` : 'N/A'}
                </Badge>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
