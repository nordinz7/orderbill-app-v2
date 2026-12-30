import { useState } from 'react';
import { FlatList, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, EmptyState, Field, Row } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { Customer } from '@/db/queries';
import { useFormat } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { matchesCustomer } from '@/lib/customers';

/** Opens a searchable list to choose one customer. Null means all of them. */
export function CustomerPicker({
  customers, value, onChange,
}: { customers: Customer[]; value: number | null; onChange: (id: number | null) => void }) {
  const { t } = useFormat();
  const [open, setOpen] = useState(false);
  const chosen = customers.find((customer) => customer.id === value);
  const close = () => setOpen(false);
  return (
    <>
      <Card>
        <Row
          icon="people"
          label={chosen?.name ?? t('allCustomers')}
          onPress={() => setOpen(true)}
        />
      </Card>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <CustomerList
          customers={customers}
          onClose={close}
          onChoose={(id) => {
            onChange(id);
            close();
          }}
        />
      </Modal>
    </>
  );
}

function CustomerList({
  customers, onChoose, onClose,
}: { customers: Customer[]; onChoose: (id: number | null) => void; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useFormat();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top }}>
      <FlatList
        data={customers.filter((customer) => matchesCustomer(customer, search))}
        keyExtractor={(customer) => String(customer.id)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, gap: Spacing.two,
        }}
        ListHeaderComponent={
          <View style={{ gap: Spacing.three, paddingBottom: Spacing.two }}>
            <Field label={t('searchCustomers')} value={search} onChangeText={setSearch} />
            {!search && (
              <Card>
                <Row icon="people" label={t('allCustomers')} onPress={() => onChoose(null)} />
              </Card>
            )}
          </View>
        }
        ListEmptyComponent={search ? <EmptyState icon="search" title={t('noResults')} /> : undefined}
        renderItem={({ item }) => (
          <Card>
            <Row
              label={item.name}
              hint={item.phone ?? undefined}
              onPress={() => onChoose(item.id)}
            />
          </Card>
        )}
      />
      <View
        style={{
          width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center',
          padding: Spacing.four, paddingBottom: insets.bottom + Spacing.three,
        }}>
        <Button variant="soft" title={t('cancel')} onPress={onClose} />
      </View>
    </View>
  );
}
