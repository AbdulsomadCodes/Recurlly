import { ClerkProvider, useAuth, useUser } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { useFonts } from "expo-font";
import {
  router,
  SplashScreen,
  Stack,
  useGlobalSearchParams,
  usePathname,
  useSegments,
} from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { PostHogProvider } from "posthog-react-native";
import { posthog } from "../../libs/posthog";
import "../global.css";

SplashScreen.preventAutoHideAsync();

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

function AppNavigator() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { user } = useUser();
  const segments = useSegments();
  const identifiedUserId = useRef<string | null>(null);
  const pathname = usePathname();
  const params = useGlobalSearchParams();

  // Expo Router does not autocapture screen views, so track them manually.
  useEffect(() => {
    posthog?.screen(pathname, params as Record<string, string | string[]>);
  }, [pathname, params]);

  // Identify with the stable Clerk user id once the user is known (sign-in, sign-up or
  // restored session); reset when they sign out so the next user starts clean.
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = user?.fullName;
  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && userId) {
      if (identifiedUserId.current !== userId) {
        posthog?.identify(userId, {
          ...(email ? { email } : {}),
          ...(name ? { name } : {}),
        });
        identifiedUserId.current = userId;
        posthog?.logger.info("user session started", { auth_provider: "clerk" });
      } else if (email || name) {
        // Clerk user data can load after the session; fill in person properties.
        posthog?.identify(userId, {
          ...(email ? { email } : {}),
          ...(name ? { name } : {}),
        });
      }
    } else if (!isSignedIn && identifiedUserId.current) {
      posthog?.logger.info("user session ended", { auth_provider: "clerk" });
      posthog?.reset();
      identifiedUserId.current = null;
    }
  }, [isLoaded, isSignedIn, userId, email, name]);

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = segments[0] === "(auth)";
    if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)");
    } else if (!isSignedIn && segments[0] === "(tabs)") {
      router.replace("/(auth)/sign-in");
    }
  }, [isLoaded, isSignedIn, segments]);

  if (!isLoaded) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#EA7A53" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    "sans-regular": require("../../assets/fonts/PlusJakartaSans-Regular.ttf"),
    "sans-bold": require("../../assets/fonts/PlusJakartaSans-Bold.ttf"),
    "sans-medium": require("../../assets/fonts/PlusJakartaSans-Medium.ttf"),
    "sans-semibold": require("../../assets/fonts/PlusJakartaSans-SemiBold.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  if (!publishableKey || publishableKey.includes("REPLACE_ME")) {
    throw new Error(
      "Set a real EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your local environment or EAS environment variables.",
    );
  }

  const appTree = (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <AppNavigator />
    </ClerkProvider>
  );

  return posthog ? (
    <PostHogProvider client={posthog}>{appTree}</PostHogProvider>
  ) : (
    appTree
  );
}
