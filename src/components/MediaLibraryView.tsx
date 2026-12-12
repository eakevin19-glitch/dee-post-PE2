import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  Search,
  Trash2,
  Film,
  Eye,
  X,
  FolderKanban,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import { MediaAsset } from '../types';

interface MediaLibraryViewProps {
  media: MediaAsset[];
  onRefresh: () => void;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({ media, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const filtered = media.filter((item) => {
    const matchesType = typeFilter === 'all' || item.media_type === typeFilter;
    const matchesQuery = item.original_name.toLowerCase().includes(search.toLowerCase());
    return matchesType && matchesQuery;
  });

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post('/api/media/upload', fd);
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" from the Media Library?`)) return;
    try {
      await api.delete(`/api/media/${id}`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <FolderKanban className="w-6 h-6 text-violet-400" />
            Media Library
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload, preview, search, and manage validated image and video assets for your campaigns.
          </p>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white shadow-glow-violet flex items-center gap-2 transition"
          >
            <UploadCloud className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload Media'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media by filename..."
            className="w-full bg-[#0F152B] border border-indigo-500/20 focus:border-violet-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
          />
        </div>
        <div className="flex gap-1.5 bg-[#0F152B] p-1.5 rounded-xl border border-indigo-500/15">
          {(['all', 'image', 'video'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                typeFilter === t ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#0F152B] border border-dashed border-indigo-500/20 rounded-3xl p-14 text-center">
          <p className="text-sm text-slate-400">No media files found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group bg-[#0F152B] border border-indigo-500/15 hover:border-violet-500/40 rounded-2xl overflow-hidden shadow-card flex flex-col"
            >
              <div className="relative h-44 bg-[#090D1C] flex items-center justify-center overflow-hidden">
                {item.media_type === 'image' ? (
                  <img
                    src={item.public_url}
                    alt={item.original_name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center text-violet-300">
                    <Film className="w-10 h-10 mb-1" />
                    <span className="text-[11px] font-semibold uppercase">Video Asset</span>
                  </div>
                )}

                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                  <button
                    onClick={() => setPreviewAsset(item)}
                    className="p-2.5 rounded-xl bg-violet-600 text-white hover:bg-violet-500"
                    title="Preview"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id, item.original_name)}
                    className="p-2.5 rounded-xl bg-rose-600 text-white hover:bg-rose-500"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div className="text-xs font-bold text-white truncate" title={item.original_name}>
                  {item.original_name}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5">
                  <span className="uppercase">{item.media_type}</span>
                  <span>{(item.size_bytes / (1024 * 1024)).toFixed(2)} MB</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="bg-[#0F152B] border border-violet-500/30 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-indigo-500/15 flex items-center justify-between">
              <span className="text-sm font-bold text-white truncate">{previewAsset.original_name}</span>
              <button
                onClick={() => setPreviewAsset(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-black/40 flex items-center justify-center">
              {previewAsset.media_type === 'image' ? (
                <img src={previewAsset.public_url} alt="" className="max-h-[70vh] rounded-xl" />
              ) : (
                <video src={previewAsset.public_url} controls autoPlay className="max-h-[70vh] rounded-xl" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
