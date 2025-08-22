import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { User, UserContextType } from '../types';
import { getUsersApi, addUserApi, updateUserApi, deleteUserApi } from '../services/mockApi';

interface UserState {
  users: User[];
  loading: boolean;
}

type UserAction = 
  | { type: 'LOADING_START' }
  | { type: 'LOADING_END' }
  | { type: 'SET_USERS'; payload: User[] }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string };

const userReducer = (state: UserState, action: UserAction): UserState => {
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

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(userReducer, { users: [], loading: false });

  const addUser = async (user: Omit<User, 'id'>) => {
    dispatch({ type: 'LOADING_START' });
    try {
      const newUser = await addUserApi(user);
      dispatch({ type: 'ADD_USER', payload: newUser });
    } catch (error) {
      dispatch({ type: 'LOADING_END' });
      throw error;
    }
  };

  const updateUser = async (id: string, updates: Partial<User>) => {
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

  const deleteUser = async (id: string) => {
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

  const value: UserContextType = {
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

export const useUsers = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUsers must be used within a UserProvider');
  }
  return context;
};