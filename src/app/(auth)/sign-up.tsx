import { useSignUp } from "@clerk/expo";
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

export default function SignUpScreen() {
  const { signUp, errors, fetchStatus } = useSignUp();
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
      setPasswordError("Create a password.");
      valid = false;
    } else if (password.length < 8) {
      setPasswordError("Use at least 8 characters.");
      valid = false;
    }

    return valid;
  };

  const handleSignUp = async () => {
    setFormError("");
    if (!validate()) return;

    const { error } = await signUp.password({
      emailAddress: emailAddress.trim(),
      password,
    });

    if (error) {
      setFormError(
        errors.fields.emailAddress?.message ||
          errors.fields.password?.message ||
          "We couldn't create your account. Check your details and try again.",
      );
      return;
    }

    const { error: sendError } = await signUp.verifications.sendEmailCode();
    if (sendError) {
      setFormError("We couldn't send a verification code. Try again.");
      return;
    }

    setIsVerifying(true);
  };

  const handleVerify = async () => {
    if (code.length !== 6) {
      setFormError("Enter the complete 6-digit code.");
      return;
    }

    const { error } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });
    if (error) {
      setFormError(errors.fields.code?.message || "That code is not valid.");
      return;
    }

    if (signUp.status === "complete") {
      const { error: finalizeError } = await signUp.finalize();
      if (finalizeError) {
        setFormError("Your account is ready, but we couldn't finish sign-in.");
        return;
      }
      posthog?.capture("user_signed_up", { method: "password" });
      router.replace("/(tabs)");
    } else {
      setFormError("A little more verification is needed.");
    }
  };

  const resendCode = async () => {
    setFormError("");
    const { error } = await signUp.verifications.sendEmailCode();
    if (error) {
      setFormError("We couldn't resend the code. Please wait and try again.");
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
              {isVerifying ? "Check your email" : "Create your account"}
            </Text>
            <Text className="auth-subtitle">
              {isVerifying
                ? `Enter the code we sent to ${emailAddress.trim()}`
                : "Stay ahead of every renewal and know where your money goes"}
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
                    <Text className="auth-button-text">Verify account</Text>
                  )}
                </Pressable>
                <Pressable
                  className="auth-secondary-button"
                  onPress={resendCode}
                  disabled={isLoading}
                >
                  <Text className="auth-secondary-button-text">Send a new code</Text>
                </Pressable>
                <Pressable
                  className="items-center py-1"
                  onPress={() => {
                    signUp.reset();
                    setIsVerifying(false);
                    setCode("");
                    setFormError("");
                  }}
                >
                  <Text className="auth-link-copy">Use a different email</Text>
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
                      placeholder="At least 8 characters"
                      placeholderTextColor="rgba(8,17,38,0.35)"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      textContentType="newPassword"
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
                  onPress={handleSignUp}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#081126" />
                  ) : (
                    <Text className="auth-button-text">Create account</Text>
                  )}
                </Pressable>

                <View className="auth-link-row">
                  <Text className="auth-link-copy">Already with Recurly?</Text>
                  <Link href="/(auth)/sign-in" asChild>
                    <Pressable>
                      <Text className="auth-link">Sign in</Text>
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
