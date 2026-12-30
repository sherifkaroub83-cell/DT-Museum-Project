import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type {
  BookingStepUpdate,
  ConfirmPaymentResponse,
  CreateHoldResponse,
  PublicTicket,
} from '../../shared/types.ts';
import {
  BookingFormWidget,
  TestPaymentWidget,
  TicketCardWidget,
} from '../components/BookingFlowWidgets.tsx';
import { DeskPanel } from '../components/DeskPanel.tsx';
import { GatePanel } from '../components/GatePanel.tsx';
import { ResultsPanel } from '../components/ResultsPanel.tsx';
import { StaffShell } from '../components/StaffShell.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

export function GatePage() {
  return (
    <StaffShell title="Gate ticket check">
      <GatePanel />
    </StaffShell>
  );
}

export function DeskPage() {
  return (
    <StaffShell title="Ticket desk">
      <DeskPanel />
    </StaffShell>
  );
}

export function ResultsPage() {
  return (
    <StaffShell title="Live results" requireManager>
      <ResultsPanel />
    </StaffShell>
  );
}

const SEVEN_STEPS: Array<{ step: 1 | 2 | 3 | 4 | 5 | 6 | 7; title: string }> = [
  { step: 1, title: 'Check free places' },
  { step: 2, title: 'Hold places for 10 minutes' },
  { step: 3, title: 'Ask for test payment' },
  { step: 4, title: 'Create one ticket code' },
  { step: 5, title: 'Show the ticket page' },
  { step: 6, title: 'Record the sale' },
  { step: 7, title: 'Update free places and results' },
];

type DemoPhoneStage =
  | { kind: 'booking' }
  | { kind: 'payment'; holdId: string }
  | { kind: 'ticket'; ticket: PublicTicket };

