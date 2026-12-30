import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCw,
  Save,
} from 'lucide-react';
import type { AdminShopItem } from '../../shared/types.ts';
import { ShopProductIllustration } from '../components/ShopProductIllustration.tsx';
import { StaffShell } from '../components/StaffShell.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';

function ShopAdminContent() {
  const { getIdToken } = useAuth();
  const [items, setItems] = useState<AdminShopItem[]>([]);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await api.getAdminShopItems(token);
      setItems(res.items);
      const nextDrafts: Record<string, string> = {};
      for (const item of res.items) {
        nextDrafts[item.id] = String(item.stock);
      }
      setStockDrafts(nextDrafts);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load shop items.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleSaveStock = async (item: AdminShopItem) => {
    const parsed = Number(stockDrafts[item.id]);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 9999) {
      setErrorMsg('Stock must be a whole number between 0 and 9999.');
      return;
    }
    setBusyId(item.id);
    setErrorMsg(null);
    setNotice(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const updated = await api.updateAdminShopItem(token, item.id, {
        stock: parsed,
      });
      setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
      setStockDrafts((prev) => ({ ...prev, [item.id]: String(updated.stock) }));
      setNotice(`Updated stock for ${updated.name.en} to ${updated.stock}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update stock.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleHidden = async (item: AdminShopItem) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setNotice(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const updated = await api.updateAdminShopItem(token, item.id, {
        hidden: !item.hidden,
      });
      setItems((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
      setNotice(
        updated.hidden
          ? `${updated.name.en} is now hidden from visitors.`
          : `${updated.name.en} is now visible in the shop.`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not update visibility.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#10282c]">Shop stock &amp; visibility</h1>
          <p className="text-sm text-neutral-600">
            Update stock or hide/show items. Sample prices are fixed in this version.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadItems()}
          className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#147a44] bg-[#eef8f2] px-4 py-3 text-base text-[#0e5630] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616] flex items-center gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-base text-neutral-600">
          Loading shop items…
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isBusy = busyId === item.id;
            const lowStock = item.stock < 5;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  item.hidden
                    ? 'border-neutral-200 bg-neutral-50 opacity-85'
                    : lowStock
                      ? 'border-[#e8604a]/40 bg-white'
                      : 'border-neutral-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ShopProductIllustration
                    itemId={item.id}
                    artworkId={item.artwork}
                    label={item.name.en}
                    className="w-20 h-16 shrink-0"
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#10282c]">
                        {item.name.en}
                      </h2>
                      {item.hidden && (
                        <span className="rounded-md bg-neutral-200 px-2 py-0.5 text-xs font-semibold text-neutral-700">
                          Hidden
                        </span>
                      )}
                      {lowStock && (
                        <span className="rounded-md bg-[#fef2f0] px-2 py-0.5 text-xs font-semibold text-[#8f2616]">
                          Below 5
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-neutral-600 tabular-nums">
                      Fixed price: <strong className="text-[#10282c]">EGP {item.priceEgp}</strong>{' '}
                      · Sold: {item.soldCount}
                      {item.heldCount > 0 ? ` · Held now: ${item.heldCount}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSaveStock(item);
                    }}
                    className="flex flex-wrap items-center gap-2.5"
                  >
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700">
                      <span>Stock</span>
                      <input
                        type="number"
                        min={0}
                        max={9999}
                        step={1}
                        value={stockDrafts[item.id] ?? String(item.stock)}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="w-24 min-h-[44px] rounded-xl border border-neutral-300 bg-white px-3 text-base font-semibold text-[#10282c] tabular-nums"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isBusy}
                      className="min-h-[44px] px-4 rounded-xl bg-[#0d6b76] text-sm font-semibold text-white hover:bg-[#09525b] disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Save stock</span>
                    </button>
                  </form>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleToggleHidden(item)}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      item.hidden
                        ? 'border-[#0d6b76] bg-[#eef6f7] text-[#0d6b76] hover:bg-[#dceeef]'
                        : 'border-neutral-300 bg-white text-[#10282c] hover:bg-neutral-50'
                    }`}
                  >
                    {item.hidden ? (
                      <>
                        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Show</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ShopAdminPage() {
  return (
    <StaffShell title="Shop stock & visibility" requireManager>
      <ShopAdminContent />
    </StaffShell>
  );
}
