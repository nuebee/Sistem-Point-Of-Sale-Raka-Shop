import React from 'react';
import { formatCurrency } from '../utils/format.js';
import { useShop } from '../contexts/ShopContext.jsx';

export const Receipt = ({
  transaction,
  onPrint,
  onSendEmail,
  customer
}) => {
  const { settings: shopSettings } = useShop();
  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      window.print();
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white border-2 border-dashed border-gray-300 p-6 font-mono text-sm">
      <div className="text-center mb-4">
        <h2 className="font-bold text-xl">{shopSettings?.name?.toUpperCase() || 'RAKA SHOP'}</h2>
        <p className="text-gray-600">{shopSettings?.address || 'Jl. Sudirman No. 123'}</p>
        <p className="text-gray-600">Telp: {shopSettings?.phone || '(021) 123-4567'}</p>
        <div className="border-t border-dashed border-gray-300 my-2"></div>
      </div>

      <div className="mb-4">
        <div className="flex justify-between">
          <span>No. Transaksi:</span>
          <span>{transaction.id}</span>
        </div>
        <div className="flex justify-between">
          <span>Tanggal:</span>
          <span>{new Date(transaction.date || transaction.createdAt).toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between">
          <span>Kasir:</span>
          <span>{transaction.cashierName}</span>
        </div>

        {/* Customer Information for Delivery Orders */}
        {transaction.isDelivery && transaction.customer && (
          <>
            <div className="flex justify-between">
              <span>Pelanggan:</span>
              <span>{transaction.customer.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Telepon:</span>
              <span>{transaction.customer.phone}</span>
            </div>
            <div className="text-left mt-2">
              <span>Alamat Pengiriman:</span>
              <p className="text-xs text-gray-600 mt-1">{transaction.deliveryAddress}</p>
            </div>
          </>
        )}

        <div className="border-t border-dashed border-gray-300 my-2"></div>
      </div>

      <div className="mb-4">
        {transaction.items.map((item, index) => (
          <div key={index} className="mb-2">
            <div className="flex justify-between">
              <span className="truncate">{item.product.name}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>{item.quantity} x {formatCurrency(item.product.price)}</span>
              <span>{formatCurrency(item.quantity * item.product.price)}</span>
            </div>
          </div>
        ))}
        <div className="border-t border-dashed border-gray-300 my-2"></div>
      </div>

      <div className="mb-4">
        <div className="flex justify-between font-bold text-lg">
          <span>TOTAL:</span>
          <span>{formatCurrency(transaction.total)}</span>
        </div>
        <div className="flex justify-between">
          <span>Pembayaran:</span>
          <span className="capitalize">
            {transaction.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' :
             transaction.paymentMethod === 'cash' ? 'Tunai' :
             transaction.paymentMethod === 'card' ? 'Kartu' : 'Digital Wallet'}
          </span>
        </div>

        {/* Delivery Information */}
        {transaction.isDelivery && (
          <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded text-xs">
            <div className="text-center font-semibold text-green-800 mb-1">
              🚚 PESANAN DELIVERY - SUDAH DIBAYAR
            </div>
            <p className="text-green-700">• Pembayaran telah diterima di kasir</p>
            <p className="text-green-700">• Barang akan dikirim ke alamat tertera</p>
            <p className="text-green-700">• Estimasi pengiriman 1-2 hari kerja</p>
            <p className="text-green-700">• Tidak ada pembayaran lagi saat pengiriman</p>
          </div>
        )}
      </div>

      <div className="text-center text-gray-600 mb-4">
        <p>{transaction.isDelivery ? 'Terima kasih atas pesanan delivery Anda!' : 'Terima kasih atas kunjungan Anda!'}</p>
        <p>{transaction.isDelivery ? 'Pembayaran telah diterima, barang akan segera dikirim' : 'Barang yang sudah dibeli tidak dapat ditukar/dikembalikan'}</p>
        {transaction.isDelivery && (
          <p className="text-xs text-blue-600 mt-2">Simpan struk ini sebagai bukti pembayaran dan pesanan</p>
        )}
      </div>

      <div className="text-center">
        <div className="flex space-x-3 justify-center print:hidden">
          <button
            onClick={handlePrint}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
          >
            Cetak Struk
          </button>
          {onSendEmail && (
            <button
              onClick={onSendEmail}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors"
            >
              Kirim via Email
            </button>
          )}
        </div>
      </div>
    </div>
  );
};