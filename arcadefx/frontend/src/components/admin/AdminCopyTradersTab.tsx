import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Layers, Plus, RefreshCw, Search, ShieldCheck, CheckCircle2, XCircle, Clock } from 'lucide-react';

export const AdminCopyTradersTab: React.FC = () => {
  const [copyTraders, setCopyTraders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    brokerName: '',
    mt5Login: '',
    mt5Password: '',
    mt5Server: '',
    plan: 'copytrading',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadTraders = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/admin/copy-traders');
      setCopyTraders(res.copyTraders || []);
    } catch (err) {
      console.warn('Failed to load copy traders:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTraders();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email) return;
    try {
      setIsSubmitting(true);
      await (api as any).request('/admin/copy-traders', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setShowModal(false);
      setFormData({ fullName: '', email: '', brokerName: '', mt5Login: '', mt5Password: '', mt5Server: '', plan: 'copytrading', notes: '' });
      loadTraders();
    } catch (err: any) {
      alert(`Failed to grant copy trading: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await (api as any).request(`/admin/copy-traders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      loadTraders();
    } catch (err: any) {
      alert(`Status update failed: ${err.message}`);
    }
  };

  const filtered = copyTraders.filter(t => {
    const q = search.toLowerCase();
    const matchesSearch = (t.full_name || '').toLowerCase().includes(q) ||
                          (t.email || '').toLowerCase().includes(q) ||
                          (t.broker_name || '').toLowerCase().includes(q) ||
                          (t.mt5_login || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || (t.status || '').toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const activeCount = copyTraders.filter(t => (t.status || '').toLowerCase() === 'active').length;
  const pendingCount = copyTraders.filter(t => (t.status || '').toLowerCase() === 'pending').length;

  return (
    <div className="space-y-4">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <span className="text-[10px] text-content-muted uppercase tracking-wider block">Active MT5 Connected</span>
            <span className="text-2xl font-mono font-bold text-emerald-400 mt-1 block">{activeCount}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <span className="text-[10px] text-content-muted uppercase tracking-wider block">Pending MT5 Setup</span>
            <span className="text-2xl font-mono font-bold text-amber-400 mt-1 block">{pendingCount}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <span className="text-[10px] text-content-muted uppercase tracking-wider block">Total Logged</span>
            <span className="text-2xl font-mono font-bold text-brand-400 mt-1 block">{copyTraders.length}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-brand-500/10 text-brand-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="p-4 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-content-muted" />
            <input
              type="text"
              placeholder="Search trader, email, broker, login..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary placeholder:text-content-muted outline-none focus:border-brand-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Grant Copy Trading</span>
          </button>
          <button
            onClick={loadTraders}
            className="p-1.5 rounded-lg bg-surface-secondary border border-border text-content-muted hover:text-content-primary transition-colors"
            title="Refresh list"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-secondary/40 text-content-muted font-medium">
                <th className="py-2.5 px-3">Trader</th>
                <th className="py-2.5 px-3">Plan</th>
                <th className="py-2.5 px-3">Broker & Server</th>
                <th className="py-2.5 px-3 font-mono">MT5 Login</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-content-muted">
                    Loading copy traders...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-content-muted">
                    No copy traders found matching filters.
                  </td>
                </tr>
              ) : (
                filtered.map(t => (
                  <tr key={t.id} className="hover:bg-surface-secondary/30 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-content-primary">{t.full_name || 'Anonymous Trader'}</div>
                      <div className="text-[10px] text-content-muted">{t.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-500/10 text-brand-400">
                        {t.subscription_plan || 'Copy Trading'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-content-secondary">
                      <div>{t.broker_name || 'Standard MT5'}</div>
                      <div className="text-[10px] text-content-muted font-mono">{t.mt5_server || 'Live Server'}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-content-primary">
                      {t.mt5_login || '--'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        (t.status || '').toLowerCase() === 'active'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : (t.status || '').toLowerCase() === 'pending'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-content-muted/20 text-content-muted'
                      }`}>
                        {t.status || 'Pending'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center space-x-1.5">
                        {t.status !== 'Active' && (
                          <button
                            onClick={() => handleStatusChange(t.id, 'Active')}
                            className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                          >
                            Activate
                          </button>
                        )}
                        {t.status !== 'Cancelled' && (
                          <button
                            onClick={() => handleStatusChange(t.id, 'Cancelled')}
                            className="px-2 py-0.5 rounded text-[10px] font-medium bg-red-500/20 text-red-300 hover:bg-red-500/30"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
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
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400">
                  <Layers className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-content-primary">Grant Copy Trading Plan</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Trader Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Trader Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Broker Name</label>
                  <input
                    type="text"
                    placeholder="e.g. IC Markets"
                    value={formData.brokerName}
                    onChange={e => setFormData({ ...formData, brokerName: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">MT5 Server</label>
                  <input
                    type="text"
                    placeholder="ICMarketsSC-Live01"
                    value={formData.mt5Server}
                    onChange={e => setFormData({ ...formData, mt5Server: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">MT5 Login</label>
                  <input
                    type="text"
                    value={formData.mt5Login}
                    onChange={e => setFormData({ ...formData, mt5Login: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Password (Investor/Master)</label>
                  <input
                    type="password"
                    value={formData.mt5Password}
                    onChange={e => setFormData({ ...formData, mt5Password: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Administrative Notes</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Optional deployment or account verification details..."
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
                  {isSubmitting ? 'Granting...' : 'Confirm Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
