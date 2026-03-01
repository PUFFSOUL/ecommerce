import { useState, useEffect } from 'react';
import { Package, TrendingDown, ArrowUpCircle, ExternalLink, Plus, TrendingUp, Download, Trash2, ChevronDown, ChevronUp, Edit } from 'lucide-react';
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
  'Accessories',
];

export default function AdminInventory() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [showExternalSaleModal, setShowExternalSaleModal] = useState(false);
  const [showEditStockModal, setShowEditStockModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [editingInventory, setEditingInventory] = useState<any>(null);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(categories);
  const [formData, setFormData] = useState({
    quantity: '',
    note: '',
    sellingPrice: '',
    costPrice: '',
    newStockIn: '',
  });

  useEffect(() => {
    const adminToken = localStorage.getItem('adminAccessToken');
    if (adminToken) {
      localStorage.setItem('accessToken', adminToken);
    }
    loadData();
  }, []);

  async function loadData() {
    try {
      const [inventoryData, productsData] = await Promise.all([
        adminApiCall('/inventory'),
        adminApiCall('/products'),
      ]);
      setInventory(inventoryData);
      setProducts(productsData);
    } catch (error) {
      toast.error('Failed to load inventory');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddStock(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApiCall('/inventory/add-stock', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProduct,
          quantity: parseInt(formData.quantity),
          note: formData.note,
        }),
      });
      toast.success('Stock added successfully');
      setShowAddStockModal(false);
      resetForm();
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add stock');
    }
  }

  async function handleExternalSale(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApiCall('/inventory/external-sale', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProduct,
          quantity: parseInt(formData.quantity),
          sellingPrice: parseFloat(formData.sellingPrice),
        }),
      });
      toast.success('External sale recorded');
      setShowExternalSaleModal(false);
      resetForm();
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to record sale');
    }
  }

  async function handleEditStock(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApiCall(`/inventory/edit-stock/${editingInventory.productId}`, {
        method: 'POST',
        body: JSON.stringify({
          newStockIn: parseInt(formData.newStockIn),
          note: formData.note,
        }),
      });
      toast.success('Stock updated successfully');
      setShowEditStockModal(false);
      resetForm();
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update stock');
    }
  }

  function resetForm() {
    setFormData({
      quantity: '',
      note: '',
      sellingPrice: '',
      costPrice: '',
      newStockIn: '',
    });
    setSelectedProduct('');
    setEditingInventory(null);
  }

  function exportToExcel() {
    // Create CSV content
    const headers = ['Product ID', 'SKU', 'Stock In', 'Stock Out', 'Remaining', 'Status'];
    const rows = inventory.map(inv => {
      const product = products.find(p => p.id === inv.productId);
      return [
        inv.productId,
        product?.sku || 'N/A',
        inv.stockIn,
        inv.stockOut,
        inv.remaining,
        inv.remaining < 10 ? 'Low Stock' : 'OK'
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success('Inventory exported');
  }

  async function handleResetData() {
    const confirmed = window.confirm(
      '⚠️ WARNING: This will permanently delete ALL inventory records, stock in/out history, and sales orders. Products will remain but their stock will be reset to 0.\n\nThis action CANNOT be undone.\n\nAre you absolutely sure you want to continue?'
    );
    
    if (!confirmed) return;
    
    const masterPassword = prompt('Enter master password to confirm reset:');
    if (!masterPassword) return;
    
    try {
      const response = await adminApiCall('/inventory/reset', {
        method: 'POST',
        body: JSON.stringify({ masterPassword }),
      });
      
      toast.success(`✅ ${response.message}\n📦 Products reset: ${response.productsReset}\n🛒 Orders deleted: ${response.ordersDeleted}\n💰 Revenue records deleted: ${response.revenuesDeleted}`);
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reset data');
    }
  }

  function toggleCategory(category: string) {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  }

  function getInventoryByCategory(category: string) {
    return inventory.filter(inv => {
      const product = products.find(p => p.id === inv.productId);
      return product?.category === category;
    });
  }

  if (loading) {
    return <div className="p-8"><div className="text-[#E3C77A]">Loading...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Inventory Management</h1>
          <p className="text-[#7C9A87]">Track and manage your stock levels</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleResetData}
            className="bg-red-500 text-[#F4F4F4] px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition flex items-center space-x-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear All Records</span>
          </button>
          <button
            onClick={() => setShowExternalSaleModal(true)}
            className="bg-[#7C9A87] text-[#F4F4F4] px-4 py-2 rounded-lg font-semibold hover:bg-[#5a7a6a] transition flex items-center space-x-2"
          >
            <TrendingDown className="w-4 h-4" />
            <span>Record External Sale</span>
          </button>
          <button
            onClick={() => setShowAddStockModal(true)}
            className="bg-[#E3C77A] text-[#0F2E23] px-4 py-2 rounded-lg font-semibold hover:bg-[#c4a95d] transition flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Stock</span>
          </button>
          <button
            onClick={exportToExcel}
            className="bg-[#0F2E23] text-[#F4F4F4] px-4 py-2 rounded-lg font-semibold border border-[#7C9A87]/30 hover:bg-[#7C9A87]/20 transition flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Expand/Collapse All */}
      {inventory.length > 0 && (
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

      {/* Inventory Organized by Category */}
      <div className="space-y-4">
        {categories.map((category) => {
          const categoryInventory = getInventoryByCategory(category);
          const isExpanded = expandedCategories.includes(category);
          
          if (categoryInventory.length === 0) return null;

          // Calculate totals for this category
          const totalStock = categoryInventory.reduce((sum, inv) => sum + inv.remaining, 0);
          const lowStockCount = categoryInventory.filter(inv => inv.remaining < 10).length;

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
                    {categoryInventory.length} {categoryInventory.length === 1 ? 'item' : 'items'}
                  </span>
                  <span className="bg-[#E3C77A]/20 text-[#E3C77A] px-3 py-1 rounded-full text-sm font-semibold">
                    {totalStock} total units
                  </span>
                  {lowStockCount > 0 && (
                    <span className="bg-red-500/20 text-red-500 px-3 py-1 rounded-full text-sm font-semibold">
                      {lowStockCount} low stock
                    </span>
                  )}
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-[#7C9A87]" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#7C9A87]" />
                )}
              </button>

              {/* Category Inventory */}
              {isExpanded && (
                <div className="border-t border-[#7C9A87]/30">
                  <table className="w-full">
                    <thead className="bg-[#0F2E23]/50">
                      <tr>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">Product</th>
                        <th className="text-left p-4 text-[#7C9A87] font-semibold text-sm">SKU</th>
                        <th className="text-center p-4 text-[#7C9A87] font-semibold text-sm">Stock In</th>
                        <th className="text-center p-4 text-[#7C9A87] font-semibold text-sm">Stock Out</th>
                        <th className="text-center p-4 text-[#7C9A87] font-semibold text-sm">Remaining</th>
                        <th className="text-center p-4 text-[#7C9A87] font-semibold text-sm">Status</th>
                        <th className="text-right p-4 text-[#7C9A87] font-semibold text-sm">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categoryInventory.map((inv, index) => {
                        const product = products.find(p => p.id === inv.productId);
                        return (
                          <motion.tr
                            key={inv.productId}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: index * 0.05 }}
                            className="border-t border-[#7C9A87]/20 hover:bg-[#121212]/30 transition"
                          >
                            <td className="p-4">
                              <div className="flex items-center space-x-3">
                                {product?.images?.[0] && (
                                  <img
                                    src={product.images[0]}
                                    alt={product.name}
                                    className="w-10 h-10 object-cover rounded-lg border border-[#7C9A87]/30"
                                  />
                                )}
                                <span className="text-[#F4F4F4] font-medium">
                                  {product?.name || 'Unknown Product'}
                                </span>
                              </div>
                            </td>
                            <td className="p-4 text-[#7C9A87] text-sm">{product?.sku || 'N/A'}</td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center space-x-1 text-green-500 font-semibold">
                                <TrendingUp className="w-4 h-4" />
                                <span>{inv.stockIn}</span>
                              </div>
                            </td>
                            <td className="p-4 text-center text-red-500 font-semibold">
                              {inv.stockOut}
                            </td>
                            <td className="p-4 text-center">
                              <span className={`text-lg font-bold ${
                                inv.remaining > 10 ? 'text-green-400' : 
                                inv.remaining > 0 ? 'text-yellow-400' : 'text-red-400'
                              }`}>
                                {inv.remaining}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                inv.remaining < 10 
                                  ? 'bg-red-500/20 text-red-500' 
                                  : 'bg-green-500/20 text-green-500'
                              }`}>
                                {inv.remaining < 10 ? 'Low Stock' : 'OK'}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex justify-end">
                                <button
                                  onClick={() => {
                                    setEditingInventory(inv);
                                    setSelectedProduct(inv.productId);
                                    setFormData({
                                      ...formData,
                                      newStockIn: inv.stockIn.toString(),
                                    });
                                    setShowEditStockModal(true);
                                  }}
                                  className="p-2 text-[#E3C77A] hover:bg-[#E3C77A]/10 rounded transition"
                                  title="Edit Stock In"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* No Inventory Message */}
      {inventory.length === 0 && (
        <div className="bg-[#0F2E23] rounded-lg border border-[#7C9A87]/30 p-12 text-center">
          <p className="text-[#7C9A87] text-lg">No inventory records yet. Click "Add Stock" to get started!</p>
        </div>
      )}

      {/* Add Stock Modal */}
      {showAddStockModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-[#0F2E23] rounded-lg p-6 max-w-md w-full">
            <h2 className="text-2xl font-bold text-[#F4F4F4] mb-6">Add Stock</h2>
            <form onSubmit={handleAddStock} className="space-y-4">
              <div>
                <label className="block text-[#F4F4F4] mb-2">Product</label>
                <select
                  required
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                >
                  <option value="">Select a product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Quantity</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Note (optional)</label>
                <input
                  type="text"
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  placeholder="e.g., New shipment"
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
                >
                  Add Stock
                </button>
                <button
                  type="button"
                  onClick={() => { setShowAddStockModal(false); resetForm(); }}
                  className="flex-1 bg-[#7C9A87] text-[#F4F4F4] py-3 rounded-lg font-semibold hover:bg-[#5a7a6a] transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* External Sale Modal */}
      {showExternalSaleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-[#0F2E23] rounded-lg p-6 max-w-md w-full">
            <h2 className="text-2xl font-bold text-[#F4F4F4] mb-6">Record External Sale</h2>
            <form onSubmit={handleExternalSale} className="space-y-4">
              <div>
                <label className="block text-[#F4F4F4] mb-2">Product</label>
                <select
                  required
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                >
                  <option value="">Select a product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Quantity Sold</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div>
                <label className="block text-[#F4F4F4] mb-2">Selling Price (per unit)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.sellingPrice}
                  onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                  className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
                >
                  Record Sale
                </button>
                <button
                  type="button"
                  onClick={() => { setShowExternalSaleModal(false); resetForm(); }}
                  className="flex-1 bg-[#7C9A87] text-[#F4F4F4] py-3 rounded-lg font-semibold hover:bg-[#5a7a6a] transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Stock Modal */}
      {showEditStockModal && editingInventory && (() => {
        const product = products.find(p => p.id === editingInventory.productId);
        return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-[#0F2E23] rounded-lg p-6 max-w-md w-full">
              <h2 className="text-2xl font-bold text-[#F4F4F4] mb-6">Edit Stock In</h2>
              <form onSubmit={handleEditStock} className="space-y-4">
                <div>
                  <label className="block text-[#F4F4F4] mb-2">Product</label>
                  <div className="w-full bg-[#121212]/50 text-[#7C9A87] px-4 py-2 rounded border border-[#7C9A87]/30">
                    {product?.name || 'Unknown Product'}
                  </div>
                </div>

                <div className="bg-[#7C9A87]/10 border border-[#7C9A87]/30 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-[#7C9A87]">Current Stock In:</span>
                      <p className="text-[#E3C77A] font-bold text-lg">{editingInventory.stockIn}</p>
                    </div>
                    <div>
                      <span className="text-[#7C9A87]">Stock Out:</span>
                      <p className="text-red-400 font-bold text-lg">{editingInventory.stockOut}</p>
                    </div>
                    <div>
                      <span className="text-[#7C9A87]">Current Remaining:</span>
                      <p className="text-green-400 font-bold text-lg">{editingInventory.remaining}</p>
                    </div>
                    <div>
                      <span className="text-[#7C9A87]">New Remaining:</span>
                      <p className="text-green-400 font-bold text-lg">
                        {formData.newStockIn ? parseInt(formData.newStockIn) - editingInventory.stockOut : '-'}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[#F4F4F4] mb-2">New Stock In Value</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.newStockIn}
                    onChange={(e) => setFormData({ ...formData, newStockIn: e.target.value })}
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                    placeholder="Enter new stock in value"
                  />
                </div>

                <div>
                  <label className="block text-[#F4F4F4] mb-2">Note (optional)</label>
                  <input
                    type="text"
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    placeholder="e.g., Corrected inventory count"
                    className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                  />
                </div>

                <div className="flex space-x-4 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition"
                  >
                    Update Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowEditStockModal(false); resetForm(); }}
                    className="flex-1 bg-[#7C9A87] text-[#F4F4F4] py-3 rounded-lg font-semibold hover:bg-[#5a7a6a] transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}