import {AuthProvider} from "@/context/authContext";
import { Slot } from "expo-router";
import React, { useEffect } from "react";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { ActivityIndicator, Text, View } from "react-native";
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';


void SplashScreen.preventAutoHideAsync().catch(()=>{});

export default function RootLayout() {
  const [fontsLoaded,fontError] = useFonts({
    poppins: require("../assets/fonts/Poppins-Regular.ttf"),
    poppinsBold: require("../assets/fonts/Poppins-Bold.ttf"),
    poppinsItalic: require("../assets/fonts/Poppins-Italic.ttf"),
    poppinsSemiBold: require("../assets/fonts/Poppins-SemiBold.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(()=>{});
    }
  }, [fontsLoaded,fontError]);

  if (fontError) return <View style={{flex:1,justifyContent:'center',padding:24,backgroundColor:'white'}}><Text>Font belum dapat dimuat. Tutup dan buka kembali aplikasi untuk mencoba lagi.</Text></View>;
  if (!fontsLoaded) {
    return <ActivityIndicator />;
  }
  return <SafeAreaProvider><AuthProvider><StatusBar style="dark"/><Slot /></AuthProvider></SafeAreaProvider>;
}
