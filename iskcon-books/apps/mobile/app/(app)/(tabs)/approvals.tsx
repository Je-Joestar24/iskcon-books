import { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, FlatList, Alert } from "react-native";
import {
  Text,
  Surface,
  Button,
  Chip,
  Divider,
  ActivityIndicator,
  Snackbar,
} from "react-native-paper";
import { distributionsApi } from "../../../services/api";
import { colors } from "../../../constants/theme";

interface DistributionBatch {
  id: string;
  volunteer: { name: string };
  stockSource: string;
  paymentType: string;
  sessionTotal: number | null;
  createdAt: string;
  lines: {
    id: string;
    quantity: number;
    unitPrice: number | null;
    book: { title: string; size: string };
  }[];
}

export default function ApprovalsScreen() {
  const [batches, setBatches] = useState<DistributionBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState("");

  const loadPending = useCallback(async () => {
    try {
      setLoading(true);
      const result = await distributionsApi.list({
        status: "PENDING_APPROVAL",
      });
      setBatches(result.data || []);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const handleApprove = (batch: DistributionBatch) => {
    const totalBooks = batch.lines.reduce((s, l) => s + l.quantity, 0);
    Alert.alert(
      "Approve Distribution?",
      `${batch.volunteer.name}: ${totalBooks} books (${batch.paymentType})\n\nThis will reduce temple inventory.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            try {
              setProcessing(batch.id);
              await distributionsApi.approve(batch.id);
              setSnackbar("Distribution approved!");
              loadPending();
            } catch (err: any) {
              Alert.alert("Error", err.message);
            } finally {
              setProcessing(null);
            }
          },
        },
      ]
    );
  };

  const handleReject = (batch: DistributionBatch) => {
    Alert.alert(
      "Reject Distribution?",
      `${batch.volunteer.name}: This will reject the distribution. No inventory changes.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            try {
              setProcessing(batch.id);
              await distributionsApi.reject(batch.id);
              setSnackbar("Distribution rejected");
              loadPending();
            } catch (err: any) {
              Alert.alert("Error", err.message);
            } finally {
              setProcessing(null);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: DistributionBatch }) => {
    const totalBooks = item.lines.reduce((s, l) => s + l.quantity, 0);
    const isProcessing = processing === item.id;

    return (
      <Surface style={styles.card} elevation={2}>
        <View style={styles.cardHeader}>
          <Text variant="titleMedium" style={styles.volunteerName}>
            {item.volunteer.name}
          </Text>
          <Text variant="bodySmall" style={styles.date}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.chipRow}>
          <Chip compact icon="book-open-variant">
            {totalBooks} books
          </Chip>
          <Chip compact>{item.paymentType}</Chip>
          {item.paymentType === "PAID" && item.sessionTotal && (
            <Chip compact icon="currency-usd">
              ${Number(item.sessionTotal).toFixed(2)}
            </Chip>
          )}
        </View>

        <Divider style={styles.divider} />

        {item.lines.map((line) => (
          <View key={line.id} style={styles.lineItem}>
            <Text variant="bodyMedium" style={styles.lineTitle} numberOfLines={1}>
              {line.book.title}
            </Text>
            <Text variant="bodyMedium" style={styles.lineQty}>
              x{line.quantity}
            </Text>
          </View>
        ))}

        <View style={styles.actions}>
          <Button
            mode="outlined"
            onPress={() => handleReject(item)}
            disabled={isProcessing}
            textColor="#B00020"
            style={styles.rejectBtn}
          >
            Reject
          </Button>
          <Button
            mode="contained"
            onPress={() => handleApprove(item)}
            loading={isProcessing}
            disabled={isProcessing}
            style={styles.approveBtn}
          >
            Approve
          </Button>
        </View>
      </Surface>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {batches.length === 0 ? (
        <View style={styles.center}>
          <Text variant="bodyLarge" style={styles.emptyText}>
            No pending approvals
          </Text>
        </View>
      ) : (
        <FlatList
          data={batches}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        />
      )}

      <Snackbar
        visible={!!snackbar}
        onDismiss={() => setSnackbar("")}
        duration={3000}
      >
        {snackbar}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  list: { padding: 12 },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  volunteerName: { fontWeight: "bold" },
  date: { color: "#999" },
  chipRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    marginBottom: 8,
  },
  divider: { marginVertical: 8 },
  lineItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  lineTitle: { flex: 1, marginRight: 8 },
  lineQty: { fontWeight: "bold", color: colors.primary },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 12,
  },
  rejectBtn: { borderColor: "#B00020" },
  approveBtn: { minWidth: 100 },
  emptyText: { color: "#999" },
});
