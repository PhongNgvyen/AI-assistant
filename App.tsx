import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { GestureHandlerRootView } from "react-native-gesture-handler";

import AssistantScreen from "./src/screens/AssistantScreen";
import HistoryScreen from "./src/screens/HistoryScreen";
import NotesScreen from "./src/screens/NotesScreen";
import RemindersScreen from "./src/screens/RemindersScreen";

import { ChatProvider } from "./src/context/ChatContext";

export type RootStackParamList = {
  Assistant: undefined;
  History: undefined;
  Notes: undefined;
  Reminders: undefined;
};

const Stack =
  createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <GestureHandlerRootView
      style={{ flex: 1 }}
    >
      <ChatProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Assistant"
            screenOptions={{
              headerStyle: {
                backgroundColor: "#0a0a0a",
              },
              headerTintColor: "#ffffff",
              headerTitleStyle: {
                fontWeight: "600",
              },
              contentStyle: {
                backgroundColor: "#000000",
              },
            }}
          >
            <Stack.Screen
              name="Assistant"
              component={AssistantScreen}
              options={{
                title: "JARVIS",
              }}
            />

            <Stack.Screen
              name="History"
              component={HistoryScreen}
              options={{
                title: "History",
              }}
            />

            <Stack.Screen
              name="Notes"
              component={NotesScreen}
              options={{
                title: "Notes",
              }}
            />

            <Stack.Screen
              name="Reminders"
              component={RemindersScreen}
              options={{
                title: "Reminders",
              }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </ChatProvider>
    </GestureHandlerRootView>
  );
}