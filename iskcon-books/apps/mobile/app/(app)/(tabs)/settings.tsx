import { View, StyleSheet, Alert } from "react-native";
import {
  Text,
  Surface,
  Button,
  List,
  Divider,
  Chip,
} from "react-native-paper";
import { router } from "expo-router";
import { useAuthStore } from "../../../stores/authStore";
import { colors } from "../../../constants/theme";

export default function SettingsScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const roleColor: Record<string, string> = {
    SUPER_ADMIN: "#B00020",
    ADMIN: "#2196F3",
    COORDINATOR: "#FF9800",
    VOLUNTEER: "#4CAF50",
  };

  return (
    <View style={styles.container}>
      {/* Profile Card */}
      <Surface style={styles.profileCard} elevation={2}>
        <View style={styles.avatar}>
          <Text variant="headlineLarge" style={styles.avatarText}>
            {user?.name?.charAt(0).toUpperCase() || "?"}
          </Text>
        </View>
        <Text variant="headlineSmall" style={styles.name}>
          {user?.name}
        </Text>
        <Text variant="bodyMedium" style={styles.identifier}>
          @{user?.identifier}
        </Text>
        <Chip
          compact
          style={{
            backgroundColor: (roleColor[user?.role || ""] || "#999") + "20",
            marginTop: 8,
          }}
          textStyle={{
            color: roleColor[user?.role || ""] || "#999",
            fontWeight: "bold",
          }}
        >
          {user?.role?.replace("_", " ")}
        </Chip>
      </Surface>

      {/* Menu Items */}
      <Surface style={styles.menuCard} elevation={1}>
        {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
          <>
            <List.Item
              title="Manage Users"
              left={(props) => <List.Icon {...props} icon="account-group" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {}}
            />
            <Divider />
            <List.Item
              title="Manage Books"
              left={(props) => <List.Icon {...props} icon="bookshelf" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {}}
            />
            <Divider />
            <List.Item
              title="Audit Log"
              left={(props) => <List.Icon {...props} icon="file-document-outline" />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {}}
            />
            <Divider />
          </>
        )}
        <List.Item
          title="My Distributions"
          left={(props) => <List.Icon {...props} icon="history" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => {}}
        />
        <Divider />
        <List.Item
          title="My Ledger"
          left={(props) => <List.Icon {...props} icon="cash" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => {}}
        />
      </Surface>

      {/* Sign Out */}
      <Button
        mode="outlined"
        onPress={handleLogout}
        textColor="#B00020"
        style={styles.logoutBtn}
        icon="logout"
      >
        Sign Out
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFA",
    padding: 12,
  },
  profileCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: "#fff",
    marginBottom: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary + "20",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarText: {
    color: colors.primary,
    fontWeight: "bold",
  },
  name: { fontWeight: "bold" },
  identifier: { color: "#666" },
  menuCard: {
    borderRadius: 12,
    backgroundColor: "#fff",
    marginBottom: 12,
    overflow: "hidden",
  },
  logoutBtn: {
    borderColor: "#B00020",
    borderRadius: 8,
  },
});
