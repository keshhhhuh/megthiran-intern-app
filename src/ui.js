import React from 'react';
import { Text, TextInput, TouchableOpacity, View, StyleSheet, ActivityIndicator } from 'react-native';
export const C = { bg: '#F4F7F6', pri: '#0B6E6E', ink: '#13242B', mut: '#62757C', card: '#FFFFFF', err: '#B3261E', line: '#dbdbdb' };
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, padding: 16 },
  h1: { fontSize: 26, fontWeight: '700', color: C.ink, marginBottom: 12 },
  h2: { fontSize: 16, fontWeight: '600', color: C.ink },
  mut: { color: C.mut, marginTop: 4 },
  btn: { backgroundColor: C.pri, padding: 14, borderRadius: 10, alignItems: 'center', marginVertical: 6 },
  alt: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.pri },
  bt: { color: '#fff', fontWeight: '600' },
  lb: { color: C.ink, marginBottom: 4, fontWeight: '500' },
  inp: { borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', borderRadius: 10, padding: 12, color: C.ink },
  er: { color: C.err, marginTop: 4 },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.line },
  chip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: C.pri, marginRight: 8 },
});
export const Btn = ({ t, onPress, alt }) => (
  <TouchableOpacity style={[s.btn, alt && s.alt]} onPress={onPress}><Text style={[s.bt, alt && { color: C.pri }]}>{t}</Text></TouchableOpacity>);
export const Field = ({ label, error, ...p }) => (
  <View style={{ marginBottom: 12 }}><Text style={s.lb}>{label}</Text>
    <TextInput style={[s.inp, error && { borderColor: C.err }]} placeholderTextColor={C.mut} autoCapitalize="none" {...p} />
    {!!error && <Text style={s.er}>{error}</Text>}</View>);
export const Card = ({ children, onPress }) => (
  <TouchableOpacity activeOpacity={onPress ? 0.7 : 1} onPress={onPress} style={s.card}>{children}</TouchableOpacity>);
export const Chip = ({ t, on, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.chip, on && { backgroundColor: C.pri }]}><Text style={{ color: on ? '#fff' : C.pri }}>{t}</Text></TouchableOpacity>);
export const Offline = () => (
  <View style={{ backgroundColor: '#FFF3CD', padding: 8, borderRadius: 8, marginBottom: 10 }}><Text>You're offline. Showing saved data.</Text></View>);
export const State = ({ loading, error, empty, retry }) => {
  if (loading) return <ActivityIndicator color={C.pri} style={{ marginVertical: 20 }} />;
  if (error) return <View style={{ alignItems: 'center', marginVertical: 20 }}><Text style={s.er}>{error}</Text><Btn alt t="Try again" onPress={retry} /></View>;
  if (empty) return <Text style={[s.mut, { textAlign: 'center', marginVertical: 20 }]}>{empty}</Text>;
  return null;
};