import React, { useEffect, useState } from 'react';
import {
	View,
	Text,
	ScrollView,
	TouchableOpacity,
	Modal,
	TextInput,
	Alert,
	ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { viewStyles as styles } from './styles';

const API_BASE = 'http://localhost:8000/api';

export default function ViewForm({ navigation }) {
	const [requests, setRequests] = useState([]);
	const [reports, setReports] = useState([]);
	const [loading, setLoading] = useState(true);
	const [currentUser, setCurrentUser] = useState(null);

	const [editingItem, setEditingItem] = useState(null);
	const [modalVisible, setModalVisible] = useState(false);
	const [editType, setEditType] = useState('');
	const [editDescription, setEditDescription] = useState('');
	const [editLocation, setEditLocation] = useState('');
	const [editIsSOS, setEditIsSOS] = useState(false);

	useEffect(() => {
		loadData();
	}, []);

	const loadData = async () => {
		setLoading(true);
		try {
			const cuRaw = await AsyncStorage.getItem('currentUser');
			const cu = cuRaw ? JSON.parse(cuRaw) : null;
			setCurrentUser(cu);

			const storedRequests = await AsyncStorage.getItem('requests');
			const storedReports = await AsyncStorage.getItem('reports');
			const rq = storedRequests ? JSON.parse(storedRequests) : [];
			const rp = storedReports ? JSON.parse(storedReports) : [];

			// If user exists, show only their submitted items; otherwise show all
			const filterByUser = (arr) => {
				if (!cu || !cu.name) return arr;
				return arr.filter((it) => !it.submitted_by || it.submitted_by === cu.name ? true : false);
			};

			setRequests(filterByUser(rq));
			setReports(filterByUser(rp));
		} catch (e) {
			Alert.alert('Error', 'Failed to load submitted forms');
		} finally {
			setLoading(false);
		}
	};

	const openEdit = (item, kind) => {
		setEditingItem({ ...item, kind });
		setEditType(item.type || '');
		setEditDescription(item.description || '');
		setEditLocation(item.location || '');
		setEditIsSOS(!!item.is_sos);
		setModalVisible(true);
	};

	const submitEdit = async () => {
		if (!editingItem) return;
		const kind = editingItem.kind; // 'request' or 'report'
		const updated = { ...editingItem };
		updated.type = editType;
		updated.description = editDescription;
		updated.location = editLocation;
		if (kind === 'request') updated.is_sos = editIsSOS;
		updated.timestamp = new Date().toLocaleString();

		try {
			// Update backend if serverId exists, otherwise try to create on server
			if (editingItem.serverId) {
				const endpoint = kind === 'request' ? `${API_BASE}/requests/${editingItem.serverId}/` : `${API_BASE}/reports/${editingItem.serverId}/`;
				await fetch(endpoint, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ type: updated.type, description: updated.description, location: updated.location, is_sos: updated.is_sos, form_id: updated.form_id, source_page: updated.source_page }),
				});
			} else {
				// attempt to create on server
				const createEndpoint = kind === 'request' ? `${API_BASE}/requests/` : `${API_BASE}/reports/`;
				try {
					const resp = await fetch(createEndpoint, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ type: updated.type, description: updated.description, location: updated.location, is_sos: updated.is_sos, form_id: updated.form_id, source_page: updated.source_page }),
					});
					if (resp.ok) {
						const data = await resp.json();
						const sid = kind === 'request' ? data.request?.id : data.report?.id;
						if (sid) updated.serverId = sid;
					}
				} catch (e) {
					// ignore network errors
				}
			}

			// Persist locally
			if (kind === 'request') {
				const stored = await AsyncStorage.getItem('requests');
				const arr = stored ? JSON.parse(stored) : [];
				const replaced = arr.map((it) => (it.id === updated.id ? updated : it));
				await AsyncStorage.setItem('requests', JSON.stringify(replaced));
				setRequests(replaced.filter((it) => !currentUser || !currentUser.name || it.submitted_by === currentUser.name));
			} else {
				const stored = await AsyncStorage.getItem('reports');
				const arr = stored ? JSON.parse(stored) : [];
				const replaced = arr.map((it) => (it.id === updated.id ? updated : it));
				await AsyncStorage.setItem('reports', JSON.stringify(replaced));
				setReports(replaced.filter((it) => !currentUser || !currentUser.name || it.submitted_by === currentUser.name));
			}

			setModalVisible(false);
			setEditingItem(null);
			Alert.alert('Success', 'Form updated');
		} catch (e) {
			Alert.alert('Error', 'Failed to resubmit form');
		}
	};

	if (loading) {
		return (
			<View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
				<ActivityIndicator size="large" />
			</View>
		);
	}

	return (
		<ScrollView style={styles.container}>
			<View style={styles.header}>
				<TouchableOpacity onPress={() => navigation.goBack()}>
					<Text style={styles.backButton}>← Back</Text>
				</TouchableOpacity>
				<Text style={styles.headerTitle}>My Submitted Forms</Text>
			</View>

			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Requests</Text>
				{requests.length === 0 ? (
					<Text style={styles.emptyText}>No requests submitted.</Text>
				) : (
					requests.map((r) => (
						<View key={r.id} style={styles.card}>
							<Text style={styles.cardTitle}>{r.type} {r.form_id ? `(${r.form_id})` : ''}</Text>
							<Text style={styles.cardMeta}>Location: {r.location}</Text>
							<Text style={styles.cardText}>{r.description}</Text>
							<Text style={styles.cardMeta}>Status: {r.status || 'pending'}</Text>
							<Text style={styles.cardMeta}>Time: {r.timestamp}</Text>
							<View style={styles.cardActions}>
								<TouchableOpacity style={styles.actionBtn} onPress={() => openEdit(r, 'request')}>
									<Text style={styles.actionText}>Resubmit</Text>
								</TouchableOpacity>
							</View>
						</View>
					))
				)}
			</View>

			<View style={styles.section}>
				<Text style={styles.sectionTitle}>Reports</Text>
				{reports.length === 0 ? (
					<Text style={styles.emptyText}>No reports submitted.</Text>
				) : (
					reports.map((r) => (
						<View key={r.id} style={styles.card}>
							<Text style={styles.cardTitle}>{r.type} {r.form_id ? `(${r.form_id})` : ''}</Text>
							<Text style={styles.cardMeta}>Location: {r.location}</Text>
							<Text style={styles.cardText}>{r.description}</Text>
							<Text style={styles.cardMeta}>Status: {r.status || 'submitted'}</Text>
							<Text style={styles.cardMeta}>Time: {r.timestamp}</Text>
							<View style={styles.cardActions}>
								<TouchableOpacity style={styles.actionBtn} onPress={() => openEdit(r, 'report')}>
									<Text style={styles.actionText}>Resubmit</Text>
								</TouchableOpacity>
							</View>
						</View>
					))
				)}
			</View>

			<Modal visible={modalVisible} animationType="slide" transparent={true} onRequestClose={() => setModalVisible(false)}>
				<View style={styles.modalOverlay}>
					<View style={styles.modalContainer}>
						<Text style={styles.modalTitle}>Edit Submission</Text>

						<Text style={styles.label}>Type</Text>
						<TextInput style={styles.input} value={editType} onChangeText={setEditType} />

						<Text style={styles.label}>Description</Text>
						<TextInput style={[styles.input, styles.messageInput]} value={editDescription} onChangeText={setEditDescription} multiline numberOfLines={4} />

						<Text style={styles.label}>Location</Text>
						<TextInput style={styles.input} value={editLocation} onChangeText={setEditLocation} />

						<View style={styles.modalActions}>
							<TouchableOpacity style={styles.saveBtn} onPress={submitEdit}><Text style={styles.saveText}>Save</Text></TouchableOpacity>
							<TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>
		</ScrollView>
	);
}
