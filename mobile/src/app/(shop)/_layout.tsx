import { Tabs } from "expo-router";
import { Icon, useColors } from "@/components/customer/ui";
import { useCustomerStore } from "@/stores/useCustomerStore";

const ShopLayout = () => {
  const c = useColors();
  const count = useCustomerStore(
    (state) =>
      state.cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
  );
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          minHeight: 56,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "700" },
        tabBarItemStyle: { minHeight: 48 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Trang chủ",
          tabBarIcon: ({ color }) => <Icon name="home-outline" color={color} />,
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: "Thực đơn",
          tabBarIcon: ({ color }) => (
            <Icon name="silverware-fork-knife" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Giỏ hàng",
          tabBarBadge: count || undefined,
          tabBarIcon: ({ color }) => (
            <Icon name="shopping-outline" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Tài khoản",
          tabBarIcon: ({ color }) => (
            <Icon name="account-circle-outline" color={color} />
          ),
        }}
      />
    </Tabs>
  );
};

export default ShopLayout;
