import React, { useState } from "react";
import { View, Text, TextInput, TextInputProps, Pressable } from "react-native";
import { cn } from "../utils/cn";
import { Ionicons } from "@expo/vector-icons";

interface TextInputFieldProps extends Omit<TextInputProps, "className"> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  inputClassName?: string;
  isPassword?: boolean;
}

export default function TextInputField({
  label,
  error,
  helperText,
  containerClassName,
  inputClassName,
  isPassword = false,
  secureTextEntry,
  ...props
}: TextInputFieldProps) {
  const [showPassword, setShowPassword] = useState(false);

  const actualSecureEntry = isPassword ? !showPassword : secureTextEntry;

  return (
    <View className={cn("mb-4", containerClassName)}>
      {label && (
        <Text className="text-sm font-medium text-neutral-700 mb-1.5">
          {label}
        </Text>
      )}
      <View className="relative">
        <TextInput
          className={cn(
            "bg-neutral-50 border rounded-xl px-4 py-3.5 text-base text-neutral-900",
            error ? "border-red-500" : "border-neutral-200 focus:border-indigo-500",
            isPassword ? "pr-12" : "",
            inputClassName
          )}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={actualSecureEntry}
          {...props}
        />
        {isPassword && (
          <Pressable
            onPress={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-0 bottom-0 justify-center"
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={20}
              color="#6B7280"
            />
          </Pressable>
        )}
      </View>
      {error && (
        <Text className="text-sm text-red-500 mt-1">{error}</Text>
      )}
      {helperText && !error && (
        <Text className="text-sm text-neutral-500 mt-1">{helperText}</Text>
      )}
    </View>
  );
}
