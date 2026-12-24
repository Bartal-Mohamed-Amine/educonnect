import type { ReactElement, ReactNode } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import type { usePages } from '@/lib/hooks';
import { Failure, Loading, useWide } from './kit';
import { SiteFooter } from './site/footer';
import { sided } from './site/filters';
import { color } from './theme';

interface Props<T> { pages: ReturnType<typeof usePages<T & { id: string }>>; render: (item: T) => ReactElement; header: ReactElement; empty: ReactNode; /** Colonne de filtres à gauche, et deux fiches par ligne, sur ordinateur. */ side?: ReactNode; columns?: boolean }
export function PagedList<T extends { id: string }>({ pages, render, header, empty, side, columns = false }: Props<T>) {
  const wide = useWide();
  const two = wide && columns;
  const inside = (node: ReactNode) => (wide ? <View style={side ? sided : undefined}>{node}</View> : node);
  return (
    <FlatList key={two ? 2 : 1} numColumns={two ? 2 : 1} columnWrapperStyle={two ? [side ? sided : null, { gap: 32 }] : undefined}
      data={pages.items} keyExtractor={(x) => x.id}
      renderItem={({ item, index }) => (two ? <><View style={{ flex: 1 }}>{render(item)}</View>{index === pages.items.length - 1 && index % 2 === 0 ? <View style={{ flex: 1 }} /> : null}</> : <>{inside(render(item))}</>)}
      ListHeaderComponent={wide && side ? <View style={sided}>{side}{header}</View> : header} ListHeaderComponentStyle={wide ? { zIndex: 1 } : undefined}
      ListEmptyComponent={<>{inside(pages.isPending ? <Loading /> : pages.isError ? <Failure error={pages.error} retry={() => void pages.refetch()} /> : empty)}</>}
      ListFooterComponent={<>{pages.isFetchingNextPage ? <ActivityIndicator color={color.tableau} style={{ padding: 24 }} /> : null}{wide && !pages.hasNextPage ? <View style={{ paddingTop: pages.items.length < 4 ? 320 : 0 }}><SiteFooter /></View> : null}</>}
      onEndReached={pages.more} onEndReachedThreshold={0.6} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: wide ? 0 : 100 }}
      refreshControl={<RefreshControl refreshing={pages.isRefetching && !pages.isFetchingNextPage} onRefresh={() => void pages.refetch()} tintColor={color.tableau} />} />
  );
}
