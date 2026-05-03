import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';

import LoginPage from './pages/login_page';
import AdminPage from './pages/admin_page';
import MainPage from './pages/main_page';
import RequestPage from './pages/request_page';
import AlertPage from './pages/alert_page';
import ReportPage from './pages/report_page';
import ViewForm from './pages/view_form';

const Stack = createNativeStackNavigator();

export default function App() {
  const [initialRoute, setInitialRoute] = useState('LoginPage');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkUserStatus = async () => {
      try {
        const user = await AsyncStorage.getItem('currentUser');
        if (user) {
          const userData = JSON.parse(user);
          if (userData.isAdmin) {
            setInitialRoute('AdminPage');
          } else {
            setInitialRoute('MainPage');
          }
        }
      } catch (error) {
        console.error('Error checking user status:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserStatus();
  }, []);

  if (isLoading) {
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animationEnabled: true,
        }}
        initialRouteName={initialRoute}
      >
        <Stack.Screen name="LoginPage" component={LoginPage} />
        <Stack.Screen name="AdminPage" component={AdminPage} />
        <Stack.Screen name="MainPage" component={MainPage} />
        <Stack.Screen name="RequestPage" component={RequestPage} />
        <Stack.Screen name="AlertPage" component={AlertPage} />
        <Stack.Screen name="ReportPage" component={ReportPage} />
        <Stack.Screen name="ViewForm" component={ViewForm} />
      </Stack.Navigator>
      <StatusBar style="auto" />
    </NavigationContainer>
  );
}
