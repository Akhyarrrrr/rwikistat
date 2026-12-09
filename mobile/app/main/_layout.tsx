import React from 'react';
import {useWindowDimensions} from 'react-native';
import {Tabs} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors} from '@/components/ui';

export default function MainLayout(){
  const insets=useSafeAreaInsets();
  const {fontScale}=useWindowDimensions();
  const tabs:[string,string,React.ComponentProps<typeof Ionicons>['name']][]=[
    ['Materi','Materi','book-outline'],
    ['Compiler','Compiler','code-slash-outline'],
    ['Forum','Forum','chatbubbles-outline'],
    ['Chatbot','Chat Bot','help-circle-outline'],
    ['Profile','Profil','person-outline'],
  ];
  return <Tabs screenOptions={{
    headerShown:false,
    tabBarActiveTintColor:colors.green,
    tabBarInactiveTintColor:colors.muted,
    tabBarHideOnKeyboard:true,
    tabBarStyle:{backgroundColor:colors.white,height:64+insets.bottom+Math.max(0,fontScale-1)*36,paddingBottom:Math.max(insets.bottom,8),paddingTop:7},
    tabBarLabelStyle:{fontFamily:'poppinsSemiBold',fontSize:12},
  }}>
    {tabs.map(([name,title,icon])=><Tabs.Screen key={name} name={name} options={{title,tabBarIcon:({color,size})=><Ionicons name={icon} color={typeof color==='string'?color:colors.green} size={size}/>}}/>)}
  </Tabs>;
}
