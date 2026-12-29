import { useEffect, useState } from 'react'
import type { Offer } from '../catalog'
import type { Placement } from './isolate'

export type Draft = {
  item: Offer
  stamp: number
  original: string
  scale: number
  cut: boolean
  placement?: Placement
  builtin?: string
  autoFinish?: boolean
}

const storageKey = 'forma-v2:library'
const store = 'drafts'
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('forma-v2', 1)
    open.onupgradeneeded = () => open.result.createObjectStore(store, { keyPath: 'item.id' })
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
}
export async function readDrafts() {
  const db = await database()
  return new Promise<Draft[]>((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).getAll()
    request.onsuccess = () => resolve((request.result as Draft[]).sort((a, b) => b.stamp - a.stamp))
    request.onerror = () => reject(request.error)
    db.close()
  })
}
export async function writeDraft(value: Draft | string) {
  const db = await database()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite')
    if (typeof value === 'string') tx.objectStore(store).delete(value)
    else tx.objectStore(store).put(value)
    tx.oncomplete = () => {
      try {
        localStorage.setItem(storageKey, String(Date.now()))
      } catch {
        /* IndexedDB may still be available. */
      }
      resolve()
    }
    tx.onabort = () => reject(tx.error)
    db.close()
  })
}
export function useLibrary(enabled: boolean) {
  const [drafts, set] = useState<Draft[]>([])
  useEffect(() => {
    if (!enabled) return
    let active = true
    const update = () => {
      readDrafts()
        .then((rows) => {
          if (active) set(rows)
        })
        .catch(() => {})
    }
    const listener = (e: StorageEvent) => {
      if (e.key === storageKey) update()
    }
    update()
    window.addEventListener('pageshow', update)
    window.addEventListener('storage', listener)
    return () => {
      active = false
      window.removeEventListener('storage', listener)
      window.removeEventListener('pageshow', update)
    }
  }, [enabled])
  return [drafts, set] as const
}
