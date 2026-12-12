import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  Film,
  Send,
  Clock,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Globe,
  Eye,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { api } from '../api';
import { ConnectedAccount, MediaAsset, PlatformCatalogItem, PostItem } from '../types';
import { PlatformIcon, getPlatformAccent } from './PlatformBadge';

interface PostComposerViewProps {
  accounts: ConnectedAccount[];
  platformCatalog: PlatformCatalogItem[];
  media: MediaAsset[];
  defaultTimezone: string;
  editingPost: PostItem | null;
  onClearEditing: () => void;
  onSaved: () => void;
  onMediaUploaded: (asset: MediaAsset) => void;
}

const COMMON_TIMEZONES = [
  'Asia/Phnom_Penh',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

export const PostComposerView: React.FC<PostComposerViewProps> = ({
  accounts,
  platformCatalog,
  media,
  defaultTimezone,
  editingPost,
  onClearEditing,
  onSaved,
  onMediaUploaded,
}) => {
  const [title, setTitle] = useState(editingPost?.title || '');
  const [caption, setCaption] = useState(editingPost?.caption || '');
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>(
    editingPost?.target_account_ids || (accounts[0] ? [accounts[0].id] : [])
  );
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(
    editingPost?.media_ids?.[0] || null
  );
  const [scheduleDate, setScheduleDate] = useState(() => {
    if (editingPost?.scheduled_at) {
      return new Date(editingPost.scheduled_at).toISOString().slice(0, 10);
    }
    const d = new Date(Date.now() + 3600 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [scheduleTime, setScheduleTime] = useState(() => {
    if (editingPost?.scheduled_at) {
      const d = new Date(editingPost.scheduled_at);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    const d = new Date(Date.now() + 3600 * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [timezone, setTimezone] = useState(editingPost?.timezone || defaultTimezone || 'Asia/Phnom_Penh');

  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    links?: Array<{ pageName: string; permalink?: string }>;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const attachedMedia = media.find((m) => m.id === selectedMediaId) || null;
  const selectedPages = accounts.filter((a) => selectedAccountIds.includes(a.id));

  const toggleAccount = (id: string) => {
    setSelectedAccountIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post<{ media: MediaAsset }>('/api/media/upload', fd);
      onMediaUploaded(res.media);
      setSelectedMediaId(res.media.id);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Media upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleSubmit = async (mode: 'draft' | 'now' | 'schedule') => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const scheduledIso =
        mode === 'schedule' ? new Date(`${scheduleDate}T${scheduleTime}:00`).toISOString() : null;

      if (editingPost) {
        await api.put(`/api/posts/${editingPost.id}`, {
          title: title || 'Untitled Post',
          caption,
          scheduledAt: mode === 'schedule' ? scheduledIso : null,
          timezone,
          targetAccountIds: selectedAccountIds,
          mediaIds: selectedMediaId ? [selectedMediaId] : [],
          status: mode === 'schedule' ? 'scheduled' : 'draft',
        });
        setFeedback({
          type: 'success',
          message: mode === 'schedule' ? 'Scheduled post updated.' : 'Draft updated.',
        });
        onClearEditing();
        onSaved();
      } else {
        const res = await api.post<{
          post: PostItem;
          publishOutcome?: {
            status: 'published' | 'failed';
            results: Array<{ pageName: string; permalink?: string; success: boolean; error?: string }>;
            errorMessage: string | null;
          };
        }>('/api/posts', {
          title: title.trim() || `Post ${new Date().toLocaleDateString()}`,
          caption,
          mode,
          scheduledAt: scheduledIso,
          timezone,
          targetAccountIds: selectedAccountIds,
          mediaIds: selectedMediaId ? [selectedMediaId] : [],
        });

        if (mode === 'now') {
          const links = (res.publishOutcome?.results || [])
            .filter((r) => r.success)
            .map((r) => ({ pageName: r.pageName, permalink: r.permalink }));

          setFeedback({
            type: 'success',
            message: `Published live to ${links.length} Facebook Page(s) via Meta Graph API!`,
            links,
          });
        } else if (mode === 'schedule') {
          setFeedback({
            type: 'success',
            message: `Post scheduled for ${new Date(scheduledIso!).toLocaleString()} (${timezone}).`,
          });
        } else {
          setFeedback({
            type: 'success',
            message: 'Post saved as draft.',
          });
        }

        setTitle('');
        setCaption('');
        setSelectedMediaId(null);
        onSaved();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Operation failed.' });
      onSaved();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            {editingPost ? 'Edit Scheduled / Draft Post' : 'Upload & Schedule Composer'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compose posts, attach images or videos, preview live layout, and publish or queue to Facebook Pages.
          </p>
        </div>
        {editingPost && (
          <button
            onClick={onClearEditing}
            className="px-4 py-2 rounded-xl bg-white/[0.06] text-slate-300 text-xs font-semibold hover:bg-white/[0.1]"
          >
            Cancel Editing
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-semibold">{feedback.message}</div>
              {feedback.links && feedback.links.length > 0 && (
                <div className="flex flex-wrap gap-3 pt-1">
                  {feedback.links.map((l, idx) =>
                    l.permalink ? (
                      <a
                        key={idx}
                        href={l.permalink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 underline"
                      >
                        Open {l.pageName} Post <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : null
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 Columns: Composer Controls */}
        <div className="xl:col-span-7 space-y-6">
          {/* Step 1: Platform & Facebook Page Selection */}
          <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card">
            <h2 className="text-sm font-bold uppercase tracking-wider text-violet-300 mb-4">
              1. Select Platforms & Facebook Pages
            </h2>

            {/* Platform Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5">
              {platformCatalog.map((plat) => (
                <div
                  key={plat.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    plat.apiImplemented
                      ? 'bg-violet-600/15 border-violet-500/40 text-white'
                      : 'bg-[#0B0F1F] border-indigo-500/10 text-slate-500 cursor-not-allowed'
                  }`}
                  title={plat.apiImplemented ? 'Official API Active' : plat.statusNote}
                >
                  <span className="flex items-center gap-2 text-xs font-semibold truncate">
                    <PlatformIcon platform={plat.id} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{plat.name.split(' ')[0]}</span>
                  </span>
                  {plat.apiImplemented ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" />
                  )}
                </div>
              ))}
            </div>

            {/* Managed Facebook Pages Multi-Select */}
            {accounts.length === 0 ? (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
                No Facebook Pages connected yet. Go to <strong>Connected Accounts</strong> to authorize your Facebook Pages first.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400 mb-2">
                  Target Facebook Pages ({selectedAccountIds.length} selected):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {accounts.map((acc) => {
                    const checked = selectedAccountIds.includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => toggleAccount(acc.id)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition ${
                          checked
                            ? 'bg-violet-600/20 border-violet-500 text-white'
                            : 'bg-[#141B34] border-indigo-500/15 text-slate-300 hover:border-indigo-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {acc.account_name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{acc.account_name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{acc.category || 'Page'}</div>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                            checked
                              ? 'bg-violet-600 border-violet-500 text-white'
                              : 'border-slate-600 bg-transparent'
                          }`}
                        >
                          {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Content & Media Upload */}
          <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-violet-300">
              2. Post Content & Media
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Internal Campaign / Post Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Weekend Product Launch Announcement"
                className="w-full bg-[#141B34] border border-indigo-500/20 focus:border-violet-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-400">
                  Post Caption & Hashtags
                </label>
                <span className="text-xs font-mono text-slate-400">
                  {caption.length.toLocaleString()} / 63,206 chars
                </span>
              </div>
              <textarea
                rows={5}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write your Facebook Page post caption here..."
                className="w-full bg-[#141B34] border border-indigo-500/20 focus:border-violet-500 rounded-2xl px-4 py-3 text-sm text-white outline-none transition resize-y"
              />
            </div>

            {/* Drag & Drop Media Zone */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                Attach Image or Video (JPG, PNG, WEBP, GIF, MP4, MOV)
              </label>

              {attachedMedia ? (
                <div className="p-3.5 rounded-2xl bg-[#141B34] border border-violet-500/35 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {attachedMedia.media_type === 'image' ? (
                      <img
                        src={attachedMedia.public_url}
                        alt={attachedMedia.original_name}
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-violet-600/20 flex items-center justify-center text-violet-300">
                        <Film className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{attachedMedia.original_name}</div>
                      <div className="text-[11px] text-slate-400 uppercase">
                        {attachedMedia.media_type} • {(attachedMedia.size_bytes / (1024 * 1024)).toFixed(2)} MB
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMediaId(null)}
                    className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                    title="Remove media"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                    dragActive
                      ? 'border-violet-400 bg-violet-600/15'
                      : 'border-indigo-500/25 hover:border-violet-500/50 bg-[#141B34]/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                    }}
                  />
                  <UploadCloud className="w-8 h-8 text-violet-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-white">
                    {uploading ? 'Uploading & validating file...' : 'Drag & drop image or video, or click to browse'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Stored securely on backend and uploaded directly to Meta Graph API upon publish
                  </p>
                </div>
              )}

              {/* Quick Pick from Existing Media Library */}
              {media.length > 0 && !attachedMedia && (
                <div className="mt-3">
                  <div className="text-[11px] font-semibold text-slate-400 mb-2">
                    Or select from Media Library:
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {media.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedMediaId(item.id)}
                        className="shrink-0 w-16 h-16 rounded-xl overflow-hidden border border-indigo-500/20 hover:border-violet-500 bg-[#141B34] flex items-center justify-center relative group"
                        title={item.original_name}
                      >
                        {item.media_type === 'image' ? (
                          <img src={item.public_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Film className="w-5 h-5 text-violet-400" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 3: Scheduling & Publishing Actions */}
          <div className="bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card space-y-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-violet-300">
              3. Schedule & Publish Options
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Date</label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full bg-[#141B34] border border-indigo-500/20 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Time</label>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full bg-[#141B34] border border-indigo-500/20 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Timezone</label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full bg-[#141B34] border border-indigo-500/20 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-violet-500"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit('draft')}
                className="px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-indigo-500/20 text-xs font-semibold text-slate-200 flex items-center gap-2 transition"
              >
                <FileText className="w-4 h-4" />
                Save Draft
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit('schedule')}
                className="px-5 py-3 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-xs font-bold text-sky-200 flex items-center gap-2 transition"
              >
                <Clock className="w-4 h-4" />
                {editingPost ? 'Update Schedule' : 'Schedule Later'}
              </button>

              {!editingPost && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit('now')}
                  className="ml-auto px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 text-xs font-bold text-white shadow-glow-violet flex items-center gap-2 transition"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Publishing to Meta...' : 'Post Now'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Live Facebook Page Feed Preview */}
        <div className="xl:col-span-5">
          <div className="sticky top-6 bg-[#0F152B] border border-indigo-500/15 rounded-3xl p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-violet-400" />
                Live Facebook Page Preview
              </h2>
              <span className="text-[11px] text-slate-400">Desktop & Mobile Feed</span>
            </div>

            <div className="bg-[#161E38] border border-indigo-500/20 rounded-2xl overflow-hidden">
              {/* Simulated FB Page Post Header */}
              <div className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white text-sm">
                  {(selectedPages[0]?.account_name || 'FB').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    {selectedPages[0]?.account_name || 'Your Facebook Page'}
                    {selectedPages.length > 1 && (
                      <span className="ml-1.5 text-xs font-normal text-violet-300">
                        +{selectedPages.length - 1} more
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <span>Just now</span> • <Globe className="w-3 h-3" />
                  </div>
                </div>
              </div>

              {/* Caption Preview */}
              <div className="px-4 pb-3 text-sm text-slate-200 whitespace-pre-wrap break-words">
                {caption.trim() || (
                  <span className="text-slate-500 italic">Your post caption preview will appear here...</span>
                )}
              </div>

              {/* Media Preview */}
              {attachedMedia ? (
                <div className="bg-black/40 border-t border-b border-indigo-500/15">
                  {attachedMedia.media_type === 'image' ? (
                    <img
                      src={attachedMedia.public_url}
                      alt="Preview"
                      className="w-full max-h-80 object-contain mx-auto"
                    />
                  ) : (
                    <video
                      src={attachedMedia.public_url}
                      controls
                      className="w-full max-h-80 mx-auto"
                    />
                  )}
                </div>
              ) : (
                <div className="mx-4 mb-4 py-10 rounded-xl border border-dashed border-indigo-500/20 flex flex-col items-center justify-center text-slate-500 text-xs">
                  <ImageIcon className="w-6 h-6 mb-1.5 opacity-60" />
                  <span>Text-only post (no media attached)</span>
                </div>
              )}

              {/* Simulated Engagement Footer */}
              <div className="px-4 py-3 border-t border-indigo-500/15 flex items-center justify-between text-xs text-slate-400">
                <span>Like</span>
                <span>Comment</span>
                <span>Share</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
