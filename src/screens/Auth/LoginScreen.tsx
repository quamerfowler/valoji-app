import React, { useState } from "react";
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../types/models";
import useAuthStore from "../../state/authStore";
import TextInputField from "../../components/TextInputField";
import PrimaryButton from "../../components/PrimaryButton";

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<AuthStackParamList, "Login">;
};

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const isLoading = useAuthStore(s => s.isLoading);
  const error = useAuthStore(s => s.error);
  const login = useAuthStore(s => s.login);
  const clearError = useAuthStore(s => s.clearError);

  const validate = (): boolean => {
    let isValid = true;
    setEmailError("");
    setPasswordError("");
    clearError();

    if (!email.trim()) {
      setEmailError("Email is required");
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Please enter a valid email");
      isValid = false;
    }

    if (!password) {
      setPasswordError("Password is required");
      isValid = false;
    }

    return isValid;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    await login(email, password);
  };

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 px-6 pt-16">
            {/* Header */}
            <View className="mb-10">
              <View className="w-14 h-14 rounded-2xl bg-indigo-600 items-center justify-center mb-6">
                <Text className="text-white text-2xl font-bold">W</Text>
              </View>
              <Text className="text-3xl font-bold text-neutral-900 mb-2">
                Welcome back
              </Text>
              <Text className="text-base text-neutral-500">
                Sign in to manage your waitlists
              </Text>
            </View>

            {/* Form */}
            <View className="mb-6">
              <TextInputField
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setEmailError("");
                  clearError();
                }}
                error={emailError}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />

              <TextInputField
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError("");
                  clearError();
                }}
                error={passwordError}
                isPassword
                autoComplete="password"
              />

              {error && (
                <View className="bg-red-50 rounded-xl p-3 mb-4">
                  <Text className="text-red-600 text-sm">{error}</Text>
                </View>
              )}

              <PrimaryButton
                title="Sign In"
                onPress={handleLogin}
                loading={isLoading}
                className="mt-2"
              />
            </View>

            {/* Footer */}
            <View className="flex-row items-center justify-center mt-auto mb-8">
              <Text className="text-neutral-500 text-base">
                {"Don't have an account? "}
              </Text>
              <Pressable onPress={() => navigation.navigate("Signup")}>
                <Text className="text-indigo-600 font-semibold text-base">
                  Sign Up
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
