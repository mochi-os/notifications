// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
// The query the notifications page's route loader starts, with the keys the
// hooks refetch by. The loader sits in the app's first file, so this file
// imports only the API calls: the hooks, the socket and the writes load with
// the page.
import { queryOptions } from '@tanstack/react-query'
import {
  notificationsApi,
  type NotificationsListResponse,
} from '@/api/notifications'

// How long an answer a route's loader asked for counts as fresh, in
// milliseconds. The loader starts the page's query beside the route's code,
// and the page, mounting once that code arrives, takes the answer while it is
// this fresh rather than ask again. Only that long, so the page opened later
// reads its data afresh, as it did before the loader. The page's socket still
// asks again each time it opens, and a write refetches however fresh it is.
export const LOADED_FRESH = 3_000

export const notificationKeys = {
  all: () => ['notifications'] as const,
  list: () => [...notificationKeys.all(), 'list'] as const,
}

// Started by the page's route loader.
export function notificationsQuery() {
  return queryOptions<NotificationsListResponse, Error>({
    queryKey: notificationKeys.list(),
    queryFn: () => notificationsApi.list(),
    staleTime: LOADED_FRESH,
  })
}
