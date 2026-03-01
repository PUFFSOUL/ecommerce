import { useState, useEffect, useRef } from 'react';
import { Upload, Link as LinkIcon, X, Image as ImageIcon, Video, Trash2, Copy, CheckCircle2, ExternalLink } from 'lucide-react';
import { adminApiCall, API_BASE_URL } from '../../../lib/supabase';
import { publicAnonKey } from '/utils/supabase/info';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

interface MediaFile {
  name: string;
  path: string;
  url: string;
  size: number;
  createdAt: string;
}

export default function AdminMediaLibrary() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [imageUrl, setImageUrl] = useState('');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const adminToken = localStorage.getItem('adminAccessToken');
    if (adminToken) {
      localStorage.setItem('accessToken', adminToken);
    }
    loadMedia();
  }, []);

  async function loadMedia() {
    try {
      const data = await adminApiCall('/admin/media');
      setFiles(data.files || []);
    } catch (error: any) {
      toast.error('Failed to load media: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const adminToken = localStorage.getItem('adminAccessToken');
      const response = await fetch(`${API_BASE_URL}/admin/upload-media`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      toast.success('✅ File uploaded successfully!');
      loadMedia();
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      toast.error('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleUrlUpload() {
    if (!imageUrl.trim()) {
      toast.error('Please enter a URL');
      return;
    }

    setUploading(true);
    try {
      const data = await adminApiCall('/admin/upload-media-url', {
        method: 'POST',
        body: JSON.stringify({ url: imageUrl })
      });

      toast.success('✅ Media uploaded from URL!');
      setImageUrl('');
      loadMedia();
    } catch (error: any) {
      toast.error('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(path: string) {
    if (!confirm('Are you sure you want to delete this media file?')) return;

    try {
      await adminApiCall(`/admin/media/${encodeURIComponent(path)}`, {
        method: 'DELETE'
      });

      toast.success('Media deleted');
      loadMedia();
    } catch (error: any) {
      toast.error('Delete failed: ' + error.message);
    }
  }

  function copyToClipboard(url: string) {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    toast.success('URL copied to clipboard!');
    setTimeout(() => setCopiedUrl(null), 2000);
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function isVideo(name: string): boolean {
    return /\.(mp4|webm)$/i.test(name);
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Media Library</h1>
        <p className="text-[#7C9A87]">Upload and manage images and videos for your products</p>
      </div>

      {/* Upload Section */}
      <div className="bg-[#0F2E23] rounded-xl shadow-sm border border-[#7C9A87]/30 p-6">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => setUploadMode('file')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              uploadMode === 'file'
                ? 'bg-[#E3C77A] text-[#0F2E23]'
                : 'bg-[#121212] text-[#F4F4F4] hover:bg-[#E3C77A]/20'
            }`}
          >
            <Upload className="w-4 h-4 inline mr-2" />
            Upload File
          </button>
          <button
            onClick={() => setUploadMode('url')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              uploadMode === 'url'
                ? 'bg-[#E3C77A] text-[#0F2E23]'
                : 'bg-[#121212] text-[#F4F4F4] hover:bg-[#E3C77A]/20'
            }`}
          >
            <LinkIcon className="w-4 h-4 inline mr-2" />
            Upload from URL
          </button>
        </div>

        {uploadMode === 'file' ? (
          <div>
            <label className="block border-2 border-dashed border-[#E3C77A] rounded-xl p-8 text-center cursor-pointer hover:bg-[#121212] transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                className="hidden"
                disabled={uploading}
              />
              <Upload className="w-12 h-12 text-[#E3C77A] mx-auto mb-3" />
              <p className="text-[#F4F4F4] font-semibold mb-1">
                {uploading ? 'Uploading...' : 'Click to upload or drag and drop'}
              </p>
              <p className="text-sm text-[#7C9A87]">
                Images (JPG, PNG, GIF, WebP) or Videos (MP4, WebM)
              </p>
              <p className="text-xs text-[#7C9A87] mt-1">
                Maximum file size: 50MB
              </p>
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#F4F4F4] mb-2">
                Image/Video URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="w-full px-4 py-3 bg-[#121212] border border-[#7C9A87]/30 rounded-lg text-[#F4F4F4] focus:outline-none focus:ring-2 focus:ring-[#E3C77A]"
                disabled={uploading}
              />
            </div>
            <button
              onClick={handleUrlUpload}
              disabled={uploading || !imageUrl.trim()}
              className="w-full bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? 'Uploading...' : 'Upload from URL'}
            </button>
          </div>
        )}
      </div>

      {/* Media Grid */}
      <div className="bg-[#0F2E23] rounded-xl shadow-sm border border-[#7C9A87]/30 p-6">
        <h2 className="text-xl font-bold text-[#F4F4F4] mb-4">
          Uploaded Media ({files.length})
        </h2>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[#E3C77A] border-t-transparent"></div>
            <p className="text-[#7C9A87] mt-4">Loading media...</p>
          </div>
        ) : files.length === 0 ? (
          <div className="text-center py-12">
            <ImageIcon className="w-16 h-16 text-[#7C9A87]/50 mx-auto mb-4" />
            <p className="text-[#7C9A87]">No media files yet. Upload your first file above!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <AnimatePresence>
              {files.map((file) => (
                <motion.div
                  key={file.path}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="group relative bg-[#121212] rounded-lg overflow-hidden aspect-square"
                >
                  {/* Media Preview */}
                  <div className="w-full h-full flex items-center justify-center p-2">
                    {isVideo(file.name) ? (
                      <div className="relative w-full h-full">
                        <video
                          src={file.url}
                          className="w-full h-full object-cover rounded"
                          controls={false}
                        />
                        <Video className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 text-white drop-shadow-lg" />
                      </div>
                    ) : (
                      <img
                        src={file.url}
                        alt={file.name}
                        className="w-full h-full object-cover rounded"
                      />
                    )}
                  </div>

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-4">
                    <p className="text-white text-xs text-center font-medium truncate w-full">
                      {file.name}
                    </p>
                    <p className="text-white/80 text-xs">
                      {formatFileSize(file.size)}
                    </p>

                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => copyToClipboard(file.url)}
                        className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                        title="Copy URL"
                      >
                        {copiedUrl === file.url ? (
                          <CheckCircle2 className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4 text-white" />
                        )}
                      </button>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                        title="Open in new tab"
                      >
                        <ExternalLink className="w-4 h-4 text-white" />
                      </a>
                      <button
                        onClick={() => handleDelete(file.path)}
                        className="p-2 bg-red-500/80 hover:bg-red-600 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Usage Instructions */}
      <div className="bg-[#E3C77A]/10 border border-[#E3C77A]/30 rounded-xl p-6">
        <h3 className="text-lg font-bold text-[#F4F4F4] mb-3">💡 How to Use</h3>
        <ul className="space-y-2 text-sm text-[#F4F4F4]">
          <li className="flex items-start gap-2">
            <span className="text-[#E3C77A] font-bold">1.</span>
            <span>Upload images or videos from your computer or paste a URL</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#E3C77A] font-bold">2.</span>
            <span>Hover over any media file and click the copy icon to copy the URL</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#E3C77A] font-bold">3.</span>
            <span>Paste the URL into product image fields when creating/editing products</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[#E3C77A] font-bold">4.</span>
            <span>All media is stored securely in Supabase Storage</span>
          </li>
        </ul>
      </div>
    </div>
  );
}