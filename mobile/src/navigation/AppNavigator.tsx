import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { type IconName, Loading } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { isStaff } from '../lib/permissions';
import CategoriesScreen from '../screens/CategoriesScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DetailScreen from '../screens/DetailScreen';
import LoginScreen from '../screens/LoginScreen';
import MapScreen from '../screens/MapScreen';
import MoreScreen from '../screens/MoreScreen';
import MyReportsScreen from '../screens/MyReportsScreen';
import NewReportScreen from '../screens/NewReportScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ReportsScreen from '../screens/ReportsScreen';
import UsersScreen from '../screens/UsersScreen';
import { useTheme } from '../theme';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const tabIcon = (name: IconName) =>
  function TabIcon({ color, size }: { color: React.ComponentProps<typeof Ionicons>['color']; size: number }) {
    return <Ionicons name={name} color={color} size={size} />;
  };

function Tabs() {
  const { user } = useAuth();
  const staff = isStaff(user);
  return (
    <Tab.Navigator>
      {staff ? <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Panel', tabBarIcon: tabIcon('stats-chart') }} /> : null}
      {!staff ? <Tab.Screen name="Mine" component={MyReportsScreen} options={{ title: 'Mis reportes', tabBarIcon: tabIcon('list') }} /> : null}
      <Tab.Screen name="Map" component={MapScreen} options={{ title: staff ? 'Mapa operativo' : 'Mapa', tabBarLabel: 'Mapa', tabBarIcon: tabIcon('map') }} />
      {staff ? <Tab.Screen name="Reports" component={ReportsScreen} options={{ title: 'Reportes', tabBarIcon: tabIcon('documents') }} /> : null}
      <Tab.Screen name="More" component={MoreScreen} options={{ title: staff ? 'Más' : 'Cuenta', tabBarIcon: tabIcon(staff ? 'menu' : 'person-circle') }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, ready } = useAuth();
  const t = useTheme();
  const theme = useMemo(() => {
    const base = t.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: t.primary, background: t.bg, card: t.surface, text: t.text, border: t.border },
    };
  }, [t]);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: t.bg }}>
        <Loading />
      </View>
    );
  }
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={{ headerBackTitle: 'Atrás' }}>
        {user ? (
          <>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="Detail" component={DetailScreen} options={{ title: 'Reporte' }} />
            <Stack.Screen name="NewReport" component={NewReportScreen} options={{ title: 'Nuevo reporte' }} />
            <Stack.Screen name="MyReports" component={MyReportsScreen} options={{ title: 'Mis reportes' }} />
            <Stack.Screen name="Categories" component={CategoriesScreen} options={{ title: 'Categorías' }} />
            <Stack.Screen name="Users" component={UsersScreen} options={{ title: 'Usuarios' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
