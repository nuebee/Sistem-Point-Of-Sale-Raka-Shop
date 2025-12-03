import React, { useState } from 'react';
import { Modal } from './Modal.jsx';
import { MapPin, User, Phone, Mail, Truck, FileText, CreditCard, Banknote, Smartphone } from 'lucide-react';
import { useShop } from '../contexts/ShopContext.jsx';

export const DeliveryModal = ({
  isOpen,
  onClose,
  customers,
  cartItems,
  total,
  onSelectCustomer
}) => {
  const { settings: shopSettings } = useShop();
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentStep, setCurrentStep] = useState(1); // 1: customer, 2: payment, 3: invoice
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('cod');

  // Filter customers with addresses (berlangganan)
  const subscribedCustomers = customers.filter(customer => 
    customer.address && 
    customer.address.trim() !== '' && 
    customer.isActive
  );

  // Filter customers based on search
  const filteredCustomers = subscribedCustomers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone.includes(searchTerm)
  );

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
  };

  const handleNextStep = () => {
    if (currentStep === 1 && selectedCustomer) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      // If payment method is COD, go to invoice (step 3)
      // If payment method is not COD, process directly
      if (selectedPaymentMethod === 'cod') {
        setCurrentStep(3);
      } else {
        // Process delivery order directly with payment now
        handleProcessDelivery();
      }
    }
  };

  const handleBackStep = () => {
    if (currentStep === 3) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(1);
    }
  };

  const handleProcessDelivery = () => {
    onSelectCustomer({
      customer: selectedCustomer,
      paymentMethod: selectedPaymentMethod,
      processNow: selectedPaymentMethod !== 'cod' // If not COD, process immediately
    });
    onClose();
    // Reset state
    setSelectedCustomer(null);
    setCurrentStep(1);
    setSelectedPaymentMethod('cod');
    setSearchTerm('');
  };

  const handleCloseModal = () => {
    onClose();
    // Reset state
    setSelectedCustomer(null);
    setCurrentStep(1);
    setSelectedPaymentMethod('cod');
    setSearchTerm('');
  };

  const generateInvoiceNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const time = String(now.getHours()).padStart(2, '0') + String(now.getMinutes()).padStart(2, '0');
    return `INV-${year}${month}${day}-${time}`;
  };

  // Step 3: Invoice Display
  if (currentStep === 3 && selectedCustomer) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={handleCloseModal}
        title="Invoice Delivery"
        size="lg"
      >
        <div className="space-y-6">
          {/* Invoice Header */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-blue-900">{shopSettings?.name || 'Raka Shop'} POS</h3>
                <p className="text-sm text-blue-700">Invoice Pengiriman</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-blue-700">No. Invoice</p>
                <p className="font-semibold text-blue-900">{generateInvoiceNumber()}</p>
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                <User className="h-4 w-4 mr-2" />
                Informasi Pelanggan
              </h4>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Nama:</span> {selectedCustomer.name}</p>
                <p><span className="font-medium">Email:</span> {selectedCustomer.email}</p>
                <p><span className="font-medium">Telepon:</span> {selectedCustomer.phone}</p>
                <p><span className="font-medium">Metode Bayar:</span> {
                  selectedPaymentMethod === 'cod' ? 'Cash on Delivery (COD)' :
                  selectedPaymentMethod === 'cash' ? 'Tunai' :
                  selectedPaymentMethod === 'card' ? 'Kartu' : 'Digital Wallet'
                }</p>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                <MapPin className="h-4 w-4 mr-2" />
                Alamat Pengiriman
              </h4>
              <p className="text-sm">{selectedCustomer.address}</p>
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white border rounded-lg">
            <div className="p-4 border-b">
              <h4 className="font-semibold text-gray-900 flex items-center">
                <FileText className="h-4 w-4 mr-2" />
                Detail Pesanan
              </h4>
            </div>
            <div className="p-4">
              <div className="space-y-3">
                {cartItems.map((item, index) => (
                  <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100">
                    <div>
                      <p className="font-medium">{item.product.name}</p>
                      <p className="text-sm text-gray-600">
                        {item.quantity} x Rp {item.product.price.toLocaleString()}
                      </p>
                    </div>
                    <p className="font-semibold">
                      Rp {(item.quantity * item.product.price).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total Pesanan:</span>
                  <span className="text-blue-600">Rp {total.toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  *Pembayaran: {
                    selectedPaymentMethod === 'cod' ? 'Cash on Delivery (COD)' :
                    selectedPaymentMethod === 'cash' ? 'Tunai' :
                    selectedPaymentMethod === 'card' ? 'Kartu' : 'Digital Wallet'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={handleBackStep}
              className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Kembali
            </button>
            <button
              onClick={handleProcessDelivery}
              className="flex-2 bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
            >
              <Truck className="h-4 w-4 mr-2" />
              Proses Pengiriman
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  // Step 2: Payment Method Selection
  if (currentStep === 2) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={handleCloseModal}
        title="Pilih Metode Pembayaran"
        size="md"
      >
        <div className="space-y-4">
          {/* Selected Customer Info */}
          {selectedCustomer && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-center mb-2">
                <User className="h-5 w-5 text-blue-600 mr-2" />
                <span className="font-semibold text-blue-800">Pelanggan Terpilih</span>
              </div>
              <div className="text-sm text-blue-700">
                <p><span className="font-medium">Nama:</span> {selectedCustomer.name}</p>
                <p><span className="font-medium">Alamat:</span> {selectedCustomer.address}</p>
              </div>
            </div>
          )}

          {/* Payment Method Selection */}
          <div className="space-y-3">
            <div className="text-lg font-semibold text-gray-900">Pilih Metode Pembayaran:</div>
            
            <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50 border-orange-300 bg-orange-50">
              <input
                type="radio"
                name="deliveryPaymentMethod"
                value="cod"
                checked={selectedPaymentMethod === 'cod'}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="mr-3"
              />
              <Truck className="h-5 w-5 mr-3 text-orange-600" />
              <div>
                <span className="font-medium text-gray-900">Cash on Delivery (COD)</span>
                <p className="text-sm text-gray-600">Bayar saat barang diterima → Lanjut ke Invoice</p>
              </div>
            </label>

            <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="deliveryPaymentMethod"
                value="cash"
                checked={selectedPaymentMethod === 'cash'}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="mr-3"
              />
              <Banknote className="h-5 w-5 mr-3 text-green-600" />
              <div>
                <span className="font-medium text-gray-900">Tunai (Dibayar Sekarang)</span>
                <p className="text-sm text-gray-600">Bayar di kasir sebelum pengiriman → Langsung ke Struk</p>
              </div>
            </label>

            <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="deliveryPaymentMethod"
                value="card"
                checked={selectedPaymentMethod === 'card'}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="mr-3"
              />
              <CreditCard className="h-5 w-5 mr-3 text-blue-600" />
              <div>
                <span className="font-medium text-gray-900">Kartu (Dibayar Sekarang)</span>
                <p className="text-sm text-gray-600">Bayar dengan kartu debit/kredit → Langsung ke Struk</p>
              </div>
            </label>

            <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
              <input
                type="radio"
                name="deliveryPaymentMethod"
                value="digital"
                checked={selectedPaymentMethod === 'digital'}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="mr-3"
              />
              <Smartphone className="h-5 w-5 mr-3 text-purple-600" />
              <div>
                <span className="font-medium text-gray-900">Digital Wallet (Dibayar Sekarang)</span>
                <p className="text-sm text-gray-600">Bayar dengan e-wallet/QRIS → Langsung ke Struk</p>
              </div>
            </label>
          </div>

          {/* Total Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total Pesanan:</span>
              <span className="text-blue-600">Rp {total.toLocaleString()}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={handleBackStep}
              className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition-colors"
            >
              Kembali
            </button>
            <button
              onClick={handleNextStep}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {selectedPaymentMethod === 'cod' ? 'Lanjut ke Invoice' : 'Proses Pembayaran'}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  // Step 1: Customer Selection
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pilih Pelanggan untuk Delivery"
      size="lg"
    >
      <div className="space-y-4">
        {/* Info */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex items-center">
            <Truck className="h-5 w-5 text-blue-600 mr-2" />
            <div>
              <p className="font-semibold text-blue-900">Layanan Pengiriman</p>
              <p className="text-sm text-blue-700">Hanya tersedia untuk pelanggan berlangganan dengan alamat terdaftar</p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Cari pelanggan berdasarkan nama, email, atau telepon..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Customer List */}
        <div className="max-h-96 overflow-y-auto">
          {filteredCustomers.length === 0 ? (
            <div className="text-center py-8">
              <User className="h-12 w-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">
                {subscribedCustomers.length === 0 
                  ? "Belum ada pelanggan berlangganan dengan alamat terdaftar"
                  : "Tidak ada pelanggan yang sesuai dengan pencarian"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredCustomers.map((customer) => (
                <div
                  key={customer._id}
                  onClick={() => handleSelectCustomer(customer)}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedCustomer?._id === customer._id
                      ? 'bg-blue-50 border-blue-500'
                      : 'hover:bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{customer.name}</h4>
                      <div className="mt-1 space-y-1">
                        <p className="text-sm text-gray-600 flex items-center">
                          <Mail className="h-3 w-3 mr-1" />
                          {customer.email}
                        </p>
                        <p className="text-sm text-gray-600 flex items-center">
                          <Phone className="h-3 w-3 mr-1" />
                          {customer.phone}
                        </p>
                        <p className="text-sm text-gray-600 flex items-center">
                          <MapPin className="h-3 w-3 mr-1" />
                          {customer.address}
                        </p>
                      </div>
                    </div>
                    

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4">
          <button
            onClick={handleCloseModal}
            className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg hover:bg-gray-400 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={handleNextStep}
            disabled={!selectedCustomer}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Pilih Pembayaran
          </button>
        </div>
      </div>
    </Modal>
  );
};
