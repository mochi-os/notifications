// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
// Each route's loader asks for its page's data beside the route's code, rather
// than once the page has mounted. The loaders and the hooks share their
// options, so a page mounting on the loader's answer asks for nothing a second
// time. Each case holds every answer back, so a request seen at all was sent
// before any answer arrived; then it lets them through, mounts the page's own
// hooks, and counts again.
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useNotificationsQuery } from '@/hooks/useNotifications'
import { Route as index } from './index'

const state = vi.hoisted(() => ({
  asked: [] as string[],
  held: [] as (() => void)[],
  holding: true,
}))

// Records a request and holds its answer until release().
function ask(name: string, answer: unknown) {
  state.asked.push(name)
  return new Promise((resolve) => {
    if (state.holding) state.held.push(() => resolve(answer))
    else resolve(answer)
  })
}

vi.mock('@/api/notifications', async (original) => {
  const real = await original<typeof import('@/api/notifications')>()
  return {
    ...real,
    notificationsApi: {
      ...real.notificationsApi,
      list: () => ask('list', { data: [] }),
    },
  }
})

beforeEach(() => {
  state.asked = []
  state.held = []
  state.holding = true
})

// As the app's own client: nothing is fresh unless its query says so.
function client() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
}

// Call a route's loader as the router does, with what each reads.
function load(
  route: { options: object },
  queryClient: QueryClient,
  params: Record<string, string> = {}
) {
  const { loader } = route.options as { loader: (match: object) => unknown }
  return loader({ context: { queryClient }, params })
}

function release() {
  state.holding = false
  for (const answer of state.held) answer()
  state.held = []
}

async function settled(queryClient: QueryClient) {
  await vi.waitFor(() =>
    expect(
      queryClient
        .getQueryCache()
        .getAll()
        .every((query) => query.state.status === 'success')
    ).toBe(true)
  )
}

// Mount the page's own hooks on the loader's answers, and give any request
// they would send the time to go.
async function mount(queryClient: QueryClient, usePage: () => unknown) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  renderHook(usePage, { wrapper })
  await new Promise((resolve) => setTimeout(resolve, 20))
}

// Loads a route, checks what it asked for went before any answer, then mounts
// the page's hooks and checks they asked for nothing more.
async function check(
  route: { options: object },
  requests: string[],
  usePage: () => unknown,
  params: Record<string, string> = {}
) {
  const queryClient = client()
  load(route, queryClient, params)
  expect([...state.asked].sort()).toEqual([...requests].sort())
  expect(state.held).toHaveLength(requests.length)

  release()
  await settled(queryClient)
  await mount(queryClient, usePage)
  expect([...state.asked].sort()).toEqual([...requests].sort())
}

describe('notifications route loaders', () => {
  it('the list page asks for the list before it mounts', () =>
    check(index, ['list'], () => useNotificationsQuery()))
})
