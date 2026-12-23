import { icons } from "@/constants/icons";
import { clsx } from "clsx";
import dayjs from "dayjs";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

type Frequency = "Monthly" | "Yearly";
type Category =
  | "Entertainment"
  | "AI Tools"
  | "Developer Tools"
  | "Design"
  | "Productivity"
  | "Cloud"
  | "Music"
  | "Other";

interface CreateSubscriptionModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (subscription: Subscription) => void;
}

const categories: Category[] = [
  "Entertainment",
  "AI Tools",
  "Developer Tools",
  "Design",
  "Productivity",
  "Cloud",
  "Music",
  "Other",
];

const categoryColors: Record<Category, string> = {
  Entertainment: "#E8DEF8",
  "AI Tools": "#B8D4E3",
  "Developer Tools": "#D6E4FF",
  Design: "#F5C542",
  Productivity: "#F8C7A8",
  Cloud: "#B8E8D0",
  Music: "#F2C2C2",
  Other: "#E8DEF8",
};

export default function CreateSubscriptionModal({
  visible,
  onClose,
  onCreated,
}: CreateSubscriptionModalProps) {
  const [name, setName] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("Monthly");
  const [category, setCategory] = useState<Category>("Other");
  const [nameError, setNameError] = useState("");
  const [priceError, setPriceError] = useState("");

  const resetForm = () => {
    setName("");
    setPriceInput("");
    setFrequency("Monthly");
    setCategory("Other");
    setNameError("");
    setPriceError("");
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const price = Number(priceInput.trim());
    const nextNameError = trimmedName ? "" : "Enter a subscription name.";
    const nextPriceError =
      Number.isFinite(price) && price > 0
        ? ""
        : "Enter a price greater than zero.";

    setNameError(nextNameError);
    setPriceError(nextPriceError);
    if (nextNameError || nextPriceError) return;

    const startDate = dayjs();
    const renewalDate = startDate.add(
      1,
      frequency === "Monthly" ? "month" : "year",
    );

    onCreated({
      id: `subscription-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: trimmedName,
      price,
      frequency,
      category,
      status: "active",
      startDate: startDate.toISOString(),
      renewalDate: renewalDate.toISOString(),
      icon: icons.plus,
      billing: frequency,
      color: categoryColors[category],
    });

    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="modal-overlay justify-end">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close new subscription form"
        />
        <KeyboardAvoidingView
          className="flex-1 justify-end"
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View className="modal-container">
            <View className="modal-header">
              <Text className="modal-title">New Subscription</Text>
              <Pressable
                className="modal-close"
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
              >
                <Text className="modal-close-text">×</Text>
              </Pressable>
            </View>

            <ScrollView
              contentContainerClassName="modal-body"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View className="auth-field">
                <Text className="auth-label">Name</Text>
                <TextInput
                  className={clsx("auth-input", nameError && "auth-input-error")}
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    if (value.trim()) setNameError("");
                  }}
                  placeholder="e.g. Netflix"
                  placeholderTextColor="rgba(8,17,38,0.35)"
                  autoCapitalize="words"
                  returnKeyType="next"
                  accessibilityLabel="Subscription name"
                />
                {nameError ? (
                  <Text className="auth-error">{nameError}</Text>
                ) : null}
              </View>

              <View className="auth-field">
                <Text className="auth-label">Price</Text>
                <TextInput
                  className={clsx("auth-input", priceError && "auth-input-error")}
                  value={priceInput}
                  onChangeText={(value) => {
                    setPriceInput(value);
                    const parsedPrice = Number(value.trim());
                    if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
                      setPriceError("");
                    }
                  }}
                  placeholder="0.00"
                  placeholderTextColor="rgba(8,17,38,0.35)"
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  accessibilityLabel="Subscription price"
                />
                {priceError ? (
                  <Text className="auth-error">{priceError}</Text>
                ) : null}
              </View>

              <View className="auth-field">
                <Text className="auth-label">Frequency</Text>
                <View className="picker-row">
                  {(["Monthly", "Yearly"] as const).map((option) => {
                    const selected = frequency === option;
                    return (
                      <Pressable
                        key={option}
                        className={clsx(
                          "picker-option",
                          selected && "picker-option-active",
                        )}
                        onPress={() => setFrequency(option)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                      >
                        <Text
                          className={clsx(
                            "picker-option-text",
                            selected && "picker-option-text-active",
                          )}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View className="auth-field">
                <Text className="auth-label">Category</Text>
                <View className="category-scroll">
                  {categories.map((option) => {
                    const selected = category === option;
                    return (
                      <Pressable
                        key={option}
                        className={clsx(
                          "category-chip",
                          selected && "category-chip-active",
                        )}
                        onPress={() => setCategory(option)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                      >
                        <Text
                          className={clsx(
                            "category-chip-text",
                            selected && "category-chip-text-active",
                          )}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                className={clsx(
                  "auth-button",
                  (nameError || priceError) && "auth-button-disabled",
                )}
                onPress={handleSubmit}
                accessibilityRole="button"
              >
                <Text className="auth-button-text">Add subscription</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
