import React from "react";
import { View, useWindowDimensions } from "react-native";

interface ResponsiveContainerProps {
  children: React.ReactNode;
  maxWidth?: number;
  className?: string;
}

/**
 * ResponsiveContainer - Centers content on larger screens (iPad)
 * On phones, content fills the width. On tablets, content is centered with max width.
 */
export default function ResponsiveContainer({
  children,
  maxWidth = 600,
  className = "",
}: ResponsiveContainerProps) {
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 768;

  if (!isLargeScreen) {
    return <View className={`flex-1 ${className}`}>{children}</View>;
  }

  return (
    <View className={`flex-1 items-center ${className}`}>
      <View style={{ width: "100%", maxWidth }}>{children}</View>
    </View>
  );
}
