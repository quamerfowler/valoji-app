import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { MainStackParamList } from "../types/models";

import PagesListScreen from "../screens/Pages/PagesListScreen";
import PageEditorScreen from "../screens/Pages/PageEditorScreen";
import SubscribersMessagingScreen from "../screens/Pages/SubscribersMessagingScreen";
import WaitlistAnalyticsScreen from "../screens/Pages/WaitlistAnalyticsScreen";
import PageFullPreviewScreen from "../screens/Pages/PageFullPreviewScreen";
import EmailPreviewScreen from "../screens/Pages/EmailPreviewScreen";
import TestFlowScreen from "../screens/Pages/TestFlowScreen";
import DemandCheckScreen from "../screens/Pages/DemandCheckScreen";
import ValidationConfirmationScreen from "../screens/Pages/ValidationConfirmationScreen";
import SubscriberProfileScreen from "../screens/Pages/SubscriberProfileScreen";
import ProfileScreen from "../screens/Pages/ProfileScreen";
import PaywallScreen from "../screens/Pages/PaywallScreen";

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
      <Stack.Screen
        name="EmailPreview"
        component={EmailPreviewScreen}
        options={{
          animation: "slide_from_bottom",
          presentation: "modal",
        }}
      />
      <Stack.Screen
        name="PageFullPreview"
        component={PageFullPreviewScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="TestFlow"
        component={TestFlowScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="DemandCheck"
        component={DemandCheckScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="ValidationConfirmation"
        component={ValidationConfirmationScreen}
        options={{
          animation: "fade",
        }}
      />
      <Stack.Screen
        name="SubscriberProfile"
        component={SubscriberProfileScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="Paywall"
        component={PaywallScreen}
        options={{
          animation: "slide_from_bottom",
          presentation: "fullScreenModal",
        }}
      />
    </Stack.Navigator>
  );
}
