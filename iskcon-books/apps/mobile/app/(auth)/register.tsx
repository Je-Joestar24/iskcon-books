import { useState } from "react";
import { View, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import {
  Text,
  TextInput,
  Button,
  Surface,
  HelperText,
  Snackbar,
} from "react-native-paper";
import { router } from "expo-router";
import { useAuthStore } from "../../stores/authStore";
import { colors } from "../../constants/theme";

export default function RegisterScreen() {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  const { register, isLoading, error, clearError } = useAuthStore();

  const handleRegister = async () => {
    if (!name.trim() || !identifier.trim() || !password.trim()) return;
    try {
      await register(identifier.trim(), password, name.trim());
      setSuccess(true);
    } catch {
      // Error handled by store
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text variant="headlineLarge" style={styles.title}>
            ISKCON Books
          </Text>
          <Text variant="bodyLarge" style={styles.subtitle}>
            Create Your Account
          </Text>
        </View>

        <Surface style={styles.card} elevation={2}>
          <Text variant="titleLarge" style={styles.cardTitle}>
            Register
          </Text>

          <TextInput
            label="Full Name"
            value={name}
            onChangeText={(text) => {
              setName(text);
              clearError();
            }}
            mode="outlined"
            style={styles.input}
          />

          <TextInput
            label="Identifier (username)"
            value={identifier}
            onChangeText={(text) => {
              setIdentifier(text);
              clearError();
            }}
            mode="outlined"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />

          <TextInput
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              clearError();
            }}
            mode="outlined"
            secureTextEntry={!showPassword}
            right={
              <TextInput.Icon
                icon={showPassword ? "eye-off" : "eye"}
                onPress={() => setShowPassword(!showPassword)}
              />
            }
            style={styles.input}
          />

          {error && (
            <HelperText type="error" visible={!!error}>
              {error}
            </HelperText>
          )}

          <Button
            mode="contained"
            onPress={handleRegister}
            loading={isLoading}
            disabled={
              isLoading ||
              !name.trim() ||
              !identifier.trim() ||
              !password.trim()
            }
            style={styles.button}
            contentStyle={styles.buttonContent}
          >
            Register
          </Button>

          <Button
            mode="text"
            onPress={() => router.back()}
            style={styles.linkButton}
          >
            Already have an account? Sign In
          </Button>
        </Surface>
      </View>

      <Snackbar
        visible={success}
        onDismiss={() => {
          setSuccess(false);
          router.replace("/(auth)/login");
        }}
        duration={3000}
        action={{ label: "Sign In", onPress: () => router.replace("/(auth)/login") }}
      >
        Registration successful! Your account is pending approval.
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFA",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    color: colors.primary,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#666",
    marginTop: 4,
  },
  card: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  cardTitle: {
    textAlign: "center",
    marginBottom: 20,
    fontWeight: "600",
  },
  input: {
    marginBottom: 12,
  },
  button: {
    marginTop: 8,
    borderRadius: 8,
  },
  buttonContent: {
    paddingVertical: 6,
  },
  linkButton: {
    marginTop: 8,
  },
});
