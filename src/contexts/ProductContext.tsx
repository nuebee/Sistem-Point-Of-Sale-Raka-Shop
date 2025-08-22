import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Product, ProductContextType } from '../types';
import { getProductsApi, addProductApi, updateProductApi, deleteProductApi } from '../services/mockApi';

interface ProductState {
  products: Product[];
  loading: boolean;
}

type ProductAction = 
  | { type: 'LOADING_START' }
  | { type: 'LOADING_END' }
  | { type: 'SET_PRODUCTS'; payload: Product[] }
  | { type: 'ADD_PRODUCT'; payload: Product }
  | { type: 'UPDATE_PRODUCT'; payload: Product }
  | { type: 'DELETE_PRODUCT'; payload: string };

const productReducer = (state: ProductState, action: ProductAction): ProductState => {
  switch (action.type) {
    case 'LOADING_START':
      return { ...state, loading: true };
    case 'LOADING_END':
      return { ...state, loading: false };
    case 'SET_PRODUCTS':
      return { products: action.payload, loading: false };
    case 'ADD_PRODUCT':
      return { products: [...state.products, action.payload], loading: false };
    case 'UPDATE_PRODUCT':
      return {
        products: state.products.map(p => p.id === action.payload.id ? action.payload : p),
        loading: false
      };
    case 'DELETE_PRODUCT':
      return {
        products: state.products.filter(p => p.id !== action.payload),
        loading: false
      };
    default:
      return state;
  }
};

const ProductContext = createContext<ProductContextType | undefined>(undefined);

export const ProductProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(productReducer, { products: [], loading: false });

  const categories = React.useMemo(() => {
    const uniqueCategories = [...new Set(state.products.map(p => p.category))];
    return uniqueCategories.sort();
  }, [state.products]);

  const addProduct = async (product: Omit<Product, 'id'>) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const newProduct = await addProductApi(product);
      dispatch({ type: 'ADD_PRODUCT', payload: newProduct });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const updatedProduct = await updateProductApi(id, updates);
      if (updatedProduct) {
        dispatch({ type: 'UPDATE_PRODUCT', payload: updatedProduct });
      }
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const deleteProduct = async (id: string) => {
    dispatch({ type: 'LOADING_START' });
    try {
      await deleteProductApi(id);
      dispatch({ type: 'DELETE_PRODUCT', payload: id });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  useEffect(() => {
    const loadProducts = async () => {
      dispatch({ type: 'LOADING_START' });
      try {
        const products = await getProductsApi();
        dispatch({ type: 'SET_PRODUCTS', payload: products });
      } catch (error) {
        dispatch({ type: 'LOADING_END' });
      }
    };

    loadProducts();
  }, []);

  const value: ProductContextType = {
    products: state.products,
    categories,
    addProduct,
    updateProduct,
    deleteProduct,
    loading: state.loading
  };

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = (): ProductContextType => {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};