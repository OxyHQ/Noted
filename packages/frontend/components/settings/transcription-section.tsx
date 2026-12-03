import { View, Pressable, ActivityIndicator } from 'react-native';
import { Check, Download, Trash2 } from 'lucide-react-native';

import { Text } from '@oxy.so/bloom/typography';
import { Button } from '@oxy.so/bloom/button';
import { Switch } from '@oxy.so/bloom/switch';
import { GroupedSection, GroupedSectionItem } from '@oxy.so/bloom/grouped-section';
import { useTranslation } from '@/hooks/useTranslation';
import { useColorScheme } from '@/lib/useColorScheme';
import { hasDownloadableModels } from '@/lib/capture/support';
import { isDesktop } from '@/lib/desktop/bridge';
import { DEFAULT_STT_MODEL, type SttModelId } from '@/lib/stt/models';
import { selectSttModel } from '@/lib/stt/select-model';
import { useSttModels, type ModelEntry } from '@/lib/stt/use-models';
import { useLlmModel } from '@/lib/enhance/use-llm-model';
import { readSetting, SETTING_KEYS, useSettings, writeSetting } from '@/lib/db/settings-repo';

const MEGABYTE = 1024 * 1024;

function formatSize(bytes: number): string {
  return `${String(Math.round(bytes / MEGABYTE))} MB`;
}

