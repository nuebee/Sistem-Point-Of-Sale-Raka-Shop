import React from 'react';
import { Transaction } from '../types';
import { formatCurrency } from '../utils/format';

interface ReceiptProps {
  transaction: Transaction;
  onPrint?: () => void;
}

export const Receipt: React.FC<ReceiptProps> = ({ transaction, onPrint }) => {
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
        <h2 className="font-bold text-xl">RAKA SHOP</h2>
        <p className="text-gray-600">Jl. Sudirman No. 123</p>
        <p className="text-gray-600">Telp: (021) 123-4567</p>
        <div className="border-t border-dashed border-gray-300 my-2"></div>
      </div>

      <div className="mb-4">
        <div className="flex justify-between">
          <span>No. Transaksi:</span>
          <span>{transaction.id}</span>
        </div>
        <div className="flex justify-between">
          <span>Tanggal:</span>
          <span>{new Date(transaction.date).toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between">
          <span>Kasir:</span>
          <span>{transaction.cashierName}</span>
        </div>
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
          <span className="capitalize">{transaction.paymentMethod}</span>
        </div>
      </div>

      <div className="text-center text-gray-600 mb-4">
        <p>Terima kasih atas kunjungan Anda!</p>
        <p>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</p>
      </div>

      <div className="text-center">
        <button
          onClick={handlePrint}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors print:hidden"
        >
          Cetak Struk
        </button>
      </div>
    </div>
  );
};