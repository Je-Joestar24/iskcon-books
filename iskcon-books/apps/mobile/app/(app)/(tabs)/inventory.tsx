import { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, FlatList, Alert } from "react-native";
import {
  Text,
  Surface,
  Chip,
  ActivityIndicator,
  Searchbar,
} from "react-native-paper";
import { inventoryApi } from "../../../services/api";

interface InventoryItem {
  bookId: string;
  bookTitle: string;
  bookSize: string;
  currentStock: number;
}

export default function InventoryScreen() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      const result = await inventoryApi.list();
      setInventory(result.data || []);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const filtered = inventory.filter((item) =>
    item.bookTitle.toLowerCase().includes(search.toLowerCase())
  );

  const sizeColor: Record<string, string> = {
    SMALL: "#4CAF50",
    MEDIUM: "#FF9800",
    LARGE: "#2196F3",
  };

  const getStockColor = (stock: number) => {
    if (stock <= 0) return "#B00020";
    if (stock <= 10) return "#FF9800";
    return "#4CAF50";
  };

  const renderItem = ({ item }: { item: InventoryItem }) => (
    <Surface style={styles.row} elevation={1}>
      <View style={styles.bookInfo}>
        <Text variant="bodyMedium" style={styles.title} numberOfLines={1}>
          {item.bookTitle}
        </Text>
        <Chip
          compact
          textStyle={{ fontSize: 10 }}
          style={{
            backgroundColor: sizeColor[item.bookSize] + "20",
            alignSelf: "flex-start",
          }}
        >
          {item.bookSize}
        </Chip>
      </View>
      <View style={styles.stockBadge}>
        <Text
          variant="headlineSmall"
          style={[styles.stockNum, { color: getStockColor(item.currentStock) }]}
        >
          {item.currentStock}
        </Text>
        <Text variant="labelSmall" style={styles.stockLabel}>
          in stock
        </Text>
      </View>
    </Surface>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Searchbar
        placeholder="Search books..."
        value={search}
        onChangeText={setSearch}
        style={styles.search}
      />

      {/* Summary */}
      <View style={styles.summaryRow}>
        <Surface style={styles.summaryCard} elevation={1}>
          <Text variant="headlineSmall" style={styles.summaryNum}>
            {inventory.reduce((s, i) => s + i.currentStock, 0)}
          </Text>
          <Text variant="labelSmall">Total Stock</Text>
        </Surface>
        <Surface style={styles.summaryCard} elevation={1}>
          <Text variant="headlineSmall" style={styles.summaryNum}>
            {inventory.filter((i) => i.currentStock <= 0).length}
          </Text>
          <Text variant="labelSmall">Out of Stock</Text>
        </Surface>
        <Surface style={styles.summaryCard} elevation={1}>
          <Text variant="headlineSmall" style={styles.summaryNum}>
            {inventory.filter((i) => i.currentStock > 0 && i.currentStock <= 10).length}
          </Text>
          <Text variant="labelSmall">Low Stock</Text>
        </Surface>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.bookId}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 4 }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  search: { margin: 8, elevation: 1 },
  summaryRow: {
    flexDirection: "row",
    paddingHorizontal: 8,
    gap: 8,
    marginBottom: 8,
  },
  summaryCard: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  summaryNum: { fontWeight: "bold" },
  list: { paddingHorizontal: 8, paddingBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  bookInfo: { flex: 1, gap: 4 },
  title: { fontWeight: "500" },
  stockBadge: { alignItems: "center", minWidth: 60 },
  stockNum: { fontWeight: "bold" },
  stockLabel: { color: "#999" },
});
