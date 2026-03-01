import { useState, useEffect } from 'react';
import { Package, Trash2, MapPin } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';

const statusOptions = ['paid', 'processed', 'shipped', 'on_route', 'delivered'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const adminToken = localStorage.getItem('adminAccessToken');
    if (adminToken) {
      localStorage.setItem('accessToken', adminToken);
    }
    loadOrders();
  }, []);

  async function loadOrders() {
    try {
      const data = await adminApiCall('/orders');
      setOrders(data.sort((a: any, b: any) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch (error) {
      toast.error('Failed to load orders');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function updateOrderStatus(orderId: string, newStatus: string) {
    try {
      await adminApiCall(`/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success('Order status updated');
      loadOrders();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update order');
    }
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
      loadOrders();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reset data');
    }
  }

  if (loading) {
    return <div className="p-8"><div className="text-[#E3C77A]">Loading...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Orders</h1>
          <p className="text-[#7C9A87]">Manage customer orders and shipping</p>
        </div>
        {orders.length > 0 && (
          <button
            onClick={handleResetData}
            className="bg-red-500 text-[#F4F4F4] px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition flex items-center space-x-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset All Data</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="bg-[#0F2E23] rounded-lg p-12 text-center">
            <Package className="w-16 h-16 text-[#7C9A87] mx-auto mb-4" />
            <p className="text-[#7C9A87] text-lg">No orders yet</p>
          </div>
        ) : (
          orders.map((order) => (
            <div key={order.id} className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-[#F4F4F4] font-semibold text-lg">Order #{order.id.slice(-8)}</p>
                  <p className="text-[#7C9A87] text-sm">
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[#E3C77A] font-bold text-2xl">
                    KSH {order.total.toLocaleString()}
                  </p>
                  <p className="text-[#7C9A87] text-sm">{order.items.length} items</p>
                  {order.shippingFee && (
                    <p className="text-[#7C9A87] text-xs">+ KSH {order.shippingFee} shipping</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-[#7C9A87] text-sm mb-2">Customer Info:</p>
                  <p className="text-[#F4F4F4]">{order.shippingAddress?.name}</p>
                  <p className="text-[#7C9A87] text-sm">{order.shippingAddress?.email}</p>
                  <p className="text-[#7C9A87] text-sm">{order.shippingAddress?.phone}</p>
                </div>
                <div>
                  <p className="text-[#7C9A87] text-sm mb-2">Shipping Address:</p>
                  <p className="text-[#F4F4F4]">{order.shippingAddress?.address}</p>
                  <p className="text-[#F4F4F4]">
                    {order.shippingAddress?.city} {order.shippingAddress?.postalCode}
                  </p>
                </div>
              </div>

              {/* Delivery Location */}
              {order.shippingAddress?.region && (
                <div className="mb-4 bg-[#121212] rounded-lg p-4 border border-[#E3C77A]/30">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-[#E3C77A] mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-[#7C9A87] text-xs mb-1 uppercase tracking-wide">Delivery Location</p>
                      <p className="text-[#F4F4F4] font-semibold text-base">
                        {order.shippingAddress.region}
                      </p>
                      <p className="text-[#7C9A87] text-sm mt-1">
                        {order.shippingAddress.address}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mb-4">
                <p className="text-[#7C9A87] text-sm mb-2">Items:</p>
                <div className="space-y-1">
                  {order.items.map((item: any, index: number) => (
                    <p key={index} className="text-[#F4F4F4] text-sm">
                      {item.quantity}x {item.name} - KSH {(item.price * item.quantity).toLocaleString()}
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[#7C9A87]/30">
                <span className="text-[#7C9A87]">Order Status:</span>
                <select
                  value={order.status}
                  onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                  className="bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
                >
                  {statusOptions.map(status => (
                    <option key={status} value={status}>
                      {status.replace('_', ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}