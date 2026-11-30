import { StyleSheet } from 'react-native';
import { colors } from '../components/ui';

export const authStyles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 15, textAlign: 'center', color: colors.muted, marginBottom: 24 },
  link: { marginTop: 20, textAlign: 'center', color: colors.primary, fontSize: 16 },
});
