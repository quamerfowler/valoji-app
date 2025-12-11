import React, { useEffect } from "react";
import { Text } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  runOnJS,
} from "react-native-reanimated";

interface ToastProps {
  message: string;
  visible: boolean;
  onHide: () => void;
  duration?: number;
  type?: "success" | "warning" | "error";
}

export default function Toast({
  message,
  visible,
  onHide,
  duration = 2000,
  type = "success",
}: ToastProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200 });
      translateY.value = withTiming(0, { duration: 200 });

      // Auto hide after duration
      opacity.value = withDelay(
        duration,
        withTiming(0, { duration: 200 }, (finished) => {
          if (finished) {
            runOnJS(onHide)();
          }
        })
      );
      translateY.value = withDelay(duration, withTiming(20, { duration: 200 }));
    }
  }, [visible, duration, onHide, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const getBackgroundColor = () => {
    switch (type) {
      case "success":
        return "bg-neutral-800";
      case "warning":
        return "bg-amber-600";
      case "error":
        return "bg-red-600";
      default:
        return "bg-neutral-800";
    }
  };

  if (!visible) return null;

  return (
    <Animated.View
      style={animatedStyle}
      className={`absolute bottom-24 left-4 right-4 ${getBackgroundColor()} rounded-xl px-4 py-3 z-50`}
    >
      <Text className="text-white text-sm font-medium text-center">
        {message}
      </Text>
    </Animated.View>
  );
}