function isModelId(value: unknown): value is SttModelId {
  return value === 'tiny' || value === 'base' || value === 'small';
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

/**
 * One model: what it costs, whether it is here, and the one action available.
 *
 * Selecting and downloading are the same gesture on purpose. A model that is not
 * downloaded cannot be selected, and a downloaded model nobody selected is dead
 * weight — so the row's press means "use this one", and fetches it if needed.
 */
function ModelRow({
  entry,
  isSelected,
  onSelect,
  onRemove,
}: {
  entry: ModelEntry;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { colors } = useColorScheme();
  const { t } = useTranslation();
  const isDownloading = entry.state === 'downloading' && !entry.downloadFailed;

  return (
    <View className="flex-row items-center gap-3 rounded-2xl border border-border px-4 py-3">
      <Pressable
        onPress={onSelect}
        disabled={isDownloading}
        className="flex-1 flex-row items-center gap-3"
        accessibilityRole="button"
        accessibilityHint={entry.downloadFailed ? t('common.retry') : undefined}
        accessibilityState={{ selected: isSelected, disabled: isDownloading }}
      >
        <View className="flex-1">
          <Text className="text-base font-medium text-foreground">
            {t(`transcription.models.${entry.model.id}.name`)}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {formatSize(entry.model.bytes)} · {t(`transcription.models.${entry.model.id}.note`)}
          </Text>
          {entry.downloadFailed && !isDownloading && (
            <Text accessibilityRole="alert" className="text-sm text-muted-foreground">
              {t('transcription.downloadCouldNotFinish')}
            </Text>
          )}
        </View>

        {isDownloading ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator size="small" />
            <Text className="font-mono text-sm tabular-nums text-muted-foreground">
              {/* The percentage matters more than the spinner: these files are
                  tens of megabytes, and a bare spinner on a slow connection is
                  indistinguishable from a stall. */}
              {String(Math.round((entry.progress ?? 0) * 100))}%
            </Text>
          </View>
        ) : entry.downloadFailed ? null : entry.state === 'ready' ? (
          isSelected ? (
            <Check size={18} color={colors.primary} />
          ) : null
        ) : (
          <Download size={18} color={colors.mutedForeground} />
        )}
      </Pressable>

      {entry.state === 'ready' && !isSelected ? (
        <Pressable
          onPress={onRemove}
          accessibilityLabel={t('transcription.remove')}
          hitSlop={8}
          className="active:opacity-70"
        >
          <Trash2 size={18} color={colors.mutedForeground} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** What the transcriber is told it is listening to. */
const LANGUAGES = ['auto', 'es', 'en'] as const;

function isLanguage(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

/**
 * Which language the recording is in.
 *
 * Worth asking about rather than inferring, because the cost of guessing wrong
 * is a transcript in the wrong language and a note built from it. `auto` means
 * different things by platform — the phone detects it, the browser can only fall
 * back to its own language — and that is said plainly rather than hidden.
 */
function LanguageRow() {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const selected = readSetting(settings, SETTING_KEYS.sttLanguage, isLanguage, 'auto');

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-muted-foreground">
        {t('transcription.language.title')}
      </Text>
      <View className="flex-row gap-2">
        {LANGUAGES.map((language) => (
          <Button
            key={language}
            appearance="outline"
            size="sm"
            pressed={language === selected}
            onPress={() => void writeSetting(SETTING_KEYS.sttLanguage, language)}
          >
            {t(`transcription.language.${language}`)}
          </Button>
        ))}
      </View>
      <Text className="text-sm text-muted-foreground">{t('transcription.language.note')}</Text>
    </View>
  );
}

/**
 * The optional download that turns pattern-matching into reading.
 *
 * Presented as what it is: an improvement with a real cost, not a requirement.
 * The note gets written either way, and saying so is what makes 469 MB an
 * honest offer rather than a toll.
 */
function UnderstandingRow() {
  const { t } = useTranslation();
  const { colors } = useColorScheme();
  const model = useLlmModel();
  const isDownloading = model.state === 'downloading';

  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-muted-foreground">
        {t('transcription.understanding.title')}
      </Text>
      <View className="flex-row items-center gap-3 rounded-2xl border border-border px-4 py-3">
        <View className="flex-1">
          <Text className="text-base text-foreground">
            {t('transcription.understanding.label')}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {model.state === 'ready'
              ? t('transcription.understanding.ready')
              : t('transcription.understanding.note', { size: formatSize(model.bytes) })}
          </Text>
        </View>

        {isDownloading ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator size="small" />
            <Text className="font-mono text-sm tabular-nums text-muted-foreground">
              {String(Math.round((model.progress ?? 0) * 100))}%
            </Text>
          </View>
        ) : model.state === 'ready' ? (
          <Pressable
            onPress={() => void model.remove()}
            accessibilityLabel={t('transcription.remove')}
            hitSlop={8}
            className="active:opacity-70"
          >
            <Trash2 size={18} color={colors.mutedForeground} />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => void model.download().catch(() => undefined)}
            accessibilityLabel={t('transcription.understanding.download')}
            hitSlop={8}
            className="active:opacity-70"
          >
            <Download size={18} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function TranscriptionSection() {
  const { t } = useTranslation();
  const { entries, isLoading, loadFailed, retryLoad, download, clearDownloadFailure, remove } =
    useSttModels();
  const { settings } = useSettings();

  const selected = readSetting(settings, SETTING_KEYS.sttModel, isModelId, DEFAULT_STT_MODEL);
  const live = readSetting(settings, SETTING_KEYS.liveNotes, isBoolean, true);

  // The browser transcribes too, but it has nothing to manage: transformers.js
  // fetches and caches its own model, there is no file on disk to size or
  // delete, and there is no live mode to switch off. Showing the phone's
  // controls here would offer choices that do nothing.
  // The desktop shell downloads models too (into Rust's data directory).
  if (!hasDownloadableModels() && !isDesktop()) {
    return (
      <View className="gap-2">
        <Text className="text-base font-semibold text-foreground">{t('transcription.title')}</Text>
        <Text className="text-sm text-muted-foreground">{t('transcription.browser')}</Text>
      </View>
    );
  }

  return (
    <View className="gap-6">
      <View className="gap-1">
        <Text className="text-base font-semibold text-foreground">{t('transcription.title')}</Text>
        <Text className="text-sm text-muted-foreground">{t('transcription.explainer')}</Text>
      </View>

      {/* No live mode on desktop yet (the sidecar is not resident), and no local language model. */}
      {!isDesktop() && (
        <GroupedSection style={{ marginBottom: 0 }}>
          <GroupedSectionItem
            title={t('transcription.live.label')}
            description={t('transcription.live.note')}
            titleNumberOfLines={0}
            descriptionLines={0}
            wrapControl
            rightElement={
              <Switch
                checked={live}
                accessibilityLabel={t('transcription.live.label')}
                onCheckedChange={(value) => void writeSetting(SETTING_KEYS.liveNotes, value)}
              />
            }
          />
        </GroupedSection>
      )}

      <LanguageRow />

      {!isDesktop() && <UnderstandingRow />}

      <View className="gap-2">
        <Text className="text-sm font-medium text-muted-foreground">
          {t('transcription.modelsTitle')}
        </Text>
        {isLoading ? (
          <ActivityIndicator size="small" />
        ) : loadFailed ? (
          <View className="items-start gap-2">
            <Text accessibilityRole="alert">{t('transcription.loadModelsFailed')}</Text>
            <Button appearance="outline" size="sm" onPress={retryLoad}>
              {t('common.retry')}
            </Button>
          </View>
        ) : (
          entries.map((entry) => (
            <ModelRow
              key={entry.model.id}
              entry={entry}
              isSelected={entry.model.id === selected}
              onSelect={() => {
                // Both the download and selection belong to the initiating account.
                void selectSttModel(entry.model.id, () =>
                  entry.state === 'ready' ? Promise.resolve() : download(entry.model.id),
                )
                  .then(() => {
                    if (entry.failureVersion !== null) {
                      clearDownloadFailure(entry.model.id, entry.failureVersion);
                    }
                  })
                  .catch(() => undefined);
              }}
              onRemove={() => void remove(entry.model.id)}
            />
          ))
        )}
      </View>
    </View>
  );
}
