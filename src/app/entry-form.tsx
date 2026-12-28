import { SegmentedControl } from '@expo/ui/community/segmented-control';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { DateField } from '@/components/date-field';
import { FormScreen } from '@/components/form-screen';
import { Button, Field, LoadState } from '@/components/ui';
import {
  getEntry, listEntries, saveEntry, setEntryDeleted, type Entry, type EntryType,
} from '@/db/queries';
import type { Database } from '@/db/schema';
import { useAlertError } from '@/hooks/use-alert-error';
import { notifyDataChanged, useDbQuery } from '@/hooks/use-db-query';
import { setDeletedEntry } from '@/hooks/use-deleted-entry';
import { useFormat, useSettings } from '@/hooks/use-settings';
import { today } from '@/lib/dates';
import { amountToInput, parseAmount, parseQuantity } from '@/lib/money';

const TYPES: EntryType[] = ['order', 'payment', 'opening'];

type Params = { customerId: string; id?: string; type?: EntryType; focus?: 'amount' };

export default function EntryFormScreen() {
  const { t } = useFormat();
  const params = useLocalSearchParams<Params>();
  const customerId = Number(params.customerId);
  const id = params.id ? Number(params.id) : null;
  const run = useCallback(
    async (db: Database) => ({
      entry: id === null ? null : await getEntry(db, id),
      openingId: (await listEntries(db, customerId)).find((e) => e.type === 'opening')?.id,
    }),
    [id, customerId]
  );
  const { data, error } = useDbQuery(run);
  const title = params.focus ? 'setPrice' : id === null ? 'newEntry' : 'editEntry';

  return (
    <FormScreen modal title={t(title)}>
      {data === undefined ? (
        <LoadState error={error} />
      ) : (
        <EntryForm
          customerId={customerId}
          entry={data.entry}
          hasOtherOpening={data.openingId !== undefined && data.openingId !== id}
          initialType={params.type ?? 'order'}
          focusAmount={params.focus === 'amount'}
        />
      )}
    </FormScreen>
  );
}

function EntryForm({
  customerId, entry, hasOtherOpening, initialType, focusAmount,
}: {
  customerId: number;
  entry: Entry | null;
  hasOtherOpening: boolean;
  initialType: EntryType;
  focusAmount: boolean;
}) {
  const db = useSQLiteContext();
  const { t } = useFormat();
  const alertError = useAlertError();
  const settings = useSettings();
  const defaults: Record<EntryType, string> = {
    order: settings.order_description,
    payment: settings.payment_description,
    opening: settings.opening_description,
  };
  const [type, setType] = useState<EntryType>(entry?.type ?? initialType);
  const [date, setDate] = useState(entry?.date ?? today());
  const [description, setDescription] = useState(entry ? (entry.description ?? '') : defaults[type]);
  const [quantity, setQuantity] = useState(entry?.quantity?.toString() ?? '');
  const [amount, setAmount] = useState(amountToInput(entry?.amount ?? null));
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const isOrder = type === 'order';
  const isOpening = type === 'opening';
  const parsedQuantity = isOrder ? parseQuantity(quantity) : null;
  const parsedAmount = parseAmount(amount, { allowNegative: isOpening });
  const priceLater = isOrder && !amount.trim();

  const quantityError = isOrder && parsedQuantity === null ? t('quantityRequired') : undefined;
  const amountError =
    isOpening && hasOtherOpening
      ? t('openingExists')
      : parsedAmount === null && !priceLater
        ? t('amountRequired')
        : undefined;

  const chooseType = (next: EntryType) => {
    setType(next);
    // Follow the type, unless something else was typed.
    if (!entry && description === defaults[type]) setDescription(defaults[next]);
  };

  const save = async () => {
    setSubmitted(true);
    if (quantityError || amountError) return;
    setBusy(true);
    try {
      await saveEntry(db, entry?.id ?? null, customerId, {
        type, date, description: description.trim() || null,
        quantity: parsedQuantity, amount: parsedAmount,
      });
      notifyDataChanged();
      if (process.env.EXPO_OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.back();
    } catch (error) {
      setBusy(false);
      alertError(error);
    }
  };

  const remove = async () => {
    if (!entry) return;
    setBusy(true);
    try {
      await setEntryDeleted(db, entry.id, true);
      notifyDataChanged();
      setDeletedEntry({ id: entry.id, customerId });
      router.back();
    } catch (error) {
      setBusy(false);
      alertError(error);
    }
  };

  return (
    <>
      <SegmentedControl
        values={TYPES.map((value) => t(value))}
        selectedIndex={TYPES.indexOf(type)}
        onChange={(event) => chooseType(TYPES[event.nativeEvent.selectedSegmentIndex])}
      />
      {isOrder && (
        <Field
          label={t('quantity')}
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="decimal-pad"
          autoFocus={!entry}
          error={submitted ? quantityError : undefined}
        />
      )}
      <Field
        label={t('amount')}
        optional={isOrder}
        hint={isOrder ? t('amountLater') : isOpening ? t('openingHint') : undefined}
        value={amount}
        onChangeText={setAmount}
        // The number pad on iOS has no minus key, which an advance needs.
        keyboardType={isOpening ? 'numbers-and-punctuation' : 'decimal-pad'}
        autoFocus={focusAmount || (!entry && !isOrder)}
        error={submitted ? amountError : undefined}
      />
      <DateField label={t('date')} value={date} onChange={setDate} />
      <Field optional label={t('description')} value={description} onChangeText={setDescription} />
      <Button title={t('save')} busy={busy} onPress={save} />
      {entry && (
        <Button
          variant="danger"
          icon="delete"
          title={t('delete')}
          disabled={busy}
          onPress={remove}
        />
      )}
    </>
  );
}
