import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, ImageIcon, Upload, X, ChevronDown, ChevronUp } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';
import { motion } from 'motion/react';

const categories = [
  'E-Liquids',
  'Bongs & Water Pipes',
  'Grinders',
  'Vaporizers & Portable Devices',
  'Hemp & Rolling Papers',
  'Lighters & Torches',
  'Storage Containers',
  'Ashtrays',
  'Rolling Tray',
  'Gifts and Cards',
];

export default function AdminProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(categories);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [formData, setFormData] = useState({
    name: '',
    category: categories[0],
    price: '',
    discount: '',
    description: '',
    images: [''],
    status: 'active',
  });

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      const data = await adminApiCall('/products');
      console.log('Admin Products - Total products loaded:', data.length);
      console.log('Admin Products - All products:', data.map((p: any) => ({ 
        id: p.id, 
        name: p.name, 
        category: p.category 
      })));
      setProducts(data);
    } catch (error) {
      toast.error('Failed to load products');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    try {
      const productData = {
        ...formData,
        price: parseFloat(formData.price),
        discount: parseFloat(formData.discount),
        images: formData.images.filter(img => img.trim() !== ''),
      };

      if (editingProduct) {
        await adminApiCall(`/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(productData),
        });
        toast.success('Product updated successfully');
      } else {
        await adminApiCall('/products', {
          method: 'POST',
          body: JSON.stringify(productData),
        });
        toast.success('Product added successfully');
      }

      setShowAddModal(false);
      setEditingProduct(null);
      resetForm();
      loadProducts();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save product');
      console.error(error);
    }
  }

  async function handleDelete(productId: string) {
    const masterPassword = prompt('Enter master password to delete this product:');
    if (!masterPassword) return;

    try {
      await adminApiCall(`/products/${productId}`, {
        method: 'DELETE',
        body: JSON.stringify({ masterPassword }),
      });
      toast.success('Product deleted');
      loadProducts();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete product');
    }
  }

  async function seedAccessories() {
    if (!confirm('This will add gift cards and accessories to your product catalog. Continue?')) {
      return;
    }

    try {
      const response = await adminApiCall('/seed-accessories', {
        method: 'POST',
      });
      toast.success(response.message);
      loadProducts();
    } catch (error: any) {
      toast.error(error.message || 'Failed to seed accessories');
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      category: categories[0],
      price: '',
      discount: '',
      description: '',
      images: [''],
      status: 'active',
    });
  }

  function openEditModal(product: any) {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category: product.category,
      price: product.price.toString(),
      discount: product.discount?.toString() || '',
      description: product.description,
      images: product.images || [''],
      status: product.status,
    });
    setShowAddModal(true);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, imageIndex: number) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];
    if (!validTypes.includes(file.type)) {
      toast.error('Invalid file type. Please upload an image (JPG, PNG, GIF, WebP) or video (MP4, WebM)');
      return;
    }

    // Validate file size (50MB max)
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 50MB');
      return;
    }

    try {
      setUploading(true);
      
      // Create FormData
      const formData = new FormData();
      formData.append('file', file);

      // Upload to server
      const response = await adminApiCall('/media/upload', {
        method: 'POST',
        body: formData,
        headers: {}, // Let browser set Content-Type with boundary
      });

      // Update the specific image URL in the form
      setFormData(prev => {
        const newImages = [...prev.images];
        newImages[imageIndex] = response.url;
        return { ...prev, images: newImages };
      });
      toast.success('Image uploaded successfully!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image');
      console.error(error);
    } finally {
      setUploading(false);
    }
  }

  function addImageField() {
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, '']
    }));
  }

  function removeImageField(index: number) {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  }

  function updateImageUrl(index: number, url: string) {
    setFormData(prev => {
      const newImages = [...prev.images]
      newImages[index] = url;
      return { ...prev, images: newImages };
    });
  }

  function toggleCategory(category: string) {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  }

  function getProductsByCategory(category: string) {
    return products.filter(p => p.category === category);
  }

  function getUncategorizedProducts() {
    return products.filter(p => !categories.includes(p.category));
  }

  if (loading) {
    return <div className="p-8"><div className="text-[#E3C77A]">Loading...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Products</h1>
          <p className="text-[#7C9A87]">Manage your product catalog by category</p>
        </div>
        <div className="flex space-x-4">
          <button
            onClick={() => { resetForm(); setShowAddModal(true); }}
            className="bg-[#E3C77A] text-[#0F2E23] px-6 py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Add Product</span>
          </button>
          <button
            onClick={seedAccessories}
            className="bg-[#E3C77A] text-[#0F2E23] px-6 py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Seed Accessories</span>
          </button>
        </div>
      </div>

      {/* Expand/Collapse All */}
      {products.length > 0 && (
        <div className="mb-4 flex justify-end">
          <button
            onClick={() => {
              if (expandedCategories.length === categories.length) {
                setExpandedCategories([]);
              } else {
                setExpandedCategories(categories);
              }
            }}
            className="text-[#7C9A87] hover:text-[#E3C77A] text-sm font-medium transition"
          >
            {expandedCategories.length === categories.length ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
      )}

      {/* Products Organized by Category */}
      <div className="space-y-4">
        {categories.map((category) => {
          const categoryProducts = getProductsByCategory(category);
          const isExpanded = expandedCategories.includes(category);
          
          if (categoryProducts.length === 0) return null;

          return (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#0F2E23] rounded-lg border border-[#7C9A87]/30 overflow-hidden"
            >
              {/* Category Header */}
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between p-4 bg-[#121212] hover:bg-[#1a1a1a] transition"
              >
                <div className="flex items-center space-x-3">
                  <h3 className="text-xl font-bold text-[#E3C77A]">{category}</h3>
                  <span className="bg-[#7C9A87]/20 text-[#7C9A87] px-3 py-1 rounded-full text-sm font-semibold">
                    {categoryProducts.length} {categoryProducts.length === 1 ? 'product' : 'products'}
                  </span>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-[#7C9A87]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#7C9A87]" />
                )}
              </button>

              {/* Category Products */}
              {isExpanded && (
                <div className="border-t border-[#7C9A87]/30">
                  <table className="w-full">
                    <thead className="bg-[#0F2E23]/50">
                      <tr>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">Product</th>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">Price</th>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">Stock</th>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">Images</th>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">Status</th>
                        <th className="text-right p-4 text-[#7C9A87] font-semibold text-sm">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categoryProducts.map((product, index) => (
                        <motion.tr
                          key={product.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: index * 0.05 }}
                          className="border-t border-[#7C9A87]/20 hover:bg-[#121212]/30 transition"
                        >
                          <td className="p-4">
                            <div className="flex items-center space-x-3">
                              {product.images?.[0] && (
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="w-12 h-12 object-cover rounded-lg border border-[#7C9A87]/30"
                                />
                              )}
                              <span className="text-[#F4F4F4] font-medium">{product.name}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <div>
                              <span className="text-[#E3C77A] font-bold">KSH {product.price.toLocaleString()}</span>
                              {product.discount > 0 && (
                                <span className="ml-2 text-xs text-[#7C9A87]">(-{product.discount})</span>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`text-sm font-semibold ${
                              (product.stock || 0) > 10 ? 'text-green-400' : 
                              (product.stock || 0) > 0 ? 'text-yellow-400' : 'text-red-400'
                            }`}>
                              {product.stock || 0}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <ImageIcon className="w-4 h-4 text-[#7C9A87]" />
                              <span className="text-[#F4F4F4] text-sm">
                                {product.images?.length || 0}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              product.status === 'active' ? 'bg-green-500/20 text-green-500' : 'bg-gray-500/20 text-gray-500'
                            }`}>
                              {product.status}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex justify-end space-x-2">
                              <button
                                onClick={() => openEditModal(product)}
                                className="p-2 text-[#E3C77A] hover:bg-[#E3C77A]/10 rounded transition"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(product.id)}
                                className="p-2 text-red-500 hover:bg-red-500/10 rounded transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* No Products Message */}
      {products.length === 0 && (
        <div className="bg-[#0F2E23] rounded-lg border border-[#7C9A87]/30 p-12 text-center">
          <p className="text-[#7C9A87] text-lg">No products yet. Click "Add Product" to get started!</p>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-[#0F2E23] rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-[#F4F4F4] mb-6">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[#F4F4F4] mb-2">Product Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  >
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Price (KSH)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Discount (KSH)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.discount}
                    onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Description</label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[#F4F4F4]">Product Images</label>
                  <button
                    type="button"
                    onClick={addImageField}
                    className="text-[#E3C77A] hover:text-[#c4a95d] text-sm flex items-center space-x-1"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Image</span>
                  </button>
                </div>
                
                {/* Image Inputs */}
                <div className="space-y-4">
                  {formData.images.map((imageUrl, index) => (
                    <div key={index} className="border border-[#7C9A87]/30 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[#7C9A87] text-sm">Image {index + 1}</span>
                        {formData.images.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeImageField(index)}
                            className="text-red-500 hover:text-red-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Image Preview */}
                      {imageUrl && (
                        <div className="mb-2">
                          <img 
                            src={imageUrl} 
                            alt={`Product preview ${index + 1}`} 
                            className="w-full h-32 object-cover rounded-lg border border-[#7C9A87]/30"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      )}

                      {/* Upload Options */}
                      <div className="space-y-2">
                        {/* File Upload Button */}
                        <div>
                          <input
                            type="file"
                            accept="image/*,video/*"
                            onChange={(e) => handleFileUpload(e, index)}
                            className="hidden"
                            id={`file-upload-${index}`}
                            disabled={uploading}
                          />
                          <button
                            type="button"
                            onClick={() => document.getElementById(`file-upload-${index}`)?.click()}
                            disabled={uploading}
                            className="w-full bg-[#121212] text-[#F4F4F4] px-3 py-2 rounded border border-[#7C9A87]/30 hover:border-[#E3C77A] transition flex items-center justify-center space-x-2 disabled:opacity-50 text-sm"
                          >
                            <Upload className="w-4 h-4" />
                            <span>{uploading ? 'Uploading...' : 'Upload from Computer'}</span>
                          </button>
                        </div>

                        {/* URL Input */}
                        <div className="relative">
                          <div className="flex items-center">
                            <span className="text-[#7C9A87] text-xs mr-2">or</span>
                            <div className="flex-1 border-t border-[#7C9A87]/30"></div>
                          </div>
                        </div>
                        <input
                          type="url"
                          value={imageUrl}
                          onChange={(e) => updateImageUrl(index, e.target.value)}
                          placeholder="Paste image URL here"
                          className="w-full bg-[#121212] text-[#F4F4F4] px-3 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none text-sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
                >
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditingProduct(null); resetForm(); }}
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