import { useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Alert,
  ScrollView,
} from "react-native";
import {
  Text,
  Surface,
  SegmentedButtons,
  Searchbar,
  IconButton,
  Button,
  Chip,
  Switch,
  TextInput,
  Divider,
  Snackbar,
} from "react-native-paper";
import { booksApi, distributionsApi } from "../../../services/api";
import { useDistributionStore } from "../../../stores/distributionStore";
import { useAuthStore } from "../../../stores/authStore";
import { colors } from "../../../constants/theme";

interface Book {
  id: string;
  title: string;
  author: string | null;
  size: string;
  currentPrice: number | null;
}

export default function DistributeScreen() {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState("");
  const user = useAuthStore((s) => s.user);

  const {
    stockSource,
    paymentType,
    paidToTemple,
    paymentMethod,
    notes,
    lines,
    setStockSource,
    setPaymentType,
    setPaidToTemple,
    setPaymentMethod,
    setNotes,
    addLine,
    updateQuantity,
    getSessionTotal,
    getTotalBooks,
    reset,
  } = useDistributionStore();

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      const result = await booksApi.list(
        search ? { search } : undefined
      );
      setBooks(result.data || []);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const handleSubmit = async () => {
    if (lines.length === 0) {
      Alert.alert("Error", "Please add at least one book");
      return;
    }

    const isTemple = stockSource === "TEMPLE";

    Alert.alert(
      isTemple ? "Submit for Approval" : "Save Distribution",
      `${getTotalBooks()} books (${paymentType})${
        paymentType === "PAID" ? ` - $${getSessionTotal().toFixed(2)}` : ""
      }\n\nThis will ${isTemple ? "submit for coordinator approval" : "save immediately"}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isTemple ? "Submit" : "Save",
          onPress: async () => {
            try {
              setSubmitting(true);
              const createData = {
                stockSource,
                paymentType,
                sessionTotal:
                  paymentType === "PAID" ? getSessionTotal() : undefined,
                paidToTemple:
                  paymentType === "PAID" ? paidToTemple : undefined,
                paymentMethod:
                  paymentType === "PAID" && paymentMethod
                    ? paymentMethod
                    : undefined,
                notes: notes || undefined,
                lines: lines.map((l) => ({
                  bookId: l.bookId,
                  quantity: l.quantity,
                })),
              };

              const result = await distributionsApi.create(createData);

              if (isTemple && result.data) {
                await distributionsApi.submit(result.data.id);
              }

              setSnackbar(
                isTemple
                  ? "Submitted for approval!"
                  : "Distribution saved!"
              );
              reset();
            } catch (err: any) {
              Alert.alert("Error", err.message);
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  };

  const sizeColor: Record<string, string> = {
    SMALL: "#4CAF50",
    MEDIUM: "#FF9800",
    LARGE: "#2196F3",
  };

  const renderBookItem = ({ item }: { item: Book }) => {
    const line = lines.find((l) => l.bookId === item.id);
    const qty = line?.quantity || 0;

    return (
      <Surface style={styles.bookRow} elevation={1}>
        <View style={styles.bookInfo}>
          <Text variant="bodyMedium" numberOfLines={1} style={styles.bookTitle}>
            {item.title}
          </Text>
          <View style={styles.bookMeta}>
            <Chip
              compact
              textStyle={{ fontSize: 10 }}
              style={[
                styles.sizeChip,
                { backgroundColor: sizeColor[item.size] + "20" },
              ]}
            >
              {item.size}
            </Chip>
            {item.currentPrice != null && (
              <Text variant="bodySmall" style={styles.priceText}>
                ${item.currentPrice}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.qtyControls}>
          <IconButton
            icon="minus-circle"
            size={28}
            iconColor={qty > 0 ? colors.primary : "#ccc"}
            onPress={() => updateQuantity(item.id, -1)}
            disabled={qty === 0}
          />
          <Text
            variant="titleMedium"
            style={[styles.qtyText, qty > 0 && styles.qtyActive]}
          >
            {qty}
          </Text>
          <IconButton
            icon="plus-circle"
            size={28}
            iconColor={colors.primary}
            onPress={() =>
              addLine({
                id: item.id,
                title: item.title,
                size: item.size,
                currentPrice: item.currentPrice,
              })
            }
          />
        </View>
      </Surface>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header Controls */}
      <Surface style={styles.header} elevation={1}>
        <SegmentedButtons
          value={stockSource}
          onValueChange={(v) => setStockSource(v as any)}
          buttons={[
            { value: "TEMPLE", label: "Temple Stock" },
            { value: "PERSONAL", label: "Personal Stock" },
          ]}
          style={styles.segment}
        />
        <SegmentedButtons
          value={paymentType}
          onValueChange={(v) => setPaymentType(v as any)}
          buttons={[
            { value: "FREE", label: "Free" },
            { value: "PAID", label: "Paid" },
          ]}
          style={styles.segment}
        />

        {paymentType === "PAID" && (
          <View style={styles.paidOptions}>
            <View style={styles.switchRow}>
              <Text variant="bodyMedium">Paid to temple?</Text>
              <Switch
                value={paidToTemple}
                onValueChange={setPaidToTemple}
                color={colors.primary}
              />
            </View>
            <TextInput
              label="Payment method"
              value={paymentMethod}
              onChangeText={setPaymentMethod}
              mode="outlined"
              dense
              style={styles.miniInput}
            />
          </View>
        )}

        {/* Session Summary */}
        <View style={styles.summary}>
          <Chip icon="book-open-variant" compact>
            {getTotalBooks()} books
          </Chip>
          {paymentType === "PAID" && (
            <Chip icon="currency-usd" compact>
              ${getSessionTotal().toFixed(2)}
            </Chip>
          )}
        </View>
      </Surface>

      {/* Search */}
      <Searchbar
        placeholder="Search books..."
        value={search}
        onChangeText={setSearch}
        style={styles.searchbar}
      />

      {/* Book List */}
      <FlatList
        data={books}
        keyExtractor={(item) => item.id}
        renderItem={renderBookItem}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 4 }} />}
      />

      {/* Notes */}
      {lines.length > 0 && (
        <TextInput
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          dense
          style={styles.notesInput}
        />
      )}

      {/* Submit Button */}
      {lines.length > 0 && (
        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={submitting}
          disabled={submitting}
          style={styles.submitButton}
          contentStyle={styles.submitButtonContent}
          icon={stockSource === "TEMPLE" ? "send" : "content-save"}
        >
          {stockSource === "TEMPLE"
            ? "Submit for Approval"
            : "Save Distribution"}
        </Button>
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
  header: {
    padding: 12,
    backgroundColor: "#fff",
    gap: 8,
  },
  segment: { marginBottom: 0 },
  paidOptions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  miniInput: { flex: 1, minWidth: 120 },
  summary: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  searchbar: {
    margin: 8,
    elevation: 1,
  },
  list: { paddingHorizontal: 8, paddingBottom: 8 },
  bookRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  bookInfo: { flex: 1, marginRight: 8 },
  bookTitle: { fontWeight: "500" },
  bookMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  sizeChip: { height: 22 },
  priceText: { color: "#666" },
  qtyControls: {
    flexDirection: "row",
    alignItems: "center",
  },
  qtyText: {
    width: 28,
    textAlign: "center",
    color: "#999",
  },
  qtyActive: {
    color: colors.primary,
    fontWeight: "bold",
  },
  notesInput: { marginHorizontal: 8, marginBottom: 4 },
  submitButton: {
    margin: 12,
    borderRadius: 8,
  },
  submitButtonContent: { paddingVertical: 6 },
});
