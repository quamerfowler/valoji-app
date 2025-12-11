import React, { useEffect, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop, G, Path } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";

interface ColorWheelPickerProps {
  size?: number;
  onColorChange: (hue: number, saturation: number) => void;
  hue: number;
  saturation: number;
}

// Convert hue (0-360) and saturation (0-1) to position on wheel
const hueToPosition = (
  hue: number,
  saturation: number,
  radius: number,
  centerX: number,
  centerY: number
) => {
  const angle = ((hue - 90) * Math.PI) / 180; // Offset by -90 to start red at top
  const r = saturation * radius;
  return {
    x: centerX + r * Math.cos(angle),
    y: centerY + r * Math.sin(angle),
  };
};

// Convert position to hue and saturation
const positionToHueSaturation = (
  x: number,
  y: number,
  centerX: number,
  centerY: number,
  radius: number
) => {
  const dx = x - centerX;
  const dy = y - centerY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const saturation = Math.min(distance / radius, 1);

  let angle = Math.atan2(dy, dx) * (180 / Math.PI);
  angle = (angle + 90 + 360) % 360; // Offset by +90 to start red at top

  return { hue: angle, saturation };
};

export default function ColorWheelPicker({
  size = 240,
  onColorChange,
  hue,
  saturation,
}: ColorWheelPickerProps) {
  const wheelRadius = size / 2;
  const thumbSize = 28;
  const innerRadius = wheelRadius - thumbSize / 2 - 4;

  const thumbX = useSharedValue(0);
  const thumbY = useSharedValue(0);

  // Update thumb position when hue/saturation props change
  useEffect(() => {
    const pos = hueToPosition(hue, saturation, innerRadius, wheelRadius, wheelRadius);
    thumbX.value = withSpring(pos.x - thumbSize / 2, { damping: 15, stiffness: 150 });
    thumbY.value = withSpring(pos.y - thumbSize / 2, { damping: 15, stiffness: 150 });
  }, [hue, saturation, innerRadius, wheelRadius, thumbX, thumbY]);

  const updateColor = useCallback(
    (x: number, y: number) => {
      const result = positionToHueSaturation(
        x + thumbSize / 2,
        y + thumbSize / 2,
        wheelRadius,
        wheelRadius,
        innerRadius
      );
      onColorChange(result.hue, result.saturation);
    },
    [onColorChange, wheelRadius, innerRadius]
  );

  const panGesture = Gesture.Pan()
    .onStart((event) => {
      const centerX = wheelRadius;
      const centerY = wheelRadius;
      const dx = event.x - centerX;
      const dy = event.y - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Clamp to wheel bounds
      const clampedDistance = Math.min(distance, innerRadius);
      const angle = Math.atan2(dy, dx);
      const newX = centerX + clampedDistance * Math.cos(angle) - thumbSize / 2;
      const newY = centerY + clampedDistance * Math.sin(angle) - thumbSize / 2;

      thumbX.value = newX;
      thumbY.value = newY;
      runOnJS(updateColor)(newX, newY);
    })
    .onUpdate((event) => {
      const centerX = wheelRadius;
      const centerY = wheelRadius;
      const dx = event.x - centerX;
      const dy = event.y - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Clamp to wheel bounds
      const clampedDistance = Math.min(distance, innerRadius);
      const angle = Math.atan2(dy, dx);
      const newX = centerX + clampedDistance * Math.cos(angle) - thumbSize / 2;
      const newY = centerY + clampedDistance * Math.sin(angle) - thumbSize / 2;

      thumbX.value = newX;
      thumbY.value = newY;
      runOnJS(updateColor)(newX, newY);
    });

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: thumbX.value },
      { translateY: thumbY.value },
    ],
  }));

  // Generate color wheel segments (simulate conic gradient with multiple pie slices)
  const generateColorWheelSegments = () => {
    const segments = [];
    const numSegments = 60;

    for (let i = 0; i < numSegments; i++) {
      const startAngle = (i * 360) / numSegments - 90;
      const endAngle = ((i + 1) * 360) / numSegments - 90;
      const hueVal = (i * 360) / numSegments;

      // Convert to radians
      const startRad = (startAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;

      const r = wheelRadius - 2;
      const x1 = wheelRadius + r * Math.cos(startRad);
      const y1 = wheelRadius + r * Math.sin(startRad);
      const x2 = wheelRadius + r * Math.cos(endRad);
      const y2 = wheelRadius + r * Math.sin(endRad);

      const largeArcFlag = endRad - startRad > Math.PI ? 1 : 0;

      const pathD = `
        M ${wheelRadius} ${wheelRadius}
        L ${x1} ${y1}
        A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}
        Z
      `;

      segments.push(
        <Path
          key={i}
          d={pathD}
          fill={`hsl(${hueVal}, 100%, 50%)`}
        />
      );
    }

    return segments;
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={[styles.wheelContainer, { width: size, height: size }]}>
        <GestureDetector gesture={panGesture}>
          <Animated.View style={{ width: size, height: size }}>
            {/* Color wheel */}
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <Defs>
                <RadialGradient
                  id="saturationGradient"
                  cx="50%"
                  cy="50%"
                  rx="50%"
                  ry="50%"
                >
                  <Stop offset="0%" stopColor="white" stopOpacity="1" />
                  <Stop offset="100%" stopColor="white" stopOpacity="0" />
                </RadialGradient>
              </Defs>

              {/* Color wheel segments */}
              <G>{generateColorWheelSegments()}</G>

              {/* White center gradient for saturation */}
              <Circle
                cx={wheelRadius}
                cy={wheelRadius}
                r={wheelRadius - 2}
                fill="url(#saturationGradient)"
              />
            </Svg>

            {/* Thumb indicator */}
            <Animated.View style={[styles.thumb, thumbStyle]}>
              <View style={styles.thumbInner} />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  wheelContainer: {
    position: "relative",
  },
  thumb: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "white",
    borderWidth: 3,
    borderColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    justifyContent: "center",
    alignItems: "center",
  },
  thumbInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "transparent",
  },
});
