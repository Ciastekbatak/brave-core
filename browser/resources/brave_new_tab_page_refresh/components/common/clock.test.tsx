/* Copyright (c) 2026 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as React from 'react'
import { act, render } from '@testing-library/react'

import { NewTabContext } from '../../context/new_tab_context'
import { ClockFormat, defaultNewTabStore } from '../../state/new_tab_store'
import { Clock } from './clock'

describe('Clock', () => {
  let visibilityState: DocumentVisibilityState

  function setVisibility(state: DocumentVisibilityState) {
    visibilityState = state
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }

  function advance(ms: number) {
    act(() => {
      jest.advanceTimersByTime(ms)
    })
  }

  function renderClock(onRender = () => {}) {
    const store = defaultNewTabStore()
    store.update({ showClock: true, clockFormat: ClockFormat.k24 })
    return render(
      <NewTabContext.Provider value={store}>
        <React.Profiler
          id='clock'
          onRender={onRender}
        >
          <Clock />
        </React.Profiler>
      </NewTabContext.Provider>,
    )
  }

  beforeEach(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date(2026, 0, 1, 10, 30, 0))
    visibilityState = 'visible'
    jest
      .spyOn(document, 'visibilityState', 'get')
      .mockImplementation(() => visibilityState)
  })

  afterEach(() => {
    jest.restoreAllMocks()
    jest.useRealTimers()
  })

  it('should update when the minute changes', () => {
    const { container } = renderClock()
    expect(container.textContent).toMatch(/^10.30$/)

    advance(60000)
    expect(container.textContent).toMatch(/^10.31$/)
  })

  it('should not render again until the minute changes', () => {
    const onRender = jest.fn()
    renderClock(onRender)
    advance(0)
    onRender.mockClear()

    advance(58000)
    expect(onRender).not.toHaveBeenCalled()
  })

  it('should have no timer while hidden and catch up when shown', () => {
    const { container } = renderClock()

    setVisibility('hidden')
    advance(0)
    expect(jest.getTimerCount()).toBe(0)

    advance(5 * 60000)
    setVisibility('visible')
    expect(container.textContent).toMatch(/^10.35$/)

    advance(60000)
    expect(container.textContent).toMatch(/^10.36$/)
  })

  it('should stop its timer when unmounted', () => {
    const { unmount } = renderClock()
    unmount()
    advance(0)
    expect(jest.getTimerCount()).toBe(0)
  })
})
