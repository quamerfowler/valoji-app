import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Dimensions,
  Linking,
  ImageBackground,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { MainStackParamList } from "../../types/models";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

type PaywallScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "Paywall">;
};

type BillingPeriod = "monthly" | "annual";

interface PlanOption {
  id: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  annualTotal: number;
  isRecommended: boolean;
  badge?: string;
  subtitle: string;
}

const PLAN: PlanOption = {
  id: "pro",
  name: "Pro",
  monthlyPrice: 9.99,
  annualPrice: 5.67,
  annualTotal: 68,
  isRecommended: true,
  badge: "Best value",
  subtitle: "Unlimited validation all year",
};

interface FeatureBlock {
  iconName: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  bullets?: string[];
}

const FEATURE_BLOCKS: FeatureBlock[] = [
  {
    iconName: "infinite-outline" as const,
    title: "Validate without limits",
    description: "Create unlimited idea pages and test as many ideas as you want — at the same time. No signups = clarity. Signups = green light.",
  },
  {
    iconName: "flash-outline" as const,
    title: "From idea to signal in minutes",
    description: "Go live fast without setup or friction. Write the idea. Publish the page. Share one link.",
  },
  {
    iconName: "locate-outline" as const,
    title: "Separate curiosity from buyers",
    description: "Most waitlists stop at interest. Valoji goes further.",
    bullets: [
      "Who has the problem right now",
      "Who is actively looking for a solution",
      "Who is willing to pay",
    ],
  },
  {
    iconName: "chatbubble-outline" as const,
    title: "Talk to your audience directly",
    description: "Collect emails, then message your waitlist inside Valoji. No exporting lists. No extra tools. No delays.",
  },
  {
    iconName: "videocam-outline" as const,
    title: "Explain once. Convert more.",
    description: "Embed video directly into your idea pages. Show the vision. Answer objections. Increase signups.",
  },
  {
    iconName: "bar-chart-outline" as const,
    title: "Real demand analytics",
    description: "Forget vanity metrics. No likes. No followers. Only real signals.",
  },
  {
    iconName: "folder-open-outline" as const,
    title: "All your ideas, organized",
    description: "Every idea, every waitlist, every message, every result — in one place.",
  },
  {
    iconName: "phone-portrait-outline" as const,
    title: "Built for speed",
    description: "Test ideas from your phone. Kill weak ones early. Double down fast.",
  },
  {
    iconName: "person-outline" as const,
    title: "Built for non-technical founders",
    description: "No code. No setup. No learning curve. If you can write a sentence, you can validate an idea.",
  },
];

