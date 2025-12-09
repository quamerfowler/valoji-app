import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { MainStackParamList } from "../types/models";

import PagesListScreen from "../screens/Pages/PagesListScreen";
import PageEditorScreen from "../screens/Pages/PageEditorScreen";
import SubscribersMessagingScreen from "../screens/Pages/SubscribersMessagingScreen";
import WaitlistAnalyticsScreen from "../screens/Pages/WaitlistAnalyticsScreen";

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="PagesList" component={PagesListScreen} />
      <Stack.Screen
        name="PageEditor"
        component={PageEditorScreen}
        options={{
          animation: "slide_from_bottom",
        }}
      />
      <Stack.Screen
        name="SubscribersMessaging"
        component={SubscribersMessagingScreen}
      />
      <Stack.Screen
        name="WaitlistAnalytics"
        component={WaitlistAnalyticsScreen}
      />
    </Stack.Navigator>
  );
}
