'use client'

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** `false` on the server and while hydrating, `true` right after: for what depends on the reader's time zone. */
export const useIsBrowser = () => useSyncExternalStore(subscribe, () => true, () => false)
