import { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, ScrollView, Alert } from "react-native";
import {
  Text,
  Surface,
  ActivityIndicator,
  Divider,
} from "react-native-paper";
import { reportsApi } from "../../../services/api";
import { colors } from "../../../constants/theme";

interface PeriodData {
  bySize: { SMALL: number; MEDIUM: number; LARGE: number; total: number };
  bySource: { TEMPLE: number; PERSONAL: number };
  byPayment: { FREE: number; PAID: number };
}

export default function ReportsScreen() {
  const [report, setReport] = useState<{
    yesterday: PeriodData;
    last7Days: PeriodData;
    last30Days: PeriodData;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const result = await reportsApi.summary();
      setReport(result.data);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.center}>
        <Text>No report data available</Text>
      </View>
    );
  }

  const renderPeriodCard = (title: string, data: PeriodData) => (
    <Surface style={styles.card} elevation={2}>
      <Text variant="titleMedium" style={styles.cardTitle}>
        {title}
      </Text>
      <Text variant="headlineLarge" style={styles.totalNum}>
        {data.bySize.total}
      </Text>
      <Text variant="labelSmall" style={styles.totalLabel}>
        total books distributed
      </Text>

      <Divider style={styles.divider} />

      <Text variant="labelMedium" style={styles.sectionLabel}>
        By Size
      </Text>
      <View style={styles.statRow}>
        <StatItem label="Small" value={data.bySize.SMALL} color="#4CAF50" />
        <StatItem label="Medium" value={data.bySize.MEDIUM} color="#FF9800" />
        <StatItem label="Large" value={data.bySize.LARGE} color="#2196F3" />
      </View>

      <Divider style={styles.divider} />

      <Text variant="labelMedium" style={styles.sectionLabel}>
        By Source
      </Text>
      <View style={styles.statRow}>
        <StatItem
          label="Temple"
          value={data.bySource.TEMPLE}
          color={colors.primary}
        />
        <StatItem
          label="Personal"
          value={data.bySource.PERSONAL}
          color="#666"
        />
      </View>

      <Divider style={styles.divider} />

      <Text variant="labelMedium" style={styles.sectionLabel}>
        By Payment
      </Text>
      <View style={styles.statRow}>
        <StatItem label="Free" value={data.byPayment.FREE} color="#9C27B0" />
        <StatItem
          label="Paid"
          value={data.byPayment.PAID}
          color={colors.secondary}
        />
      </View>
    </Surface>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      {renderPeriodCard("Yesterday", report.yesterday)}
      {renderPeriodCard("Last 7 Days", report.last7Days)}
      {renderPeriodCard("Last 30 Days", report.last30Days)}
    </ScrollView>
  );
}

function StatItem({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={statStyles.item}>
      <Text variant="headlineSmall" style={[statStyles.value, { color }]}>
        {value}
      </Text>
      <Text variant="labelSmall" style={statStyles.label}>
        {label}
      </Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  item: { alignItems: "center", flex: 1 },
  value: { fontWeight: "bold" },
  label: { color: "#666", marginTop: 2 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  scroll: { padding: 12, gap: 12 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: {
    padding: 20,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  cardTitle: {
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 4,
  },
  totalNum: {
    fontWeight: "bold",
    textAlign: "center",
    color: colors.primary,
  },
  totalLabel: {
    textAlign: "center",
    color: "#999",
    marginBottom: 8,
  },
  divider: { marginVertical: 12 },
  sectionLabel: {
    color: "#666",
    marginBottom: 8,
    fontWeight: "600",
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
});
