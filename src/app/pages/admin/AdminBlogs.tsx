import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Image as ImageIcon, Eye, Upload } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';

export default function AdminBlogs() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBlog, setEditingBlog] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    image: '',
    author: '',
    status: 'published',
  });

  useEffect(() => {
    loadBlogs();
  }, []);

  async function loadBlogs() {
    try {
      const data = await adminApiCall('/blogs');
      setBlogs(data);
    } catch (error) {
      toast.error('Failed to load blogs');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    try {
      const blogData = {
        ...formData,
        slug: formData.slug || formData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      };

      if (editingBlog) {
        await adminApiCall(`/blogs/${editingBlog.id}`, {
          method: 'PUT',
          body: JSON.stringify(blogData),
        });
        toast.success('Blog updated successfully');
      } else {
        await adminApiCall('/blogs', {
          method: 'POST',
          body: JSON.stringify(blogData),
        });
        toast.success('Blog published successfully');
      }

      setShowAddModal(false);
      setEditingBlog(null);
      resetForm();
      loadBlogs();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save blog');
      console.error(error);
    }
  }

  async function handleDelete(blogId: string) {
    const masterPassword = prompt('Enter master password to delete this blog:');
    if (!masterPassword) return;

    try {
      await adminApiCall(`/blogs/${blogId}`, {
        method: 'DELETE',
        body: JSON.stringify({ masterPassword }),
      });
      toast.success('Blog deleted');
      loadBlogs();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete blog');
    }
  }

  function resetForm() {
    setFormData({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      image: '',
      author: '',
      status: 'published',
    });
  }

  function openEditModal(blog: any) {
    setEditingBlog(blog);
    setFormData({
      title: blog.title,
      slug: blog.slug,
      excerpt: blog.excerpt,
      content: blog.content,
      image: blog.image || '',
      author: blog.author,
      status: blog.status,
    });
    setShowAddModal(true);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid file type. Please upload an image (JPG, PNG, GIF, WebP)');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 10MB');
      return;
    }

    try {
      setUploading(true);
      
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);

      const response = await adminApiCall('/admin/upload-media', {
        method: 'POST',
        body: formDataUpload,
        headers: {},
      });

      setFormData(prev => ({ ...prev, image: response.url }));
      toast.success('Image uploaded successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image');
      console.error(error);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  if (loading) {
    return <div className="p-8"><div className="text-[#E3C77A]">Loading...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Blogs</h1>
          <p className="text-[#7C9A87]">Manage your blog posts and articles</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="bg-[#E3C77A] text-[#0F2E23] px-6 py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>New Blog Post</span>
        </button>
      </div>

      {/* Blogs Table */}
      <div className="bg-[#0F2E23] rounded-lg overflow-hidden border border-[#7C9A87]/30">
        <table className="w-full">
          <thead className="bg-[#121212]">
            <tr>
              <th className="text-left p-4 text-[#F4F4F4] font-semibold">Title</th>
              <th className="text-left p-4 text-[#F4F4F4] font-semibold">Author</th>
              <th className="text-left p-4 text-[#F4F4F4] font-semibold">Date</th>
              <th className="text-left p-4 text-[#F4F4F4] font-semibold">Status</th>
              <th className="text-right p-4 text-[#F4F4F4] font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {blogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-[#7C9A87]">
                  No blog posts yet. Create your first post!
                </td>
              </tr>
            ) : (
              blogs.map((blog) => (
                <tr key={blog.id} className="border-t border-[#7C9A87]/30">
                  <td className="p-4 text-[#F4F4F4]">{blog.title}</td>
                  <td className="p-4 text-[#7C9A87]">{blog.author}</td>
                  <td className="p-4 text-[#7C9A87]">
                    {new Date(blog.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      blog.status === 'published' 
                        ? 'bg-green-500/20 text-green-500' 
                        : 'bg-gray-500/20 text-gray-500'
                    }`}>
                      {blog.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end space-x-2">
                      <a
                        href={`/blogs/${blog.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-blue-500 hover:bg-blue-500/10 rounded transition"
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => openEditModal(blog)}
                        className="p-2 text-[#E3C77A] hover:bg-[#E3C77A]/10 rounded transition"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(blog.id)}
                        className="p-2 text-red-500 hover:bg-red-500/10 rounded transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-[#0F2E23] rounded-lg p-6 max-w-4xl w-full my-8">
            <h2 className="text-2xl font-bold text-[#F4F4F4] mb-6">
              {editingBlog ? 'Edit Blog Post' : 'Create New Blog Post'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[#F4F4F4] mb-2">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Slug (URL)</label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="leave-empty-for-auto-generation"
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
                <p className="text-[#7C9A87] text-sm mt-1">Leave empty to auto-generate from title</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Author</label>
                  <input
                    type="text"
                    required
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Excerpt (Short Description)</label>
                <textarea
                  required
                  rows={2}
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Featured Image</label>
                
                {formData.image && (
                  <div className="mb-3">
                    <img 
                      src={formData.image} 
                      alt="Blog preview" 
                      className="w-full h-48 object-cover rounded-lg border border-[#7C9A87]/30"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-3 rounded border border-[#7C9A87]/30 hover:border-[#E3C77A] transition flex items-center justify-center space-x-2 disabled:opacity-50"
                    >
                      <Upload className="w-5 h-5" />
                      <span>{uploading ? 'Uploading...' : 'Upload from Computer'}</span>
                    </button>
                  </div>

                  <div className="relative">
                    <div className="flex items-center">
                      <span className="text-[#7C9A87] text-sm mr-2">or</span>
                      <div className="flex-1 border-t border-[#7C9A87]/30"></div>
                    </div>
                  </div>
                  <input
                    type="url"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="Paste image URL here"
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Content</label>
                <textarea
                  required
                  rows={12}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write your blog content here... (supports markdown formatting)"
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none font-mono text-sm"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
                >
                  {editingBlog ? 'Update Blog Post' : 'Publish Blog Post'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditingBlog(null); resetForm(); }}
                  className="flex-1 bg-[#7C9A87] text-[#F4F4F4] py-3 rounded-lg font-semibold hover:bg-[#5a7a6a] transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}