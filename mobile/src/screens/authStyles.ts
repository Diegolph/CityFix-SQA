import type { Theme } from '../theme';

export const authStyles = (t: Theme) => ({
  screen: { flex: 1, backgroundColor: t.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: { alignSelf: 'center', width: 72, height: 72, borderRadius: 20, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', color: t.text, marginBottom: 4 },
  subtitle: { fontSize: 15, textAlign: 'center', color: t.muted, marginBottom: 24 },
  link: { marginTop: 20, textAlign: 'center', color: t.primary, fontSize: 16, paddingVertical: 8 },
}) as const;
