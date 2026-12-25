/* Copyright (c) 2026 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { createNewTabStore } from './browser_new_tab_store'
import { NewTabPageProxy } from './new_tab_page_proxy'
import { NewTabPageInterface } from 'gen/brave/browser/ui/webui/brave_new_tab_page_refresh/brave_new_tab_page.mojom.m.js'

jest.mock('./new_tab_page_proxy')

jest.mock('$web-common/loadTimeData', () => ({
  loadTimeData: { getBoolean: () => false },
}))

function createMockNewTabPageProxy() {
  let registeredListeners: Partial<NewTabPageInterface> = {}
  return {
    callbackRouter: {},
    handler: {
      getShowClock: jest.fn().mockResolvedValue({ showClock: true }),
      getClockFormat: jest.fn().mockResolvedValue({ clockFormat: 0 }),
      getShowShieldsStats: jest
        .fn()
        .mockResolvedValue({ showShieldsStats: true }),
      getShieldsStats: jest.fn(),
      getShowRecapPromo: jest.fn().mockResolvedValue({ showRecapPromo: false }),
    },
    addListeners: jest.fn((newListeners: Partial<NewTabPageInterface>) => {
      registeredListeners = newListeners
      return () => {}
    }),
    get listeners() {
      return registeredListeners
    },
  }
}

describe('createNewTabStore', () => {
  let newTabPageProxy: ReturnType<typeof createMockNewTabPageProxy>
  let store: ReturnType<typeof createNewTabStore>
  let visibilityState: DocumentVisibilityState

  function setVisibility(state: DocumentVisibilityState) {
    visibilityState = state
    document.dispatchEvent(new Event('visibilitychange'))
  }

  async function simulateAdsBlocked(adsBlocked: number) {
    newTabPageProxy.handler.getShieldsStats.mockResolvedValue({
      shieldsStats: { adsBlocked, bandwidthSavedBytes: 0 },
    })
    newTabPageProxy.listeners.onShieldsStatsUpdated!()
    await jest.runOnlyPendingTimersAsync()
  }

  beforeEach(async () => {
    jest.useFakeTimers()

    visibilityState = 'visible'
    jest
      .spyOn(document, 'visibilityState', 'get')
      .mockImplementation(() => visibilityState)

    newTabPageProxy = createMockNewTabPageProxy()
    newTabPageProxy.handler.getShieldsStats.mockResolvedValue({
      shieldsStats: { adsBlocked: 1, bandwidthSavedBytes: 0 },
    })
    const getInstance = NewTabPageProxy.getInstance as jest.Mock
    getInstance.mockReturnValue(newTabPageProxy)

    store = createNewTabStore()
    await jest.runOnlyPendingTimersAsync()
    newTabPageProxy.handler.getShieldsStats.mockClear()
  })

  afterEach(async () => {
    // Stores listen to the document for its lifetime. Do not leave one waiting
    // for the page to be shown.
    setVisibility('visible')
    await jest.runOnlyPendingTimersAsync()
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it('should update shields stats while the page is visible', async () => {
    await simulateAdsBlocked(2)

    expect(store.getState().shieldsStats?.adsBlocked).toBe(2)
  })

  it('should not request shields stats while the page is hidden', async () => {
    setVisibility('hidden')
    await simulateAdsBlocked(2)
    await simulateAdsBlocked(3)

    expect(newTabPageProxy.handler.getShieldsStats).not.toHaveBeenCalled()
  })

  it('should update shields stats once when the page is shown', async () => {
    setVisibility('hidden')
    await simulateAdsBlocked(2)
    await simulateAdsBlocked(3)
    setVisibility('visible')
    await jest.runOnlyPendingTimersAsync()

    expect(newTabPageProxy.handler.getShieldsStats).toHaveBeenCalledTimes(1)
    expect(store.getState().shieldsStats?.adsBlocked).toBe(3)
  })

  it('should not request shields stats on show if nothing changed', async () => {
    setVisibility('hidden')
    setVisibility('visible')
    await jest.runOnlyPendingTimersAsync()

    expect(newTabPageProxy.handler.getShieldsStats).not.toHaveBeenCalled()
  })
})
