import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  Picker,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
const API_BASE = 'http://localhost:8000/api';
import { adminStyles as styles } from './styles';

export default function AdminPage({ navigation }) {
  const [disasterType, setDisasterType] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState('');
  const [location, setLocation] = useState('');
  const [otherType, setOtherType] = useState('');
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [errors, setErrors] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [requestsList, setRequestsList] = useState([]);
  const [reportsList, setReportsList] = useState([]);
  const [loadingModal, setLoadingModal] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const [searchUserId, setSearchUserId] = useState('');
  const [searchEventId, setSearchEventId] = useState('');
  const [searchMessage, setSearchMessage] = useState('');
  const [searchResult, setSearchResult] = useState(null);

  const handleSubmit = async () => {
    const typeToSend = showOtherInput ? otherType : disasterType;
    const newErrors = {};
    if (!typeToSend.trim()) newErrors.type = 'Type is required';
    if (!message.trim()) newErrors.message = 'Message is required';
    if (!severity) newErrors.severity = 'Severity is required';
    if (!location.trim()) newErrors.location = 'Location is required';
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      Alert.alert('Error', 'Please fill the required fields');
      return;
    }

    try {
      const timestamp = new Date().toLocaleString();
      const alert = {
        id: Date.now(),
        type: typeToSend,
        message,
        severity,
        location,
        timestamp,
      };

      // Store alert in AsyncStorage
      const existingAlerts = await AsyncStorage.getItem('alerts');
      const alerts = existingAlerts ? JSON.parse(existingAlerts) : [];
      alerts.push(alert);
      await AsyncStorage.setItem('alerts', JSON.stringify(alerts));

      Alert.alert('Success', 'Alert Sent Successfully');

      // Reset form
      setDisasterType('');
      setMessage('');
      setSeverity('');
      setLocation('');
      setOtherType('');
      setShowOtherInput(false);
      setErrors({});

      // Navigate to alert page
      navigation.navigate('AlertPage');
    } catch (error) {
      Alert.alert('Error', 'Failed to send alert');
    }
  };

  const updateRequestStatus = async (id, newStatus) => {
    try {
      const item = requestsList.find((r) => r.id === id);
      if (!item) throw new Error('Request not found');

      let serverId = item.serverId || item.server_id || item.remoteId || item.remote_id || null;
      if (!serverId) {
        try {
          const resp = await fetch(`${API_BASE}/requests/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ requestType: item.type, description: item.description, location: item.location, is_sos: item.is_sos || item.isSOS, form_id: item.form_id, source_page: item.source_page }),
          });
          if (resp.ok) {
            const data = await resp.json();
            serverId = data.request?.id;
          }
        } catch (e) {
          // network/create failed — we'll still update locally
        }
      }

      if (serverId) {
        try {
          await fetch(`${API_BASE}/requests/${serverId}/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          });
        } catch (e) {
          // ignore network errors — still update locally
        }
      }

      let updated = requestsList.map((r) => (r.id === id ? { ...r, status: newStatus, serverId: serverId || r.serverId } : r));

      // If rejected, remove it from the visible list to reflect removal
      if (newStatus === 'rejected') {
        const filtered = updated.filter((r) => r.id !== id);
        setRequestsList(filtered);
        await AsyncStorage.setItem('requests', JSON.stringify(filtered));
      } else {
        setRequestsList(updated);
        await AsyncStorage.setItem('requests', JSON.stringify(updated));
      }

      Alert.alert('Success', 'Request updated');
    } catch (e) {
      Alert.alert('Error', 'Failed to update request');
    }
  };

  const updateReportStatus = async (id, newStatus) => {
    try {
      const item = reportsList.find((r) => r.id === id);
      if (!item) throw new Error('Report not found');

      let serverId = item.serverId || item.server_id || item.remoteId || item.remote_id || null;
      if (!serverId) {
        try {
          const resp = await fetch(`${API_BASE}/reports/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reportType: item.type, description: item.description, location: item.location, form_id: item.form_id, source_page: item.source_page }),
          });
          if (resp.ok) {
            const data = await resp.json();
            serverId = data.report?.id;
          }
        } catch (e) {
          // ignore
        }
      }

      if (serverId) {
        try {
          await fetch(`${API_BASE}/reports/${serverId}/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          });
        } catch (e) {
          // ignore
        }
      }

      let updated = reportsList.map((r) => (r.id === id ? { ...r, status: newStatus, serverId: serverId || r.serverId } : r));

      // If rejected, remove it from visible list and persist
      if (newStatus === 'rejected') {
        const filtered = updated.filter((r) => r.id !== id);
        setReportsList(filtered);
        await AsyncStorage.setItem('reports', JSON.stringify(filtered));
      } else {
        setReportsList(updated);
        await AsyncStorage.setItem('reports', JSON.stringify(updated));
      }

      Alert.alert('Success', 'Report updated');
    } catch (e) {
      Alert.alert('Error', 'Failed to update report');
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('currentUser');
    navigation.navigate('LoginPage');
  };

  const loadReportsRequests = async () => {
    setLoadingModal(true);
    try {
      const storedRequests = await AsyncStorage.getItem('requests');
      const storedReports = await AsyncStorage.getItem('reports');
      const requests = storedRequests ? JSON.parse(storedRequests) : [];
      const reports = storedReports ? JSON.parse(storedReports) : [];

      const parseTime = (t) => {
        try {
          return new Date(t);
        } catch (e) {
          return new Date();
        }
      };

      requests.sort((a, b) => parseTime(b.timestamp) - parseTime(a.timestamp));
      reports.sort((a, b) => parseTime(b.timestamp) - parseTime(a.timestamp));

      setRequestsList(requests);
      setReportsList(reports);
      setModalVisible(true);
    } catch (error) {
      Alert.alert('Error', 'Failed to load reports and requests');
    } finally {
      setLoadingModal(false);
    }
  };

  const handleSearch = async () => {
    setSearchMessage('');
    setSearchResult(null);
    if (!searchUserId || !searchEventId) {
      setSearchMessage('Please provide both User ID/Name and Event/Form ID');
      return;
    }
    try {
      const storedRequests = await AsyncStorage.getItem('requests');
      const storedReports = await AsyncStorage.getItem('reports');
      const requests = storedRequests ? JSON.parse(storedRequests) : [];
      const reports = storedReports ? JSON.parse(storedReports) : [];
      const all = [...requests, ...reports];

      const found = all.find((item) => {
        const userVal = String(item.user || item.user_id || item.submitted_by || '').toLowerCase();
        const formVal = String(item.form_id || item.formId || item.serverId || item.id || '').toLowerCase();
        return userVal === searchUserId.toLowerCase() && formVal === searchEventId.toLowerCase();
      });

      if (found) {
        setSearchMessage('Success');
        setSearchResult(found);
      } else {
        setSearchMessage('Error, there no such ID Found');
      }
    } catch (e) {
      setSearchMessage('Error searching records');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Panel - Send Alert</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.topControls}>
          <TouchableOpacity style={styles.viewBtn} onPress={loadReportsRequests}>
            <Text style={styles.viewBtnText}>Report and Request</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.viewBtn, { marginLeft: 8 }]} onPress={() => setSearchModalVisible(true)}>
            <Text style={styles.viewBtnText}>Search ID</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.label}>Type of Disaster *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={disasterType}
            onValueChange={(itemValue) => {
              setDisasterType(itemValue);
              setShowOtherInput(itemValue === 'Other');
              if (errors.type) { const ne = { ...errors }; delete ne.type; setErrors(ne); }
            }}
            style={styles.picker}
          >
            <Picker.Item label="Select a type..." value="" />
            <Picker.Item label="Typhoon" value="Typhoon" />
            <Picker.Item label="Earthquake" value="Earthquake" />
            <Picker.Item label="Flood" value="Flood" />
            <Picker.Item label="Other" value="Other" />
          </Picker>
        </View>

        {showOtherInput && (
          <>
            <Text style={styles.label}>Specify Other Type *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter type..."
              placeholderTextColor="#999"
              value={otherType}
              onChangeText={(text) => { setOtherType(text); if (errors.type) { const ne = { ...errors }; delete ne.type; setErrors(ne); } }}
            />
            {errors.type && <Text style={styles.errorText}>{errors.type}</Text>}
          </>
        )}

        <Text style={styles.label}>Message *</Text>
        <TextInput
          style={[styles.input, styles.messageInput]}
          placeholder="Enter alert message..."
          placeholderTextColor="#999"
          value={message}
          onChangeText={(text) => { setMessage(text); if (errors.message) { const ne = { ...errors }; delete ne.message; setErrors(ne); } }}
          multiline
          numberOfLines={4}
        />
        {errors.message && <Text style={styles.errorText}>{errors.message}</Text>}

        <Text style={styles.label}>Severity *</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={severity}
            onValueChange={(itemValue) => setSeverity(itemValue)}
            style={styles.picker}
          >
            <Picker.Item label="Select severity..." value="" />
            <Picker.Item label="Low" value="Low" />
            <Picker.Item label="Mild" value="Mild" />
            <Picker.Item label="High" value="High" />
            <Picker.Item label="Severe" value="Severe" />
          </Picker>
        </View>
        {errors.severity && <Text style={styles.errorText}>{errors.severity}</Text>}

        <Text style={styles.label}>Location *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter location..."
          placeholderTextColor="#999"
          value={location}
          onChangeText={(text) => { setLocation(text); if (errors.location) { const ne = { ...errors }; delete ne.location; setErrors(ne); } }}
        />
        {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit</Text>
        </TouchableOpacity>
    
        <Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Reports & Requests</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                  <Text style={styles.modalCloseText}>Close</Text>
                </TouchableOpacity>
              </View>

              {loadingModal ? (
                <ActivityIndicator size="large" color="#333" style={{ marginTop: 30 }} />
              ) : (
                <ScrollView style={styles.modalBody}>
                  <Text style={styles.sectionTitle}>Requests</Text>
                  {requestsList.length === 0 ? (
                    <Text style={styles.emptyText}>No requests submitted yet.</Text>
                  ) : (
                    <FlatList
                      data={requestsList}
                      keyExtractor={(item) => item.id.toString()}
                      renderItem={({ item }) => (
                        <View style={styles.itemCard}>
                          <Text style={styles.itemTitle}>{item.type}</Text>
                          <Text style={styles.itemMeta}>User: {item.user || item.submitted_by || item.user_id || 'N/A'}</Text>
                          <Text style={styles.itemMeta}>Form ID: {item.form_id || item.formId || item.serverId || item.id}</Text>
                          <Text style={styles.itemMeta}>Location: {item.location}</Text>
                          <Text style={styles.itemText}>{item.description}</Text>
                          <Text style={styles.itemMeta}>SOS: {item.is_sos || item.isSOS ? 'Yes' : 'No'}</Text>
                          <Text style={styles.itemMeta}>Time: {item.timestamp}</Text>
                          <Text style={[styles.itemMeta, { marginTop: 6 }]}>Status: {item.status || 'pending'}</Text>
                          <View style={styles.actionRow}>
                            {(item.status || 'pending') !== 'approved' && (
                              <TouchableOpacity style={styles.actionBtn} onPress={() => updateRequestStatus(item.id, 'approved')}>
                                <Text style={styles.actionBtnText}>Approve</Text>
                              </TouchableOpacity>
                            )}
                            {(item.status || 'pending') !== 'rejected' && (
                              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} onPress={() => updateRequestStatus(item.id, 'rejected')}>
                                <Text style={styles.actionBtnText}>Reject</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      )}
                    />
                  )}

                  <Text style={styles.sectionTitle}>Reports</Text>
                  {reportsList.length === 0 ? (
                    <Text style={styles.emptyText}>No reports submitted yet.</Text>
                  ) : (
                    <FlatList
                      data={reportsList}
                      keyExtractor={(item) => item.id.toString()}
                      renderItem={({ item }) => (
                        <View style={styles.itemCard}>
                          <Text style={styles.itemTitle}>{item.type}</Text>
                          <Text style={styles.itemMeta}>User: {item.user || item.submitted_by || item.user_id || 'N/A'}</Text>
                          <Text style={styles.itemMeta}>Form ID: {item.form_id || item.formId || item.serverId || item.id}</Text>
                          <Text style={styles.itemMeta}>Location: {item.location}</Text>
                          <Text style={styles.itemText}>{item.description}</Text>
                          <Text style={styles.itemMeta}>Status: {item.status || 'submitted'}</Text>
                          <Text style={styles.itemMeta}>Time: {item.timestamp}</Text>
                          <View style={styles.actionRow}>
                            {(item.status || '') !== 'approved' && (
                              <TouchableOpacity style={styles.actionBtn} onPress={() => updateReportStatus(item.id, 'approved')}>
                                <Text style={styles.actionBtnText}>Approve</Text>
                              </TouchableOpacity>
                            )}
                            {(item.status || '') !== 'rejected' && (
                              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} onPress={() => updateReportStatus(item.id, 'rejected')}>
                                <Text style={styles.actionBtnText}>Reject</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      )}
                    />
                  )}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
        <Modal visible={searchModalVisible} animationType="slide" transparent={true} onRequestClose={() => setSearchModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Search by ID</Text>
                <TouchableOpacity onPress={() => setSearchModalVisible(false)} style={styles.modalCloseBtn}>
                  <Text style={styles.modalCloseText}>Close</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <Text style={styles.label}>User ID / Name</Text>
                <TextInput style={styles.input} placeholder="Enter user ID or name" value={searchUserId} onChangeText={setSearchUserId} />

                <Text style={styles.label}>Event / Form ID</Text>
                <TextInput style={styles.input} placeholder="Enter form ID (e.g. REP-..., REQ-...)" value={searchEventId} onChangeText={setSearchEventId} />

                {searchMessage ? (
                  <Text style={[styles.errorText, searchMessage === 'Success' ? { color: '#27AE60' } : {}]}>{searchMessage}</Text>
                ) : null}

                {searchResult && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={styles.sectionTitle}>Result</Text>
                    <View style={styles.itemCard}>
                      <Text style={styles.itemTitle}>{searchResult.type}</Text>
                      <Text style={styles.itemMeta}>User: {searchResult.user || searchResult.submitted_by || searchResult.user_id || 'N/A'}</Text>
                      <Text style={styles.itemMeta}>Form ID: {searchResult.form_id || searchResult.formId || searchResult.serverId || searchResult.id}</Text>
                      <Text style={styles.itemMeta}>Location: {searchResult.location}</Text>
                      <Text style={styles.itemMeta}>Status: {searchResult.status || 'N/A'}</Text>
                      <Text style={styles.itemMeta}>Time: {searchResult.timestamp}</Text>
                      <Text style={styles.itemText}>{searchResult.description}</Text>
                    </View>
                  </View>
                )}

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.saveBtn} onPress={handleSearch}>
                    <Text style={styles.saveText}>Search</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => { setSearchModalVisible(false); setSearchUserId(''); setSearchEventId(''); setSearchMessage(''); setSearchResult(null); }}>
                    <Text style={styles.cancelText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </ScrollView>
  );
}

// styles imported from pages/styles.js

