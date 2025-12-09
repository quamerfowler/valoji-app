import React, { useState } from "react";
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../types/models";
import useAuthStore from "../../state/authStore";
import TextInputField from "../../components/TextInputField";
import PrimaryButton from "../../components/PrimaryButton";

type SignupScreenProps = {
  navigation: NativeStackNavigationProp<AuthStackParamList, "Signup">;
};

export default function SignupScreen({ navigation }: SignupScreenProps) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const isLoading = useAuthStore(s => s.isLoading);
  const error = useAuthStore(s => s.error);
  const signup = useAuthStore(s => s.signup);
  const clearError = useAuthStore(s => s.clearError);

  const validate = (): boolean => {
    let isValid = true;
    setEmailError("");
    setPasswordError("");
    setConfirmPasswordError("");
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
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      isValid = false;
    }

    if (!confirmPassword) {
      setConfirmPasswordError("Please confirm your password");
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      isValid = false;
    }

    return isValid;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    await signup(email, password);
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
                Create account
              </Text>
              <Text className="text-base text-neutral-500">
                Start building your waitlists today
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
                placeholder="At least 6 characters"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError("");
                  clearError();
                }}
                error={passwordError}
                isPassword
                autoComplete="new-password"
              />

              <TextInputField
                label="Confirm Password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setConfirmPasswordError("");
                  clearError();
                }}
                error={confirmPasswordError}
                isPassword
                autoComplete="new-password"
              />

              {error && (
                <View className="bg-red-50 rounded-xl p-3 mb-4">
                  <Text className="text-red-600 text-sm">{error}</Text>
                </View>
              )}

              <PrimaryButton
                title="Create Account"
                onPress={handleSignup}
                loading={isLoading}
                className="mt-2"
              />
            </View>

            {/* Footer */}
            <View className="flex-row items-center justify-center mt-auto mb-8">
              <Text className="text-neutral-500 text-base">
                Already have an account?{" "}
              </Text>
              <Pressable onPress={() => navigation.navigate("Login")}>
                <Text className="text-indigo-600 font-semibold text-base">
                  Sign In
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
