import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { ProductProvider } from './contexts/ProductContext';
import { UserProvider } from './contexts/UserContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminLayout } from './layouts/AdminLayout';
import { LoginPage } from './pages/LoginPage';
import { CashierPage } from './pages/CashierPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { ProductManagement } from './pages/ProductManagement';
import { UserManagement } from './pages/UserManagement';
import { ReportsPage } from './pages/ReportsPage';

function App() {
  return (
    <AuthProvider>
      <UserProvider>
        <ProductProvider>
          <CartProvider>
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
                  <Route path="reports" element={<ReportsPage />} />
                </Route>
                
                <Route path="/" element={<Navigate to="/login" replace />} />
              </Routes>
            </Router>
          </CartProvider>
        </ProductProvider>
      </UserProvider>
    </AuthProvider>
  );
}

export default App;