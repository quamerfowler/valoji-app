import React from "react";
import { Pressable, Text, ActivityIndicator } from "react-native";
import { cn } from "../utils/cn";

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "secondary" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
  size = "md",
  className,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;

  const baseStyles = "items-center justify-center rounded-xl";

  const variantStyles = {
    primary: "bg-indigo-600 active:bg-indigo-700",
    secondary: "bg-neutral-200 active:bg-neutral-300",
    outline: "bg-transparent border-2 border-indigo-600 active:bg-indigo-50",
    danger: "bg-red-500 active:bg-red-600",
  };

  const disabledStyles = {
    primary: "bg-indigo-300",
    secondary: "bg-neutral-100",
    outline: "border-neutral-300",
    danger: "bg-red-300",
  };

  const sizeStyles = {
    sm: "py-2 px-4",
    md: "py-3.5 px-6",
    lg: "py-4 px-8",
  };

  const textVariantStyles = {
    primary: "text-white",
    secondary: "text-neutral-800",
    outline: "text-indigo-600",
    danger: "text-white",
  };

  const textSizeStyles = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={cn(
        baseStyles,
        sizeStyles[size],
        isDisabled ? disabledStyles[variant] : variantStyles[variant],
        className
      )}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" ? "#404040" : "#FFFFFF"} size="small" />
      ) : (
        <Text
          className={cn(
            "font-semibold",
            textSizeStyles[size],
            isDisabled && variant !== "outline" ? "opacity-70" : "",
            textVariantStyles[variant]
          )}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
