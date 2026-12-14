import React, { useEffect, useState, useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthCtx } from './src/auth';
import { sync } from './src/api';
import { C } from './src/ui';
import { Onboarding, Auth, Home, Tasks, TaskDetail, News, Create, AI, Profile } from './src/screens';

const Stack = createNativeStackNavigator(), Tab = createBottomTabNavigator();

function Tabs() {
  const user = React.useContext(AuthCtx).user;
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: C.pri,
        tabBarInactiveTintColor: C.mut,
        headerStyle: { backgroundColor: C.bg },
        headerShadowVisible: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Home: focused ? 'home' : 'home-outline',
            Tasks: focused ? 'checkbox' : 'checkbox-outline',
            News: focused ? 'megaphone' : 'megaphone-outline',
            AI: focused ? 'sparkles' : 'sparkles-outline',
            Create: focused ? 'add-circle' : 'add-circle-outline',
            Profile: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={Home} />
      <Tab.Screen name="Tasks" component={Tasks} />
      <Tab.Screen name="News" component={News} />
      <Tab.Screen name="AI" component={AI} />
      {user?.role === 'mentor' && <Tab.Screen name="Create" component={Create} />}
      <Tab.Screen name="Profile" component={Profile} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [boot, setBoot] = useState(false), [seen, setSeen] = useState(false), [user, setUser] = useState(null);
  useEffect(() => {
    (async () => {
      setSeen(!!(await AsyncStorage.getItem('onboarded')));
      const u = await AsyncStorage.getItem('session'); if (u) setUser(JSON.parse(u));
      setBoot(true);
    })();
    return NetInfo.addEventListener(st => { if (st.isConnected) sync(); });
  }, []);
  const auth = useMemo(() => ({
    user,
    signIn: async u => { await AsyncStorage.setItem('session', JSON.stringify(u)); setUser(u); },
    signOut: async () => { await AsyncStorage.removeItem('session'); setUser(null); },
  }), [user]);
  if (!boot) return null;
  if (!seen) return <Onboarding done={async () => { await AsyncStorage.setItem('onboarded', '1'); setSeen(true); }} />;
  return (
    <AuthCtx.Provider value={auth}>
      <StatusBar style="dark" />
      <NavigationContainer>
        <Stack.Navigator>
          {user ? (
            <>
              <Stack.Screen name="Main" component={Tabs} options={{ headerShown: false }} />
              <Stack.Screen name="TaskDetail" component={TaskDetail} options={{ title: 'Task' }} />
            </>
          ) : (
            <Stack.Screen name="Auth" component={Auth} options={{ headerShown: false }} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthCtx.Provider>
  );
}