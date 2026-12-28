import { Stack, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, EmptyState, Icon, LoadState } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { importCustomers, loadDuplicateFinder } from '@/db/import-customers';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged } from '@/hooks/use-db-query';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { toCountryCode } from '@/lib/countries';
import {
  chooseMoreContacts, loadDeviceContacts, type DeviceContact,
} from '@/lib/device-contacts';
import { phoneMatches } from '@/lib/phone';

type Row = DeviceContact & { existing?: 'active' | 'deleted' };
type State =
  | { status: 'loading' }
  | { status: 'error'; error: unknown }
  | { status: 'denied' }
  | { status: 'ready'; limited: boolean; rows: Row[] };

export default function ImportContactsScreen() {
  const db = useSQLiteContext();
  const theme = useTheme();
  const { t } = useFormat();
  const insets = useSafeAreaInsets();
  const alertError = useAlertError();
  const country = toCountryCode(useSettings().country);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async (): Promise<State> => {
      const result = await loadDeviceContacts(country);
      if (result.status === 'denied') return result;
      const finder = await loadDuplicateFinder(db, country);
      const rows = result.contacts.map((row) => ({ ...row, existing: finder.find(row) }));
      return { status: 'ready', limited: result.limited, rows };
    };
    load().then(
      (next) => active && setState(next),
      (error: unknown) => active && setState({ status: 'error', error })
    );
    return () => {
      active = false;
    };
  }, [db, country, attempt]);

  const rows = state.status === 'ready' ? state.rows : [];
  const query = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      row.name.toLowerCase().includes(query) || row.phones.some((phone) => phoneMatches(phone, query))
  );
  const available = visible.filter((row) => !row.existing);
  const allSelected = available.length > 0 && available.every((row) => selected.has(row.id));

  const setMany = (ids: string[], on: boolean) => {
    const next = new Set(selected);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setSelected(next);
  };

  const add = async () => {
    setBusy(true);
    try {
      const added = await importCustomers(db, rows.filter((row) => selected.has(row.id)), country);
      notifyDataChanged();
      router.back();
      Alert.alert(t('contactsAdded', { n: added }));
    } catch (error) {
      setBusy(false);
      alertError(error);
    }
  };

  const chooseMore = async () => {
    try {
      await chooseMoreContacts();
      setAttempt((value) => value + 1);
    } catch (error) {
      alertError(error);
    }
  };

  const empty = () => {
    if (state.status === 'loading') return <LoadState />;
    if (state.status === 'error') return <LoadState error={state.error} />;
    if (state.status === 'denied') {
      return (
        <EmptyState icon="people" title={t('contactsDenied')} hint={t('contactsDeniedHint')}>
          <Button title={t('openSettings')} onPress={() => Linking.openSettings()} />
          <Button variant="soft" title={t('retry')} onPress={() => setAttempt((n) => n + 1)} />
        </EmptyState>
      );
    }
    return <EmptyState icon="search" title={t('noContacts')} />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen
        options={{
          title: t('importContacts'),
          headerSearchBarOptions: {
            placeholder: t('searchCustomers'),
            hideWhenScrolling: false,
            autoCapitalize: 'none',
            onChangeText: (event) => setSearch(event.nativeEvent.text),
            onCancelButtonPress: () => setSearch(''),
            onClose: () => setSearch(''),
          },
        }}
      />
      <FlatList
        data={visible}
        keyExtractor={(row) => row.id}
        extraData={selected}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' }}
        ListEmptyComponent={empty()}
        ListHeaderComponent={
          <View style={{ gap: Spacing.two, padding: rows.length > 0 ? Spacing.four : 0 }}>
            {state.status === 'ready' && state.limited && (
              <Button variant="soft" icon="add" title={t('chooseMoreContacts')} onPress={chooseMore} />
            )}
            {available.length > 0 && (
              <Button
                variant="soft"
                title={t(allSelected ? 'selectNone' : 'selectAll', { n: available.length })}
                onPress={() => setMany(available.map((row) => row.id), !allSelected)}
              />
            )}
          </View>
        }
        renderItem={({ item }) => (
          <ContactRow
            row={item}
            selected={selected.has(item.id)}
            onToggle={() => setMany([item.id], !selected.has(item.id))}
          />
        )}
      />
      {selected.size > 0 && (
        <View
          style={{
            padding: Spacing.four, paddingBottom: insets.bottom + Spacing.three,
            backgroundColor: theme.card, borderTopWidth: 1, borderColor: theme.border,
          }}>
          <Button
            icon="add"
            busy={busy}
            title={t('addSelected', { n: selected.size })}
            onPress={add}
          />
        </View>
      )}
    </View>
  );
}

function ContactRow({
  row, selected, onToggle,
}: { row: Row; selected: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const { t } = useFormat();
  const disabled = !!row.existing;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => ({
        minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: Spacing.three,
        paddingHorizontal: Spacing.four, paddingVertical: Spacing.two,
        borderBottomWidth: 1, borderColor: theme.border,
        backgroundColor: pressed ? theme.pressed : theme.card,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText color={disabled ? theme.textSecondary : theme.text}>{row.name}</AppText>
        {!!row.phones[0] && (
          <AppText type="small" color={theme.textSecondary}>{row.phones[0]}</AppText>
        )}
      </View>
      {disabled ? (
        <AppText type="small" color={theme.textSecondary}>
          {t(row.existing === 'deleted' ? 'inDeleted' : 'alreadyAdded')}
        </AppText>
      ) : (
        <Icon
          name={selected ? 'checked' : 'unchecked'}
          size={26}
          color={selected ? theme.tint : theme.textSecondary}
        />
      )}
    </Pressable>
  );
}
