import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '@/context/authContext';

export default function App() {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  return <Redirect href={user ? '/main/Materi' : '/onBoarding'}/>;
}
