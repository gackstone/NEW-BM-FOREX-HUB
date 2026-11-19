import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { LineChart, Plus, Trash2, RefreshCw, CheckCircle2, Search } from 'lucide-react';

export const AdminIndicatorsTab: React.FC = () => {
  const [entitlements, setEntitlements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    tradingviewUsername: '',
    indicatorName: 'BM_Quantum_Edge',
    durationDays: '90',
    targetUserId: ''
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/admin/indicators');
      setEntitlements(res.entitlements || []);
    } catch (err) {
      console.warn('Failed to load indicators:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tradingviewUsername) return;
    try {
      setIsSubmitting(true);
      await (api as any).request('/admin/indicators/grant', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setShowModal(false);
      setFormData({ tradingviewUsername: '', indicatorName: 'BM_Quantum_Edge', durationDays: '90', targetUserId: '' });
      loadData();
    } catch (err: any) {
      alert(`Grant failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke indicator entitlement?')) return;
    try {
      await (api as any).request(`/admin/indicators/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(`Revocation failed: ${err.message}`);
    }
  };

  const filtered = entitlements.filter(e => {
    const q = search.toLowerCase();
    return (e.tradingview_username || '').toLowerCase().includes(q) ||
           (e.user_email || '').toLowerCase().includes(q) ||
           (e.indicator_name || '').toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-content-primary">TradingView Pine Script Indicators</h3>
          <p className="text-xs text-content-muted mt-0.5">
            Manage invite-only access to BM Quantum Edge algorithmic indicators directly on TradingView.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Grant TV Access</span>
          </button>
          <button
            onClick={loadData}
            className="p-1.5 rounded-lg bg-surface-secondary border border-border text-content-muted hover:text-content-primary"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3 rounded-xl border border-border bg-surface flex items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-content-muted" />
          <input
            type="text"
            placeholder="Search TradingView username, email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary placeholder:text-content-muted outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-secondary/40 text-content-muted font-medium">
                <th className="py-2.5 px-3">TradingView Username</th>
                <th className="py-2.5 px-3">Trader Email</th>
                <th className="py-2.5 px-3">Indicator Script</th>
                <th className="py-2.5 px-3">Expires At</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-content-muted">Loading indicator entitlements...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-content-muted">No indicator entitlements recorded.</td>
                </tr>
              ) : (
                filtered.map(ent => (
                  <tr key={ent.id} className="hover:bg-surface-secondary/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-brand-400">
                      @{ent.tradingview_username}
                    </td>
                    <td className="py-2.5 px-3 text-content-secondary">
                      {ent.user_email || 'Direct TV Allocation'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-brand-500/10 text-brand-400 font-mono">
                        {ent.indicator_name}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-content-muted">
                      {ent.expires_at ? new Date(ent.expires_at).toLocaleDateString() : 'Lifetime'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400">
                        Active Access
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        onClick={() => handleRevoke(ent.id)}
                        className="p-1 rounded text-content-muted hover:text-red-400"
                        title="Revoke access"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grant Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-content-primary">Grant TradingView Script Entitlement</h3>
              <button onClick={() => setShowModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleGrant} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">TradingView Username</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-content-muted font-mono text-xs">@</span>
                  <input
                    type="text"
                    required
                    placeholder="tradingview_user"
                    value={formData.tradingviewUsername}
                    onChange={e => setFormData({ ...formData, tradingviewUsername: e.target.value.replace(/^@/, '') })}
                    className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary font-mono outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Indicator Plan / Script</label>
                <select
                  value={formData.indicatorName}
                  onChange={e => setFormData({ ...formData, indicatorName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                >
                  <option value="BM_Quantum_Edge">BM Quantum Edge (Institutional Algorithm)</option>
                  <option value="BM_Liquidity_SMC">BM Liquidity & SMC Engine</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Entitlement Duration</label>
                <select
                  value={formData.durationDays}
                  onChange={e => setFormData({ ...formData, durationDays: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                >
                  <option value="30">30 Days (Monthly Access)</option>
                  <option value="90">90 Days (Quarterly Plan)</option>
                  <option value="180">180 Days (Bi-Annual Plan)</option>
                  <option value="365">365 Days (Annual Plan)</option>
                  <option value="3650">Lifetime Access (10 Years)</option>
                </select>
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 rounded-lg bg-surface-secondary text-xs">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-3.5 py-1.5 rounded-lg bg-brand-500 text-white text-xs font-semibold">
                  {isSubmitting ? 'Granting...' : 'Grant Entitlement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
