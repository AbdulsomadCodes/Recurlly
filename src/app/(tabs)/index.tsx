import {
  HOME_BALANCE,
  UPCOMING_SUBSCRIPTIONS,
} from "@/constants/data";
import { useSubscriptions } from "@/contexts/SubscriptionsContext";
import { useUser } from "@clerk/expo";

import { icons } from "@/constants/icons";
import images from "@/constants/images";
import { formatCurrency } from "@/libs/utils";
import CreateSubscriptionModal from "@/components/CreateSubscriptionModal";

import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";

import { FlatList, Image, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ListHeading from "../../../components/ListHeading";
import SubscriptionCard from "../../../components/SubscriptionCard";
import UpcomingSubscriptionCard from "../../../components/UpcomingSubscriptionCard";
import { posthog } from "../../../libs/posthog";

export default function HomeScreen() {
  const { user } = useUser();
  const { subscriptions, addSubscription } = useSubscriptions();
  const subscriptionsListRef = useRef<FlatList<Subscription>>(null);
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [expandedSubscriptionId, setExpandedSubscriptionId] = useState<
    string | null
  >(null);
  const [profileImageFailed, setProfileImageFailed] = useState(false);
  const hasReloadedUser = useRef(false);

  useEffect(() => {
    if (user && !hasReloadedUser.current) {
      hasReloadedUser.current = true;
      void user.reload();
    }
  }, [user]);

  const profileName =
    user?.fullName?.trim() ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  const accountEmail =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses[0]?.emailAddress ??
    "Your account";
  const accountName = profileName || accountEmail;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        ref={subscriptionsListRef}
        className="flex-1"
        data={subscriptions}
        keyExtractor={(item) => item.id}
        extraData={expandedSubscriptionId}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 100,
        }}
        ItemSeparatorComponent={() => <View className="h-4" />}
        ListHeaderComponent={
          <View>
            {/* Header */}
            <View className="home-header">
              <View className="home-user">
                <Image
                  source={
                    user?.imageUrl && !profileImageFailed
                      ? { uri: user.imageUrl }
                      : images.avatar
                  }
                  className="home-avatar"
                  onError={() => setProfileImageFailed(true)}
                />
                <Text
                  className="home-user-name"
                  numberOfLines={1}
                  ellipsizeMode="middle"
                >
                  {accountName}
                </Text>
              </View>

              <Pressable
                className="items-center justify-center"
                onPress={() => setIsCreateModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Add subscription"
                hitSlop={8}
              >
                <Image source={icons.add} className="home-add-icon" />
              </Pressable>
            </View>

            {/* Balance */}
            <View className="home-balance-card">
              <Text className="home-balance-label">Balance</Text>

              <View className="home-balance-row">
                <Text className="home-balance-amount">
                  {formatCurrency(HOME_BALANCE.amount)}
                </Text>

                <Text className="home-balance-date">
                  {dayjs(HOME_BALANCE.nextRenewalDate).format("MM/DD")}
                </Text>
              </View>
            </View>

            {/* Upcoming Subscriptions */}
            <View>
              <ListHeading title="Upcoming" />

              <FlatList
                data={UPCOMING_SUBSCRIPTIONS}
                renderItem={({ item }) => (
                  <UpcomingSubscriptionCard {...item} />
                )}
                keyExtractor={(item) => item.id}
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  gap: 16,
                  paddingVertical: 10,
                }}
                ListEmptyComponent={
                  <Text className="home-empty-state">
                    No upcoming renewals yet.
                  </Text>
                }
              />
            </View>

            {/* All Subscriptions */}
            <ListHeading title="All Subscriptions" />
          </View>
        }
        renderItem={({ item }) => (
          <SubscriptionCard
            {...item}
            expanded={expandedSubscriptionId === item.id}
            onPress={() => {
              if (expandedSubscriptionId !== item.id) {
                posthog?.capture("subscription_card_expanded", {
                  subscription_id: item.id,
                  subscription_name: item.name,
                  billing: item.billing,
                  status: item.status ?? null,
                });
              }
              setExpandedSubscriptionId((currentId) =>
                currentId === item.id ? null : item.id,
              );
            }}
          />
        )}
        ListEmptyComponent={
          <Text className="home-empty-state">No subscriptions available.</Text>
        }
      />
      <CreateSubscriptionModal
        visible={isCreateModalVisible}
        onClose={() => setIsCreateModalVisible(false)}
        onCreated={(subscription) => {
          addSubscription(subscription);
          requestAnimationFrame(() =>
            subscriptionsListRef.current?.scrollToOffset({
              offset: 0,
              animated: true,
            }),
          );
        }}
      />
    </SafeAreaView>
  );
}
