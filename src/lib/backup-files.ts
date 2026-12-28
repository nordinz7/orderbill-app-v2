import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { createBackup, parseBackup, restoreBackup, type Backup } from '@/db/backup';
import { wipeDatabase } from '@/db/maintenance';
import { readSettings } from '@/db/queries';
import { createSample } from '@/db/sample';
import type { Database } from '@/db/schema';

import { today } from './dates';

const beforeRestoreFile = () => new File(Paths.document, 'before-restore.json');

function writeText(file: File, text: string) {
  if (file.exists) file.delete();
  file.create();
  file.writeSync(text);
}

/** Opens the share sheet. The phone does not report whether the file was really sent. */
export async function shareBackup(db: Database) {
  const file = new File(Paths.cache, `orderbill-backup-${today()}.json`);
  writeText(file, JSON.stringify(await createBackup(db)));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

/** Null when the person closes the picker. Throws BackupError for an unusable file. */
export async function pickBackup(): Promise<Backup | null> {
  // Chat apps often save .json files under other types, so any file can be picked.
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  if (result.canceled) return null;
  return parseBackup(new File(result.assets[0].uri).textSync());
}

async function saveUndoCopy(db: Database) {
  writeText(beforeRestoreFile(), JSON.stringify(await createBackup(db)));
}

export async function replaceWithBackup(db: Database, backup: Backup) {
  await saveUndoCopy(db);
  const settings = { ...backup.settings, last_backup_at: backup.exportedAt };
  await restoreBackup(db, { ...backup, settings });
}

export const canUndoRestore = () => beforeRestoreFile().exists;

export async function undoRestore(db: Database) {
  const file = beforeRestoreFile();
  await restoreBackup(db, parseBackup(file.textSync()));
  file.delete();
}

/** Replaces the records and company details. undoRestore brings the old ones back. */
export async function loadSample(db: Database) {
  await saveUndoCopy(db);
  await restoreBackup(db, createSample(await readSettings(db)));
}

/** Also removes the undo copy, which still holds the old records. */
export async function wipeEverything(db: Database) {
  await wipeDatabase(db);
  const file = beforeRestoreFile();
  if (file.exists) file.delete();
}
