import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Button, Field, Notice } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { ScreenProps } from '../navigation/types';
import { authStyles as s } from './authStyles';

export default function LoginScreen({ navigation }: ScreenProps<'Login'>) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!email.trim() || !password) return setError('Ingresa correo y contraseña.');
    setLoading(true);
    try {
      await login(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión');
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Text style={s.title}>CityFix</Text>
      <Text style={s.subtitle}>Reportes ciudadanos de Oaxaca de Juárez</Text>
      <Notice text={error} />
      <Field placeholder="Correo electrónico" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field placeholder="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title="Ingresar" onPress={submit} loading={loading} />
      <Text style={s.link} onPress={() => navigation.navigate('Register')}>¿No tienes cuenta? Regístrate</Text>
    </ScrollView>
  );
}
