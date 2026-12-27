import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';

import { exportBackup, pickBackup } from '../src/lib/backupIO';
import { confirm, inform } from '../src/lib/confirm';
import { success, tap } from '../src/lib/haptics';
import { makeId } from '../src/lib/id';
import { disableNudge, enableNudge } from '../src/lib/nudge';
import { DEFAULT_SETTINGS } from '../src/store/useStore';

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => {
  const files: Record<string, string> = {};
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
    }
    get exists() {
      return this.uri in files;
    }
    create() {
      files[this.uri] = '';
    }
    delete() {
      delete files[this.uri];
    }
    async write(s: string) {
      files[this.uri] = s;
    }
    async text() {
      return files[this.uri] ?? '';
    }
  }
  return { File, Paths: { cache: { uri: 'cache' } }, __files: files };
});

const fs = jest.requireMock('expo-file-system') as { __files: Record<string, string> };

describe('backup files', () => {
  it('writes a backup and opens the share sheet', async () => {
    await exportBackup([], DEFAULT_SETTINGS);
    const [name, text] = Object.entries(fs.__files)[0];
    expect(name).toMatch(/^cache\/ebbly-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(text).app).toBe('ebbly');
    expect(Sharing.shareAsync).toHaveBeenCalled();
  });
  it('overwrites an older backup from the same day', async () => {
    await exportBackup([], DEFAULT_SETTINGS);
    expect(Object.keys(fs.__files)).toHaveLength(1);
  });
  it('explains when sharing is unavailable', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValueOnce(false);
    await expect(exportBackup([], DEFAULT_SETTINGS)).rejects.toThrow('Sharing is not available');
  });
  it('returns null when the picker is cancelled', async () => {
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(pickBackup()).resolves.toBeNull();
  });
  it('reads a picked backup', async () => {
    fs.__files['picked.json'] = JSON.stringify({ app: 'ebbly', version: 1, tasks: [{ id: 'a', title: 'Hi' }] });
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'picked.json', size: 100 }],
    });
    const b = await pickBackup();
    expect(b?.tasks[0].title).toBe('Hi');
  });
  it('refuses huge files', async () => {
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'big.json', size: 9_000_000 }],
    });
    await expect(pickBackup()).rejects.toThrow('too large');
  });
});

describe('nudge', () => {
  beforeEach(() => jest.clearAllMocks());
  it('schedules one nudge a day, with different words each weekday', async () => {
    await expect(enableNudge(9, 30)).resolves.toBe(true);
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
    const calls = (Notifications.scheduleNotificationAsync as jest.Mock).mock.calls.map((c) => c[0]);
    expect(calls).toHaveLength(7);
    expect(new Set(calls.map((c) => c.trigger.weekday))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]));
    for (const c of calls) expect(c.trigger).toMatchObject({ type: 'weekly', hour: 9, minute: 30 });
    expect(new Set(calls.map((c) => c.content.body)).size).toBe(7);
  });
  it('asks for permission and reports a refusal', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false, canAskAgain: true });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false });
    await expect(enableNudge(9, 0)).resolves.toBe(false);
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
  it('does not nag for permission once the phone says no for good', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ granted: false, canAskAgain: false });
    await expect(enableNudge(9, 0)).resolves.toBe(false);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });
  it('turns off', async () => {
    await disableNudge();
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();
  });
});

describe('dialogs and helpers', () => {
  it('resolves confirm from the alert buttons', async () => {
    const spy = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.[1]?.onPress?.();
    });
    await expect(confirm('Delete?', 'Sure?', 'Delete', true)).resolves.toBe(true);
    spy.mockImplementation((_t, _m, buttons) => {
      buttons?.[0]?.onPress?.();
    });
    await expect(confirm('Delete?', 'Sure?', 'Delete')).resolves.toBe(false);
    inform('Hi', 'There');
    expect(spy).toHaveBeenLastCalledWith('Hi', 'There');
    spy.mockRestore();
  });
  it('makes unique ids', () => {
    const ids = new Set(Array.from({ length: 2000 }, makeId));
    expect(ids.size).toBe(2000);
  });
  it('haptics never throw', () => {
    expect(() => {
      tap();
      success();
    }).not.toThrow();
    expect(Platform.OS).toBeDefined();
  });
});
