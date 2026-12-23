import Constants from "expo-constants";
import PostHog from "posthog-react-native";

// Read the project token optionally from app.config.js extras and never construct PostHog
// with a placeholder token when POSTHOG_PROJECT_TOKEN is unset.
const rawProjectToken = Constants.expoConfig?.extra?.posthogProjectToken as
  | string
  | undefined;
const token = rawProjectToken?.trim() || undefined;
const rawHost = Constants.expoConfig?.extra?.posthogHost as string | undefined;
const host = rawHost?.trim() || "https://us.i.posthog.com";

if (!token && __DEV__) {
  console.error(
    "POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured",
  );
}

/**
 * PostHog client instance. `null` when POSTHOG_PROJECT_TOKEN is unset.
 * Components should reach it with `usePostHog()` (returns the client inside
 * <PostHogProvider>); use `posthog?.` since it may be unconfigured.
 *
 * @see https://posthog.com/docs/libraries/react-native
 */
export const posthog: PostHog | null = token
  ? new PostHog(token, {
      host,
      captureAppLifecycleEvents: true,
      // SDK-native log capture: only lines sent via posthog.logger / captureLog are exported;
      // existing console output is not routed to PostHog Logs.
      logs: {
        serviceName: "learn-native",
        serviceVersion: Constants.expoConfig?.version,
        environment: __DEV__ ? "development" : "production",
      },
      // Global error tracking: uncaught JS exceptions, unhandled promise rejections and
      // console.error calls (which also surfaces render errors React/expo-router log).
      errorTracking: {
        autocapture: {
          uncaughtExceptions: true,
          unhandledRejections: true,
          console: ["error"],
        },
      },
    })
  : null;

if (posthog && __DEV__) {
  posthog.debug(true);
}
