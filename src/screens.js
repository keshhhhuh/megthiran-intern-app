import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { C, s, Btn, Field, Card, Chip, Offline, State } from './ui';
import { load, send, aiPlan, getUsers, saveUsers } from './api';
import { remind } from './notify';
import { useAuth } from './auth';

function useData(table) {
  const [st, setSt] = useState({ data: [], loading: true, error: null, offline: false });
  const reload = useCallback(async () => {
    try { const r = await load(table); setSt({ data: r.data, loading: false, error: null, offline: r.offline }); }
    catch { setSt({ data: [], loading: false, error: 'Could not load data. Check your connection.', offline: false }); }
  }, [table]);
  useFocusEffect(useCallback(() => { reload(); const i = setInterval(reload, 15000); return () => clearInterval(i); }, [reload])); // polling = live updates
  return { ...st, reload: () => { setSt(x => ({ ...x, loading: true })); reload(); } };
}

export function Onboarding({ done }) {
  const slides = [['See all your tasks', 'Deadlines and requirements in one place.'], ['Stay on track', 'Reminders arrive before every deadline.'], ['Work anywhere', 'Submit offline. We sync when you reconnect.']];
  const [i, setI] = useState(0);
  return (<View style={[s.page, { justifyContent: 'center' }]}>
    <Text style={s.h1}>{slides[i][0]}</Text><Text style={[s.mut, { marginBottom: 30 }]}>{slides[i][1]}</Text>
    <Btn t={i < 2 ? 'Next' : 'Get started'} onPress={() => (i < 2 ? setI(i + 1) : done())} />
    {i < 2 && <Btn alt t="Skip" onPress={done} />}</View>);
}

export function Auth() {
  const { signIn } = useAuth();
  const [reg, setReg] = useState(false), [f, setF] = useState({ name: '', email: '', password: '', role: 'intern' }), [e, setE] = useState({});
  const up = k => v => setF({ ...f, [k]: v });
  const go = async () => {
    const er = {};
    if (reg && f.name.trim().length < 2) er.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email';
    if (f.password.length < 8) er.password = 'Use at least 8 characters';
    setE(er); if (Object.keys(er).length) return;
    const users = await getUsers();
    if (reg) {
      if (users.some(u => u.email === f.email)) return setE({ email: 'This email is already registered' });
      const u = { ...f, name: f.name.trim() }; await saveUsers([...users, u]); signIn(u);
    } else {
      const u = users.find(x => x.email === f.email && x.password === f.password);
      u ? signIn(u) : setE({ password: 'Email or password is wrong' });
    }
  };
  return (<ScrollView style={s.page} contentContainerStyle={{ paddingTop: 50 }}>
    <Text style={s.h1}>{reg ? 'Create account' : 'Welcome back'}</Text>
    {reg && <Field label="Name" value={f.name} onChangeText={up('name')} error={e.name} />}
    <Field label="Email" keyboardType="email-address" value={f.email} onChangeText={up('email')} error={e.email} />
    <Field label="Password" secureTextEntry value={f.password} onChangeText={up('password')} error={e.password} />
    {reg && <View style={{ flexDirection: 'row', marginBottom: 12 }}>{['intern', 'mentor'].map(r => <Chip key={r} t={r} on={f.role === r} onPress={() => up('role')(r)} />)}</View>}
    <Btn t={reg ? 'Sign up' : 'Log in'} onPress={go} />
    <Btn alt t={reg ? 'I already have an account' : 'Create an account'} onPress={() => { setReg(!reg); setE({}); }} />
  </ScrollView>);
}

const pill = t => (t.status === 'submitted' ? 'Submitted' : 'Pending');

export function Home({ navigation }) {
  const { user } = useAuth(); const d = useData('tasks'); const a = useData('announcements');
  const todo = d.data.filter(t => t.status !== 'submitted').sort((x, y) => x.deadline.localeCompare(y.deadline));
  return (<ScrollView style={s.page}><Text style={s.h1}>Hi, {user.name}</Text>
    {d.offline && <Offline />}<State loading={d.loading} error={d.error} retry={d.reload} />
    {!d.loading && !d.error && <Card onPress={todo[0] && (() => navigation.navigate('TaskDetail', { task: todo[0] }))}>
      <Text style={s.h2}>{todo[0] ? 'Next deadline' : 'All caught up'}</Text>
      <Text style={s.mut}>{todo[0] ? `${todo[0].title} • due ${todo[0].deadline}` : 'No pending tasks.'}</Text></Card>}
    <Card><Text style={s.h2}>{todo.length} pending • {d.data.length - todo.length} submitted</Text></Card>
    {a.data[0] && <Card><Text style={s.h2}>{a.data[0].title}</Text><Text style={s.mut}>{a.data[0].body}</Text></Card>}
  </ScrollView>);
}

export function Tasks({ navigation }) {
  const d = useData('tasks'); const [fl, setFl] = useState('all'), [q, setQ] = useState('');
  useEffect(() => { if (d.data.length) remind(d.data); }, [d.data]);
  const list = d.data.filter(t => (fl === 'all' || (fl === 'submitted') === (t.status === 'submitted')) && t.title.toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => x.deadline.localeCompare(y.deadline));
  return (<View style={s.page}><Field label="Search" value={q} onChangeText={setQ} />
    <View style={{ flexDirection: 'row', marginBottom: 10 }}>{['all', 'pending', 'submitted'].map(k => <Chip key={k} t={k} on={fl === k} onPress={() => setFl(k)} />)}</View>
    {d.offline && <Offline />}<State loading={d.loading && !d.data.length} error={d.error} retry={d.reload} empty={!d.loading && !d.error && !list.length && 'No tasks here yet.'} />
    <FlatList data={list} keyExtractor={t => String(t.id)} refreshControl={<RefreshControl refreshing={false} onRefresh={d.reload} />}
      renderItem={({ item: t }) => <Card onPress={() => navigation.navigate('TaskDetail', { task: t })}>
        <Text style={s.h2}>{t.title}</Text><Text style={s.mut}>Due {t.deadline} • {pill(t)}</Text></Card>} /></View>);
}

