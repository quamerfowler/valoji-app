import React, { useEffect } from "react";
import { View, Image, Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from "react-native-reanimated";

const { width, height } = Dimensions.get("window");

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    // Fade in and scale up
    opacity.value = withTiming(1, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });
    scale.value = withTiming(1, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });

    // After ~1.8 seconds, fade out and call onFinish
    const timer = setTimeout(() => {
      opacity.value = withTiming(0, {
        duration: 300,
        easing: Easing.in(Easing.cubic),
      });
      scale.value = withTiming(1.1, {
        duration: 300,
        easing: Easing.in(Easing.cubic),
      });

      // Call onFinish after fade out completes
      setTimeout(() => {
        onFinish();
      }, 300);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <View className="flex-1 bg-white items-center justify-center">
      <Animated.View style={animatedStyle}>
        <Image
          source={require("../../assets/image-1765760063.png")}
          style={{
            width: width * 0.7,
            height: height * 0.4,
          }}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}
