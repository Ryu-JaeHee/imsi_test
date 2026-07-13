import React, { useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { COLORS } from '../../constants/theme';
import type { GroupComment } from '../../types/reading-group';

interface Props {
  comment: GroupComment;
  onReact: (emoji: string) => void;
  currentUserId?: number;
  isOwner?: boolean;
  profileImage?: string | null;
  onDelete?: () => void;
  onDismiss?: () => void;
}

export const EMOJI_PRESETS = ['🌿', '💭', '❤️', '👏', '😮'];

export default function SpoilerComment({
  comment, onReact, currentUserId, isOwner, profileImage, onDelete, onDismiss,
}: Props) {
  const [revealed, setRevealed] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  function handleReveal() {
    Animated.timing(overlayOpacity, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setRevealed(true));
  }

  // 모임장 삭제 알림 카드
  if (comment.deleted_by_owner) {
    return (
      <View style={styles.deletedCard}>
        <Text style={styles.deletedText}>모임장이 이 댓글을 삭제했습니다.</Text>
        {onDismiss && (
          <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
            <Text style={styles.dismissText}>확인</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const timeLabel = (() => {
    const diff = Date.now() - new Date(comment.created_at).getTime();
    const h = Math.floor(diff / 3_600_000);
    if (h < 1) return '방금 전';
    if (h < 24) return `${h}시간 전`;
    return `${Math.floor(h / 24)}일 전`;
  })();

  const reactionMap = comment.reactions.reduce<Record<string, { count: number; mine: boolean }>>(
    (acc, r) => {
      if (!acc[r.emoji]) acc[r.emoji] = { count: 0, mine: false };
      acc[r.emoji].count += 1;
      if (r.user_id === currentUserId) acc[r.emoji].mine = true;
      return acc;
    },
    {}
  );
  const reactionEntries = Object.entries(reactionMap);

  const canDelete = onDelete && (comment.user_id === currentUserId || isOwner);

  return (
    <View style={[styles.card, comment.is_spoiler && styles.cardSpoiler]}>
      {/* 헤더 */}
      <View style={styles.header}>
        {profileImage ? (
          <Image
            source={{ uri: profileImage }}
            style={[styles.avatar, styles.avatarImage]}
          />
        ) : (
          <View style={[styles.avatar, comment.is_spoiler && styles.avatarSpoiler]}>
            <Text style={[styles.avatarText, comment.is_spoiler && styles.avatarTextSpoiler]}>
              {(comment.nickname ?? '?')[0]}
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.nickname}>{comment.nickname ?? `User ${comment.user_id}`}</Text>
          <Text style={[styles.meta, comment.is_spoiler && styles.metaSpoiler]}>
            {timeLabel}
            {comment.is_spoiler ? ' · 스포일러 포함' : ''}
          </Text>
        </View>
        {comment.is_spoiler && (
          <View style={styles.spoilerBadge}>
            <Text style={styles.spoilerBadgeText}>⚠️ 스포일러</Text>
          </View>
        )}
        {canDelete && (
          <TouchableOpacity onPress={onDelete} style={styles.deleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 인용 */}
      {comment.quote ? (
        <View style={styles.quoteBlock}>
          <Text style={styles.quoteText}>"{comment.quote}"</Text>
        </View>
      ) : null}

      {/* 본문 */}
      <View style={{ position: 'relative' }}>
        <Text style={[styles.content, comment.is_spoiler && !revealed && styles.contentHidden]}>
          {comment.content}
        </Text>
        {comment.is_spoiler && !revealed && (
          <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: overlayOpacity }]}>
            <TouchableOpacity style={StyleSheet.absoluteFillObject} onPress={handleReveal} activeOpacity={1}>
              <BlurView style={StyleSheet.absoluteFillObject} intensity={70} tint="light" />
              <View style={[StyleSheet.absoluteFillObject, styles.blurOverlay]} />
              <View style={styles.revealOverlay}>
                <Text style={styles.revealText}>탭하여 스포일러 보기</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      {/* 이모지 선택 버튼 */}
      <View style={styles.emojiRow}>
        {EMOJI_PRESETS.map(e => (
          <TouchableOpacity
            key={e}
            style={[styles.emojiBtn, reactionMap[e]?.mine && styles.emojiBtnActive]}
            onPress={() => onReact(e)}
          >
            <Text style={styles.emoji}>{e}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 이모지별 카운트 */}
      {reactionEntries.length > 0 && (
        <View style={styles.reactionChipRow}>
          {reactionEntries.map(([emoji, { count, mine }]) => (
            <TouchableOpacity
              key={emoji}
              style={[styles.reactionChip, mine && styles.reactionChipActive]}
              onPress={() => onReact(emoji)}
            >
              <Text style={styles.reactionChipEmoji}>{emoji}</Text>
              <Text style={[styles.reactionChipCount, mine && styles.reactionChipCountActive]}>
                {count}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.beigeLight,
    borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)',
    gap: 8,
  },
  cardSpoiler: { borderColor: '#FCD34D' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: {
    width: 28, height: 28,
    backgroundColor: 'rgba(45,74,62,0.15)',
    borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { backgroundColor: 'transparent' },
  avatarSpoiler: { backgroundColor: '#FEF3C7' },
  avatarText: { fontSize: 11, fontWeight: '700', color: COLORS.deepGreen },
  avatarTextSpoiler: { color: '#92400E' },
  nickname: { fontSize: 12, fontWeight: '500', color: '#1C1A16' },
  meta: { fontSize: 10, color: '#9E9E8A' },
  metaSpoiler: { color: '#D97706' },
  spoilerBadge: {
    backgroundColor: '#FEF3C7',
    borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2,
  },
  spoilerBadgeText: { fontSize: 10, color: '#92400E' },
  deleteBtn: { padding: 4 },
  deleteBtnText: { fontSize: 12, color: '#9E9E8A', fontWeight: '600' },
  quoteBlock: {
    backgroundColor: 'rgba(237,231,216,0.7)',
    borderLeftWidth: 2, borderLeftColor: '#8B5E3C',
    borderRadius: 4, paddingHorizontal: 12, paddingVertical: 8,
  },
  quoteText: { fontSize: 12, color: '#7A7060', fontStyle: 'italic' },
  content: { fontSize: 12, color: '#1C1A16', lineHeight: 20 },
  contentHidden: { color: COLORS.beigeLight },
  blurOverlay: { backgroundColor: 'rgba(253,251,244,0.9)' },
  revealOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
  },
  revealText: { fontSize: 12, fontWeight: '500', color: '#D97706' },
  emojiRow: { flexDirection: 'row', gap: 4 },
  emojiBtn: {
    backgroundColor: '#EDE7D8',
    borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2,
    borderWidth: 1, borderColor: 'transparent',
  },
  emojiBtnActive: {
    backgroundColor: 'rgba(45,74,62,0.12)',
    borderColor: COLORS.deepGreen,
  },
  emoji: { fontSize: 12 },
  reactionChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  reactionChip: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#EDE7D8',
    borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, borderColor: 'transparent',
  },
  reactionChipActive: {
    backgroundColor: 'rgba(45,74,62,0.12)',
    borderColor: COLORS.deepGreen,
  },
  reactionChipEmoji: { fontSize: 11 },
  reactionChipCount: { fontSize: 10, color: '#7A7060' },
  reactionChipCountActive: { color: COLORS.deepGreen, fontWeight: '600' },
  // 삭제 알림 카드
  deletedCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: '#FCD34D',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  deletedText: { fontSize: 12, color: '#92400E', flex: 1 },
  dismissBtn: {
    backgroundColor: '#FCD34D',
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4,
    marginLeft: 8,
  },
  dismissText: { fontSize: 12, color: '#92400E', fontWeight: '600' },
});
