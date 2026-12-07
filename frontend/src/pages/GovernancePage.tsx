import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
    clearLocalDecisionLog,
    fetchCases,
    fetchDecisionLog,
    getApiMode,
    getSimulateMlFailure,
    getSimulateSaveFailure,
    setSimulateMlFailure,
    setSimulateSaveFailure,
    submitDecision,
} from '@/api/client';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { SearchCommandDialog } from '@/components/visual/SearchCommandDialog';
import { OceanWaveLogo } from '@/components/visual/OceanWaveLogo';
import { ToastItem, ToastRegion } from '@/components/ui/toast';
import { OverviewPage } from '@/pages/OverviewPage';
import { PortfolioPage } from '@/pages/PortfolioPage';
import { RiskIntelligencePage } from '@/pages/RiskIntelligencePage';
import { Client360Page } from '@/pages/Client360Page';
import { InterventionsPage } from '@/pages/InterventionsPage';
import { EconomicsPage } from '@/pages/EconomicsPage';
import { GovernancePage } from '@/pages/GovernancePage';
import { AuditLogPage } from '@/pages/AuditLogPage';
import { ActionCode, CaseDetail, DecisionRecord, DecisionType, PageKey } from '@/types/api';

export default function App() {
    const [page, setPage] = useState<PageKey>('overview');
    const [cases, setCases] = useState<CaseDetail[]>([]);
    const [selectedCaseId, setSelectedCaseId] = useState<string>('');
    const [logs, setLogs] = useState<DecisionRecord[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [mlDown, setMlDown] = useState<boolean>(getSimulateMlFailure());
    const [saveFail, setSaveFail] = useState<boolean>(getSimulateSaveFailure());

    const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
        try {
            return localStorage.getItem('care-sidebar') === 'collapsed';
        } catch {
            return false;
        }
    });
    const [dark, setDark] = useState<boolean>(() => {
        try {
            return localStorage.getItem('care-theme') === 'dark';
        } catch {
            return false;
        }
    });
    const [waveKey, setWaveKey] = useState<number>(0);
    const [searchOpen, setSearchOpen] = useState<boolean>(false);
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const pushToast = useCallback((kind: ToastItem['kind'], title: string, detail: string) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev, { id, kind, title, detail }]);
        if (kind !== 'error') {
            const ms = kind === 'success' ? 4000 : 6000;
            setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, ms);
        }
    }, []);

    const dismissToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark);
        try {
            localStorage.setItem('care-theme', dark ? 'dark' : 'light');
        } catch {
            // ignore storage errors
        }
    }, [dark]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const loadAll = useCallback(
        async (showRefreshToast = false) => {
            try {
                if (showRefreshToast) setRefreshing(true);
                else setLoading(true);
                setLoadError(null);
                const [caseList, logList] = await Promise.all([fetchCases(), fetchDecisionLog()]);
                if (showRefreshToast) {
                    await new Promise((r) => setTimeout(r, 550));
                }
                setCases(caseList);
                setLogs(logList);
                setSelectedCaseId((prev) => (prev ? prev : (caseList[0]?.case_id ?? '')));
                if (showRefreshToast) {
                    pushToast('success', 'Workspace data refreshed', 'Snapshot synchronized cleanly.');
                }
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'Unable to load workspace data.';
                setLoadError(msg);
                pushToast('error', 'Data load error', msg);
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [pushToast]
    );

    useEffect(() => {
        loadAll(false);
    }, [loadAll]);

    const currentCase = useMemo(
        () => cases.find((c) => c.case_id === selectedCaseId) ?? cases[0],
        [cases, selectedCaseId]
    );

    function handleToggleTheme() {
        setDark((d) => !d);
        setWaveKey((k) => k + 1);
    }

    function handleToggleSidebar() {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem('care-sidebar', next ? 'collapsed' : 'expanded');
            } catch {
                // ignore
            }
            return next;
        });
    }

    function handleOpenCase(c: CaseDetail) {
        setSelectedCaseId(c.case_id);
        setPage('case360');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function handleToggleMlFailure() {
        const next = !mlDown;
        setMlDown(next);
        await setSimulateMlFailure(next);
        await loadAll(false);
        pushToast(
            next ? 'warning' : 'success',
            next ? 'Model unavailable simulated' : 'ML fallback simulation reset',
            next
                ? 'Rule-based fallback (Architecture A) active.'
                : 'Default workspace scoring state restored.'
        );
    }

    function handleToggleSaveFailure() {
        const next = !saveFail;
        setSaveFail(next);
        setSimulateSaveFailure(next);
        pushToast(
            next ? 'warning' : 'success',
            next ? 'Save failure simulation enabled' : 'Save failure simulation disabled',
            next
                ? 'Decision submissions will simulate persistence failure.'
                : 'Decision persistence restored.'
        );
    }

    async function handleSubmitDecision(
        decision: DecisionType,
        actionCode: ActionCode,
        comment?: string
    ): Promise<boolean> {
        if (!currentCase) return false;
        try {
            const saved = await submitDecision(currentCase, {
                decision,
                action_code: actionCode,
                actor:
                    currentCase.assigned_manager === 'Unassigned'
                        ? 'RM-07 (stand-in)'
                        : currentCase.assigned_manager,
                comment,
            });
            const updated = await fetchDecisionLog();
            setLogs(updated);
            pushToast(
                decision === 'ESCALATE_MANUAL' ? 'warning' : 'success',
                decision === 'ESCALATE_MANUAL' ? 'Case escalated' : 'Decision recorded',
                `${saved.decision_id} · ${saved.action_code}`
            );
            return true;
        } catch (err) {
            pushToast(
                'error',
                'Decision not saved',
                err instanceof Error ? err.message : 'Persistence error. Please retry.'
            );
            return false;
        }
    }

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Sidebar
                page={page}
                onSelectPage={(p) => {
                    setPage(p);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                collapsed={sidebarCollapsed}
                onToggleCollapse={handleToggleSidebar}
                onToggleTheme={handleToggleTheme}
                waveKey={waveKey}
                apiMode={getApiMode()}
                mlDown={mlDown}
            />

            <motion.div
                initial={false}
                animate={{ paddingLeft: sidebarCollapsed ? 78 : 254 }}
                transition={{ duration: 0.3, ease: [0.22, 0.8, 0.25, 1] }}
                className="max-md:!pl-0 min-h-screen flex flex-col"
            >
                <div className="w-full max-w-[1480px] mx-auto px-4 sm:px-8 pb-12 flex-1">
                    <Topbar
                        page={page}
                        onSelectPage={setPage}
                        onOpenSearch={() => setSearchOpen(true)}
                        onRefresh={() => loadAll(true)}
                        refreshing={refreshing}
                        dark={dark}
                        onToggleTheme={handleToggleTheme}
                        mlDown={mlDown}
                    />

                    {loadError && (
                        <div className="mb-6 rounded-xl border border-rose-500/35 bg-rose-500/12 p-4 text-sm font-semibold text-rose-700 dark:text-rose-200">
                            {loadError}
                        </div>
                    )}

                    {loading ? (
                        <div className="min-h-[420px] grid place-items-center">
                            <div className="flex flex-col items-center gap-3 text-center">
                                <OceanWaveLogo loop className="w-16 h-16" />
                                <div className="text-sm font-bold text-foreground">Loading Atlant CARE…</div>
                                <div className="text-xs text-muted-foreground">
                                    Preparing retention workspace &amp; M3 economics
                                </div>
                            </div>
                        </div>
                    ) : (
                        <motion.div
                            key={page}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 0.8, 0.25, 1] }}
                        >
                            {page === 'overview' && (
                                <OverviewPage
                                    cases={cases}
                                    logsCount={logs.length}
                                    onOpenCase={handleOpenCase}
                                    onNavigate={setPage}
                                />
                            )}
                            {page === 'portfolio' && (
                                <PortfolioPage cases={cases} onOpenCase={handleOpenCase} />
                            )}
                            {page === 'risk' && (
                                <RiskIntelligencePage
                                    mlDown={mlDown}
                                    onToggleMlFailure={handleToggleMlFailure}
                                />
                            )}
                            {page === 'case360' && currentCase && (
                                <Client360Page
                                    cases={cases}
                                    currentCase={currentCase}
                                    onSelectCase={(c) => setSelectedCaseId(c.case_id)}
                                    onReviewIntervention={() => setPage('interventions')}
                                />
                            )}
                            {page === 'interventions' && currentCase && (
                                <InterventionsPage
                                    cases={cases}
                                    currentCase={currentCase}
                                    onSelectCase={(c) => setSelectedCaseId(c.case_id)}
                                    onSubmitDecision={handleSubmitDecision}
                                    onSimulateSaveError={() =>
                                        pushToast(
                                            'error',
                                            'Decision not saved',
                                            'Simulated save failure. No decision was recorded. Please retry.'
                                        )
                                    }
                                    onNavigate={setPage}
                                />
                            )}
                            {page === 'economics' && <EconomicsPage />}
                            {page === 'governance' && (
                                <GovernancePage
                                    mlDown={mlDown}
                                    saveFail={saveFail}
                                    onToggleMlFailure={handleToggleMlFailure}
                                    onToggleSaveFailure={handleToggleSaveFailure}
                                />
                            )}
                            {page === 'audit' && (
                                <AuditLogPage
                                    logs={logs}
                                    apiMode={getApiMode()}
                                    onClearLocal={() => {
                                        clearLocalDecisionLog();
                                        setLogs([]);
                                        pushToast('success', 'Local demo log cleared', 'Browser audit log emptied.');
                                    }}
                                />
                            )}
                        </motion.div>
                    )}

                    <footer className="mt-10 pt-4 border-t border-border/70 text-xs text-muted-foreground flex flex-wrap justify-between gap-2">
                        <span>ATLANT CARE · Case 02 / Team 7 · M3 Economics v1.0</span>
                        <span>Illustrative / stand-in data · Not connected to live bank core systems</span>
                    </footer>
                </div>
            </motion.div>

            <SearchCommandDialog
                open={searchOpen}
                onOpenChange={setSearchOpen}
                cases={cases}
                onSelectCase={handleOpenCase}
            />

            <ToastRegion toasts={toasts} onDismiss={dismissToast} />
        </div>
    );
}