export function TaskDetail({ route, navigation }) {
  const { user } = useAuth(); const t = route.params.task;
  const [link, setLink] = useState(''), [notes, setNotes] = useState(''), [err, setErr] = useState('');
  const submit = async () => {
    if (!/^https?:\/\/\S+\.\S+/.test(link)) return setErr('Enter a valid link starting with http:// or https://');
    const a = await send({ m: 'POST', table: 'submissions', body: { task_id: t.id, link, notes } });
    const b = await send({ m: 'PATCH', table: 'tasks', id: t.id, body: { status: 'submitted' } });
    Alert.alert(a && b ? 'Submitted' : 'Saved offline', a && b ? 'Your mentor can see it now.' : 'It will sync when you are back online.');
    navigation.goBack();
  };
  return (<ScrollView style={s.page}><Text style={s.h1}>{t.title}</Text>
    <Text style={s.h2}>Requirements</Text><Text style={[s.mut, { marginBottom: 12 }]}>{t.description}</Text>
    <Text style={s.h2}>Due {t.deadline} • {pill(t)}</Text>
    {user.role === 'intern' && t.status !== 'submitted' && <View style={{ marginTop: 16 }}>
      <Field label="Submission link" value={link} onChangeText={setLink} error={err} />
      <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
      <Btn t="Submit work" onPress={submit} /></View>}
  </ScrollView>);
}

export function News() {
  const d = useData('announcements');
  return (<View style={s.page}><Text style={s.h1}>Announcements</Text>{d.offline && <Offline />}
    <State loading={d.loading && !d.data.length} error={d.error} retry={d.reload} empty={!d.loading && !d.error && !d.data.length && 'No announcements yet.'} />
    <FlatList data={d.data} keyExtractor={x => String(x.id)} refreshControl={<RefreshControl refreshing={false} onRefresh={d.reload} />}
      renderItem={({ item }) => <Card><Text style={s.h2}>{item.title}</Text><Text style={s.mut}>{item.body}</Text></Card>} /></View>);
}

export function Create() {
  const [t, setT] = useState({ title: '', description: '', deadline: '' }), [a, setA] = useState({ title: '', body: '' }), [e, setE] = useState({});
  const addTask = async () => {
    const er = {};
    if (!t.title.trim()) er.title = 'Enter a title';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.deadline) || isNaN(new Date(t.deadline))) er.deadline = 'Use YYYY-MM-DD';
    setE(er); if (Object.keys(er).length) return;
    await send({ m: 'POST', table: 'tasks', body: { ...t, status: 'pending' } }); setT({ title: '', description: '', deadline: '' }); Alert.alert('Task created');
  };
  const addNews = async () => {
    if (!a.title.trim()) return setE({ ntitle: 'Enter a title' }); setE({});
    await send({ m: 'POST', table: 'announcements', body: a }); setA({ title: '', body: '' }); Alert.alert('Announcement posted');
  };
  return (<ScrollView style={s.page}><Text style={s.h1}>New task</Text>
    <Field label="Title" value={t.title} onChangeText={v => setT({ ...t, title: v })} error={e.title} />
    <Field label="Requirements" multiline value={t.description} onChangeText={v => setT({ ...t, description: v })} />
    <Field label="Deadline (YYYY-MM-DD)" value={t.deadline} onChangeText={v => setT({ ...t, deadline: v })} error={e.deadline} />
    <Btn t="Create task" onPress={addTask} />
    <Text style={[s.h1, { marginTop: 24 }]}>New announcement</Text>
    <Field label="Title" value={a.title} onChangeText={v => setA({ ...a, title: v })} error={e.ntitle} />
    <Field label="Message" multiline value={a.body} onChangeText={v => setA({ ...a, body: v })} />
    <Btn t="Post announcement" onPress={addNews} /></ScrollView>);
}

export function AI() {
  const d = useData('tasks'); const [out, setOut] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const run = async () => { setBusy(true); setErr(''); try { setOut(await aiPlan(d.data)); } catch { setErr('The assistant is unavailable. Try again.'); } setBusy(false); };
  return (<ScrollView style={s.page}><Text style={s.h1}>Plan assistant</Text>
    <Text style={[s.mut, { marginBottom: 12 }]}>Turns your pending tasks into a day-by-day plan.</Text>
    <Btn t={busy ? 'Planning…' : 'Plan my week'} onPress={run} />{!!err && <Text style={s.er}>{err}</Text>}
    {!!out && <Card><Text style={{ color: C.ink, lineHeight: 22 }}>{out}</Text></Card>}</ScrollView>);
}

export function Profile() {
  const { user, signOut } = useAuth();
  return (<View style={s.page}><Text style={s.h1}>{user.name}</Text><Text style={s.mut}>{user.email} • {user.role}</Text><View style={{ marginTop: 20 }}><Btn alt t="Log out" onPress={signOut} /></View></View>);
}
