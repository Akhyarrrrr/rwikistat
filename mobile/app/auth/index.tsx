import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StatusBar,
  useColorScheme,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Modal from "react-native-modal";
import {useAuth} from '@/context/authContext';
import {useRouter} from 'expo-router';

export default function Login() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalVisible, setModalVisible] = useState(false);
  const [npm, setNpm] = useState('');
  const [password, setPassword] = useState('');
  const [modalMessage, setModalMessage] = useState('');
  const scheme = useColorScheme();
  const router = useRouter();
  const {login, user} = useAuth();
  useEffect(() => { if (user) router.replace('/main/Materi'); }, [router, user]);
  const togglePasswordVisibility = () => setPasswordVisible(value => !value);
  function showError(message: string) { setModalMessage(message); setModalVisible(true); }
  const loginWithGoogle = () => showError('Gunakan akun demo lokal untuk pengujian di Expo Go.');
  const loginWithApple = loginWithGoogle;
  async function handleOnClickLogin() {
    if (isLoading) return;
    if (!npm.trim() || !password) return showError('Isi NIM dan kata sandi.');
    setIsLoading(true);
    try { await login(npm, password); }
    catch (error) { showError(error instanceof Error ? error.message : 'Gagal masuk.'); }
    finally { setIsLoading(false); }
  }

  return (
    // Tampilan utama halaman login
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      {/* Status bar */}
      <StatusBar
        barStyle={scheme === "dark" ? "dark-content" : "dark-content"}
      />

      {/* ScrollView untuk konten */}
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className="bg-white"
        keyboardShouldPersistTaps="handled"
      >
        {/* Konten login */}
        <View className="items-center justify-center flex-1 px-6 py-6">
          <Text className="pt-6 mb-2 text-4xl text-center font-poppinsBold text-primary">
            Selamat Datang Statiskawan
          </Text>
          <Text className="mb-10 text-base text-center text-gray-500 font-poppins">
            Halo 👋 semangat belajar!
          </Text>

          {/* Input NPM */}
          <View className="w-full mb-4">
            <Text className="mb-2 text-base text-gray-700 font-poppinsSemiBold">
              NIM/NPM
            </Text>
            <TextInput
              value={npm}
              onChangeText={setNpm}
              placeholder="Silahkan Masukkan NPM"
              placeholderTextColor="#9e9e9e"
              className="w-full px-4 text-base bg-white border border-gray-300 rounded-lg h-14 font-poppins"
              editable={!isLoading}
              keyboardType="numeric"
            />
          </View>

          {/* Input Password */}
          <View className="w-full mb-8">
            <Text className="mb-2 text-base text-gray-700 font-poppinsSemiBold">
              Kata Sandi
            </Text>
            <View className="relative">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Silahkan Masukkan Kata Sandi"
                placeholderTextColor="#9e9e9e"
                secureTextEntry={!passwordVisible}
                className="w-full px-4 text-base bg-white border border-gray-300 rounded-lg h-14 font-poppins"
                textContentType="oneTimeCode"
                editable={!isLoading}
                autoCapitalize="none"
              />
              <TouchableOpacity
                className="absolute right-4 top-4"
                onPress={togglePasswordVisibility}
                disabled={isLoading}
              >
                <MaterialIcons
                  name={passwordVisible ? "visibility" : "visibility-off"}
                  size={24}
                  color={isLoading ? "#9e9e9e" : "gray"}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Tombol Login */}
          <TouchableOpacity
            className={`w-full h-14 ${
              isLoading ? "bg-primary/70" : "bg-primary"
            } rounded-lg flex flex-row items-center justify-center`}
            onPress={handleOnClickLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <ActivityIndicator color="white" style={{ marginRight: 8 }} />
                <Text className="text-base text-white font-poppinsSemiBold">
                  Sedang Masuk...
                </Text>
              </>
            ) : (
              <Text className="text-base text-white font-poppinsSemiBold">
                Masuk Sebagai Mahasiswa USK
              </Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View className="flex flex-row items-center w-full my-6">
            <View className="flex-1 h-[1px] bg-black" />
            <Text className="mx-4 text-sm text-gray-500 font-poppins">
              Atau silahkan
            </Text>
            <View className="flex-1 h-[1px] bg-black" />
          </View>

          {/* Tombol Login Lainnya */}
          <View className="flex flex-row items-center justify-center w-full mb-6 space-x-4">
            {/* Tombol Google */}
            <TouchableOpacity
              className="flex flex-row items-center justify-center flex-1 bg-white border border-gray-300 rounded-lg h-14"
              onPress={loginWithGoogle}
              disabled={isLoading}
            >
              <Image
                source={require("../../assets/images/google-logo.png")}
                style={{ width: 24, height: 24, marginRight: 8 }}
              />
              <Text className="text-sm text-gray-700 font-poppinsSemiBold">
                Masuk Dengan Google
              </Text>
            </TouchableOpacity>

            {/* Tombol Apple */}
            {Platform.OS === "ios" && (
              <TouchableOpacity
                className="flex flex-row items-center justify-center flex-1 ml-4 bg-white border border-gray-300 rounded-lg h-14"
                onPress={loginWithApple}
                disabled={isLoading}
              >
                <Image
                  source={require("../../assets/images/apple-logo.png")}
                  style={{ width: 24, height: 24, marginRight: 8 }}
                />
                <Text className="text-sm text-gray-700 font-poppinsSemiBold">
                  Masuk Dengan Apple
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Modal Error */}
        <Modal
          isVisible={isModalVisible}
          onBackdropPress={() => setModalVisible(false)}
        >
          <View className="items-center p-6 bg-white rounded-lg">
            <MaterialIcons name="error-outline" size={48} color="#FF6B6B" />
            <Text className="mt-4 mb-2 text-lg text-gray-800 font-poppinsBold">
              Peringatan!
            </Text>
            <Text className="text-center text-gray-600 font-poppins">
              {modalMessage}
            </Text>
            <TouchableOpacity
              className="px-4 py-2 mt-4 rounded-md bg-primary"
              onPress={() => setModalVisible(false)}
            >
              <Text className="text-white font-poppinsSemiBold">OK</Text>
            </TouchableOpacity>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
