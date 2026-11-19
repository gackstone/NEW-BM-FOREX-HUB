import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { MessageSquare, RefreshCw, Search, CheckCircle2, Clock, AlertCircle, FileText, Send, User } from 'lucide-react';

export const AdminContactsTab: React.FC = () => {
  const [contacts, setContacts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedInquiry, setSelectedInquiry] = useState<any | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  const loadContacts = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/admin/contacts');
      setContacts(res.contacts || []);
    } catch (err) {
      console.warn('Failed to load contact inquiries:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleUpdateStatus = async (id: string, status: string, notes?: string) => {
    try {
      setIsUpdating(true);
      await (api as any).request(`/admin/contacts/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes: notes || resolutionNotes || undefined })
      });
      setSelectedInquiry(null);
      setResolutionNotes('');
      loadContacts();
    } catch (err: any) {
      alert(`Failed to update inquiry: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase();
    const matchesSearch = (c.name || '').toLowerCase().includes(q) ||
                          (c.email || '').toLowerCase().includes(q) ||
                          (c.subject || '').toLowerCase().includes(q) ||
                          (c.message || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || (c.status || '').toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const pendingCount = contacts.filter(c => (c.status || '').toLowerCase() === 'new' || (c.status || '').toLowerCase() === 'pending').length;
  const resolvedCount = contacts.filter(c => (c.status || '').toLowerCase() === 'resolved').length;

  return (
    <div className="space-y-4">
      {/* Top Banner & Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-border bg-surface">
          <span className="text-[10px] text-content-muted uppercase tracking-wider block">Total Inquiries</span>
          <span className="text-xl font-mono font-bold text-content-primary mt-1 block">{contacts.length}</span>
          <span className="text-[10px] text-content-muted">Support tickets &amp; inquiries</span>
        </div>
        <div className="p-4 rounded-xl border border-border bg-surface">
          <span className="text-[10px] text-content-muted uppercase tracking-wider block">Pending Resolution</span>
          <span className="text-xl font-mono font-bold text-amber-400 mt-1 block">{pendingCount}</span>
          <span className="text-[10px] text-amber-500/80">Requires staff follow-up</span>
        </div>
        <div className="p-4 rounded-xl border border-border bg-surface">
          <span className="text-[10px] text-content-muted uppercase tracking-wider block">Resolved Inquiries</span>
          <span className="text-xl font-mono font-bold text-profit mt-1 block">{resolvedCount}</span>
          <span className="text-[10px] text-profit/80">Archived &amp; completed</span>
        </div>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-surface p-3 rounded-xl border border-border">
        <div className="flex items-center space-x-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-content-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search sender, email, subject, or message..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary placeholder-content-muted focus:outline-none focus:border-brand-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadContacts}
            disabled={isLoading}
            className="p-2 rounded-lg bg-surface-secondary hover:bg-surface border border-border text-content-muted hover:text-content-primary transition-colors"
            title="Refresh Inquiries"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-secondary/50 text-[11px] font-semibold text-content-muted uppercase tracking-wider border-b border-border">
              <tr>
                <th className="px-4 py-3">Sender Details</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Message Excerpt</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-[11px]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-content-muted">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-2 text-brand-400" />
                    Loading support inquiries...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-content-muted font-sans">
                    No contact inquiries found matching criteria.
                  </td>
                </tr>
              ) : (
                filtered.map(c => {
                  const isNew = (c.status || '').toLowerCase() === 'new' || (c.status || '').toLowerCase() === 'pending';
                  const isResolved = (c.status || '').toLowerCase() === 'resolved';

                  return (
                    <tr key={c.id} className="hover:bg-surface-secondary/40 transition-colors font-sans">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-content-primary">{c.name || 'Anonymous'}</div>
                        <div className="text-[10px] text-content-muted font-mono">{c.email}</div>
                        {c.phone && <div className="text-[10px] text-content-muted font-mono">{c.phone}</div>}
                      </td>
                      <td className="px-4 py-3 max-w-xs font-medium text-content-primary truncate">
                        {c.subject || 'General Inquiry'}
                      </td>
                      <td className="px-4 py-3 max-w-sm text-content-muted text-[11px] truncate">
                        {c.message}
                      </td>
                      <td className="px-4 py-3 text-content-muted whitespace-nowrap text-[10px] font-mono">
                        {c.created_at ? new Date(c.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isResolved
                              ? 'bg-profit-tint text-profit border border-profit-border/40'
                              : isNew
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                          }`}
                        >
                          {isResolved ? (
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                          ) : (
                            <Clock className="w-3 h-3 mr-1" />
                          )}
                          {c.status?.toUpperCase() || 'NEW'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            setSelectedInquiry(c);
                            setResolutionNotes(c.notes || '');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-surface-secondary hover:bg-surface border border-border text-content-primary text-xs font-semibold"
                        >
                          View &amp; Resolve
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inquiry Detail & Resolution Modal */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-brand-400" />
                <h3 className="text-base font-bold text-content-primary">Inquiry Details</h3>
              </div>
              <button
                onClick={() => setSelectedInquiry(null)}
                className="text-content-muted hover:text-content-primary text-lg"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-surface-secondary border border-border">
                <div>
                  <span className="text-[10px] text-content-muted uppercase block">Sender</span>
                  <span className="font-semibold text-content-primary">{selectedInquiry.name}</span>
                </div>
                <div>
                  <span className="text-[10px] text-content-muted uppercase block">Email</span>
                  <span className="font-mono text-content-primary">{selectedInquiry.email}</span>
                </div>
                {selectedInquiry.phone && (
                  <div>
                    <span className="text-[10px] text-content-muted uppercase block">Phone</span>
                    <span className="font-mono text-content-primary">{selectedInquiry.phone}</span>
                  </div>
                )}
                <div>
                  <span className="text-[10px] text-content-muted uppercase block">Received</span>
                  <span className="font-mono text-content-muted">
                    {selectedInquiry.created_at ? new Date(selectedInquiry.created_at).toLocaleString() : 'N/A'}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[10px] text-content-muted uppercase font-bold block mb-1">Subject</label>
                <div className="p-2.5 rounded-lg bg-surface-secondary border border-border font-medium text-content-primary">
                  {selectedInquiry.subject || 'No Subject'}
                </div>
              </div>

              <div>
                <label className="text-[10px] text-content-muted uppercase font-bold block mb-1">Message</label>
                <div className="p-3 rounded-lg bg-surface-secondary border border-border text-content-secondary max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                  {selectedInquiry.message}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-content-muted uppercase font-bold block">Resolution Notes / Action Taken</label>
                <textarea
                  value={resolutionNotes}
                  onChange={e => setResolutionNotes(e.target.value)}
                  placeholder="Record support resolution notes, email response sent, or internal remarks..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-border">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleUpdateStatus(selectedInquiry.id, 'IN_PROGRESS')}
                  className="px-3 py-1.5 rounded-lg border border-border bg-surface-secondary hover:bg-surface text-content-primary text-xs font-semibold"
                >
                  Mark In Progress
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="px-3 py-1.5 rounded-lg border border-border text-content-muted hover:text-content-primary text-xs"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleUpdateStatus(selectedInquiry.id, 'RESOLVED')}
                  className="px-4 py-1.5 rounded-lg bg-profit hover:bg-emerald-600 text-white text-xs font-bold flex items-center space-x-1.5 transition-colors disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isUpdating ? 'Saving...' : 'Resolve Inquiry'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminContactsTab;
