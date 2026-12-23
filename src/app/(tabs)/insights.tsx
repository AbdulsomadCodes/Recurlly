import { useSubscriptions } from "@/contexts/SubscriptionsContext";
import { formatCurrency } from "@/libs/utils";
import dayjs, { type Dayjs } from "dayjs";
import { router } from "expo-router";
import { cssInterop } from "nativewind";
import { useMemo } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { icons } from "../../../constants/icons";

cssInterop(SafeAreaView, {
  className: "style",
});

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const fallbackColor = "#e8def8";

function getNextRenewalDate(subscription: Subscription): Dayjs | null {
  if (!subscription.renewalDate || subscription.status !== "active") {
    return null;
  }

  let renewal = dayjs(subscription.renewalDate);
  if (!renewal.isValid()) return null;

  const frequency =
    subscription.frequency ?? subscription.billing.toLowerCase();
  const interval = frequency.startsWith("year") ? "year" : "month";

  while (renewal.isBefore(dayjs().startOf("day"), "day")) {
    renewal = renewal.add(1, interval);
  }

  return renewal;
}

export default function InsightsScreen() {
  const { subscriptions } = useSubscriptions();

  const { weeklyTotals, monthlyExpense, activeCount, history } = useMemo(() => {
    const startOfWeek = dayjs()
      .startOf("day")
      .subtract((dayjs().day() + 6) % 7, "day");
    const endOfWeek = startOfWeek.add(7, "day");
    const totals = Array.from({ length: 7 }, () => 0);

    let monthlyExpense = 0;
    let activeCount = 0;

    for (const subscription of subscriptions) {
      if (subscription.status === "active") {
        activeCount += 1;
        const frequency =
          subscription.frequency ?? subscription.billing.toLowerCase();
        monthlyExpense += frequency.startsWith("year")
          ? subscription.price / 12
          : subscription.price;
      }

      const renewalDate = getNextRenewalDate(subscription);
      if (
        renewalDate &&
        !renewalDate.isBefore(startOfWeek, "day") &&
        renewalDate.isBefore(endOfWeek, "day")
      ) {
        const dayIndex = (renewalDate.day() + 6) % 7;
        totals[dayIndex] += subscription.price;
      }
    }

    return {
      weeklyTotals: totals,
      monthlyExpense,
      activeCount,
      history: [...subscriptions].sort((a, b) => {
        const aDate = dayjs(a.startDate);
        const bDate = dayjs(b.startDate);
        if (!aDate.isValid()) return 1;
        if (!bDate.isValid()) return -1;
        return bDate.valueOf() - aDate.valueOf();
      }),
    };
  }, [subscriptions]);

  const chartMaximum = Math.max(5, Math.ceil(Math.max(...weeklyTotals) / 5) * 5);
  const highlightedDay = weeklyTotals.indexOf(Math.max(...weeklyTotals));

  const goToSubscriptions = () => router.navigate("/(tabs)/subscriptions");

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 112 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="insights-header">
          <Pressable
            className="insights-header-action"
            onPress={() => router.navigate("/(tabs)")}
            accessibilityRole="button"
            accessibilityLabel="Back to home"
            hitSlop={8}
          >
            <Image source={icons.back} className="insights-back-icon" />
          </Pressable>
          <Text className="insights-screen-title">Monthly Insights</Text>
          <View
            className="insights-header-action"
            accessibilityLabel="More insights"
          >
            <Text className="insights-more-icon">···</Text>
          </View>
        </View>

        <View className="list-head">
          <Text className="list-title">Upcoming</Text>
          <Pressable
            className="insights-view-all"
            onPress={goToSubscriptions}
            accessibilityRole="button"
          >
            <Text className="insights-view-all-text">View all</Text>
          </Pressable>
        </View>

        <View
          className="insights-chart"
          accessibilityLabel="Upcoming subscription renewal amounts by weekday"
        >
          <View className="insights-chart-axis">
            {[chartMaximum, chartMaximum / 2, 0].map((tick) => (
              <Text key={tick} className="insights-axis-label">
                {formatCurrency(tick, "USD").replace("$", "")}
              </Text>
            ))}
          </View>
          <View className="insights-chart-content">
            <View className="insights-grid-line insights-grid-top" />
            <View className="insights-grid-line insights-grid-middle" />
            <View className="insights-grid-line insights-grid-bottom" />
            <View className="insights-bars">
              {weeklyTotals.map((amount, index) => {
                const barHeight = amount
                  ? Math.max(6, (amount / chartMaximum) * 126)
                  : 3;
                const isHighlighted =
                  amount > 0 && index === highlightedDay;

                return (
                  <View key={weekDays[index]} className="insights-bar-column">
                    {isHighlighted ? (
                      <View
                        className="insights-bar-value"
                        style={{ bottom: barHeight + 8 }}
                      >
                        <Text className="insights-bar-value-text">
                          {formatCurrency(amount)}
                        </Text>
                      </View>
                    ) : null}
                    <View
                      className={
                        isHighlighted
                          ? "insights-bar insights-bar-highlighted"
                          : "insights-bar"
                      }
                      style={{ height: barHeight }}
                    />
                    <Text className="insights-day-label">
                      {weekDays[index]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        <View className="insights-expense-card">
          <View className="insights-expense-copy">
            <Text className="insights-expense-title">Expenses</Text>
            <Text className="insights-expense-period">
              {dayjs().format("MMMM YYYY")} · monthly equivalent
            </Text>
          </View>
          <View className="items-end">
            <Text className="insights-expense-amount">
              −{formatCurrency(monthlyExpense)}
            </Text>
            <Text className="insights-expense-caption">
              {activeCount} active{" "}
              {activeCount === 1 ? "subscription" : "subscriptions"}
            </Text>
          </View>
        </View>

        <View className="insights-history-heading">
          <Text className="list-title">History</Text>
          <Pressable
            className="insights-view-all"
            onPress={goToSubscriptions}
            accessibilityRole="button"
          >
            <Text className="insights-view-all-text">View all</Text>
          </Pressable>
        </View>

        {history.length ? (
          <View className="gap-3">
            {history.map((subscription) => {
              const date = subscription.startDate
                ? dayjs(subscription.startDate)
                : null;

              return (
                <Pressable
                  key={subscription.id}
                  className="insights-history-card"
                  style={{
                    backgroundColor: subscription.color || fallbackColor,
                  }}
                  onPress={goToSubscriptions}
                  accessibilityRole="button"
                  accessibilityLabel={`${subscription.name}, ${formatCurrency(subscription.price)} ${subscription.billing}`}
                >
                  <View className="insights-history-icon-wrap">
                    <Image
                      source={subscription.icon}
                      className="insights-history-icon"
                      resizeMode="contain"
                    />
                  </View>
                  <View className="insights-history-copy">
                    <Text
                      className="insights-history-name"
                      numberOfLines={1}
                    >
                      {subscription.name}
                    </Text>
                    <Text className="insights-history-date" numberOfLines={1}>
                      {date?.isValid()
                        ? date.format("MMMM D, HH:mm")
                        : "Date not available"}
                    </Text>
                  </View>
                  <View className="insights-history-price">
                    <Text className="insights-history-amount">
                      {formatCurrency(
                        subscription.price,
                        subscription.currency,
                      )}
                    </Text>
                    <Text className="insights-history-billing">
                      per {subscription.billing.toLowerCase()}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text className="home-empty-state">
            Add a subscription to see your history here.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
