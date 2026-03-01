import { useState, useEffect } from 'react';
import { Save, MapPin, Phone, Mail, Globe, Clock, Download, Shield, CheckCircle } from 'lucide-react';
import { adminApiCall } from '../../../lib/supabase';
import { toast } from 'sonner';

export default function AdminSettings() {
  const [currentMasterPassword, setCurrentMasterPassword] = useState('');
  const [newMasterPassword, setNewMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function handleUpdateMasterPassword(e: React.FormEvent) {
    e.preventDefault();

    if (newMasterPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      const adminToken = localStorage.getItem('adminAccessToken');
      if (adminToken) {
        localStorage.setItem('accessToken', adminToken);
      }

      await adminApiCall('/settings/master-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: currentMasterPassword,
          newPassword: newMasterPassword,
        }),
      });

      toast.success('✅ Master password updated successfully! Your new password is now active.');
      setCurrentMasterPassword('');
      setNewMasterPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      if (error.message.includes('Invalid current')) {
        toast.error('❌ Current password is incorrect. Please try again.');
      } else {
        toast.error(error.message || 'Failed to update master password');
      }
    }
  }

  async function exportFinancialReport() {
    try {
      const adminToken = localStorage.getItem('adminAccessToken');
      if (adminToken) {
        localStorage.setItem('accessToken', adminToken);
      }

      const [orders, products, inventory] = await Promise.all([
        adminApiCall('/orders'),
        adminApiCall('/products'),
        adminApiCall('/inventory'),
      ]);

      // Calculate totals
      const totalRevenue = orders.reduce((sum: number, order: any) => sum + order.total, 0);
      const totalSales = orders.length;

      // Create report content
      const reportContent = `
PUFF SOUL FINANCIAL REPORT
Generated: ${new Date().toLocaleString()}
================================

SUMMARY
-------
Total Revenue: KSH ${totalRevenue.toLocaleString()}
Total Sales: ${totalSales}
Total Products: ${products.length}

RECENT ORDERS
-------------
${orders.slice(0, 10).map((order: any) => 
  `Order #${order.id.slice(-8)} - ${new Date(order.createdAt).toLocaleDateString()} - KSH ${order.total.toLocaleString()}`
).join('\n')}

INVENTORY STATUS
----------------
${inventory.map((inv: any) => {
  const product = products.find((p: any) => p.id === inv.productId);
  return `${product?.name || 'Unknown'}: ${inv.remaining} units (${inv.remaining < 10 ? 'LOW STOCK' : 'OK'})`;
}).join('\n')}
      `;

      // Download as text file
      const blob = new Blob([reportContent], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `puff-soul-report-${new Date().toISOString().split('T')[0]}.txt`;
      a.click();
      
      toast.success('Financial report exported');
    } catch (error) {
      toast.error('Failed to export report');
      console.error(error);
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#F4F4F4] mb-2">Settings</h1>
        <p className="text-[#7C9A87]">Manage system settings and security</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Update Master Password */}
        <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
          <div className="flex items-center space-x-3 mb-6">
            <Save className="w-6 h-6 text-[#E3C77A]" />
            <h2 className="text-xl font-semibold text-[#F4F4F4]">Master Password</h2>
          </div>

          <p className="text-[#7C9A87] text-sm mb-6">
            The master password is required for sensitive operations like deleting products and viewing financial data. Contact system administrator if you need assistance.
          </p>

          {/* Password Requirements Info */}
          <div className="bg-[#1E3A34] border border-[#C8A97E]/30 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-2">
              <Shield className="w-5 h-5 text-[#C8A97E] mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="text-[#C8A97E] font-semibold text-sm mb-2">Password Requirements</h3>
                <ul className="text-[#7C9A87] text-xs space-y-1">
                  <li>• Minimum 8 characters</li>
                  <li>• Use a strong, unique password</li>
                  <li>• Store it securely - cannot be recovered if lost</li>
                  <li>• Changes take effect immediately</li>
                </ul>
              </div>
            </div>
          </div>

          <form onSubmit={handleUpdateMasterPassword} className="space-y-4">
            <div>
              <label className="block text-[#F4F4F4] mb-2">Current Master Password</label>
              <input
                type="password"
                required
                value={currentMasterPassword}
                onChange={(e) => setCurrentMasterPassword(e.target.value)}
                className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              />
            </div>

            <div>
              <label className="block text-[#F4F4F4] mb-2">New Master Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newMasterPassword}
                onChange={(e) => setNewMasterPassword(e.target.value)}
                className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              />
            </div>

            <div>
              <label className="block text-[#F4F4F4] mb-2">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#121212] text-[#F4F4F4] px-4 py-2 rounded border border-[#7C9A87]/30 focus:border-[#E3C77A] outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#E3C77A] text-[#0F2E23] py-3 rounded-lg font-semibold hover:bg-[#c4a95d] transition flex items-center justify-center space-x-2"
            >
              <Save className="w-5 h-5" />
              <span>Update Master Password</span>
            </button>
          </form>
        </div>

        {/* Export Reports */}
        <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
          <div className="flex items-center space-x-3 mb-6">
            <Download className="w-6 h-6 text-[#E3C77A]" />
            <h2 className="text-xl font-semibold text-[#F4F4F4]">Export Reports</h2>
          </div>

          <p className="text-[#7C9A87] text-sm mb-6">
            Download comprehensive reports of your business data including sales, inventory, and financial metrics.
          </p>

          <button
            onClick={exportFinancialReport}
            className="w-full bg-[#7C9A87] text-[#F4F4F4] py-3 rounded-lg font-semibold hover:bg-[#5a7a6a] transition flex items-center justify-center space-x-2"
          >
            <Download className="w-5 h-5" />
            <span>Export Financial Report</span>
          </button>

          <div className="mt-6 p-4 bg-[#121212] rounded-lg">
            <h3 className="text-[#F4F4F4] font-semibold mb-2">Report Includes:</h3>
            <ul className="text-[#7C9A87] text-sm space-y-1">
              <li>• Total revenue and sales</li>
              <li>• Recent order details</li>
              <li>• Inventory status</li>
              <li>• Low stock alerts</li>
            </ul>
          </div>
        </div>

        {/* System Information */}
        <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
          <h2 className="text-xl font-semibold text-[#F4F4F4] mb-6">System Information</h2>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center pb-3 border-b border-[#7C9A87]/30">
              <span className="text-[#7C9A87]">System Version</span>
              <span className="text-[#F4F4F4] font-semibold">1.0.0</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-[#7C9A87]/30">
              <span className="text-[#7C9A87]">Database</span>
              <span className="text-[#F4F4F4] font-semibold">Supabase</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#7C9A87]">Last Updated</span>
              <span className="text-[#F4F4F4] font-semibold">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Quick Info */}
        <div className="bg-[#0F2E23] rounded-lg p-6 border border-[#7C9A87]/30">
          <h2 className="text-xl font-semibold text-[#F4F4F4] mb-6">Important Notes</h2>
          
          <div className="space-y-4 text-sm text-[#7C9A87]">
            <p>
              <strong className="text-[#F4F4F4]">Security:</strong> Always keep your master password secure. 
              It's required for critical operations and cannot be recovered if lost.
            </p>
            <p>
              <strong className="text-[#F4F4F4]">Data Backup:</strong> Regularly export your financial reports 
              to maintain offline records of your business data.
            </p>
            <p>
              <strong className="text-[#F4F4F4]">Inventory:</strong> Monitor low stock alerts regularly to avoid 
              running out of popular products.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}