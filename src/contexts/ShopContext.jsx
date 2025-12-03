import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { getShopSettingsApi, updateShopSettingsApi } from '../services/shopService';

const shopReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_SETTINGS':
      return {
        ...state,
        settings: action.payload,
        loading: false,
        error: null
      };
    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
        loading: false,
        error: null
      };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'INITIALIZE':
      return { ...state, initialized: true };
    default:
      return state;
  }
};

const ShopContext = createContext();

export const ShopProvider = ({ children }) => {
  const [state, dispatch] = useReducer(shopReducer, {
    settings: {
      name: 'Raka Shop',
      address: 'Jl. Sudirman No. 123, Jakarta Pusat',
      phone: '(021) 123-4567',
      email: 'info@rakashop.com',
      description: 'Toko retail terpercaya dengan berbagai produk berkualitas'
    },
    loading: false,
    error: null,
    initialized: false
  });

  // Load shop settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        dispatch({ type: 'SET_LOADING', payload: true });
        const settings = await getShopSettingsApi();
        dispatch({ type: 'SET_SETTINGS', payload: settings });

        // Update localStorage for offline access
        localStorage.setItem('shopSettings', JSON.stringify(settings));
      } catch (error) {
        console.error('Failed to load shop settings:', error);
        // Try to load from localStorage as fallback
        const storedSettings = localStorage.getItem('shopSettings');
        if (storedSettings) {
          const settings = JSON.parse(storedSettings);
          dispatch({ type: 'SET_SETTINGS', payload: settings });
        }
      } finally {
        dispatch({ type: 'INITIALIZE' });
      }
    };

    loadSettings();
  }, []);

  const updateSettings = async (updateData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const updatedSettings = await updateShopSettingsApi(updateData);
      dispatch({ type: 'UPDATE_SETTINGS', payload: updatedSettings });

      // Update localStorage
      localStorage.setItem('shopSettings', JSON.stringify(updatedSettings));

      return { success: true, data: updatedSettings };
    } catch (error) {
      const errorMessage = error.message || 'Gagal memperbarui pengaturan toko';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      return { success: false, error: errorMessage };
    }
  };

  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  const value = {
    settings: state.settings,
    loading: state.loading,
    error: state.error,
    initialized: state.initialized,
    updateSettings,
    clearError
  };

  return (
    <ShopContext.Provider value={value}>
      {children}
    </ShopContext.Provider>
  );
};

export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within a ShopProvider');
  }
  return context;
};