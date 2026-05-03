import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { alertStyles as styles } from './styles';

export default function AlertPage({ navigation }) {
  const [alerts, setAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAlerts();
    const unsubscribe = navigation.addListener('focus', () => {
      loadAlerts();
    });

    return unsubscribe;
  }, [navigation]);

  const loadAlerts = async () => {
    try {
      const storedAlerts = await AsyncStorage.getItem('alerts');
      if (storedAlerts) {
        const alertsList = JSON.parse(storedAlerts);
        // Sort by timestamp (newest first)
        alertsList.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setAlerts(alertsList);
      }
    } catch (error) {
      console.error('Failed to load alerts:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'Low':
        return '#27AE60';
      case 'Mild':
        return '#F39C12';
      case 'High':
        return '#E67E22';
      case 'Severe':
        return '#E74C3C';
      default:
        return '#95A5A6';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'Typhoon':
        return '🌀';
      case 'Earthquake':
        return '📍';
      case 'Flood':
        return '💧';
      default:
        return '⚠️';
    }
  };

  const renderAlertCard = ({ item }) => (
    <View style={styles.alertCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.typeIcon}>{getTypeIcon(item.type)}</Text>
        <View style={styles.headerText}>
          <Text style={styles.alertType}>{item.type}</Text>
          <Text style={styles.location}>📍 {item.location}</Text>
        </View>
        <View
          style={[styles.severityBadge, { backgroundColor: getSeverityColor(item.severity) }]}
        >
          <Text style={styles.severityText}>{item.severity}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={styles.messageLabel}>Message:</Text>
      <Text style={styles.message}>{item.message}</Text>

      <View style={styles.footer}>
        <Text style={styles.timestamp}>🕐 {item.timestamp}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Disaster Alerts</Text>
      </View>

      {alerts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔔</Text>
          <Text style={styles.emptyText}>No alerts at the moment</Text>
          <Text style={styles.emptySubtext}>Check back later for updates</Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          renderItem={renderAlertCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </SafeAreaView>
  );
}

// styles imported from pages/styles.js
