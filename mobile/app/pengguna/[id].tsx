import type { PublicUser } from '@api';
import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Avatar } from '@/components/avatar';
import { PostFeed } from '@/components/post-feed';
import { Loading, Notice, Panel, Text } from '@/components/ui';
import { useApi } from '@/lib/api';

export default function UserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: user, error } = useApi<PublicUser>(`/users/${id}`);

  if (error) return <View className="p-4"><Notice tone="error">{error.message}</Notice></View>;
  if (!user) return <Loading />;
  const header = (
    <Panel className="mb-1 flex-row items-center gap-4 p-5">
      <Avatar name={user.name} image={user.image} size={64} />
      <View className="flex-1">
        <Text className="font-poppins-semibold text-lg">{user.name}</Text>
        <Text className="text-sm text-muted">{user.role === 'admin' ? 'Admin, ' : ''}{user.postCount} postingan</Text>
      </View>
    </Panel>
  );
  return (
    <>
      <Stack.Screen options={{ title: user.name }} />
      <PostFeed path={`/posts?author=${user.id}`} header={header} empty="Belum ada postingan." />
    </>
  );
}
