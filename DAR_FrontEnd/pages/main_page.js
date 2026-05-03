import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { mainStyles as styles } from './styles';

export default function MainPage({ navigation }) {
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const getUser = async () => {
      const user = await AsyncStorage.getItem('currentUser');
      if (user) {
        const userData = JSON.parse(user);
        setUserName(userData.name);
      }
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    await AsyncStorage.removeItem('currentUser');
    navigation.navigate('LoginPage');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {userName}</Text>
          <Text style={styles.subtitle}>Disaster Alert & Response</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.optionsContainer}>
        <TouchableOpacity
          style={[styles.optionCard, styles.requestCard]}
          onPress={() => navigation.navigate('RequestPage')}
        >
          <Text style={styles.optionIcon}>📬</Text>
          <Text style={styles.optionTitle}>Request</Text>
          <Text style={styles.optionDescription}>Send a request to admin</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionCard, styles.alertCard]}
          onPress={() => navigation.navigate('AlertPage')}
        >
          <Text style={styles.optionIcon}>🔔</Text>
          <Text style={styles.optionTitle}>Alert</Text>
          <Text style={styles.optionDescription}>View disaster alerts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionCard, styles.reportCard]}
          onPress={() => navigation.navigate('ReportPage')}
        >
          <Text style={styles.optionIcon}>📝</Text>
          <Text style={styles.optionTitle}>Report</Text>
          <Text style={styles.optionDescription}>Submit a report</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionCard, styles.viewCard]}
          onPress={() => navigation.navigate('ViewForm')}
        >
          <Text style={styles.optionIcon}>📄</Text>
          <Text style={styles.optionTitle}>View Form</Text>
          <Text style={styles.optionDescription}>See your submitted forms</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// styles imported from pages/styles.js
