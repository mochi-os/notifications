// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { createFileRoute } from '@tanstack/react-router'
import { notificationsQuery } from '@/lib/queries'
import { Notifications } from '@/features/notification'

export const Route = createFileRoute('/_authenticated/')({
  // The list, asked for beside the route's code rather than once the page has
  // mounted. Not awaited: the page's query joins it.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(notificationsQuery())
  },
  component: Notifications,
})
