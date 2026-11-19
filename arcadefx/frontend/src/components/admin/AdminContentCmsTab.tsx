import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { BookOpen, Video, Bell, Plus, Trash2, RefreshCw, ExternalLink } from 'lucide-react';

export const AdminContentCmsTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'articles' | 'videos' | 'announcements'>('articles');
  const [articles, setArticles] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [showArticleModal, setShowArticleModal] = useState<boolean>(false);
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);
  const [showAnnounceModal, setShowAnnounceModal] = useState<boolean>(false);

  // Forms
  const [articleForm, setArticleForm] = useState({ title: '', slug: '', category: 'Education', shortDescription: '', content: '' });
  const [videoForm, setVideoForm] = useState({ title: '', videoUrl: '', category: 'Market Analysis', isFeatured: false });
  const [announceForm, setAnnounceForm] = useState({ title: '', description: '', buttonText: 'View Details', buttonLink: '', priority: '0' });

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [artRes, vidRes, annRes] = await Promise.all([
        (api as any).request('/admin/articles').catch(() => ({ articles: [] })),
        (api as any).request('/admin/videos').catch(() => ({ videos: [] })),
        (api as any).request('/admin/announcements').catch(() => ({ announcements: [] }))
      ]);
      setArticles(artRes.articles || []);
      setVideos(vidRes.videos || []);
      setAnnouncements(annRes.announcements || []);
    } catch (err) {
      console.warn('Failed to load content CMS:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleForm.title) return;
    try {
      await (api as any).request('/admin/articles', { method: 'POST', body: JSON.stringify(articleForm) });
      setShowArticleModal(false);
      setArticleForm({ title: '', slug: '', category: 'Education', shortDescription: '', content: '' });
      loadData();
    } catch (err: any) {
      alert(`Article creation failed: ${err.message}`);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Delete article?')) return;
    try {
      await (api as any).request(`/admin/articles/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoForm.title || !videoForm.videoUrl) return;
    try {
      await (api as any).request('/admin/videos', { method: 'POST', body: JSON.stringify(videoForm) });
      setShowVideoModal(false);
      setVideoForm({ title: '', videoUrl: '', category: 'Market Analysis', isFeatured: false });
      loadData();
    } catch (err: any) {
      alert(`Video creation failed: ${err.message}`);
    }
  };

  const handleDeleteVideo = async (id: string) => {
    if (!confirm('Delete video?')) return;
    try {
      await (api as any).request(`/admin/videos/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleCreateAnnounce = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announceForm.title || !announceForm.description) return;
    try {
      await (api as any).request('/admin/announcements', { method: 'POST', body: JSON.stringify(announceForm) });
      setShowAnnounceModal(false);
      setAnnounceForm({ title: '', description: '', buttonText: 'View Details', buttonLink: '', priority: '0' });
      loadData();
    } catch (err: any) {
      alert(`Announcement creation failed: ${err.message}`);
    }
  };

  const handleDeleteAnnounce = async (id: string) => {
    if (!confirm('Delete announcement?')) return;
    try {
      await (api as any).request(`/admin/announcements/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub Tabs */}
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center space-x-2">
          {[
            { id: 'articles', label: `Educational Articles (${articles.length})`, icon: BookOpen },
            { id: 'videos', label: `Featured Videos (${videos.length})`, icon: Video },
            { id: 'announcements', label: `Platform Alerts (${announcements.length})`, icon: Bell }
          ].map(t => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition-colors ${
                  active ? 'bg-brand-500 text-white font-bold' : 'bg-surface-secondary text-content-secondary hover:text-content-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center space-x-2">
          {subTab === 'articles' && (
            <button
              onClick={() => setShowArticleModal(true)}
              className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Article</span>
            </button>
          )}
          {subTab === 'videos' && (
            <button
              onClick={() => setShowVideoModal(true)}
              className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Video</span>
            </button>
          )}
          {subTab === 'announcements' && (
            <button
              onClick={() => setShowAnnounceModal(true)}
              className="px-3 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Broadcast Alert</span>
            </button>
          )}
          <button onClick={loadData} className="p-1.5 rounded-lg bg-surface-secondary border border-border text-content-muted">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ARTICLES SUBTAB */}
      {subTab === 'articles' && (
        <div className="space-y-2">
          {articles.length === 0 ? (
            <div className="p-8 rounded-xl border border-border bg-surface text-center text-xs text-content-muted">
              No educational articles created yet.
            </div>
          ) : (
            articles.map(a => (
              <div key={a.id} className="p-4 rounded-xl border border-border bg-surface flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-xs text-content-primary">{a.title}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-brand-500/10 text-brand-400 font-mono">
                      {a.category}
                    </span>
                    <span className="text-[10px] text-content-muted">views: {a.views || 0}</span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1">{a.short_description || 'No description provided.'}</p>
                </div>
                <button onClick={() => handleDeleteArticle(a.id)} className="p-1.5 rounded text-content-muted hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* VIDEOS SUBTAB */}
      {subTab === 'videos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {videos.length === 0 ? (
            <div className="col-span-full p-8 rounded-xl border border-border bg-surface text-center text-xs text-content-muted">
              No featured videos added yet.
            </div>
          ) : (
            videos.map(v => (
              <div key={v.id} className="p-4 rounded-xl border border-border bg-surface space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] bg-brand-500/10 text-brand-400 font-semibold">
                    {v.category}
                  </span>
                  <button onClick={() => handleDeleteVideo(v.id)} className="text-content-muted hover:text-red-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h4 className="text-xs font-bold text-content-primary">{v.title}</h4>
                <a
                  href={v.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-brand-400 hover:underline flex items-center space-x-1"
                >
                  <span className="truncate">{v.video_url}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            ))
          )}
        </div>
      )}

      {/* ANNOUNCEMENTS SUBTAB */}
      {subTab === 'announcements' && (
        <div className="space-y-2">
          {announcements.length === 0 ? (
            <div className="p-8 rounded-xl border border-border bg-surface text-center text-xs text-content-muted">
              No platform announcements broadcasted.
            </div>
          ) : (
            announcements.map(an => (
              <div key={an.id} className="p-4 rounded-xl border border-brand-500/20 bg-brand-500/5 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-content-primary">{an.title}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] bg-brand-500 text-white font-bold uppercase">
                      Priority {an.priority || 0}
                    </span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1">{an.description}</p>
                </div>
                <button onClick={() => handleDeleteAnnounce(an.id)} className="p-1.5 rounded text-content-muted hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* New Article Modal */}
      {showArticleModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-content-primary">Create Educational Article</h3>
              <button onClick={() => setShowArticleModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreateArticle} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Article Title</label>
                <input
                  type="text"
                  required
                  value={articleForm.title}
                  onChange={e => setArticleForm({ ...articleForm, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Category</label>
                  <select
                    value={articleForm.category}
                    onChange={e => setArticleForm({ ...articleForm, category: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  >
                    <option value="Price Action">Price Action</option>
                    <option value="Risk Management">Risk Management</option>
                    <option value="SMC & ICT">SMC & ICT</option>
                    <option value="Psychology">Psychology</option>
                    <option value="Indicator Guides">Indicator Guides</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Slug (URL friendly)</label>
                  <input
                    type="text"
                    placeholder="e.g. liquidity-sweep-strategy"
                    value={articleForm.slug}
                    onChange={e => setArticleForm({ ...articleForm, slug: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Short Summary</label>
                <input
                  type="text"
                  value={articleForm.shortDescription}
                  onChange={e => setArticleForm({ ...articleForm, shortDescription: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Content (Markdown / Text)</label>
                <textarea
                  rows={4}
                  value={articleForm.content}
                  onChange={e => setArticleForm({ ...articleForm, content: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 resize-none font-mono"
                />
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setShowArticleModal(false)} className="px-3 py-1.5 rounded-lg bg-surface-secondary text-xs">Cancel</button>
                <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-brand-500 text-white text-xs font-semibold">Publish Article</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Video Modal */}
      {showVideoModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-content-primary">Add Featured Video</h3>
              <button onClick={() => setShowVideoModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreateVideo} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Video Title</label>
                <input
                  type="text"
                  required
                  value={videoForm.title}
                  onChange={e => setVideoForm({ ...videoForm, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">YouTube / Vimeo Embed URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={videoForm.videoUrl}
                  onChange={e => setVideoForm({ ...videoForm, videoUrl: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Category</label>
                <input
                  type="text"
                  value={videoForm.category}
                  onChange={e => setVideoForm({ ...videoForm, category: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setShowVideoModal(false)} className="px-3 py-1.5 rounded-lg bg-surface-secondary text-xs">Cancel</button>
                <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-brand-500 text-white text-xs font-semibold">Add Video</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Broadcast Alert Modal */}
      {showAnnounceModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-content-primary">Broadcast Platform Alert</h3>
              <button onClick={() => setShowAnnounceModal(false)} className="text-content-muted hover:text-content-primary">&times;</button>
            </div>
            <form onSubmit={handleCreateAnnounce} className="space-y-3">
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Alert Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scheduled MT5 Maintenance Window"
                  value={announceForm.title}
                  onChange={e => setAnnounceForm({ ...announceForm, title: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="text-[10px] text-content-muted block mb-1">Description / Details</label>
                <textarea
                  rows={3}
                  required
                  value={announceForm.description}
                  onChange={e => setAnnounceForm({ ...announceForm, description: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Action Button Text</label>
                  <input
                    type="text"
                    value={announceForm.buttonText}
                    onChange={e => setAnnounceForm({ ...announceForm, buttonText: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-content-muted block mb-1">Target Link (Optional)</label>
                  <input
                    type="text"
                    placeholder="/journal or https://..."
                    value={announceForm.buttonLink}
                    onChange={e => setAnnounceForm({ ...announceForm, buttonLink: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs text-content-primary outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setShowAnnounceModal(false)} className="px-3 py-1.5 rounded-lg bg-surface-secondary text-xs">Cancel</button>
                <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-brand-500 text-white text-xs font-semibold">Broadcast Alert</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
