import React from 'react';
import { X, Printer, Check, MapPin, Phone, Calendar, Package, DollarSign } from 'lucide-react';
import { formatCurrency } from '../utils/format.js';
import { useShop } from '../contexts/ShopContext.jsx';

export const DeliveryReceipt = ({
  order,
  isVisible,
  onClose,
  onConfirm
}) => {
  const { settings: shopSettings } = useShop();
  if (!isVisible || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmDelivery = () => {
    onConfirm();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-xl font-bold text-gray-900">Struk Transaksi Delivery</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Receipt Content */}
        <div className="p-6 space-y-6" id="receipt-content">
          {/* Store Header */}
          <div className="text-center border-b pb-4">
            <h2 className="text-2xl font-bold text-blue-600">RAKA SHOP</h2>
            <p className="text-sm text-gray-600">Point of Sale System</p>
            <p className="text-xs text-gray-500">Sistem Kasir & Delivery</p>
          </div>

          {/* Transaction Info */}
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">No. Transaksi:</span>
              <span className="text-sm font-mono">{order._id.substring(0, 8).toUpperCase()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Tanggal:</span>
              <span className="text-sm">{new Date(order.createdAt).toLocaleDateString('id-ID', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Kasir:</span>
              <span className="text-sm">{order.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Jenis:</span>
              <span className="text-sm font-semibold text-blue-600">DELIVERY - COD</span>
            </div>
          </div>

          {/* Customer Info */}
          <div className="bg-blue-50 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold text-blue-900 flex items-center">
              <Package className="h-4 w-4 mr-2" />
              Informasi Pengiriman
            </h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center text-gray-700">
                <span className="font-medium">Customer:</span>
                <span className="ml-2">{order.customer?.name || 'Tidak tersedia'}</span>
              </div>
              {order.customer?.phone && (
                <div className="flex items-center text-gray-700">
                  <Phone className="h-3 w-3 mr-1" />
                  <span>{order.customer.phone}</span>
                </div>
              )}
              <div className="flex items-start text-gray-700">
                <MapPin className="h-3 w-3 mr-1 mt-1 flex-shrink-0" />
                <span className="text-xs leading-tight">{order.deliveryAddress}</span>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            <h4 className="font-semibold text-gray-900 border-b pb-2">Detail Pesanan</h4>
            <div className="space-y-2">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <div className="flex-1">
                    <div className="font-medium">{item.product?.name || 'Produk tidak tersedia'}</div>
                    <div className="text-xs text-gray-600">
                      {item.quantity} x {formatCurrency(item.price)}
                    </div>
                  </div>
                  <div className="font-semibold">
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>
            
            {/* Total */}
            <div className="border-t pt-3 space-y-1">
              <div className="flex justify-between font-bold text-lg">
                <span>TOTAL BAYAR:</span>
                <span className="text-blue-600">{formatCurrency(order.total)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Metode Pembayaran:</span>
                <span className="font-semibold text-orange-600">Cash on Delivery (COD)</span>
              </div>
            </div>
          </div>

          {/* Payment Notice */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start">
              <DollarSign className="h-5 w-5 text-orange-600 mr-3 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-orange-800 mb-1">Pembayaran COD</div>
                <div className="text-orange-700">
                  Pembayaran dilakukan saat barang sampai di tujuan. 
                  Customer membayar <span className="font-bold">{formatCurrency(order.total)}</span> kepada kurir.
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center border-t pt-4 space-y-2">
            <p className="text-xs text-gray-500">
              Terima kasih telah berbelanja di {shopSettings?.name || 'Raka Shop'}
            </p>
            <p className="text-xs text-gray-500">
              Barang yang sudah dibeli tidak dapat ditukar/dikembalikan
            </p>
            <p className="text-xs text-gray-400">
              Dicetak pada: {new Date().toLocaleString('id-ID')}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 p-6 border-t">
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Printer className="h-4 w-4 mr-2" />
            Cetak Struk
          </button>
          <button
            onClick={handleConfirmDelivery}
            className="flex-1 flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Check className="h-4 w-4 mr-2" />
            Konfirmasi Selesai
          </button>
        </div>
      </div>

      {/* Print styles - akan diterapkan ketika user print */}
      {isVisible && (
        <style>
          {`
            @media print {
              body * {
                visibility: hidden;
              }
              #receipt-content,
              #receipt-content * {
                visibility: visible;
              }
              #receipt-content {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
              }
            }
          `}
        </style>
      )}
    </div>
  );
};
