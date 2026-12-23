import { useClerk } from "@clerk/expo";
import { router } from "expo-router";
import { cssInterop } from "nativewind";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { posthog } from "../../../libs/posthog";

cssInterop(SafeAreaView, {
  className: "style",
});

export default function SettingsScreen() {
  const { signOut } = useClerk();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setErrorMessage("");

    try {
      // Capture before sign-out so the event is still attributed to the user.
      posthog?.capture("user_signed_out");
      await signOut();
      router.replace("/(auth)/sign-in");
    } catch {
      setErrorMessage("We couldn't sign you out. Please try again.");
      setIsSigningOut(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background px-5 pt-8">
      <Text className="text-3xl font-sans-bold text-primary">Settings</Text>

      <View className="mt-8 rounded-3xl border border-border bg-card p-5">
        <Text className="text-lg font-sans-bold text-primary">Your account</Text>
        <Text className="mt-1 text-sm font-sans-medium text-muted-foreground">
          Sign out to test the sign-in and account creation flow again.
        </Text>

        {errorMessage ? (
          <Text className="mt-4 text-sm font-sans-medium text-destructive">
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          className={`mt-5 items-center rounded-2xl bg-accent py-4 ${
            isSigningOut ? "opacity-60" : ""
          }`}
          onPress={handleSignOut}
          disabled={isSigningOut}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          {isSigningOut ? (
            <ActivityIndicator color="#081126" />
          ) : (
            <Text className="text-base font-sans-bold text-primary">Log out</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
