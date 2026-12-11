import type { Page, PostSummary } from '@api';
import { useState, type ReactElement } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import useSWRInfinite from 'swr/infinite';
import { api, useRefreshOnFocus, type RequestError } from '@/lib/api';
import colors from '@/lib/colors.json';
import { PostCard } from './post-card';
import { Loading, Notice, Panel, Text } from './ui';

type Props = {
  /** A post list endpoint, such as `/posts?sort=new` or `/me/bookmarks`. */
  path: string;
  header?: ReactElement;
  empty: string;
};

/** Posts from `path`, loading the next page as the list scrolls to its end. */
export function PostFeed({ path, header, empty }: Props) {
  const { data, error, size, setSize, isLoading, mutate } = useSWRInfinite<Page<PostSummary>, RequestError>(
    (index, previous) => (previous && index >= previous.totalPages ? null : `${path}${path.includes('?') ? '&' : '?'}page=${index + 1}`),
    (key: string) => api<Page<PostSummary>>(key),
  );
  const [refreshing, setRefreshing] = useState(false);
  useRefreshOnFocus(mutate);

  const posts = data?.flatMap((page) => page.items) ?? [];
  const last = data?.[data.length - 1];
  const hasMore = Boolean(last && data && data.length < last.totalPages);

  async function refresh() {
    setRefreshing(true);
    await mutate();
    setRefreshing(false);
  }

  return (
    <FlatList data={posts} keyExtractor={(post) => String(post.id)} renderItem={({ item }) => <PostCard post={item} />}
      ListHeaderComponent={header} contentContainerClassName="gap-3 p-4 pb-10" keyboardShouldPersistTaps="handled"
      onEndReached={() => hasMore && !isLoading && setSize(size + 1)} onEndReachedThreshold={0.5}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.teal]} tintColor={colors.teal} />}
      ListEmptyComponent={
        error ? <Notice tone="error">{error.message}</Notice>
          : isLoading ? <Loading />
            : <Panel className="p-6"><Text className="text-center text-muted">{empty}</Text></Panel>
      }
      ListFooterComponent={hasMore ? <Loading /> : undefined} />
  );
}