// Reusable Billing Toggle Component
function BillingToggle({
  billingPeriod,
  onToggle,
  togglePosition,
}: {
  billingPeriod: BillingPeriod;
  onToggle: (period: BillingPeriod) => void;
  togglePosition: Animated.SharedValue<number>;
}) {
  const toggleIndicatorStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: interpolate(
            togglePosition.value,
            [0, 1],
            [0, (SCREEN_WIDTH - 80) / 2]
          ),
        },
      ],
    };
  });

  return (
    <View>
      <View className="bg-black/40 rounded-xl p-1 flex-row relative border border-white/10">
        <Animated.View
          style={[
            toggleIndicatorStyle,
            {
              position: "absolute",
              top: 4,
              left: 4,
              width: (SCREEN_WIDTH - 80) / 2 - 4,
              height: 40,
              borderRadius: 8,
              backgroundColor: "rgba(255,255,255,0.15)",
            },
          ]}
        />
        <Pressable
          onPress={() => onToggle("monthly")}
          className="flex-1 py-3 items-center justify-center rounded-lg z-10"
        >
          <Text
            className={`text-base font-medium ${
              billingPeriod === "monthly" ? "text-white" : "text-white/50"
            }`}
          >
            Monthly
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onToggle("annual")}
          className="flex-1 py-3 items-center justify-center rounded-lg z-10"
        >
          <View className="flex-row items-center">
            <Text
              className={`text-base font-medium ${
                billingPeriod === "annual" ? "text-white" : "text-white/50"
              }`}
            >
              Annual
            </Text>
            {billingPeriod === "annual" && (
              <View className="ml-2 px-1.5 py-0.5 bg-emerald-500/30 rounded">
                <Text className="text-emerald-400 text-xs font-semibold">-43%</Text>
              </View>
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}

// Reusable Plan Card Component
function PlanCard({
  plan,
  billingPeriod,
  isSelected,
  onSelect,
}: {
  plan: PlanOption;
  billingPeriod: BillingPeriod;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const getPrice = () => {
    if (billingPeriod === "monthly") {
      return `$${plan.monthlyPrice.toFixed(2)}`;
    }
    return `$${plan.annualPrice.toFixed(2)}`;
  };

  const getBillingText = () => {
    if (billingPeriod === "monthly") {
      return "/ month";
    }
    return `/ month`;
  };

  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onSelect();
      }}
      className={`rounded-2xl p-5 border-2 ${
        isSelected
          ? "border-emerald-500 bg-black/60"
          : "border-white/20 bg-black/40"
      }`}
      style={{
        shadowColor: isSelected ? "#10b981" : "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isSelected ? 0.3 : 0.2,
        shadowRadius: 12,
      }}
    >
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <View className="flex-row items-center mb-1">
            <View
              className={`w-6 h-6 rounded-full border-2 items-center justify-center mr-3 ${
                isSelected
                  ? "border-emerald-500 bg-emerald-500"
                  : "border-white/40"
              }`}
            >
              {isSelected && (
                <Ionicons name="checkmark" size={14} color="#ffffff" />
              )}
            </View>
            <Text className="text-xl font-semibold text-white">{plan.name}</Text>
            {plan.isRecommended && billingPeriod === "annual" && (
              <View className="ml-2 px-2 py-0.5 bg-emerald-500/20 rounded border border-emerald-500/30">
                <Text className="text-emerald-400 text-xs font-medium">
                  Recommended
                </Text>
              </View>
            )}
          </View>
          <Text className="text-white/60 text-sm ml-9">
            {billingPeriod === "annual" ? plan.subtitle : "Cancel anytime"}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-2xl font-bold text-white">{getPrice()}</Text>
          <Text className="text-white/50 text-sm text-right">
            {getBillingText()}
          </Text>
          {billingPeriod === "annual" && (
            <Text className="text-white/40 text-xs text-right mt-0.5">
              ${plan.annualTotal} billed annually
            </Text>
          )}
        </View>
      </View>
      {plan.badge && billingPeriod === "annual" && (
        <View className="mt-3 ml-9">
          <View className="self-start px-2 py-1 bg-emerald-500/10 rounded border border-emerald-500/30">
            <Text className="text-emerald-400 text-xs font-medium">
              {plan.badge}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

// Feature Block Component
function FeatureBlockItem({ feature, index }: { feature: FeatureBlock; index: number }) {
  return (
    <Animated.View
      entering={FadeInDown.delay(100 + index * 50).duration(400)}
      className="mb-6"
    >
      <View className="flex-row items-start">
        <View className="w-10 h-10 rounded-xl bg-emerald-500/15 items-center justify-center mr-4">
          <Ionicons name={feature.iconName} size={22} color="#10b981" />
        </View>
        <View className="flex-1">
          <Text className="text-base font-semibold text-white mb-1.5">
            {feature.title}
          </Text>
          <Text className="text-sm text-white/60 leading-5">
            {feature.description}
          </Text>
          {feature.bullets && feature.bullets.length > 0 && (
            <View className="mt-2">
              {feature.bullets.map((bullet, i) => (
                <View key={i} className="flex-row items-start mt-1">
                  <View className="w-1.5 h-1.5 rounded-full bg-emerald-500/60 mt-1.5 mr-2" />
                  <Text className="text-sm text-white/50 flex-1">{bullet}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

export default function PaywallScreen({ navigation }: PaywallScreenProps) {
  const insets = useSafeAreaInsets();
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("annual");
  const [selectedPlan, setSelectedPlan] = useState<string>("pro");
  const togglePosition = useSharedValue(1); // 0 = monthly, 1 = annual
  const scrollY = useSharedValue(0);
  const fadeOpacity = useSharedValue(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    scrollY.value = offsetY;
    // Start fading after 100px scroll, complete fade at 400px
    fadeOpacity.value = Math.min(1, Math.max(0, (offsetY - 100) / 300));
  };

  const fadeOverlayStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(fadeOpacity.value, [0, 1], [0, 1]),
    };
  });

  const handleBillingToggle = (period: BillingPeriod) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBillingPeriod(period);
    togglePosition.value = withSpring(period === "monthly" ? 0 : 1, {
      damping: 15,
      stiffness: 200,
    });
  };

  const handleContinue = () => {
    if (!selectedPlan) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // TODO: Implement payment flow when RevenueCat is set up
  };

  const handleRestorePurchase = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Implement restore purchase when RevenueCat is set up
  };

  const handleOpenTerms = () => {
    Linking.openURL("https://valoji.com/terms");
  };

  const handleOpenPrivacy = () => {
    Linking.openURL("https://valoji.com/privacy");
  };

  return (
    <View className="flex-1 bg-black">
      {/* Background Image - Gradient visible at top, fading to black */}
      <ImageBackground
        source={require("../../../assets/paywall-gradient-bg.jpg")}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: SCREEN_HEIGHT * 0.75,
        }}
        resizeMode="cover"
      >
        {/* Soft gradient overlay - lets gradient show through at top, fades to black */}
        <LinearGradient
          colors={[
            "rgba(0,0,0,0.15)",
            "rgba(0,0,0,0.25)",
            "rgba(0,0,0,0.5)",
            "rgba(0,0,0,0.85)",
            "#000",
          ]}
          locations={[0, 0.25, 0.5, 0.75, 1]}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />
      </ImageBackground>

      {/* Dynamic fade overlay that increases with scroll */}
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "#000",
            zIndex: 1,
          },
          fadeOverlayStyle,
        ]}
        pointerEvents="none"
      />

      {/* Close Button - Fixed top right */}
      <View
        className="absolute top-0 right-0 z-20 pr-4"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          onPress={() => navigation.goBack()}
          className="w-9 h-9 items-center justify-center rounded-full bg-black/40 border border-white/20 active:bg-black/60"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={18} color="#ffffff" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 z-10"
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: insets.top + 56,
          paddingBottom: insets.bottom + 24,
        }}
      >
        {/* ========== TOP CONVERSION ZONE ========== */}

        {/* Primary Value Statement */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(500)}
          className="px-6 mb-2"
        >
          <Text className="text-3xl font-bold text-white text-center">
            Valoji Pro
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(150).duration(500)}
          className="px-6 mb-6"
        >
          <Text className="text-base text-white/70 text-center">
            Stop guessing. Start validating.
          </Text>
        </Animated.View>

        {/* Top Billing Toggle */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(500)}
          className="px-10 mb-5"
        >
          <BillingToggle
            billingPeriod={billingPeriod}
            onToggle={handleBillingToggle}
            togglePosition={togglePosition}
          />
        </Animated.View>

        {/* Top Plan Card */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(500)}
          className="px-6 mb-5"
        >
          <PlanCard
            plan={PLAN}
            billingPeriod={billingPeriod}
            isSelected={selectedPlan === "pro"}
            onSelect={() => setSelectedPlan("pro")}
          />
        </Animated.View>

        {/* Primary Continue CTA - Immediately below plan card */}
        <Animated.View
          entering={FadeInDown.delay(350).duration(500)}
          className="px-6 mb-8"
        >
          <Pressable
            onPress={handleContinue}
            disabled={!selectedPlan}
            className={`py-4 rounded-xl items-center ${
              selectedPlan
                ? "bg-white active:bg-neutral-200"
                : "bg-neutral-700"
            }`}
            style={{
              shadowColor: "#fff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.2,
              shadowRadius: 12,
            }}
          >
            <Text
              className={`text-lg font-semibold ${
                selectedPlan ? "text-black" : "text-neutral-400"
              }`}
            >
              Continue
            </Text>
          </Pressable>
        </Animated.View>

        {/* ========== FEATURE SECTION ========== */}

        {/* Section Title */}
        <View className="px-6 mb-6">
          <View className="h-px bg-white/10 mb-8" />
          <Text className="text-xl font-semibold text-white">
            What you get with Valoji Pro
          </Text>
        </View>

        {/* Feature Blocks */}
        <View className="px-6">
          {FEATURE_BLOCKS.map((feature, index) => (
            <FeatureBlockItem key={index} feature={feature} index={index} />
          ))}
        </View>

        {/* ========== BOTTOM CONVERSION ZONE ========== */}

        {/* Divider */}
        <View className="h-px bg-white/10 mx-6 mt-4 mb-8" />

        {/* Bottom Section Title */}
        <View className="px-6 mb-5">
          <Text className="text-xl font-semibold text-white text-center">
            Choose your plan
          </Text>
        </View>

        {/* Bottom Billing Toggle (Synced) */}
        <View className="px-10 mb-5">
          <BillingToggle
            billingPeriod={billingPeriod}
            onToggle={handleBillingToggle}
            togglePosition={togglePosition}
          />
        </View>

        {/* Bottom Plan Card (Synced) */}
        <View className="px-6 mb-6">
          <PlanCard
            plan={PLAN}
            billingPeriod={billingPeriod}
            isSelected={selectedPlan === "pro"}
            onSelect={() => setSelectedPlan("pro")}
          />
        </View>

        {/* Primary CTA Button */}
        <View className="px-6 mb-4">
          <Pressable
            onPress={handleContinue}
            disabled={!selectedPlan}
            className={`py-4 rounded-xl items-center ${
              selectedPlan
                ? "bg-white active:bg-neutral-200"
                : "bg-neutral-700"
            }`}
            style={{
              shadowColor: "#fff",
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.2,
              shadowRadius: 12,
            }}
          >
            <Text
              className={`text-lg font-semibold ${
                selectedPlan ? "text-black" : "text-neutral-400"
              }`}
            >
              Continue
            </Text>
          </Pressable>
        </View>

        {/* Trust Text / Footer */}
        <View className="px-6 mt-2">
          <Text className="text-white/40 text-xs text-center mb-2">
            Cancel anytime
          </Text>
          <Pressable
            onPress={handleRestorePurchase}
            className="py-2 items-center active:opacity-70"
          >
            <Text className="text-white/30 text-xs">
              Restore purchases available
            </Text>
          </Pressable>
          <View className="flex-row items-center justify-center mt-2">
            <Pressable onPress={handleOpenTerms} className="px-2 py-1">
              <Text className="text-white/30 text-xs">Terms</Text>
            </Pressable>
            <Text className="text-white/20 text-xs">|</Text>
            <Pressable onPress={handleOpenPrivacy} className="px-2 py-1">
              <Text className="text-white/30 text-xs">Privacy</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
