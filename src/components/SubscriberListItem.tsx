import React from "react";
import { View, Text } from "react-native";
import { Subscriber } from "../types/models";
import { format } from "date-fns";

interface SubscriberListItemProps {
  subscriber: Subscriber;
}

export default function SubscriberListItem({ subscriber }: SubscriberListItemProps) {
  const formattedDate = format(new Date(subscriber.createdAt), "MMM d, yyyy");

  return (
    <View className="flex-row items-center justify-between py-3.5 border-b border-neutral-100">
      <View className="flex-1 mr-3">
        <Text className="text-base text-neutral-900" numberOfLines={1}>
          {subscriber.email}
        </Text>
      </View>
      <Text className="text-sm text-neutral-400">
        {formattedDate}
      </Text>
    </View>
  );
}
