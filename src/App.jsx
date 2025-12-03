import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { CartProvider } from './contexts/CartContext.jsx';
import { ProductProvider } from './contexts/ProductContext.jsx';
import { UserProvider } from './contexts/UserContext.jsx';
import { CustomerProvider } from './contexts/CustomerContext.jsx';
import { ShopProvider } from './contexts/ShopContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { CashierPage } from './pages/CashierPage.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import { ProductManagement } from './pages/ProductManagement.jsx';
import { UserManagement } from './pages/UserManagement.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { CustomerManagement } from './pages/CustomerManagement.jsx';
import { DeliveryOrders } from './pages/DeliveryOrders.jsx';

function App() {
  return (
    <AuthProvider>
      <ShopProvider>
        <UserProvider>
          <ProductProvider>
            <CartProvider>
              <CustomerProvider>
              <Router>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  
                  <Route 
                    path="/cashier" 
                    element={
                      <ProtectedRoute requiredRole="kasir">
                        <CashierPage />
                      </ProtectedRoute>
                    } 
                  />
                  
                  <Route
                    path="/admin/*"
                    element={
                      <ProtectedRoute requiredRole="pemilik">
                        <AdminLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<AdminDashboard />} />
                    <Route path="products" element={<ProductManagement />} />
                    <Route path="users" element={<UserManagement />} />
                    <Route path="customers" element={<CustomerManagement />} />
                    <Route path="delivery-orders" element={<DeliveryOrders />} />
                    <Route path="reports" element={<ReportsPage />} />
                  </Route>
                  
                  <Route path="/" element={<Navigate to="/login" replace />} />
                  <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
              </Router>
              </CustomerProvider>
            </CartProvider>
          </ProductProvider>
        </UserProvider>
      </ShopProvider>
    </AuthProvider>
  );
}

export default App;