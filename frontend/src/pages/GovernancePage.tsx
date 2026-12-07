
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AnimatedBar } from '@/components/visual/AnimatedBar';
import {
    KpiCard,
    KeyValueRow,
    PageHeader,
} from '@/components/visual/PageShell';

const ROLES = [
    'Relationship Manager',
    'Head of Retention',
    'ML Analyst / Administrator',
];

export function GovernancePage({
                                   mlDown,
                                   saveFail,
                                   onToggleMlFailure,
                                   onToggleSaveFailure,
                               }: {
    mlDown: boolean;
    saveFail: boolean;
    onToggleMlFailure: () => void;
    onToggleSaveFailure: () => void;
}) {
    const [role, setRole] = useState<number>(2);

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Model Governance"
                title="Model performance & readiness"
                subtitle="Operational performance, model reliability, QA simulation controls, and deployment readiness gates."
            />

            <Card>
                <CardHeader>
                    <CardTitle>
                        QA / Demo simulation controls (UX-05 &amp; UX-06)
                    </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-wrap gap-3">
                    <Button
                        variant={mlDown ? 'warning' : 'outline'}
                        onClick={onToggleMlFailure}
                    >
                        <AlertTriangle className="h-4 w-4" />
                        {mlDown
                            ? 'ML Failure Active (Click to Reset)'
                            : 'Simulate ML Failure (UX-05)'}
                    </Button>

                    <Button
                        variant={saveFail ? 'destructive' : 'outline'}
                        onClick={onToggleSaveFailure}
                    >
                        <ShieldAlert className="h-4 w-4" />
                        {saveFail
                            ? 'Audit Save Failure Active (Click to Reset)'
                            : 'Simulate Audit Save Failure (UX-06)'}
                    </Button>
                </CardContent>
            </Card>

            <div
                className="relative flex border-b border-border"
                role="tablist"
            >
                {ROLES.map((label, idx) => (
                    <button
                        key={label}
                        role="tab"
                        aria-selected={role === idx}
                        onClick={() => setRole(idx)}
                        className={`relative flex-1 py-3.5 px-2 text-xs sm:text-sm font-bold transition-colors ${
                            role === idx
                                ? 'text-primary'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {label}

                        {role === idx && (
                            <motion.span
                                layoutId="govRoleUnderline"
                                transition={{
                                    type: 'spring',
                                    stiffness: 400,
                                    damping: 32,
                                }}
                                className="absolute bottom-[-1px] left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-[#0e569b] to-[#06b6d4]"
                            />
                        )}
                    </button>
                ))}
            </div>

            <motion.div
                key={role}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
            >
                {role === 0 && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <KpiCard
                                label="Current engine"
                                value="Rules A"
                                sub="Architecture A default"
                                accentClass="border-t-cyan-500"
                            />

                            <KpiCard
                                label="Data freshness"
                                value="08:00"
                                sub="Daily snapshot update"
                                accentClass="border-t-emerald-500"
                            />

                            <KpiCard
                                label="System status"
                                value={mlDown ? 'Fallback' : 'Active'}
                                sub="Operational status"
                                accentClass="border-t-emerald-500"
                            />
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle>Operational reliability</CardTitle>
                            </CardHeader>

                            <CardContent>
                                <KeyValueRow
                                    label="Manual review workflow"
                                    value={<Badge variant="low">Available</Badge>}
                                />

                                <KeyValueRow
                                    label="Decision ownership"
                                    value="Relationship Manager (human-in-the-loop)"
                                />

                                <KeyValueRow
                                    label="Automatic discounts"
                                    value={<Badge variant="high">Disabled</Badge>}
                                />
                            </CardContent>
                        </Card>
                    </>
                )}

                {role === 1 && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <KpiCard
                                label="Review capacity"
                                value="620"
                                sub="Monthly planning · Arch A"
                                accentClass="border-t-cyan-500"
                            />

                            <KpiCard
                                label="Reviewed cases"
                                value="186"
                                sub="Illustrative cycle progress"
                                accentClass="border-t-emerald-500"
                            />

                            <KpiCard
                                label="Actionability"
                                value="Pending"
                                sub="Pilot validation required"
                                accentClass="border-t-amber-500"
                            />
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    Retention performance &amp; oversight
                                </CardTitle>
                            </CardHeader>

                            <CardContent>
                                <KeyValueRow
                                    label="Precision / Recall"
                                    value="Awaiting frozen test sign-off"
                                />

                                <KeyValueRow
                                    label="Discount approval controls"
                                    value="Pricing + Compliance + Budget cap"
                                />

                                <KeyValueRow
                                    label="Incremental retention impact"
                                    value={
                                        <Badge variant="medium">
                                            Not validated
                                        </Badge>
                                    }
                                />

                                <KeyValueRow
                                    label="ML review capacity ceiling"
                                    value="≤ 420 unique cases / month (Arch B)"
                                />
                            </CardContent>
                        </Card>
                    </>
                )}

                {role === 2 && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <KpiCard
                                label="Precision target"
                                value="≥10%"
                                sub="Primary ML acceptance gate"
                                accentClass="border-t-sky-500"
                            />

                            <KpiCard
                                label="Recall target"
                                value="≥20%"
                                sub="Acceptance target"
                                accentClass="border-t-cyan-500"
                            />

                            <KpiCard
                                label="Median lead time"
                                value="≥27d"
                                sub="Early warning target"
                                accentClass="border-t-emerald-500"
                            />
                        </div>

                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-2">
                                <div>
                                    <CardTitle>
                                        ML Readiness Assessment
                                    </CardTitle>

                                    <p className="text-xs text-muted-foreground mt-1">
                                        0 / 6 validation criteria confirmed ·
                                        Architecture A remains default until all gates pass.
                                    </p>
                                </div>

                                <Badge variant="medium">
                                    Awaiting validation
                                </Badge>
                            </CardHeader>

                            <CardContent className="space-y-1">
                                {[
                                    ['Precision', '≥ 10%'],
                                    ['Recall', '≥ 20%'],
                                    ['Median warning lead time', '≥ 27 days'],
                                    ['Precision@K', 'Above rules baseline at equal K'],
                                    ['Manager actionability', '≥ 70%'],
                                    ['Review capacity', '≤ 420 / month'],
                                ].map(([name, target]) => (
                                    <div
                                        key={name}
                                        className="flex items-center justify-between gap-3 py-3 border-b border-border/70 last:border-b-0"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span className="h-8 w-8 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 grid place-items-center shrink-0">
                                                <Clock className="h-4 w-4" />
                                            </span>

                                            <div>
                                                <div className="text-sm font-bold text-foreground">
                                                    {name}
                                                </div>

                                                <div className="text-xs text-muted-foreground">
                                                    Target: {target}
                                                </div>
                                            </div>
                                        </div>

                                        <Badge variant="medium">
                                            Pending
                                        </Badge>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    Historical rule-based baseline
                                </CardTitle>
                            </CardHeader>

                            <CardContent>
                                <AnimatedBar
                                    label="Precision"
                                    value={5.96}
                                    colorClass="bg-sky-600"
                                />

                                <AnimatedBar
                                    label="Recall"
                                    value={20.29}
                                    colorClass="bg-cyan-500"
                                />

                                <p className="mt-2 text-xs text-muted-foreground">
                                    Previous EDA baseline; frozen chronological test re-evaluation required (I5).
                                </p>
                            </CardContent>
                        </Card>
                    </>
                )}
            </motion.div>
        </div>
    );
}
