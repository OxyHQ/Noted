import { Button } from '@oxy.so/bloom/button';
import { Card } from '@oxy.so/bloom/card';
import { useHaptics, usePrefersReducedMotion } from '@oxy.so/bloom/hooks';
import React from 'react';
import { View, Pressable, Platform } from 'react-native';
import Animated, { ZoomIn, ZoomOut } from 'react-native-reanimated';
import {
  Check,
  Pin,
  Square,
  CheckSquare,
  Bell,
  Palette,
  Paperclip,
  Archive,
  Trash2,
} from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { LabelChips } from '@/components/notes/label-chips';
import { AttachmentsRow } from '@/components/notes/attachments/AttachmentsRow';
import { getNoteColorTint } from '@/lib/note-colors';
import { useColorScheme } from '@/lib/useColorScheme';
import { cn } from '@/lib/utils';
import { plainText, todos } from '@/lib/notes/blocks';
import type { Label } from '@noted/shared-types';
import type { LocalNote as Note } from '@/lib/db/notes-repo';

const CHECKLIST_PREVIEW = 6;

const isWeb = Platform.OS === 'web';

interface NoteCardProps {
  note: Note;
  allLabels: Label[];
  selected: boolean;
  selectionMode: boolean;
  onPress: (note: Note) => void;
  onLongPress: (note: Note) => void;
  /** Toggle pin without opening the editor (web hover affordance). */
  onTogglePin?: (note: Note) => void;
  /** Toggle multi-select without opening the editor (web hover affordance). */
  onToggleSelect?: (note: Note) => void;
  /** Open the reminder picker (web hover action row). */
  onReminder?: (note: Note) => void;
  /** Open the color popover (web hover action row). */
  onColor?: (note: Note) => void;
  /** Archive the note (web hover action row). */
  onArchive?: (note: Note) => void;
  /** Attach a file (web hover action row). */
  onAttach?: (note: Note) => void;
  /** Send the note to trash (web hover action row). */
  onDelete?: (note: Note) => void;
}

