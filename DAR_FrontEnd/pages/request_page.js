import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  Picker,
  ScrollView,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestStyles as styles } from './styles';

const screenWidth = Dimensions.get('window').width;
const API_BASE = 'http://localhost:8000/api';

export default function RequestPage({ navigation }) {
  const [requestType, setRequestType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [otherType, setOtherType] = useState('');
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [isSOS, setIsSOS] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = async () => {
    const typeToSend = showOtherInput ? otherType : requestType;
    const newErrors = {};
    if (!typeToSend.trim()) newErrors.type = 'Type of Request is required';
    if (!description.trim()) newErrors.description = 'Description is required';
    if (!location.trim()) newErrors.location = 'Location is required';
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      Alert.alert('Error', 'Please fill the required fields');
      return;
    }

    try {
      const timestamp = new Date().toLocaleString();
      // generate a form id and annotate the source page
      const formId = `REQ-${Date.now()}`;
      const sourcePage = 'request';

      // get current user name if any
      const currentUserRaw = await AsyncStorage.getItem('currentUser');
      const currentUserObj = currentUserRaw ? JSON.parse(currentUserRaw) : null;
      const submittedBy = currentUserObj?.name || null;

      // Build local request object
      const localRequest = {
        id: Date.now(),
        type: typeToSend,
        description,
        location,
        is_sos: isSOS,
        timestamp,
        status: 'pending',
        form_id: formId,
        source_page: sourcePage,
        submitted_by: submittedBy,
      };

      // Try to create on backend first
      try {
        const resp = await fetch(`${API_BASE}/requests/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requestType: typeToSend, description, location, is_sos: isSOS, form_id: formId, source_page: sourcePage }),
        });

        if (resp.ok) {
          const data = await resp.json();
          // backend returns created object under data.request
          const serverId = data.request?.id;
          if (serverId) localRequest.serverId = serverId;
        }
      } catch (e) {
        // network error: continue and store locally
      }

      // Store request in AsyncStorage (always)
      const existingRequests = await AsyncStorage.getItem('requests');
      const requests = existingRequests ? JSON.parse(existingRequests) : [];
      requests.push(localRequest);
      await AsyncStorage.setItem('requests', JSON.stringify(requests));

      setSuccessMessage('Request sent successfully!');
      setShowSuccess(true);

      // Reset form
      setRequestType('');
      setDescription('');
      setLocation('');
      setOtherType('');
      setShowOtherInput(false);
      setIsSOS(false);

      // Hide success message after 2 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 2000);
    } catch (error) {
      Alert.alert('Error', 'Failed to send request');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Send Request</Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.label}>Type of Request *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={requestType}
            onValueChange={(itemValue) => {
              setRequestType(itemValue);
              setShowOtherInput(itemValue === 'Other');
              if (errors.type) { const ne = { ...errors }; delete ne.type; setErrors(ne); }
            }}
            style={styles.picker}
          >
            <Picker.Item label="Select a type..." value="" />
            <Picker.Item label="Medical Assistance" value="Medical Assistance" />
            <Picker.Item label="Supply" value="Supply" />
            <Picker.Item label="Missing Person" value="Missing Person" />
            <Picker.Item label="Rescue" value="Rescue" />
            <Picker.Item label="Other" value="Other" />
          </Picker>
        </View>

        {showOtherInput && (
          <>
            <Text style={styles.label}>Specify Other Type *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your request type..."
              placeholderTextColor="#999"
              value={otherType}
              onChangeText={(text) => { setOtherType(text); if (errors.type) { const ne = { ...errors }; delete ne.type; setErrors(ne); } }}
            />
            {errors.type && <Text style={styles.errorText}>{errors.type}</Text>}
          </>
        )}

        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={[styles.input, styles.messageInput]}
          placeholder="Describe your request in detail..."
          placeholderTextColor="#999"
          value={description}
          onChangeText={(text) => { setDescription(text); if (errors.description) { const ne = { ...errors }; delete ne.description; setErrors(ne); } }}
          multiline
          numberOfLines={4}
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

        <View style={styles.sosContainer}>
          <Text style={styles.label}>SOS Button (Optional)</Text>
          <TouchableOpacity
            style={[styles.sosButton, isSOS && styles.sosButtonActive]}
            onPress={() => setIsSOS(!isSOS)}
          >
            <Text style={styles.sosButtonText}>{isSOS ? '✓ SOS ACTIVE' : 'SOS'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.timestampContainer}>
          <Text style={styles.label}>Submission Time</Text>
          <Text style={styles.timestampValue}>{new Date().toLocaleString()}</Text>
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit Request</Text>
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
