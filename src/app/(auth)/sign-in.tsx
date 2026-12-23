import { useSignIn } from "@clerk/expo";
import { Link, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { posthog } from "../../../libs/posthog";

export default function SignInScreen() {
  const { signIn, errors, fetchStatus } = useSignIn();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const isLoading = fetchStatus === "fetching";

  const validate = () => {
    const cleanEmail = emailAddress.trim();
    let valid = true;
    setEmailError("");
    setPasswordError("");

    if (!cleanEmail) {
      setEmailError("Enter your email address.");
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError("Enter a valid email address.");
      valid = false;
    }

    if (!password) {
      setPasswordError("Enter your password.");
      valid = false;
    }

    return valid;
  };

  const handleSignIn = async () => {
    setFormError("");
    if (!validate()) return;

    const { error } = await signIn.password({
      identifier: emailAddress.trim(),
      password,
    });

    if (error) {
      setFormError(
        errors.fields.identifier?.message ||
          errors.fields.password?.message ||
          "We couldn't sign you in. Check your details and try again.",
      );
      return;
    }

    if (signIn.status === "complete") {
      await signIn.finalize();
      posthog?.capture("user_signed_in", { method: "password" });
      router.replace("/(tabs)");
    } else if (
      signIn.status === "needs_second_factor" ||
      signIn.status === "needs_client_trust"
    ) {
      setIsVerifying(true);
      posthog?.capture("sign_in_verification_required", {
        reason: signIn.status,
      });
      if (
        signIn.status === "needs_client_trust" ||
        signIn.supportedSecondFactors?.some(
          (factor) => factor.strategy === "email_code",
        )
      ) {
        await signIn.mfa.sendEmailCode();
      }
    } else {
      setFormError("Additional account verification is required.");
    }
  };

  const handleVerify = async () => {
    if (!code.trim()) {
      setFormError("Enter the verification code.");
      return;
    }

    const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
    if (error) {
      setFormError(errors.fields.code?.message || "That code is not valid.");
      return;
    }

    if (signIn.status === "complete") {
      await signIn.finalize();
      posthog?.capture("user_signed_in", { method: "password_with_email_code" });
      router.replace("/(tabs)");
    }
  };

  return (
    <SafeAreaView className="auth-safe-area">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          className="auth-scroll"
          contentContainerClassName="auth-content"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="auth-brand-block">
            <View className="auth-logo-wrap">
              <View className="auth-logo-mark">
                <Text className="auth-logo-mark-text">R</Text>
              </View>
              <View>
                <Text className="auth-wordmark">Recurly</Text>
                <Text className="auth-wordmark-sub">Smart billing</Text>
              </View>
            </View>
          </View>

          <View className="items-center">
            <Text className="auth-title">
              {isVerifying ? "Verify it’s you" : "Welcome back"}
            </Text>
            <Text className="auth-subtitle">
              {isVerifying
                ? "Enter the 6-digit code sent to your email."
                : "Sign in to continue managing your subscriptions"}
            </Text>
          </View>

          <View className="auth-card">
            {isVerifying ? (
              <View className="auth-form">
                <View className="auth-field">
                  <Text className="auth-label">Verification code</Text>
                  <TextInput
                    className="auth-input"
                    value={code}
                    onChangeText={(value) => {
                      setCode(value.replace(/[^0-9]/g, "").slice(0, 6));
                      setFormError("");
                    }}
                    placeholder="000000"
                    placeholderTextColor="rgba(8,17,38,0.35)"
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoFocus
                    editable={!isLoading}
                  />
                </View>
                {formError ? <Text className="auth-error">{formError}</Text> : null}
                <Pressable
                  className={`auth-button ${isLoading ? "auth-button-disabled" : ""}`}
                  onPress={handleVerify}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#081126" />
                  ) : (
                    <Text className="auth-button-text">Verify & continue</Text>
                  )}
                </Pressable>
                <Pressable
                  className="auth-secondary-button"
                  onPress={() => {
                    setIsVerifying(false);
                    setCode("");
                    setFormError("");
                    signIn.reset();
                  }}
                >
                  <Text className="auth-secondary-button-text">Start over</Text>
                </Pressable>
              </View>
            ) : (
              <View className="auth-form">
                <View className="auth-field">
                  <Text className="auth-label">Email</Text>
                  <TextInput
                    className={`auth-input ${emailError ? "auth-input-error" : ""}`}
                    value={emailAddress}
                    onChangeText={(value) => {
                      setEmailAddress(value);
                      setEmailError("");
                      setFormError("");
                    }}
                    placeholder="Enter your email"
                    placeholderTextColor="rgba(8,17,38,0.35)"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="emailAddress"
                    editable={!isLoading}
                  />
                  {emailError ? <Text className="auth-error">{emailError}</Text> : null}
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Password</Text>
                  <View className="relative">
                    <TextInput
                      className={`auth-input pr-16 ${passwordError ? "auth-input-error" : ""}`}
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        setPasswordError("");
                        setFormError("");
                      }}
                      placeholder="Enter your password"
                      placeholderTextColor="rgba(8,17,38,0.35)"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      textContentType="password"
                      editable={!isLoading}
                    />
                    <Pressable
                      className="absolute right-4 top-4"
                      onPress={() => setShowPassword((visible) => !visible)}
                    >
                      <Text className="text-sm font-sans-semibold text-accent">
                        {showPassword ? "Hide" : "Show"}
                      </Text>
                    </Pressable>
                  </View>
                  {passwordError ? <Text className="auth-error">{passwordError}</Text> : null}
                </View>

                {formError ? <Text className="auth-error">{formError}</Text> : null}

                <Pressable
                  className={`auth-button ${isLoading ? "auth-button-disabled" : ""}`}
                  onPress={handleSignIn}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#081126" />
                  ) : (
                    <Text className="auth-button-text">Sign in</Text>
                  )}
                </Pressable>

                <View className="auth-link-row">
                  <Text className="auth-link-copy">New to Recurly?</Text>
                  <Link href="/(auth)/sign-up" asChild>
                    <Pressable>
                      <Text className="auth-link">Create an account</Text>
                    </Pressable>
                  </Link>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
