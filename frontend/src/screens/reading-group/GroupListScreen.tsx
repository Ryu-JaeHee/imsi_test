import React, { useCallback, useState } from 'react';
import {
  FlatList, Image, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useMyGroups } from '../../hooks/reading-group/useGroups';
import { COLORS } from '../../constants/theme';
import NavBar from '../../components/common/NavBar';
import type { ReadingGroup } from '../../types/reading-group';

type Props = NativeStackScreenProps<any, 'GroupList'>;

export default function GroupListScreen({ navigation }: Props) {
  const { groups, refresh } = useMyGroups();
  const [pullRefreshing, setPullRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  async function handlePullRefresh() {
    setPullRefreshing(true);
    try {
      await refresh();
    } finally {
      setPullRefreshing(false);
    }
  }

  function renderItem({ item }: { item: ReadingGroup }) {
    const daysLeft = item.end_date
      ? Math.ceil((new Date(item.end_date).getTime() - Date.now()) / 86_400_000)
      : null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('GroupHome', { groupId: item.id })}
        activeOpacity={0.85}
      >
        <View style={styles.cardBody}>
          {/* 도서 커버 썸네일 */}
          {item.book_cover_url ? (
            <Image source={{ uri: item.book_cover_url }} style={styles.cover} resizeMode="cover" />
          ) : (
            <View style={styles.coverPlaceholder}>
              <Text style={styles.coverPlaceholderIcon}>📖</Text>
            </View>
          )}

          {/* 카드 내용 */}
          <View style={styles.cardContent}>
            <View>
              <View style={styles.nameRow}>
                <Text style={styles.groupName} numberOfLines={2}>{item.name}</Text>
                {daysLeft !== null && (
                  <Text style={styles.daysLeft}>
                    D{daysLeft >= 0 ? `-${daysLeft}` : `+${Math.abs(daysLeft)}`}
                  </Text>
                )}
              </View>
              {item.description ? (
                <Text style={styles.groupDesc} numberOfLines={1}>{item.description}</Text>
              ) : null}
            </View>

            <View>
              <Text style={styles.memberCount}>{item.member_count}/{item.max_member}명</Text>
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: '0%' }]} />
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <NavBar
        title="독서모임"
        rightAction={
          <TouchableOpacity onPress={() => navigation.navigate('CreateGroup')}>
            <Text style={styles.navPlus}>+</Text>
          </TouchableOpacity>
        }
      />
      <FlatList
        data={groups}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshing={pullRefreshing}
        onRefresh={handlePullRefresh}
        ListFooterComponent={
          <TouchableOpacity
            style={styles.joinBtn}
            onPress={() => navigation.navigate('JoinGroup')}
          >
            <Text style={styles.joinBtnText}>초대 코드로 참가하기</Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
}

const COVER_W = 52;
const COVER_H = 74;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.beigeDark },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: COLORS.beigeLight,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  cardBody: {
    flexDirection: 'row',
    gap: 12,
    minHeight: COVER_H,
  },
  cover: {
    width: COVER_W,
    height: COVER_H,
    borderRadius: 6,
    flexShrink: 0,
  },
  coverPlaceholder: {
    width: COVER_W,
    height: COVER_H,
    borderRadius: 6,
    backgroundColor: 'rgba(45,74,62,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  coverPlaceholderIcon: { fontSize: 22 },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 4,
  },
  groupName: { flex: 1, fontSize: 14, fontWeight: '600', color: '#1C1A16' },
  groupDesc: { fontSize: 12, color: '#9E9E8A' },
  daysLeft: { fontSize: 10, color: '#9E9E8A', flexShrink: 0, marginTop: 2 },
  memberCount: { fontSize: 12, color: '#9E9E8A', marginBottom: 6 },
  progressBg: { height: 6, backgroundColor: COLORS.beigeDark, borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: COLORS.deepGreen, borderRadius: 3 },
  joinBtn: {
    marginTop: 4,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#DDD7CB',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  joinBtnText: { fontSize: 14, color: '#9E9E8A' },
  navPlus: { fontSize: 24, color: COLORS.deepGreen, lineHeight: 28 },
});
