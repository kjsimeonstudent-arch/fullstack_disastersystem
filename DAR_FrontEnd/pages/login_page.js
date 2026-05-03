import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loginStyles as styles } from './styles';

export default function LoginPage({ navigation }) {
  const [isCreateAccount, setIsCreateAccount] = useState(false);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});

  // Hardcoded admin credentials
  const ADMIN_NAME = 'admin';
  const ADMIN_PASSWORD = 'admin';

  const handleCreateAccount = async () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!password.trim()) newErrors.password = 'Password is required';
    if (!confirmPassword.trim()) newErrors.confirmPassword = 'Confirm Password is required';
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      Alert.alert('Error', 'All fields are required to fill up');
      return;
    }

    if (password !== confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match' });
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setErrors({ password: 'Password must be at least 6 characters' });
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    try {
      // Store account in AsyncStorage
      const existingAccounts = await AsyncStorage.getItem('accounts');
      const accounts = existingAccounts ? JSON.parse(existingAccounts) : [];

      const accountExists = accounts.some(acc => acc.name === name);
      if (accountExists) {
        Alert.alert('Error', 'Account already exists');
        return;
      }

      accounts.push({ name, password, isAdmin: false });
      await AsyncStorage.setItem('accounts', JSON.stringify(accounts));

      Alert.alert('Success', 'Account created successfully! You can now sign in.');
      setIsCreateAccount(false);
      setName('');
      setPassword('');
      setConfirmPassword('');
      setErrors({});
    } catch (error) {
      Alert.alert('Error', 'Failed to create account');
    }
  };

  const handleSignIn = async () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!password.trim()) newErrors.password = 'Password is required';
    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      Alert.alert('Error', 'Name and Password are required');
      return;
    }

    try {
      // Check admin credentials
      if (name === ADMIN_NAME && password === ADMIN_PASSWORD) {
        await AsyncStorage.setItem('currentUser', JSON.stringify({ name, isAdmin: true }));
        navigation.navigate('AdminPage');
        return;
      }

      // Check user accounts
      const existingAccounts = await AsyncStorage.getItem('accounts');
      const accounts = existingAccounts ? JSON.parse(existingAccounts) : [];

      const user = accounts.find(acc => acc.name === name && acc.password === password);
      if (user) {
        await AsyncStorage.setItem('currentUser', JSON.stringify({ name, isAdmin: false }));
        navigation.navigate('MainPage');
      } else {
        setErrors({ name: 'Invalid credentials', password: 'Invalid credentials' });
        Alert.alert('Error', 'Invalid credentials or account does not exist. Please create an account first.');
      }
    } catch (error) {
      Alert.alert('Error', 'Sign in failed');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.innerContainer}>
        <Text style={styles.title}>Disaster Alert & Response</Text>

        {!isCreateAccount ? (
          <View style={styles.formContainer}>
            <Text style={styles.subtitle}>Sign In</Text>

            <TextInput
              style={styles.input}
              placeholder="Name"
              placeholderTextColor="#999"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) { const ne = { ...errors }; delete ne.name; setErrors(ne); }
              }}
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) { const ne = { ...errors }; delete ne.password; setErrors(ne); }
              }}
            />
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

            <TouchableOpacity style={styles.button} onPress={handleSignIn}>
              <Text style={styles.buttonText}>Sign In</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setIsCreateAccount(true)}>
              <Text style={styles.linkText}>Don't have an account? Create one</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formContainer}>
            <Text style={styles.subtitle}>Create Account</Text>

            <TextInput
              style={styles.input}
              placeholder="Name"
              placeholderTextColor="#999"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) { const ne = { ...errors }; delete ne.name; setErrors(ne); }
              }}
            />
            {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) { const ne = { ...errors }; delete ne.password; setErrors(ne); }
              }}
            />
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              placeholderTextColor="#999"
              secureTextEntry
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) { const ne = { ...errors }; delete ne.confirmPassword; setErrors(ne); }
              }}
            />
            {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}

            <TouchableOpacity style={styles.button} onPress={handleCreateAccount}>
              <Text style={styles.buttonText}>Create Account</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => {
              setIsCreateAccount(false);
              setName('');
              setPassword('');
              setConfirmPassword('');
            }}>
              <Text style={styles.linkText}>Already have an account? Sign In</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// styles imported from pages/styles.js
