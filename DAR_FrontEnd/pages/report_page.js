import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  Picker,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
const API_BASE = 'http://localhost:8000/api';
import { reportStyles as styles } from './styles';

export default function ReportPage({ navigation }) {
  const [reportType, setReportType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = async () => {
    const newErrors = {};
    if (!reportType) newErrors.type = 'Type is required';
    if (!description.trim()) newErrors.description = 'Description is required';
    if (!location.trim()) newErrors.location = 'Location is required';
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      Alert.alert('Error', 'Please fill the required fields');
      return;
    }

    try {
      const timestamp = new Date().toLocaleString();
      const formId = `REP-${Date.now()}`;
      const sourcePage = 'report';

      // attach current user name if present
      const currentUserRaw = await AsyncStorage.getItem('currentUser');
      const currentUserObj = currentUserRaw ? JSON.parse(currentUserRaw) : null;
      const submittedBy = currentUserObj?.name || null;

      const localReport = {
        id: Date.now(),
        type: reportType,
        description,
        location,
        timestamp,
        status: 'submitted',
        form_id: formId,
        source_page: sourcePage,
        submitted_by: submittedBy,
      };

      // Try to create on backend
      try {
        const resp = await fetch(`${API_BASE}/reports/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reportType: reportType, description, location, form_id: formId, source_page: sourcePage }),
        });
        if (resp.ok) {
          const data = await resp.json();
          const serverId = data.report?.id;
          if (serverId) localReport.serverId = serverId;
        }
      } catch (e) {
        // ignore network errors; persist locally
      }

      // Store report locally
      const existingReports = await AsyncStorage.getItem('reports');
      const reports = existingReports ? JSON.parse(existingReports) : [];
      reports.push(localReport);
      await AsyncStorage.setItem('reports', JSON.stringify(reports));

      setSuccessMessage('Report submitted successfully!');
      setShowSuccess(true);

      // Reset form
      setReportType('');
      setDescription('');
      setLocation('');

      setErrors({});

      // Hide success message after 2 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to submit report');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Submit Report</Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.label}>Type of Disaster *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={reportType}
            onValueChange={(itemValue) => setReportType(itemValue)}
            style={styles.picker}
          >
            <Picker.Item label="Select a type..." value="" />
            <Picker.Item label="Earthquake" value="Earthquake" />
            <Picker.Item label="Flood" value="Flood" />
            <Picker.Item label="Typhoon" value="Typhoon" />
          </Picker>
        </View>
        {errors.type && <Text style={styles.errorText}>{errors.type}</Text>}

        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={[styles.input, styles.messageInput]}
          placeholder="Describe the disaster or situation..."
          placeholderTextColor="#999"
          value={description}
          onChangeText={(text) => { setDescription(text); if (errors.description) { const ne = { ...errors }; delete ne.description; setErrors(ne); } }}
          multiline
          numberOfLines={5}
        />
        {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}

        <Text style={styles.label}>Location *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter location..."
          placeholderTextColor="#999"
          value={location}
          onChangeText={(text) => { setLocation(text); if (errors.location) { const ne = { ...errors }; delete ne.location; setErrors(ne); } }}
        />
        {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}

        <View style={styles.timestampContainer}>
          <Text style={styles.label}>Submission Time</Text>
          <Text style={styles.timestampValue}>{new Date().toLocaleString()}</Text>
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit Report</Text>
        </TouchableOpacity>

        {showSuccess && (
          <View style={styles.successMessage}>
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// styles imported from pages/styles.js
