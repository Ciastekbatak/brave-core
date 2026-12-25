/* Copyright (c) 2026 The Brave Authors. All rights reserved.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at https://mozilla.org/MPL/2.0/. */

import { showElementPicker } from './element_picker'
import { ElementPickerAPI } from './element_picker_api'
import { elementPickerTemplate } from './element_picker_template'

describe('element picker', () => {
  function trackListeners(target: EventTarget) {
    const active = new Set<string>()
    const add = target.addEventListener.bind(target)
    const remove = target.removeEventListener.bind(target)
    jest
      .spyOn(target, 'addEventListener')
      .mockImplementation((type: string, listener: any, options: any) => {
        active.add(type)
        add(type, listener, options)
      })
    jest
      .spyOn(target, 'removeEventListener')
      .mockImplementation((type: string, listener: any, options: any) => {
        active.delete(type)
        remove(type, listener, options)
      })
    return active
  }

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('should leave no listeners behind after quitting', () => {
    const windowListeners = trackListeners(window)
    const documentListeners = trackListeners(document)
    const colorScheme = Object.assign(new EventTarget(), { matches: false })
    const colorSchemeListeners = trackListeners(colorScheme)
    window.matchMedia = () => colorScheme as unknown as MediaQueryList

    const api: ElementPickerAPI = {
      cosmeticFilterCreate: () => {},
      cosmeticFilterManage: () => {},
      getElementPickerThemeInfo: () => {},
      getLocalizedTexts: (callback) => callback('', '', '', '', '', ''),
      getPlatform: () => 'win',
    }
    showElementPicker(api, elementPickerTemplate)

    expect([...windowListeners].sort()).toEqual(['resize', 'scroll'])
    expect(documentListeners.has('keydown')).toBe(true)
    expect([...colorSchemeListeners]).toEqual(['change'])

    // The picker ignores untrusted events, so call its listener directly.
    const onKeydown = jest
      .mocked(document.addEventListener)
      .mock.calls.find(([type]) => type === 'keydown')![1] as EventListener
    onKeydown({
      isTrusted: true,
      key: 'Escape',
      stopPropagation: () => {},
      preventDefault: () => {},
    } as unknown as KeyboardEvent)

    expect([...windowListeners]).toEqual([])
    expect(documentListeners.has('keydown')).toBe(false)
    expect([...colorSchemeListeners]).toEqual([])
  })
})
