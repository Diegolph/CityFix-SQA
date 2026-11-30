import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Field, Notice } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { ScreenProps } from '../navigation/types';
import { useStyles, useTheme } from '../theme';
import { authStyles } from './authStyles';

export default function RegisterScreen({ navigation }: ScreenProps<'Register'>) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const s = useStyles(authStyles);
  const t = useTheme();

  const validate = () => {
    if (!name || !email || !password) return 'Por favor llena todos los campos.';
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]{2,}$/.test(name.trim())) return 'El nombre no debe contener números ni caracteres especiales.';
    if (!/^[^\s@]+@gmail\.com$/i.test(email.trim())) return 'Por seguridad, solo se permiten cuentas de correo de @gmail.com';
    if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
    return '';
  };

  const submit = async () => {
    const problem = validate();
    setError(problem);
    if (problem) return;
    setLoading(true);
    try {
      await register(name, email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fallo en el registro');
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={s.logo}><Ionicons name="location" size={38} color={t.onPrimary} /></View>
      <Text style={s.title}>Crear cuenta</Text>
      <Text style={s.subtitle}>Empieza a reportar incidencias</Text>
      <Notice text={error} />
      <Field placeholder="Nombre completo" value={name} onChangeText={setName} />
      <Field placeholder="Correo electrónico (@gmail.com)" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field placeholder="Contraseña (mínimo 8)" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title="Registrarse" onPress={submit} loading={loading} />
      <Text style={s.link} onPress={() => navigation.goBack()}>¿Ya tienes cuenta? Inicia sesión</Text>
    </ScrollView>
    </SafeAreaView>
  );
}
