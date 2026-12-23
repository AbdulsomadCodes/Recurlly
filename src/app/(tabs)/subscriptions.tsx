import { useSubscriptions } from "@/contexts/SubscriptionsContext";
import { cssInterop } from "nativewind";
import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import SubscriptionCard from "../../../components/SubscriptionCard";

cssInterop(SafeAreaView, {
  className: "style",
});

export default function SubscriptionsScreen() {
  const { subscriptions } = useSubscriptions();
  const [query, setQuery] = useState("");
  const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<
    string | null
  >(null);

  const filteredSubscriptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return subscriptions;

    return subscriptions.filter((subscription) =>
      [
        subscription.name,
        subscription.category,
        subscription.plan,
        subscription.status,
        subscription.billing,
      ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery)),
    );
  }, [query, subscriptions]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        data={filteredSubscriptions}
        keyExtractor={(item) => item.id}
        extraData={expandedSubscriptionId}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 110,
          flexGrow: 1,
        }}
        ItemSeparatorComponent={() => <View className="h-4" />}
        ListHeaderComponent={
          <View className="mb-5">
            <Text className="text-3xl font-sans-bold text-primary">
              Subscriptions
            </Text>
            <Text className="mt-1 text-sm font-sans-medium text-muted-foreground">
              Find and manage your recurring services.
            </Text>

            <View className="mt-5 min-h-14 flex-row items-center rounded-2xl border border-border bg-card px-4">
              <TextInput
                className="min-w-0 flex-1 py-3 text-base font-sans-medium text-primary"
                value={query}
                onChangeText={setQuery}
                placeholder="Search subscriptions"
                placeholderTextColor="rgba(0,0,0,0.5)"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                accessibilityLabel="Search subscriptions"
              />
              {query.length > 0 ? (
                <Pressable
                  className="ml-3 min-h-10 min-w-10 items-center justify-center"
                  onPress={() => setQuery("")}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  hitSlop={8}
                >
                  <Text className="text-xl font-sans-medium text-muted-foreground">
                    ×
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <Text className="mt-4 text-sm font-sans-semibold text-muted-foreground">
              {filteredSubscriptions.length}{" "}
              {filteredSubscriptions.length === 1
                ? "subscription"
                : "subscriptions"}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <SubscriptionCard
            {...item}
            expanded={expandedSubscriptionId === item.id}
            onPress={() =>
              setExpandedSubscriptionId((currentId) =>
                currentId === item.id ? null : item.id,
              )
            }
          />
        )}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-16">
            <Text className="text-lg font-sans-bold text-primary">
              No subscriptions found
            </Text>
            <Text className="mt-2 text-center text-sm font-sans-medium text-muted-foreground">
              Try another name, category, plan, or billing period.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
