import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Image as ImageIcon, Upload } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Card } from '../../components/ui/card';
import { ImageWithFallback } from '../../components/figma/ImageWithFallback';

interface Category {
  id: string;
  name: string;
  image: string;
  order: number;
  createdAt: string;
}

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [uploading, setUploading] = useState(false);
  
  // Form state
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const data = await adminApiCall('/categories');
      setCategories(data.sort((a: Category, b: Category) => a.order - b.order));
    } catch (error) {
      console.error('Failed to load categories:', error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }

  function openDialog(category?: Category) {
    if (category) {
      setEditingCategory(category);
      setName(category.name);
      setImageUrl(category.image);
      setImagePreview(category.image);
    } else {
      setEditingCategory(null);
      setName('');
      setImageUrl('');
      setImagePreview('');
    }
    setImageFile(null);
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingCategory(null);
    setName('');
    setImageUrl('');
    setImagePreview('');
    setImageFile(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setImageUrl(''); // Clear URL if file is selected
    }
  }

  function handleUrlChange(url: string) {
    setImageUrl(url);
    setImagePreview(url);
    setImageFile(null); // Clear file if URL is entered
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error('Category name is required');
      return;
    }

    if (!imageFile && !imageUrl) {
      toast.error('Please provide an image (file or URL)');
      return;
    }

    setUploading(true);

    try {
      let finalImageUrl = imageUrl;

      // Upload image file if selected
      if (imageFile) {
        const formData = new FormData();
        formData.append('file', imageFile);

        const uploadResponse = await adminApiCall('/media/upload', {
          method: 'POST',
          body: formData,
          headers: {}, // Remove Content-Type to let browser set it with boundary
        });

        finalImageUrl = uploadResponse.url;
      }

      const categoryData = {
        name: name.trim(),
        image: finalImageUrl,
      };

      if (editingCategory) {
        await adminApiCall(`/categories/${editingCategory.id}`, {
          method: 'PUT',
          body: JSON.stringify(categoryData),
        });
        toast.success('Category updated successfully');
      } else {
        await adminApiCall('/categories', {
          method: 'POST',
          body: JSON.stringify(categoryData),
        });
        toast.success('Category created successfully');
      }

      await loadCategories();
      closeDialog();
    } catch (error: any) {
      console.error('Category save error:', error);
      toast.error(error.message || 'Failed to save category');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this category?')) return;

    try {
      await adminApiCall(`/categories/${id}`, {
        method: 'DELETE',
      });
      toast.success('Category deleted successfully');
      await loadCategories();
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error(error.message || 'Failed to delete category');
    }
  }

  async function handleReorder(id: string, direction: 'up' | 'down') {
    const index = categories.findIndex(c => c.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;

    const newCategories = [...categories];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newCategories[index], newCategories[swapIndex]] = [newCategories[swapIndex], newCategories[index]];

    // Update order values
    newCategories.forEach((cat, idx) => {
      cat.order = idx;
    });

    setCategories(newCategories);

    try {
      await adminApiCall('/categories/reorder', {
        method: 'POST',
        body: JSON.stringify({ 
          categories: newCategories.map((c, idx) => ({ id: c.id, order: idx }))
        }),
      });
      toast.success('Category order updated');
    } catch (error: any) {
      console.error('Reorder error:', error);
      toast.error('Failed to update order');
      loadCategories(); // Reload on error
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-[#F4F4F4] text-xl">Loading categories...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-[#E3C77A] mb-2">Category Management</h1>
          <p className="text-[#7C9A87]">Manage product categories and their images</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() => openDialog()}
              className="bg-[#C8A97E] hover:bg-[#a88b68] text-white"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#1a1a1a] text-[#F4F4F4] border-[#7C9A87]/30 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-[#E3C77A] text-2xl">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label className="text-[#F4F4F4]">Category Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., E-Liquids, Bongs & Water Pipes"
                  className="bg-[#2a2a2a] border-[#7C9A87]/30 text-[#F4F4F4]"
                  required
                />
              </div>

              <div className="space-y-4">
                <Label className="text-[#F4F4F4]">Category Image</Label>
                
                {/* Image Preview */}
                {imagePreview && (
                  <div className="relative w-full h-48 rounded-lg overflow-hidden border border-[#7C9A87]/30">
                    <ImageWithFallback
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* File Upload */}
                <div>
                  <Label className="text-[#7C9A87] text-sm mb-2 block">Upload from Computer</Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="bg-[#2a2a2a] border-[#7C9A87]/30 text-[#F4F4F4]"
                    />
                    <Upload className="w-5 h-5 text-[#7C9A87]" />
                  </div>
                </div>

                {/* OR divider */}
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-[#7C9A87]/30"></div>
                  <span className="text-[#7C9A87] text-sm">OR</span>
                  <div className="flex-1 h-px bg-[#7C9A87]/30"></div>
                </div>

                {/* URL Input */}
                <div>
                  <Label className="text-[#7C9A87] text-sm mb-2 block">Image URL</Label>
                  <Input
                    value={imageUrl}
                    onChange={(e) => handleUrlChange(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="bg-[#2a2a2a] border-[#7C9A87]/30 text-[#F4F4F4]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  onClick={closeDialog}
                  variant="outline"
                  className="border-[#7C9A87]/30 text-[#F4F4F4] hover:bg-[#7C9A87]/10"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={uploading}
                  className="bg-[#C8A97E] hover:bg-[#a88b68] text-white"
                >
                  {uploading ? 'Saving...' : editingCategory ? 'Update Category' : 'Create Category'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {categories.length === 0 ? (
        <Card className="bg-[#1a1a1a] border-[#7C9A87]/30 p-12 text-center">
          <ImageIcon className="w-16 h-16 text-[#7C9A87] mx-auto mb-4" />
          <p className="text-[#F4F4F4] text-lg mb-2">No categories yet</p>
          <p className="text-[#7C9A87]">Create your first category to organize your products</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, index) => (
            <Card
              key={category.id}
              className="bg-[#1a1a1a] border-[#7C9A87]/30 overflow-hidden hover:border-[#C8A97E]/50 transition-all group"
            >
              <div className="relative h-48">
                <ImageWithFallback
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-4 left-4">
                  <h3 className="text-[#F4F4F4] text-xl font-semibold">{category.name}</h3>
                </div>
              </div>
              <div className="p-4 flex justify-between items-center">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReorder(category.id, 'up')}
                    disabled={index === 0}
                    className="border-[#7C9A87]/30 text-[#F4F4F4] hover:bg-[#7C9A87]/10"
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReorder(category.id, 'down')}
                    disabled={index === categories.length - 1}
                    className="border-[#7C9A87]/30 text-[#F4F4F4] hover:bg-[#7C9A87]/10"
                  >
                    ↓
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openDialog(category)}
                    className="border-[#7C9A87]/30 text-[#F4F4F4] hover:bg-[#7C9A87]/10"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(category.id)}
                    className="border-red-500/30 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
