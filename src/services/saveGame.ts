import { getEngine } from '../engine/initEngine'
import { useGameStore, type PlayerState } from '../store/gameStore'

const DB_NAME = 'mindcraft-saves'
const STORE_NAME = 'saves'

type SavedPosition = [number, number, number] | null

export interface SavedGameData {
  playerName: string
  player: PlayerState
  position: SavedPosition
  savedAt: number
}

export interface SaveSummary {
  playerName: string
  savedAt: number
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'))
      return
    }

    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'playerName' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDB()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode)
    const store = transaction.objectStore(STORE_NAME)
    const request = operation(store)

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    transaction.onerror = () => reject(transaction.error ?? request.error)
    transaction.onabort = () => reject(transaction.error ?? request.error)
    transaction.oncomplete = () => db.close()
  })
}

function getPlayerPosition(): SavedPosition {
  const noa = getEngine()
  if (!noa) return null

  const pos = noa.ents.getPosition(noa.playerEntity)
  return [pos[0], pos[1], pos[2]]
}

export async function saveGame(): Promise<boolean> {
  const state = useGameStore.getState()
  const playerName = state.player.profile?.name?.trim()
  if (!playerName) return false

  const saveData: SavedGameData = {
    playerName,
    player: { ...state.player },
    position: getPlayerPosition(),
    savedAt: Date.now(),
  }

  await withStore('readwrite', (store) => store.put(saveData))
  return true
}

export async function loadGame(playerName: string): Promise<SavedGameData | null> {
  const trimmedName = playerName.trim()
  if (!trimmedName || typeof indexedDB === 'undefined') return null

  const result = await withStore('readonly', (store) => store.get(trimmedName))
  return result ?? null
}

export async function listSaves(): Promise<SaveSummary[]> {
  if (typeof indexedDB === 'undefined') return []

  const saves = await withStore('readonly', (store) => store.getAll()) as SavedGameData[]
  return saves
    .map((save) => ({ playerName: save.playerName, savedAt: save.savedAt }))
    .sort((a, b) => b.savedAt - a.savedAt)
}

export async function deleteSave(playerName: string): Promise<void> {
  const trimmedName = playerName.trim()
  if (!trimmedName || typeof indexedDB === 'undefined') return

  await withStore('readwrite', (store) => store.delete(trimmedName))
}
