import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { getUsersApi, addUserApi, updateUserApi, deleteUserApi } from '../services/mockApi';

const userReducer = (state, action) => {
  switch (action.type) {
    case 'LOADING_START':
      return { ...state, loading: true };
    case 'LOADING_END':
      return { ...state, loading: false };
    case 'SET_USERS':
      return { users: action.payload, loading: false };
    case 'ADD_USER':
      return { users: [...state.users, action.payload], loading: false };
    case 'UPDATE_USER':
      return {
        users: state.users.map(u => u.id === action.payload.id ? action.payload : u),
        loading: false
      };
    case 'DELETE_USER':
      return {
        users: state.users.filter(u => u.id !== action.payload),
        loading: false
      };
    default:
      return state;
  }
};

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [state, dispatch] = useReducer(userReducer, { users: [], loading: false });

  const addUser = async (user) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const newUser = await addUserApi(user);
      dispatch({ type: 'ADD_USER', payload: newUser });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const updateUser = async (id, updates) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const updatedUser = await updateUserApi(id, updates);
      if (updatedUser) {
        dispatch({ type: 'UPDATE_USER', payload: updatedUser });
      }
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const deleteUser = async (id) => {
    dispatch({ type: 'LOADING_START' });
    try {
      await deleteUserApi(id);
      dispatch({ type: 'DELETE_USER', payload: id });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  useEffect(() => {
    const loadUsers = async () => {
      dispatch({ type: 'LOADING_START' });
      try {
        const users = await getUsersApi();
        dispatch({ type: 'SET_USERS', payload: users });
      } catch (error) {
        dispatch({ type: 'LOADING_END' });
      }
    };

    loadUsers();
  }, []);

  const value = {
    users: state.users,
    addUser,
    updateUser,
    deleteUser,
    loading: state.loading
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUsers = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUsers must be used within a UserProvider');
  }
  return context;
};