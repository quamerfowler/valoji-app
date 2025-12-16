import React, { useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Dimensions,
  Linking,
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
import { MainStackParamList } from "../../types/models";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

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

interface FeatureSection {
  icon: string;
  title: string;
  description: string;
}

const FEATURE_SECTIONS: FeatureSection[] = [
  {
    icon: "🔍",
    title: "Validate unlimited ideas",
    description:
      "Create as many idea pages as you want.\n\nNo signups = clarity. Signups = green light.\n\nEither way, you don't waste time.",
  },
  {
    icon: "⚡",
    title: "From idea → signal in minutes",
    description:
      "No setup. No tech skills. No design work.\n\nWrite the idea. Publish the page. Share one link.\n\nThat's the workflow.",
  },
  {
    icon: "💬",
    title: "Turn interest into conversation",
    description:
      "Collect emails automatically — then message your waitlist directly inside Valoji.\n\nNo exporting lists. No extra tools. No friction.\n\nIf someone raises their hand, you can talk to them immediately.",
  },
  {
    icon: "🧠",
    title: "Separate curiosity from buyers",
    description:
      "Most waitlists stop at curiosity.\n\nValoji goes further.\n\nAs people sign up, you see:\n• Who has the problem right now\n• Who is actively looking for a solution\n• Who is willing to pay\n\nYou're not counting emails. You're identifying buyers.",
  },
  {
    icon: "🎥",
    title: "Show, don't explain",
    description:
      "Embed YouTube videos directly into your pages.\n\nExplain the idea. Show the vision. Increase signups without extra work.",
  },
  {
    icon: "📊",
    title: "Real demand — not vanity metrics",
    description:
      "Followers don't matter. Likes don't matter.\n\nOnly one thing matters:\n\nWill someone raise their hand for this?\n\nValoji shows you that.",
  },
  {
    icon: "🗂",
    title: "All your ideas. One place.",
    description:
      "Every idea. Every waitlist. Every message. Every result.\n\nOrganized in one hub — not scattered tools.",
  },
  {
    icon: "📱",
    title: "Built for speed",
    description:
      "Test ideas from your phone. Kill weak ones early. Double down on what's working.",
  },
  {
    icon: "🙌",
    title: "Built for non-technical founders",
    description:
      "No code. No setup. No learning curve.\n\nIf you can write a sentence, you can validate an idea.",
  },
];

export default function PaywallScreen({ navigation }: PaywallScreenProps) {
  const insets = useSafeAreaInsets();
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("annual");
  const [selectedPlan, setSelectedPlan] = useState<string>("pro");
  const scrollViewRef = useRef<ScrollView>(null);
  const togglePosition = useSharedValue(1); // 0 = monthly, 1 = annual

  const handleBillingToggle = (period: BillingPeriod) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setBillingPeriod(period);
    togglePosition.value = withSpring(period === "monthly" ? 0 : 1, {
      damping: 15,
      stiffness: 200,
    });
  };

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // TODO: Implement payment flow when RevenueCat is set up
  };

  const handleRestorePurchase = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Implement restore purchase when RevenueCat is set up
  };

  const handleCompareFeatures = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scrollViewRef.current?.scrollTo({ y: 600, animated: true });
  };

  const handleOpenTerms = () => {
    Linking.openURL("https://valoji.com/terms");
  };

  const handleOpenPrivacy = () => {
    Linking.openURL("https://valoji.com/privacy");
  };

  const toggleIndicatorStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateX: interpolate(
            togglePosition.value,
            [0, 1],
            [0, (SCREEN_WIDTH - 64) / 2]
          ),
        },
      ],
    };
  });

  const getPrice = () => {
    if (billingPeriod === "monthly") {
      return `$${PLAN.monthlyPrice.toFixed(2)}`;
    }
    return `$${PLAN.annualPrice.toFixed(2)}`;
  };

  const getBillingText = () => {
    if (billingPeriod === "monthly") {
      return "/ month";
    }
    return `/ month\n$${PLAN.annualTotal} billed annually`;
  };

  return (
    <View className="flex-1 bg-neutral-950">
      {/* Top Bar */}
      <View
        className="absolute top-0 left-0 right-0 z-10 px-4"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View className="flex-row justify-end">
          <Pressable
            onPress={() => navigation.goBack()}
            className="w-9 h-9 items-center justify-center rounded-full bg-neutral-800/80 active:bg-neutral-700"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={18} color="#a3a3a3" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 56,
          paddingBottom: insets.bottom + 100,
        }}
      >
        {/* Primary Value Statement */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(500)}
          className="px-6 mb-8"
        >
          <Text className="text-2xl font-semibold text-white text-center">
            Stop guessing. Start validating.
          </Text>
        </Animated.View>

        {/* Billing Toggle */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(500)}
          className="px-8 mb-6"
        >
          <View className="bg-neutral-900 rounded-xl p-1 flex-row relative">
            {/* Sliding indicator */}
            <Animated.View
              style={[
                toggleIndicatorStyle,
                {
                  position: "absolute",
                  top: 4,
                  left: 4,
                  width: (SCREEN_WIDTH - 64) / 2 - 4,
                  height: 40,
                  borderRadius: 8,
                  backgroundColor: "#262626",
                },
              ]}
            />
            <Pressable
              onPress={() => handleBillingToggle("monthly")}
              className="flex-1 py-3 items-center justify-center rounded-lg z-10"
            >
              <Text
                className={`text-base font-medium ${
                  billingPeriod === "monthly"
                    ? "text-white"
                    : "text-neutral-500"
                }`}
              >
                Monthly
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleBillingToggle("annual")}
              className="flex-1 py-3 items-center justify-center rounded-lg z-10"
            >
              <Text
                className={`text-base font-medium ${
                  billingPeriod === "annual" ? "text-white" : "text-neutral-500"
                }`}
              >
                Annual
              </Text>
            </Pressable>
          </View>
          {billingPeriod === "annual" && (
            <Animated.Text
              entering={FadeIn.duration(300)}
              className="text-emerald-400 text-sm text-center mt-2 font-medium"
            >
              Save over 40%
            </Animated.Text>
          )}
        </Animated.View>

        {/* Plan Card */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(500)}
          className="px-6 mb-6"
        >
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedPlan("pro");
            }}
            className={`rounded-2xl p-5 border-2 ${
              selectedPlan === "pro"
                ? "border-emerald-500 bg-neutral-900"
                : "border-neutral-800 bg-neutral-900/50"
            }`}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1">
                <View className="flex-row items-center mb-1">
                  <View
                    className={`w-6 h-6 rounded-full border-2 items-center justify-center mr-3 ${
                      selectedPlan === "pro"
                        ? "border-emerald-500 bg-emerald-500"
                        : "border-neutral-600"
                    }`}
                  >
                    {selectedPlan === "pro" && (
                      <Ionicons name="checkmark" size={14} color="#ffffff" />
                    )}
                  </View>
                  <Text className="text-xl font-semibold text-white">
                    {PLAN.name}
                  </Text>
                  {PLAN.isRecommended && (
                    <View className="ml-2 px-2 py-0.5 bg-emerald-500/20 rounded">
                      <Text className="text-emerald-400 text-xs font-medium">
                        Recommended
                      </Text>
                    </View>
                  )}
                </View>
                <Text className="text-neutral-400 text-sm ml-9">
                  {billingPeriod === "annual"
                    ? PLAN.subtitle
                    : "Cancel anytime"}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-2xl font-bold text-white">
                  {getPrice()}
                </Text>
                <Text className="text-neutral-500 text-sm text-right">
                  {getBillingText()}
                </Text>
              </View>
            </View>
            {PLAN.badge && billingPeriod === "annual" && (
              <View className="mt-3 ml-9">
                <View className="self-start px-2 py-1 bg-emerald-500/10 rounded border border-emerald-500/30">
                  <Text className="text-emerald-400 text-xs font-medium">
                    {PLAN.badge}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>
        </Animated.View>

        {/* Compare Features Link */}
        <Animated.View
          entering={FadeInDown.delay(400).duration(500)}
          className="px-6 mb-10"
        >
          <Pressable
            onPress={handleCompareFeatures}
            className="py-3 items-center active:opacity-70"
          >
            <Text className="text-neutral-400 text-base">
              {"Compare what's included ↓"}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Divider */}
        <View className="h-px bg-neutral-800 mx-6 mb-10" />

        {/* Problem Framing Section */}
        <View className="px-6 mb-10">
          <Text className="text-xl font-semibold text-white mb-4">
            Guessing is expensive. Validation is not.
          </Text>
          <Text className="text-neutral-400 text-base leading-6">
            Most products fail because founders build before they know if anyone
            actually wants the thing.{"\n\n"}Valoji helps you find out — fast.
          </Text>
        </View>

        {/* Feature Sections */}
        {FEATURE_SECTIONS.map((section, index) => (
          <View key={index} className="px-6 mb-8">
            <View className="flex-row items-center mb-3">
              <Text className="text-xl mr-3">{section.icon}</Text>
              <Text className="text-lg font-semibold text-white flex-1">
                {section.title}
              </Text>
            </View>
            <Text className="text-neutral-400 text-base leading-6 ml-8">
              {section.description}
            </Text>
          </View>
        ))}

        {/* Final CTA Section */}
        <View className="px-6 mt-6 mb-8">
          <View className="h-px bg-neutral-800 mb-8" />
          <Text className="text-xl font-semibold text-white text-center mb-2">
            Ready to stop guessing?
          </Text>
          <Text className="text-neutral-500 text-base text-center mb-6">
            Pro — ${billingPeriod === "annual" ? "68 / year" : "9.99 / month"}
            {"\n"}
            {"That's less than one bad build."}
          </Text>
          <Pressable
            onPress={handleContinue}
            className="bg-white py-4 rounded-xl items-center active:bg-neutral-200"
          >
            <Text className="text-neutral-900 text-lg font-semibold">
              Continue
            </Text>
          </Pressable>
        </View>

        {/* Footer */}
        <View className="px-6 mt-4">
          <Text className="text-neutral-600 text-xs text-center mb-2">
            Cancel anytime
          </Text>
          <Pressable
            onPress={handleRestorePurchase}
            className="py-2 items-center active:opacity-70"
          >
            <Text className="text-neutral-500 text-xs">
              Restore purchases available
            </Text>
          </Pressable>
          <View className="flex-row items-center justify-center mt-2">
            <Pressable onPress={handleOpenTerms} className="px-2 py-1">
              <Text className="text-neutral-600 text-xs">Terms</Text>
            </Pressable>
            <Text className="text-neutral-700 text-xs">•</Text>
            <Pressable onPress={handleOpenPrivacy} className="px-2 py-1">
              <Text className="text-neutral-600 text-xs">Privacy</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Sticky CTA Button */}
      <View
        className="absolute bottom-0 left-0 right-0 px-6 pt-3 bg-neutral-950"
        style={{
          paddingBottom: Math.max(insets.bottom, 16) + 8,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        }}
      >
        <Pressable
          onPress={handleContinue}
          className="bg-white py-4 rounded-xl items-center active:bg-neutral-200"
        >
          <Text className="text-neutral-900 text-lg font-semibold">
            Continue
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
