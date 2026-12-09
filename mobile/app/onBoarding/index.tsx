import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function OnBoarding() {
  const router = useRouter();
  return <LinearGradient colors={['#38B68D', '#01736C']} style={styles.background}>
    <StatusBar style="light"/>
    <SafeAreaView style={styles.safe}>
      <View style={styles.illustrations} accessible={false}>
        <Image source={require('../../assets/images/welcome/welcome-1.png')} style={[styles.art, { width: 130, height: 130, top: 82, left: '20%', transform: [{ rotate: '-14deg' }] }]}/>
        <Image source={require('../../assets/images/welcome/welcome-2.png')} style={[styles.art, { width: 80, height: 80, top: 52, right: '16%' }]}/>
        <Image source={require('../../assets/images/welcome/welcome-3.png')} style={[styles.art, { width: 110, height: 110, top: 225, left: '2%', transform: [{ rotate: '18deg' }] }]}/>
        <Image source={require('../../assets/images/welcome/welcome-4.png')} style={[styles.art, { width: 180, height: 180, top: 182, right: '0%', transform: [{ rotate: '-28deg' }] }]}/>
      </View>
      <Text accessibilityRole="header" style={styles.title}>Belajar Statistika Lebih Mudah Dengan RwikiStat</Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => router.push('/auth')}>
        <Text style={styles.label}>Belajar Sekarang</Text>
      </Pressable>
    </SafeAreaView>
  </LinearGradient>;
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: 24, paddingBottom: 40, justifyContent: 'flex-end' },
  illustrations: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  art: { position: 'absolute' },
  title: { color: 'white', fontFamily: 'poppinsSemiBold', fontSize: 44, lineHeight: 47, paddingVertical: 18 },
  button: { backgroundColor: 'white', borderRadius: 8, paddingVertical: 12, paddingHorizontal: 24 },
  label: { color: '#00726B', fontFamily: 'poppinsSemiBold', textAlign: 'center', fontSize: 20 },
});
