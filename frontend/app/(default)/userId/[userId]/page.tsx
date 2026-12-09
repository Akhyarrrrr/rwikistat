"use client";
import { useParams } from 'next/navigation';
import ProfileView from '@/components/community/ProfileView';
export default function PublicProfilePage() { const { userId } = useParams<{ userId: string }>(); return <ProfileView key={userId} uid={userId} />; }