export function DemoPage() {
  const { lang, isRtl } = useLanguage();
  const [phoneStage, setPhoneStage] = useState<DemoPhoneStage>({ kind: 'booking' });
  const [stepStates, setStepStates] = useState<Record<number, BookingStepUpdate>>({});
  const [rightTab, setRightTab] = useState<'gate' | 'desk' | 'results'>('gate');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [lastIssuedCode, setLastIssuedCode] = useState<string>('');

  const bumpRefresh = () => setRefreshSignal((n) => n + 1);

  const applySteps = (updates: BookingStepUpdate[], resetFirst = false) => {
    setStepStates((prev) => {
      const next = resetFirst ? {} : { ...prev };
      for (const u of updates) {
        next[u.step] = u;
      }
      return next;
    });
  };

  const handleHoldCreated = (res: CreateHoldResponse) => {
    applySteps(res.steps, true);
    setPhoneStage({ kind: 'payment', holdId: res.holdId });
    bumpRefresh();
  };

  const handleHoldFailed = (steps: BookingStepUpdate[]) => {
    applySteps(steps, true);
    bumpRefresh();
  };

  const handlePaymentApproved = (res: ConfirmPaymentResponse) => {
    applySteps(res.steps, false);
    if (res.ticket) {
      setPhoneStage({ kind: 'ticket', ticket: res.ticket });
      setLastIssuedCode(res.ticket.code);
    }
    bumpRefresh();
  };

  const handlePaymentRefusedOrExpired = (res: ConfirmPaymentResponse) => {
    applySteps(res.steps, false);
    bumpRefresh();
  };

  const resetPhone = () => {
    setPhoneStage({ kind: 'booking' });
    setStepStates({});
    bumpRefresh();
  };

  return (
    <StaffShell title="Classroom demo" requireManager wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold text-[#10282c]">
            Classroom demo — end-to-end live view
          </h1>
          <p className="text-sm text-neutral-600">
            Visitor phone, seven server steps, and staff tools that share the same live test data.
          </p>
        </div>

        {/* Three columns on wide screens */}
        <div className="grid grid-cols-1 xl:grid-cols-[380px_300px_1fr] gap-6 items-start">
          {/* Column 1: Visitor phone */}
          <section
            aria-label="Visitor phone"
            className="rounded-2xl border-2 border-neutral-300 bg-white overflow-hidden shadow-sm"
          >
            <div dir={isRtl ? 'rtl' : 'ltr'} lang={lang}>
              <VisitorHeader compact onHomeClick={resetPhone} />
              <div className="p-4">
                {phoneStage.kind === 'booking' && (
                  <BookingFormWidget
                    onHoldCreated={handleHoldCreated}
                    onStepFailure={handleHoldFailed}
                    refreshSignal={refreshSignal}
                  />
                )}
                {phoneStage.kind === 'payment' && (
                  <TestPaymentWidget
                    holdId={phoneStage.holdId}
                    onApproved={handlePaymentApproved}
                    onRefusedOrExpired={handlePaymentRefusedOrExpired}
                    onBackToBooking={resetPhone}
                  />
                )}
                {phoneStage.kind === 'ticket' && (
                  <TicketCardWidget
                    ticket={phoneStage.ticket}
                    onBookAnother={resetPhone}
                  />
                )}
              </div>
            </div>
          </section>

          {/* Column 2: Seven automatic steps joined by a vertical line */}
          <section
            aria-label="Seven booking steps"
            className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#10282c]">7 automatic steps</h2>
              {Object.keys(stepStates).length > 0 && (
                <button
                  type="button"
                  onClick={resetPhone}
                  className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#0d6b76] hover:bg-[#eef6f7]"
                >
                  Reset
                </button>
              )}
            </div>

            <ol className="relative space-y-0">
              {SEVEN_STEPS.map((item, index) => {
                const state = stepStates[item.step];
                const isDone = state?.status === 'done';
                const isFailed = state?.status === 'failed';
                const isLast = index === SEVEN_STEPS.length - 1;

                return (
                  <li key={item.step} className="relative flex gap-3 pb-5 last:pb-0">
                    {/* Vertical connector line */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[17px] top-9 bottom-0 w-0.5 ${
                          isDone
                            ? 'bg-[#0d6b76]'
                            : isFailed
                              ? 'bg-[#e8604a]'
                              : 'bg-neutral-200'
                        }`}
                      />
                    )}

                    {/* Numbered / tick / cross circle */}
                    <span
                      className={`relative z-10 w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-sm font-bold border-2 transition-colors ${
                        isDone
                          ? 'bg-[#0d6b76] border-[#0d6b76] text-white'
                          : isFailed
                            ? 'bg-[#e8604a] border-[#e8604a] text-white'
                            : 'bg-white border-neutral-300 text-neutral-700'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-5 h-5" aria-label="Done" />
                      ) : isFailed ? (
                        <X className="w-5 h-5" aria-label="Failed" />
                      ) : (
                        item.step
                      )}
                    </span>

                    <div className="pt-1 space-y-1 min-w-0">
                      <p className="text-base font-semibold text-[#10282c] leading-snug">
                        {item.title}
                      </p>
                      <p
                        className={`text-sm leading-snug ${
                          isFailed
                            ? 'text-[#8f2616] font-medium'
                            : isDone
                              ? 'text-[#0d6b76]'
                              : 'text-neutral-500'
                        }`}
                      >
                        {state?.detail ?? 'Waiting…'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Column 3: Staff Gate, Desk, and Results as tabs */}
          <section
            aria-label="Staff live tools"
            className="rounded-2xl border border-neutral-200 bg-white overflow-hidden"
          >
            <div
              role="tablist"
              aria-label="Staff panels"
              className="flex border-b border-neutral-200 bg-neutral-50 p-2 gap-2"
            >
              {(
                [
                  { id: 'gate', label: 'Gate' },
                  { id: 'desk', label: 'Desk' },
                  { id: 'results', label: 'Results' },
                ] as const
              ).map((tab) => {
                const active = rightTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRightTab(tab.id)}
                    className={`flex-1 min-h-[44px] rounded-xl text-base font-semibold transition-colors ${
                      active
                        ? 'bg-[#0d6b76] text-white'
                        : 'bg-white text-[#10282c] border border-neutral-200 hover:border-[#0d6b76]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {rightTab === 'gate' && (
                <GatePanel
                  embedded
                  prefillCode={lastIssuedCode}
                  onAfterCheck={bumpRefresh}
                />
              )}
              {rightTab === 'desk' && (
                <DeskPanel
                  refreshSignal={refreshSignal}
                  onSaleRecorded={bumpRefresh}
                />
              )}
              {rightTab === 'results' && (
                <ResultsPanel
                  refreshSignal={refreshSignal}
                  onDataReplaced={bumpRefresh}
                />
              )}
            </div>
          </section>
        </div>
      </div>
    </StaffShell>
  );
}