function formatReminder(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Small circular icon button used in the card's web hover affordances. */
function HoverIconButton({
  icon: Icon,
  label,
  onPress,
  focusable,
}: {
  icon: typeof Pin;
  label: string;
  onPress: () => void;
  /** False while the row is invisible, so it is not a blind tab stop. */
  focusable: boolean;
}) {
  return (
    <Button
      appearance="plain"
      tone="neutral"
      iconOnly
      size="sm"
      stopPropagation
      onPress={onPress}
      accessibilityLabel={label}
      tabIndex={focusable ? 0 : -1}
      renderLeadingIcon={({ size: iconSize, color: iconColor }) => (
        <Icon size={iconSize} color={iconColor} />
      )}
    />
  );
}

export const NoteCard = React.memo(function NoteCard({
  note,
  allLabels,
  selected,
  selectionMode,
  onPress,
  onLongPress,
  onTogglePin,
  onToggleSelect,
  onReminder,
  onColor,
  onArchive,
  onAttach,
  onDelete,
}: NoteCardProps) {
  const { colorScheme, colors } = useColorScheme();
  const reduceMotion = usePrefersReducedMotion();
  const haptic = useHaptics();
  const tint = getNoteColorTint(note.color, colorScheme);

  // Web-only hover state. The Pressable callbacks fire only on react-native-web;
  // on native they never fire, so `hovered` stays false and the hover
  // affordances stay hidden (long-press / tap is the native path).
  const [hovered, setHovered] = React.useState(false);
  const showHoverAffordances = isWeb && hovered;

  // A glance: the text of the note, then its tasks with their ticks.
  const tasks = todos(note.blocks);
  const previewText = plainText(note.blocks.filter((block) => block.type !== 'todo'));
  const hasChecklist = tasks.length > 0;
  const shownChecklist = tasks.slice(0, CHECKLIST_PREVIEW);
  const remainingChecklist = tasks.length - shownChecklist.length;

  // Attachments render through the shared `AttachmentsRow` card variant (cheap:
  // thumbnails via `getFileDownloadUrl` + a generic count chip, no per-item
  // metadata queries). The card only needs to know whether any exist.
  const hasAttachments = (note.attachments?.length ?? 0) > 0;

  const isEmpty = !note.title && !previewText && !hasChecklist && !hasAttachments;

  // Top-right corner control: pin (web hover) / pin indicator (pinned) / nothing.
  const showPinControl =
    !selectionMode && (note.pinned || (showHoverAffordances && Boolean(onTogglePin)));
  // Top-left select control appears on hover or whenever selection mode is on.
  const showSelectControl = selectionMode || (showHoverAffordances && Boolean(onToggleSelect));

  const hasActionRow =
    Boolean(onReminder) ||
    Boolean(onColor) ||
    Boolean(onAttach) ||
    Boolean(onArchive) ||
    Boolean(onDelete);
  // The row is MOUNTED whenever it could be used and only fades in on hover,
  // rather than mounting on hover. Mounting it changes the card's height, which
  // the grid's layout transition then animates, so every card the pointer
  // crossed would grow and shove its column around. Hover changing nothing but
  // opacity keeps the masonry still.
  const renderActionRow = isWeb && !selectionMode && hasActionRow;

  return (
    <Pressable
      onPress={() => onPress(note)}
      onLongPress={() => onLongPress(note)}
      // Raw pointer events, NOT `onHoverIn`/`onHoverOut`. Every RNW `Pressable`
      // passes `contain: true` to `useHover`, which makes a hovered Pressable
      // dispatch a BUBBLING `react-gui:hover:lock` event; every ancestor
      // Pressable listening for it calls its own `hoverEnd`. So hovering one of
      // the icons below — each its own Pressable — forcibly ended the card's
      // hover, which hid the icon, which un-hovered it, which restored the
      // card's hover, which showed the icon again: one flip per mouse movement,
      // and the click never landed. `onPointerEnter`/`onPointerLeave` are
      // forwarded straight to the DOM node and do not fire when the pointer
      // moves between an element and its own descendants.
      onPointerEnter={(e) => {
        // A tap on a touchscreen also produces a pointer enter; hover
        // affordances are for a real pointing device, as `useHover` had it.
        if (e.nativeEvent.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      delayLongPress={250}
    >
      <Card
        appearance="outline"
        clipContent
        border={selected ? 'medium' : 'thin'}
        elevation={hovered ? 'm' : 'none'}
        style={{
          backgroundColor: tint ? tint.background : colors.card,
          borderColor: selected ? colors.primary : tint ? tint.border : colors.border,
        }}
      >
        {/* Top-left multi-select control */}
        {showSelectControl && (
          <Animated.View
            entering={reduceMotion ? undefined : ZoomIn.duration(150)}
            exiting={reduceMotion ? undefined : ZoomOut.duration(120)}
            className="absolute left-2 top-2 z-10"
          >
            <Button
              appearance={selected ? 'solid' : 'outline'}
              tone="accent"
              iconOnly
              size="xs"
              stopPropagation
              onPress={() => onToggleSelect?.(note)}
              accessibilityLabel="Select note"
              pressed={selected}
              icon={
                selected ? (
                  <Check
                    size={14}
                    color={selected ? colors.primaryForeground : colors.mutedForeground}
                  />
                ) : undefined
              }
            />
          </Animated.View>
        )}

        {/* Top-right pin control */}
        {showPinControl && (
          <Button
            appearance="plain"
            tone="neutral"
            iconOnly
            onPress={(event) => {
              event.stopPropagation();
              haptic();
              onTogglePin?.(note);
            }}
            disabled={!onTogglePin}
            accessibilityLabel={note.pinned ? 'Unpin note' : 'Pin note'}
            pressed={note.pinned}
            size={28}
            iconSize={20}
            color={colors.mutedForeground}
            activeColor={colors.primary}
            style={{ position: 'absolute', right: 8, top: 8, zIndex: 10 }}
            renderLeadingIcon={({ size, color }) => <Pin size={size} color={color} />}
          />
        )}

        {hasAttachments && (
          <View className="px-4 pt-4">
            <AttachmentsRow
              attachments={note.attachments ?? []}
              removed={note.removedAttachments}
              variant="card"
            />
          </View>
        )}

        <View className="p-4">
          {note.title ? (
            <Text className="text-sm font-medium text-foreground" numberOfLines={2}>
              {note.title}
            </Text>
          ) : null}

          {previewText ? (
            <Text
              className={cn('text-sm text-foreground/80', note.title ? 'mt-1.5' : '')}
              numberOfLines={hasChecklist ? 4 : 8}
            >
              {/* The blocks' text, one per line: a card is a glance, and a
                heading's size or a list's bullet costs a line to say nothing. */}
              {previewText}
            </Text>
          ) : null}

          {hasChecklist ? (
            <View className={cn('gap-1.5', note.title || previewText ? 'mt-2.5' : '')}>
              {shownChecklist.map((item) => {
                const Box = item.checked ? CheckSquare : Square;
                return (
                  <View key={item.id} className="flex-row items-center gap-2">
                    <Box size={14} className="text-muted-foreground" />
                    <Text
                      className={cn(
                        'flex-1 text-sm',
                        item.checked ? 'text-muted-foreground line-through' : 'text-foreground/80',
                      )}
                      numberOfLines={1}
                    >
                      {item.text}
                    </Text>
                  </View>
                );
              })}
              {remainingChecklist > 0 && (
                <Text className="text-xs text-muted-foreground">+ {remainingChecklist} more</Text>
              )}
            </View>
          ) : null}

          {isEmpty && <Text className="text-sm italic text-muted-foreground">Empty note</Text>}

          <LabelChips labelIds={note.labels} allLabels={allLabels} max={3} />

          {note.reminderAt ? (
            <View className="mt-2 flex-row flex-wrap items-center gap-1.5">
              <View className="flex-row items-center gap-1 rounded-full bg-foreground/10 px-2 py-0.5">
                <Bell size={10} className="text-muted-foreground" />
                <Text className="text-[11px] text-muted-foreground">
                  {formatReminder(note.reminderAt)}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Bottom hover action row (web only) */}
        {renderActionRow && (
          <View
            style={{
              opacity: hovered ? 1 : 0,
              pointerEvents: hovered ? 'auto' : 'none',
            }}
            className="flex-row items-center gap-0.5 px-2 pb-1.5 web:transition web:duration-150"
          >
            {onReminder && (
              <HoverIconButton
                icon={Bell}
                label="Reminder"
                onPress={() => onReminder(note)}
                focusable={hovered}
              />
            )}
            {onColor && (
              <HoverIconButton
                icon={Palette}
                label="Color"
                onPress={() => onColor(note)}
                focusable={hovered}
              />
            )}
            {onAttach && (
              <HoverIconButton
                icon={Paperclip}
                label="Attach file"
                onPress={() => onAttach(note)}
                focusable={hovered}
              />
            )}
            {onArchive && (
              <HoverIconButton
                icon={Archive}
                label="Archive"
                onPress={() => {
                  haptic();
                  onArchive(note);
                }}
                focusable={hovered}
              />
            )}
            {onDelete && (
              <HoverIconButton
                icon={Trash2}
                label="Delete"
                onPress={() => {
                  haptic('medium');
                  onDelete(note);
                }}
                focusable={hovered}
              />
            )}
          </View>
        )}
      </Card>
    </Pressable>
  );
});
