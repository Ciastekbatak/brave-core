/* Copyright (c) 2025 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as React from 'react'

import { ClockFormat } from '../../state/new_tab_store'
import { useNewTabState } from '../../context/new_tab_context'

// The clock only displays hours and minutes. Truncating to the minute lets React
// skip rendering for ticks that do not change the displayed time.
function getCurrentMinute() {
  return Math.floor(Date.now() / 60000) * 60000
}

export function Clock() {
  const showClock = useNewTabState((s) => s.showClock)
  const clockFormat = useNewTabState((s) => s.clockFormat)
  const [time, setTime] = React.useState(getCurrentMinute)

  const formatter = React.useMemo(() => {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: 'numeric',
      hourCycle:
        clockFormat === ClockFormat.k12
          ? 'h12'
          : // For 24-hour mode, use h23, which starts at 0:00 instead of 24:00.
            clockFormat === ClockFormat.k24
            ? 'h23'
            : undefined,
    })
  }, [clockFormat])

  React.useEffect(() => {
    if (!showClock) {
      return
    }

    let timer: ReturnType<typeof setInterval> | undefined
    const updateTime = () => setTime(getCurrentMinute())

    // Tick only while the page is visible, and catch up when it is shown again.
    const onVisibilityChange = () => {
      clearInterval(timer)
      if (document.visibilityState === 'visible') {
        updateTime()
        timer = setInterval(updateTime, 2000)
      }
    }

    onVisibilityChange()
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [showClock])

  if (!showClock) {
    return null
  }

  return (
    <>
      {formatter.formatToParts(time).map((item) => {
        if (item.type === 'dayPeriod') {
          return (
            <span
              className='day-period'
              key='day-period'
            >
              {item.value}
            </span>
          )
        }
        return item.value
      })}
    </>
  )
}
