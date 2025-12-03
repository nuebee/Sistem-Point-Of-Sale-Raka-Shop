import React, { useState, useEffect } from 'react';
import { Store, Phone, MapPin, Save, X, Edit2 } from 'lucide-react';
import { useShop } from '../contexts/ShopContext.jsx';

export const ShopSettings = ({ isOpen, onClose }) => {
  const { settings: shopSettings, loading, error, updateSettings, clearError } = useShop();
  const [shopData, setShopData] = useState({
    name: shopSettings?.name || 'Raka Shop',
    address: shopSettings?.address || 'Jl. Sudirman No. 123, Jakarta Pusat',
    phone: shopSettings?.phone || '(021) 123-4567',
    email: shopSettings?.email || 'info@rakashop.com',
    description: shopSettings?.description || 'Toko retail terpercaya dengan berbagai produk berkualitas'
  });
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen && shopSettings) {
      setShopData({
        name: shopSettings.name || 'Raka Shop',
        address: shopSettings.address || 'Jl. Sudirman No. 123, Jakarta Pusat',
        phone: shopSettings.phone || '(021) 123-4567',
        email: shopSettings.email || 'info@rakashop.com',
        description: shopSettings.description || 'Toko retail terpercaya dengan berbagai produk berkualitas'
      });
    }
  }, [isOpen, shopSettings]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShopData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear messages when user starts typing
    setSuccess('');
    clearError();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSuccess('');

    try {
      console.log('📦 ShopSettings: handleSave called');
      console.log('📦 Current shop data:', shopData);

      // Validate required fields
      if (!shopData.name.trim()) {
        throw new Error('Nama toko harus diisi');
      }
      if (!shopData.address.trim()) {
        throw new Error('Alamat toko harus diisi');
      }
      if (!shopData.phone.trim()) {
        throw new Error('Nomor telepon harus diisi');
      }

      const updateData = {
        name: shopData.name.trim(),
        address: shopData.address.trim(),
        phone: shopData.phone.trim(),
        email: shopData.email.trim() || undefined,
        description: shopData.description.trim() || undefined
      };

      console.log('📦 Prepared update data:', updateData);

      const result = await updateSettings(updateData);
      console.log('✅ ShopSettings: API call successful');
      console.log('✅ ShopSettings: Result received:', result);

      if (result.success) {
        setSuccess('Pengaturan toko berhasil disimpan!');

        // Close modal after success
        setTimeout(() => {
          onClose();
          setSuccess('');
        }, 2000);
      } else {
        throw new Error(result.error);
      }

    } catch (error) {
      console.error('❌ ShopSettings: Error in handleSave:');
      console.error('❌ Error message:', error.message);
      console.error('❌ Error object:', error);
      clearError();
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
      clearError();
      setSuccess('');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Store className="h-6 w-6 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">
                Pengaturan Toko
              </h3>
            </div>
            <button
              onClick={handleClose}
              disabled={loading}
              className="text-gray-400 hover:text-gray-500 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-6">
          <div className="space-y-6">
            {/* Shop Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nama Toko *
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  value={shopData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Masukkan nama toko"
                  required
                />
                <Store className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Alamat Toko *
              </label>
              <div className="relative">
                <textarea
                  name="address"
                  value={shopData.address}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 resize-none"
                  placeholder="Masukkan alamat lengkap toko"
                  required
                />
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nomor Telepon *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  name="phone"
                  value={shopData.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Masukkan nomor telepon"
                  required
                />
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={shopData.email}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                placeholder="Masukkan email toko (opsional)"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Deskripsi
              </label>
              <textarea
                name="description"
                value={shopData.description}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 resize-none"
                placeholder="Masukkan deskripsi singkat tentang toko"
              />
            </div>
          </div>

          {/* Messages */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              <p className="text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              <p className="text-sm">{success}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Simpan
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};