import { Link, Tabs } from 'expo-router';
import { BookOpen, House, MessagesSquare, Sparkles, SquareTerminal, type LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { Avatar } from '@/components/avatar';
import { useMe } from '@/lib/api';
import colors from '@/lib/colors.json';

function ProfileButton() {
  const { data: me } = useMe();
  if (!me) return null;
  return (
    <Link href="/profil" asChild>
      <Pressable className="mr-4" accessibilityLabel="Profil">
        <Avatar name={me.name} image={me.image} size={32} />
      </Pressable>
    </Link>
  );
}

const icon = (Icon: LucideIcon) => function TabIcon({ focused, size }: { focused: boolean; size: number }) {
  return <Icon color={focused ? colors.teal : colors.muted} size={size} />;
};

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerRight: () => <ProfileButton />,
      headerTitleStyle: { fontFamily: 'Poppins-SemiBold', color: colors.ink },
      headerStyle: { backgroundColor: colors.paper },
      headerShadowVisible: false,
      sceneStyle: { backgroundColor: colors.paper },
      tabBarActiveTintColor: colors.teal,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontFamily: 'Poppins-SemiBold', fontSize: 11 },
      tabBarStyle: { borderTopColor: colors.line },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: icon(House) }} />
      <Tabs.Screen name="materi" options={{ title: 'Materi', tabBarIcon: icon(BookOpen) }} />
      <Tabs.Screen name="playground" options={{ title: 'Playground', tabBarIcon: icon(SquareTerminal) }} />
      <Tabs.Screen name="tutor" options={{ title: 'Tutor AI', tabBarIcon: icon(Sparkles) }} />
      <Tabs.Screen name="forum" options={{ title: 'Forum', tabBarIcon: icon(MessagesSquare) }} />
    </Tabs>
  );
}
