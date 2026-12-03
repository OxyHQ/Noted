import { View } from 'react-native';
import { Button } from '@oxy.so/bloom/button';
import { GroupedSection, GroupedSectionItem } from '@oxy.so/bloom/grouped-section';
import { SettingsSection, SettingsSelect } from '@oxy.so/bloom/settings-modal';
import { COLOR_PRESET_REGISTRY } from '@oxy.so/bloom/theme';
import { toast } from '@oxy.so/bloom/toast';
import { getNativeLanguageName } from '@oxy.so/core';
import { useAccountColorSave, useOxy } from '@oxy.so/services/ui/client';
import { useColorScheme } from '@/lib/useColorScheme';
import { useTranslation } from '@/hooks/useTranslation';
import { AppLockSection } from './app-lock-section';
import { LocalRemindersRow } from './local-reminders-section';
import { useExportAll } from '@/lib/hooks/use-export-all';
import { useExportMarkdownZip } from '@/lib/hooks/use-export-markdown-zip';
import { useImportNotes } from '@/lib/hooks/use-import-notes';
import { useNotedSettings } from './settings-provider';

export function GeneralSection() {
  const { mode, setColorScheme } = useColorScheme();
  const { colors, value: colorValue, saveColor } = useAccountColorSave();
  const { t } = useTranslation();
  const { currentLanguage, currentLanguages, showBottomSheet } = useOxy();
  const { afterClose } = useNotedSettings();
  const { pickAndImport, importing } = useImportNotes();
  const { exportAll, exporting } = useExportAll();
  const { exportZip, exportingZip } = useExportMarkdownZip();
  const modes = (['system', 'light', 'dark'] as const).map((value) => ({
    value,
    label: t(`settings.appearance.${value}`),
  }));
  // Bloom owns the preset catalogue and its display names; Oxy decides which
  // presets this account may wear.
  const colorOptions = colors.map((name) => ({
    value: name,
    label: COLOR_PRESET_REGISTRY.find((preset) => preset.name === name)?.displayName ?? name,
  }));
  const languages = currentLanguages.length ? currentLanguages : [currentLanguage];
  return (
    <View className="gap-6">
      <SettingsSection label={t('settings.sections.general')}>
        <GroupedSection style={{ marginBottom: 0 }}>
          <GroupedSectionItem
            title={t('settings.appLanguage.title')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <Button
                appearance="outline"
                size="sm"
                onPress={() => afterClose(() => showBottomSheet?.('LanguageSelector'))}
              >
                {languages.map(getNativeLanguageName).join(', ')}
              </Button>
            }
          />
          <GroupedSectionItem
            title={t('settings.appearance.title')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <SettingsSelect
                label={t('settings.appearance.title')}
                value={mode}
                onChange={setColorScheme}
                items={modes}
              />
            }
          />
          <GroupedSectionItem
            title={t('settings.accentColor.title')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <SettingsSelect
                label={t('settings.accentColor.title')}
                value={colorValue}
                onChange={(name) => {
                  saveColor(name).catch(() => toast.error(t('settings.accentColor.saveFailed')));
                }}
                items={colorOptions}
              />
            }
          />
        </GroupedSection>
      </SettingsSection>
      <AppLockSection />
      <LocalRemindersRow />
      <SettingsSection label={t('settings.import.title')}>
        <GroupedSection style={{ marginBottom: 0 }}>
          <GroupedSectionItem
            title={t('settings.import.title')}
            description={t('settings.import.description')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <Button
                appearance="outline"
                size="sm"
                disabled={importing}
                onPress={() => {
                  void pickAndImport();
                }}
              >
                {t('settings.import.button')}
              </Button>
            }
          />
          <GroupedSectionItem
            title={t('settings.export.title')}
            description={t('settings.export.description')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <Button
                appearance="outline"
                size="sm"
                disabled={exporting}
                onPress={() => {
                  void exportAll();
                }}
              >
                {t('settings.export.button')}
              </Button>
            }
          />
          <GroupedSectionItem
            title={t('settings.export.markdownTitle')}
            description={t('settings.export.markdownDescription')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <Button
                appearance="outline"
                size="sm"
                disabled={exportingZip}
                onPress={() => {
                  void exportZip();
                }}
              >
                {t('settings.export.markdownButton')}
              </Button>
            }
          />
        </GroupedSection>
      </SettingsSection>
    </View>
  );
}
