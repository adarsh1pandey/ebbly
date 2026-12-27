import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { makeBackup, parseBackup, type Backup } from './backup';
import { toLocalDate } from './dates';
import type { Progress } from './progress';
import type { Settings, Task } from './types';

export async function exportBackup(tasks: Task[], settings: Settings, progress?: Progress): Promise<void> {
  const json = JSON.stringify(makeBackup(tasks, settings, new Date(), progress), null, 2);
  const name = `ebbly-backup-${toLocalDate()}.json`;
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(json);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your Ebbly backup' });
}

/** Returns null when the person cancels the picker. */
export async function pickBackup(): Promise<Backup | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];
  if (asset.size && asset.size > 5_000_000) throw new Error('That file is too large to be an Ebbly backup.');
  const text = Platform.OS === 'web' && asset.file ? await asset.file.text() : await new File(asset.uri).text();
  return parseBackup(text);
}
