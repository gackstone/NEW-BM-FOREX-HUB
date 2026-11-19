import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Video, Plus, Trash2, RefreshCw, Calendar, Clock, ExternalLink } from 'lucide-react';

export const AdminClassesTab: React.FC = () => {
  const [classes, setClasses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    title: '',
    instructor: 'BM Forex Senior Mentor',
    classDate: new Date().toISOString().split('T')[0],
    classTime: '19:00',
    durationMinutes: '60',
    meetingLink: '',
    description: ''
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const loadClasses = async () => {
    try {
      setIsLoading(true);
      const res = await (api as any).request('/admin/classes');
      setClasses(res.classes || []);
    } catch (err) {
      console.warn('Failed to load classes:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.meetingLink) return;
    try {
      setIsSubmitting(true);
      await (api as any).request('/admin/classes', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setShowModal(false);
      setFormData({
        title: '',
        instructor: 'BM Forex Senior Mentor',
        classDate: new Date().toISOString().split('T')[0],
        classTime: '19:00',
        durationMinutes: '60',
        meetingLink: '',
        description: ''
      });
      loadClasses();
    } catch (err: any) {
      alert(`Schedule failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Cancel this live class?')) return;
    try {
      await (api as any).request(`/admin/classes/${id}`, { method: 'DELETE' });
      loadClasses();
    } catch (err: any) {
      alert(`Cancel failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-content-primary">Live Mentorship & Class Schedule</h3>
          <p className="text-xs text-content-muted mt-0.5">
            Schedule live trading sessions, London/NY session breakdowns, and strategy Q&A meetings.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowModal(true)}
            className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Schedule Live Class</span>
          </button>
          <button
            onClick={loadClasses}
            className="p-1.5 rounded-lg bg-surface-secondary border border-border text-content-muted hover:text-content-primary"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {isLoading ? (
          <div className="col-span-full py-8 text-center text-content-muted">Loading live classes...</div>
        ) : classes.length === 0 ? (
          <div className="col-span-full py-8 text-center text-content-muted">No upcoming live classes scheduled.</div>
        ) : (
          classes.map(c => (
            <div key={c.id} className="p-4 rounded-xl border border-border bg-surface space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-500/10 text-brand-400">
                  {c.duration_minutes || 60} Min Live Session
                </span>
                <button onClick={() => handleDelete(c.id)} className="text-content-muted hover:text-red-400">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <h4 className="text-sm font-bold text-content-primary">{c.title}</h4>
                <p className="text-[11px] text-content-muted mt-0.5">Instructor: {c.instructor}</p>
              </div>

              <div className="p-2.5 rounded-lg bg-surface-secondary border border-border flex items-center justify-between text-xs font-mono text-content-secondary">
                <div className="flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-brand-400" />
                  <span>{c.class_date}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-brand-400" />
                  <span>{c.class_time} UTC</span>
                </div>
              </div>

              {c.description && (
                <p className="text-[11px] text-content-secondary line-clamp-2">{c.description}</p>
              )}

              <div className="pt-2 border-t border-border flex items-center justify-between">
                <a
                  href={c.meeting_link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-brand-400 hover:underline flex items-center space-x-1"
                >
                  <span>Open Meeting Link</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Schedule Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-content-primary">Schedule Live Mentorship Class</h3>
              <button onClick={() => setShowModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Session Topic / Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. London Session Liquidity Breakdown"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Instructor</label>
                  <input
                    type="text"
                    required
                    value={formData.instructor}
                    onChange={e => setFormData({ ...formData, instructor: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Duration (Min)</label>
                  <input
                    type="number"
                    value={formData.durationMinutes}
                    onChange={e => setFormData({ ...formData, durationMinutes: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={formData.classDate}
                    onChange={e => setFormData({ ...formData, classDate: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Time (UTC)</label>
                  <input
                    type="time"
                    required
                    value={formData.classTime}
                    onChange={e => setFormData({ ...formData, classTime: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Zoom / Google Meet URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                  value={formData.meetingLink}
                  onChange={e => setFormData({ ...formData, meetingLink: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 resize-none"
                />
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 rounded-lg bg-surface-secondary text-xs">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-3.5 py-1.5 rounded-lg bg-brand-500 text-white text-xs font-semibold">
                  {isSubmitting ? 'Scheduling...' : 'Schedule Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
