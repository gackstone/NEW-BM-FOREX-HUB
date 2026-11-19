import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Zap, Plus, RefreshCw, TrendingUp, TrendingDown, Trash2, CheckCircle2 } from 'lucide-react';

export const AdminSignalsTab: React.FC = () => {
  const [signals, setSignals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    symbol: 'XAUUSD',
    direction: 'BUY',
    entryPrice: '',
    stopLoss: '',
    takeProfit1: '',
    takeProfit2: '',
    timeframe: 'H1',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadSignals = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/admin/signals');
      setSignals(res.signals || []);
    } catch (err) {
      console.warn('Failed to load signals:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSignals();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.entryPrice || !formData.stopLoss || !formData.takeProfit1) return;
    try {
      setIsSubmitting(true);
      await (api as any).request('/admin/signals', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setShowModal(false);
      setFormData({
        symbol: 'XAUUSD',
        direction: 'BUY',
        entryPrice: '',
        stopLoss: '',
        takeProfit1: '',
        takeProfit2: '',
        timeframe: 'H1',
        notes: ''
      });
      loadSignals();
    } catch (err: any) {
      alert(`Failed to broadcast signal: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatus = async (id: string, status: string) => {
    try {
      await (api as any).request(`/admin/signals/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      loadSignals();
    } catch (err: any) {
      alert(`Status update failed: ${err.message}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this signal?')) return;
    try {
      await (api as any).request(`/admin/signals/${id}`, { method: 'DELETE' });
      loadSignals();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const activeCount = signals.filter(s => s.status === 'ACTIVE').length;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-content-primary">Trading Signals & Market Forecasts</h3>
          <p className="text-xs text-content-muted mt-0.5">
            Broadcast institutional market setups, stop losses, and multi-tier take profit targets directly to active trader terminals.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Broadcast Signal</span>
          </button>
          <button
            onClick={loadSignals}
            className="p-1.5 rounded-lg bg-surface-secondary border border-border text-content-muted hover:text-content-primary transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {isLoading ? (
          <div className="col-span-full py-8 text-center text-content-muted">Loading signals...</div>
        ) : signals.length === 0 ? (
          <div className="col-span-full py-8 text-center text-content-muted">No active trading signals broadcasted yet.</div>
        ) : (
          signals.map(s => (
            <div key={s.id} className="p-4 rounded-xl border border-border bg-surface space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-mono font-bold text-content-primary">{s.symbol}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    s.direction === 'BUY' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                  }`}>
                    {s.direction}
                  </span>
                  <span className="text-[10px] font-mono text-content-muted">({s.timeframe || 'H1'})</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  s.status === 'ACTIVE'
                    ? 'bg-brand-500/15 text-brand-400 animate-pulse'
                    : s.status === 'HIT_TP'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : s.status === 'HIT_SL'
                    ? 'bg-red-500/15 text-red-400'
                    : 'bg-content-muted/20 text-content-muted'
                }`}>
                  {s.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-surface-secondary border border-border text-xs font-mono">
                <div>
                  <span className="text-[9px] text-content-muted uppercase block">Entry</span>
                  <span className="text-content-primary font-bold">{s.entry_price}</span>
                </div>
                <div>
                  <span className="text-[9px] text-red-400 uppercase block">SL</span>
                  <span className="text-red-400 font-bold">{s.stop_loss}</span>
                </div>
                <div>
                  <span className="text-[9px] text-emerald-400 uppercase block">TP 1</span>
                  <span className="text-emerald-400 font-bold">{s.take_profit_1}</span>
                </div>
              </div>

              {s.notes && (
                <p className="text-[11px] text-content-secondary leading-snug line-clamp-2">
                  {s.notes}
                </p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-border text-[10px] text-content-muted">
                <span>By {s.dispatched_by || 'Admin'} &bull; {new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <div className="flex items-center space-x-1">
                  {s.status === 'ACTIVE' && (
                    <>
                      <button
                        onClick={() => handleStatus(s.id, 'HIT_TP')}
                        className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 font-medium"
                      >
                        Hit TP
                      </button>
                      <button
                        onClick={() => handleStatus(s.id, 'HIT_SL')}
                        className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 hover:bg-red-500/30 font-medium"
                      >
                        Hit SL
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="p-1 rounded text-content-muted hover:text-red-400"
                    title="Delete signal"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Broadcast Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400">
                  <Zap className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-content-primary">Broadcast Institutional Signal</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] text-content-muted block mb-1">Trading Pair / Symbol</label>
                  <input
                    type="text"
                    required
                    value={formData.symbol}
                    onChange={e => setFormData({ ...formData, symbol: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary font-mono uppercase outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Direction</label>
                  <select
                    value={formData.direction}
                    onChange={e => setFormData({ ...formData, direction: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  >
                    <option value="BUY">BUY</option>
                    <option value="SELL">SELL</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Entry Price</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.entryPrice}
                    onChange={e => setFormData({ ...formData, entryPrice: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary font-mono outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-red-400 block mb-1">Stop Loss</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.stopLoss}
                    onChange={e => setFormData({ ...formData, stopLoss: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary font-mono outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-emerald-400 block mb-1">Take Profit 1</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.takeProfit1}
                    onChange={e => setFormData({ ...formData, takeProfit1: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary font-mono outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Take Profit 2 (Optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.takeProfit2}
                    onChange={e => setFormData({ ...formData, takeProfit2: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary font-mono outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Timeframe</label>
                  <select
                    value={formData.timeframe}
                    onChange={e => setFormData({ ...formData, timeframe: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  >
                    <option value="M15">M15</option>
                    <option value="H1">H1</option>
                    <option value="H4">H4</option>
                    <option value="D1">D1</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Strategy Confluence & Notes</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="e.g. Liquidity sweep of Asian High + FVG retest confluence..."
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 resize-none"
                />
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-surface-secondary text-content-secondary hover:text-content-primary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-3.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {isSubmitting ? 'Broadcasting...' : 'Broadcast to Fleet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
