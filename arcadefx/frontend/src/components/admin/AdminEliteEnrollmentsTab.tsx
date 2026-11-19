import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Award, Plus, RefreshCw, Search, ShieldCheck, DollarSign, CheckCircle2 } from 'lucide-react';

export const AdminEliteEnrollmentsTab: React.FC = () => {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    memberName: '',
    idPassportNumber: '',
    phone: '',
    email: '',
    country: 'Kenya',
    investmentAmount: '5000',
    currency: 'USD',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadEnrollments = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/admin/elite-enrollments');
      setEnrollments(res.enrollments || []);
    } catch (err) {
      console.warn('Failed to load elite enrollments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollments();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.memberName || !formData.email || !formData.investmentAmount) return;
    try {
      setIsSubmitting(true);
      await (api as any).request('/admin/elite-enrollments', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setShowModal(false);
      setFormData({
        memberName: '',
        idPassportNumber: '',
        phone: '',
        email: '',
        country: 'Kenya',
        investmentAmount: '5000',
        currency: 'USD',
        notes: ''
      });
      loadEnrollments();
    } catch (err: any) {
      alert(`Failed to enroll elite member: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = enrollments.filter(e => {
    const q = search.toLowerCase();
    const matchesSearch = (e.member_name || '').toLowerCase().includes(q) ||
                          (e.email || '').toLowerCase().includes(q) ||
                          (e.id_passport_number || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || (e.status || '').toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const activeCount = enrollments.filter(e => (e.status || '').toLowerCase() === 'active').length;
  const totalCapital = enrollments.reduce((acc, curr) => acc + (parseFloat(curr.investment_amount) || 0), 0);

  return (
    <div className="space-y-4">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <span className="text-[10px] text-content-muted uppercase tracking-wider block">Active Elite Members</span>
            <span className="text-2xl font-mono font-bold text-amber-400 mt-1 block">{activeCount}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400">
            <Award className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <span className="text-[10px] text-content-muted uppercase tracking-wider block">Allocated Capital</span>
            <span className="text-2xl font-mono font-bold text-emerald-400 mt-1 block">
              ${totalCapital.toLocaleString()}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
          <div>
            <span className="text-[10px] text-content-muted uppercase tracking-wider block">Total Enrollments</span>
            <span className="text-2xl font-mono font-bold text-brand-400 mt-1 block">{enrollments.length}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-brand-500/10 text-brand-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-content-muted" />
            <input
              type="text"
              placeholder="Search member, email, passport ID..."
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
            <option value="active">Active Only</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Grant Elite Plan</span>
          </button>
          <button
            onClick={loadEnrollments}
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
                <th className="py-2.5 px-3">Member</th>
                <th className="py-2.5 px-3">Passport / ID</th>
                <th className="py-2.5 px-3">Capital USD</th>
                <th className="py-2.5 px-3">Cycle Term</th>
                <th className="py-2.5 px-3">Terms Version</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-content-muted">
                    Loading Elite members...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-content-muted">
                    No Elite Circle enrollments recorded.
                  </td>
                </tr>
              ) : (
                filtered.map(e => (
                  <tr key={e.id} className="hover:bg-surface-secondary/30 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-content-primary">{e.member_name}</div>
                      <div className="text-[10px] text-content-muted">{e.email} &bull; {e.phone || 'No phone'}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-content-secondary">
                      {e.id_passport_number || 'VERIFIED'}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-400">
                      ${parseFloat(e.investment_amount || 0).toLocaleString()} {e.currency || 'USD'}
                    </td>
                    <td className="py-2.5 px-3 text-[10px] text-content-secondary">
                      <div>Start: {e.investment_start_date ? new Date(e.investment_start_date).toLocaleDateString() : '--'}</div>
                      <div className="text-content-muted">Est. Cycle: {e.expected_cycle_completion_date ? new Date(e.expected_cycle_completion_date).toLocaleDateString() : '--'}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-surface-secondary text-content-secondary border border-border">
                        v{e.terms_version || '1.0'} &bull; Signed
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        (e.status || '').toLowerCase() === 'active'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-emerald-500/15 text-emerald-400'
                      }`}>
                        {e.status || 'Active'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grant Elite Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <Award className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-content-primary">Grant BM Elite Trading Circle Membership</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Member Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.memberName}
                  onChange={e => setFormData({ ...formData, memberName: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">ID / Passport Number</label>
                  <input
                    type="text"
                    required
                    value={formData.idPassportNumber}
                    onChange={e => setFormData({ ...formData, idPassportNumber: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Country</label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={e => setFormData({ ...formData, country: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Investment Capital (USD)</label>
                <input
                  type="number"
                  min="500"
                  step="100"
                  required
                  value={formData.investmentAmount}
                  onChange={e => setFormData({ ...formData, investmentAmount: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Notes / Legal Reference</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Cycle terms, bank reference, or authorization notes..."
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
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold disabled:opacity-50"
                >
                  {isSubmitting ? 'Recording...' : 'Grant Elite Membership'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
