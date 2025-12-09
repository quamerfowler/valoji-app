import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { format, startOfDay, subDays, startOfMonth, subMonths } from "date-fns";
import { MainStackParamList } from "../../types/models";
import usePagesStore from "../../state/pagesStore";
import useSubscribersStore from "../../state/subscribersStore";

type WaitlistAnalyticsScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, "WaitlistAnalytics">;
  route: RouteProp<MainStackParamList, "WaitlistAnalytics">;
};

type TimeRange = "7days" | "30days" | "alltime";

interface ChartDataPoint {
  label: string;
  count: number;
}

// Simple custom bar chart component
const SimpleBarChart = ({ data }: { data: ChartDataPoint[] }) => {
  if (data.length === 0) return null;

  const maxCount = Math.max(...data.map(d => d.count), 1);

  return (
    <View className="h-64 flex-row items-end justify-between px-2">
      {data.map((point, index) => {
        const heightPercentage = (point.count / maxCount) * 100;
        const barHeight = Math.max((heightPercentage / 100) * 200, 4); // Min 4px height

        return (
          <View key={index} className="flex-1 items-center mx-0.5">
            <View className="flex-1 justify-end items-center mb-1">
              {point.count > 0 && (
                <>
                  <View
                    className="w-full bg-indigo-600 rounded-t"
                    style={{ height: barHeight }}
                  />
                  <Text className="text-xs font-medium text-neutral-700 mt-1">
                    {point.count}
                  </Text>
                </>
              )}
            </View>
            <Text
              className="text-[9px] text-neutral-500 text-center mt-1"
              numberOfLines={1}
            >
              {point.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

export default function WaitlistAnalyticsScreen({
  navigation,
  route,
}: WaitlistAnalyticsScreenProps) {
  const insets = useSafeAreaInsets();
  const { pageId } = route.params;

  const getPageById = usePagesStore(s => s.getPageById);
  const page = getPageById(pageId);

  const getSubscribersByPageId = useSubscribersStore(s => s.getSubscribersByPageId);
  const subscribers = getSubscribersByPageId(pageId);

  const [timeRange, setTimeRange] = useState<TimeRange>("7days");

  // Compute chart data based on selected time range
  const chartData = useMemo((): ChartDataPoint[] => {
    if (subscribers.length === 0) return [];

    const now = new Date();
    const data: ChartDataPoint[] = [];

    if (timeRange === "7days") {
      // Last 7 days - group by day
      for (let i = 6; i >= 0; i--) {
        const day = startOfDay(subDays(now, i));
        const nextDay = startOfDay(subDays(now, i - 1));

        const count = subscribers.filter(sub => {
          const subDate = new Date(sub.createdAt);
          return subDate >= day && subDate < nextDay;
        }).length;

        data.push({
          label: format(day, "MMM d"),
          count,
        });
      }
    } else if (timeRange === "30days") {
      // Last 30 days - group by day, show every 3rd day
      for (let i = 29; i >= 0; i--) {
        const day = startOfDay(subDays(now, i));
        const nextDay = startOfDay(subDays(now, i - 1));

        const count = subscribers.filter(sub => {
          const subDate = new Date(sub.createdAt);
          return subDate >= day && subDate < nextDay;
        }).length;

        data.push({
          label: i % 3 === 0 ? format(day, "M/d") : "",
          count,
        });
      }
    } else {
      // All time - group by month
      if (subscribers.length === 0) return [];

      const earliestSub = subscribers.reduce((earliest, sub) => {
        return sub.createdAt < earliest ? sub.createdAt : earliest;
      }, subscribers[0].createdAt);

      const earliestMonth = startOfMonth(new Date(earliestSub));
      const currentMonth = startOfMonth(now);

      let monthsCount = 0;
      let tempDate = new Date(earliestMonth);

      while (tempDate <= currentMonth) {
        monthsCount++;
        tempDate = new Date(tempDate.setMonth(tempDate.getMonth() + 1));
      }

      for (let i = monthsCount - 1; i >= 0; i--) {
        const month = startOfMonth(subMonths(currentMonth, i));
        const nextMonth = startOfMonth(subMonths(currentMonth, i - 1));

        const count = subscribers.filter(sub => {
          const subDate = new Date(sub.createdAt);
          return subDate >= month && subDate < nextMonth;
        }).length;

        data.push({
          label: format(month, "MMM"),
          count,
        });
      }
    }

    return data;
  }, [subscribers, timeRange]);

  if (!page) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-neutral-500">Page not found</Text>
      </View>
    );
  }

  const isEmpty = chartData.length === 0 || chartData.every(d => d.count === 0);

  return (
    <View className="flex-1 bg-neutral-50">
      {/* Header */}
      <View
        className="bg-white border-b border-neutral-100 px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <Pressable
            onPress={() => navigation.goBack()}
            className="flex-row items-center"
          >
            <Ionicons name="chevron-back" size={24} color="#525252" />
            <Text className="text-neutral-600 text-base ml-1">Back</Text>
          </Pressable>
          <Text className="text-lg font-semibold text-neutral-900">Analytics</Text>
          <View className="w-16" />
        </View>

        <Text className="text-base font-medium text-neutral-700">{page.name}</Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 py-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Time Range Selector */}
        <View className="flex-row items-center gap-2 mb-6">
          <Pressable
            onPress={() => setTimeRange("7days")}
            className={`flex-1 py-2.5 rounded-lg items-center ${
              timeRange === "7days" ? "bg-indigo-600" : "bg-white border border-neutral-200"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                timeRange === "7days" ? "text-white" : "text-neutral-700"
              }`}
            >
              Last 7 days
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setTimeRange("30days")}
            className={`flex-1 py-2.5 rounded-lg items-center ${
              timeRange === "30days" ? "bg-indigo-600" : "bg-white border border-neutral-200"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                timeRange === "30days" ? "text-white" : "text-neutral-700"
              }`}
            >
              Last 30 days
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setTimeRange("alltime")}
            className={`flex-1 py-2.5 rounded-lg items-center ${
              timeRange === "alltime" ? "bg-indigo-600" : "bg-white border border-neutral-200"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                timeRange === "alltime" ? "text-white" : "text-neutral-700"
              }`}
            >
              All time
            </Text>
          </Pressable>
        </View>

        {/* Chart */}
        <View className="bg-white rounded-xl p-4 mb-6">
          <Text className="text-base font-semibold text-neutral-900 mb-4">
            Subscriber Growth
          </Text>

          {isEmpty ? (
            <View className="items-center justify-center py-12">
              <Ionicons name="bar-chart-outline" size={48} color="#D1D5DB" />
              <Text className="text-neutral-500 text-sm mt-3 text-center">
                No subscribers yet for this period.{"\n"}
                Share your link to start collecting signups.
              </Text>
            </View>
          ) : (
            <SimpleBarChart data={chartData} />
          )}
        </View>

        {/* Summary Stats */}
        <View className="bg-white rounded-xl p-4">
          <Text className="text-base font-semibold text-neutral-900 mb-4">
            Summary
          </Text>
          <View className="flex-row flex-wrap gap-3">
            <View className="flex-1 min-w-[45%] bg-neutral-50 rounded-lg p-3">
              <Text className="text-xs text-neutral-500 mb-1">Total Subscribers</Text>
              <Text className="text-2xl font-bold text-neutral-900">
                {subscribers.length}
              </Text>
            </View>
            <View className="flex-1 min-w-[45%] bg-neutral-50 rounded-lg p-3">
              <Text className="text-xs text-neutral-500 mb-1">Average per day</Text>
              <Text className="text-2xl font-bold text-neutral-900">
                {subscribers.length > 0 && chartData.length > 0
                  ? (chartData.reduce((sum, d) => sum + d.count, 0) / chartData.length).toFixed(1)
                  : "0"}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}
