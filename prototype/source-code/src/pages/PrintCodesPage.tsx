import React, { useCallback, useEffect, useState } from 'react';
import { Printer, RefreshCw } from 'lucide-react';
import type { HuntPrintCodesResponse, HuntWallCodePrintItem } from '../../shared/types.ts';
import { QrCodeBox } from '../components/QrCodeBox.tsx';
import { StaffShell } from '../components/StaffShell.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';

function PrintCodesInner() {
  const { getIdToken } = useAuth();
  const [data, setData] = useState<HuntPrintCodesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingDemo, setTogglingDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCodes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await api.getHuntPrintCodes(token);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load wall codes.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadCodes();
  }, [loadCodes]);

  const handleToggleDemoMode = async () => {
    if (!data || togglingDemo) return;
    setTogglingDemo(true);
    setError(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const updated = await api.setHuntDemoMode(token, !data.demoMode);
      setData((prev) => (prev ? { ...prev, demoMode: updated.demoMode } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update demo mode.');
    } finally {
      setTogglingDemo(false);
    }
  };

  // Group into pairs of 2 per A4 sheet (6 artworks -> 3 A4 pages)
  const pairs: HuntWallCodePrintItem[][] = [];
  if (data) {
    for (let i = 0; i < data.codes.length; i += 2) {
      pairs.push(data.codes.slice(i, i + 2));
    }
  }

  return (
    <div className="space-y-6">
      {/* Screen-only toolbar */}
      <div className="print:hidden rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#10282c]">
              Art Hunt Wall Codes (A4 Print)
            </h1>
            <p className="text-sm text-neutral-600 mt-0.5">
              Six random wall codes arranged two per A4 page. Place each card beside its artwork.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadCodes()}
              disabled={loading}
              className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!data}
              className="min-h-[44px] px-5 rounded-xl bg-[#0d6b76] text-sm font-semibold text-white hover:bg-[#09525b] inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Print A4 sheets</span>
            </button>
          </div>
        </div>

        {data && (
          <div className="pt-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-neutral-700">
              <span className="font-semibold text-[#10282c]">Classroom demo mode: </span>
              <span className={data.demoMode ? 'font-bold text-[#e8604a]' : 'font-semibold text-neutral-600'}>
                {data.demoMode ? 'ON (button replaces scanning; games not counted)' : 'OFF (visitors must scan or type wall codes)'}
              </span>
            </div>
            <button
              type="button"
              disabled={togglingDemo}
              onClick={() => void handleToggleDemoMode()}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors ${
                data.demoMode
                  ? 'border border-[#e8604a] text-[#8f2616] bg-[#fef2f0] hover:bg-[#fde4df]'
                  : 'border border-[#0d6b76] text-[#0d6b76] bg-[#eef6f7] hover:bg-[#dceeef]'
              }`}
            >
              {togglingDemo
                ? 'Updating…'
                : data.demoMode
                  ? 'Turn off Demo mode'
                  : 'Turn on Demo mode'}
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-sm text-[#8f2616]"
          >
            {error}
          </div>
        )}
      </div>

      {loading && !data ? (
        <p className="text-base text-neutral-600 print:hidden">Loading wall codes…</p>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {pairs.map((pair, pageIdx) => (
            <section
              key={pageIdx}
              className="print-a4-sheet grid grid-cols-1 gap-6 print:gap-8"
              aria-label={`A4 sheet ${pageIdx + 1}`}
            >
              {pair.map((item) => (
                <article
                  key={item.artworkId}
                  className="print-code-card rounded-2xl border-2 border-[#0d6b76] bg-white p-6 flex flex-col sm:flex-row print:flex-row items-center justify-between gap-6"
                >
                  <div className="space-y-3 text-center sm:text-start print:text-start flex-1">
                    <p className="text-sm font-bold uppercase tracking-wider text-[#0d6b76]">
                      Art Hunt · Stop {item.stop} of 6
                    </p>
                    <h2 className="text-2xl font-bold text-[#10282c]">
                      {item.artworkTitle.en}
                    </h2>
                    <p dir="rtl" className="text-xl font-bold text-[#10282c]">
                      {item.artworkTitle.ar}
                    </p>
                    <div className="pt-2">
                      <p className="text-xs uppercase tracking-wider text-neutral-500">
                        Wall code / رمز اللوحة
                      </p>
                      <p className="text-4xl font-extrabold tracking-[0.22em] text-[#0d6b76] ltr-isolate mt-1">
                        {item.code}
                      </p>
                    </div>
                    <p className="text-xs text-neutral-500 pt-1">
                      Art Museum · متحف الفنون — Scan QR or type the code at /play
                    </p>
                  </div>

                  <div className="shrink-0">
                    <QrCodeBox code={item.code} size={184} />
                  </div>
                </article>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrintCodesPage() {
  return (
    <StaffShell title="Print Wall Codes" requireManager>
      <PrintCodesInner />
    </StaffShell>
  );
}
