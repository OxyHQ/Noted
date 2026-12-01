import { EmptyState as BloomEmptyState } from '@oxy.so/bloom/empty-state';
import { EmptyStateSticker } from '@/components/common/EmptyStateSticker';
import type { EmptyStateStickerName } from '@/lib/stickers';

/** One accessible, responsive empty state for every Noted surface. */
export function EmptyState({
  sticker,
  title,
  subtitle,
  action,
  compact,
}: {
  sticker: EmptyStateStickerName;
  title: string;
  subtitle?: string;
  action?: { label: string; onPress: () => void };
  compact?: boolean;
}) {
  return (
    <BloomEmptyState
      illustration={<EmptyStateSticker name={sticker} size={compact ? 76 : undefined} />}
      title={title}
      description={subtitle}
      action={action}
      variant={compact ? 'compact' : 'comfortable'}
      style={compact ? undefined : { paddingVertical: 48, paddingHorizontal: 24 }}
    />
  );
}
