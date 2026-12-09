"use client";
import { UserAuth } from '@/app/context/authContext';
import ProfileView from '@/components/community/ProfileView';
export default function ProfilePage() { const { user } = UserAuth(); return user ? <ProfileView key={user.uid} uid={user.uid} /> : null; }
