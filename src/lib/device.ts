import { onExternalChange, readSaved, trySave } from './localStore.ts'
import type { Visitor } from './types.ts'

/**
 * Things that belong to this browser rather than to the garden: who is visiting, and how
 * far the pretend clock has been wound forward. This stays in localStorage even after the
 * garden itself moves to a shared backend.
 */
export interface Device {
  /** The person this browser belongs to. Created once and remembered. */
  self: Visitor
  /** Extra visitors added from the menu for trying things out. */
  guests: Visitor[]
  /** Whoever is currently holding the watering can. */
  currentOwnerKey: string
  /** Added to the real time by "Simulate +1 day". */
  clockOffsetMs: number
}

const DEVICE_KEY = 'device'

export function newKey(prefix: string): string {
  // randomUUID needs a secure context, which a LAN address over http is not.
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  return `${prefix}-${random}`
}

/** Made up on a first visit, and kept here for as long as the browser refuses to save it. */
let newcomer: Device | null = null
/** Changes the browser refused to save. They are made again on top of whatever is saved by then. */
let lateChanges: ((device: Device) => Device)[] = []

export function loadDevice(): Device {
  return lateChanges.reduce((device, change) => change(device), savedDevice() ?? firstVisit())
}

/** Reads the latest saved device, applies the change and saves it. */
export function updateDevice(change: (device: Device) => Device): Device {
  const next = change(loadDevice())
  if (trySave(DEVICE_KEY, next)) lateChanges = []
  else lateChanges.push(change)
  return next
}

/** Tries again to save what was refused before. Gives false if the browser still refuses. */
export function saveLateChanges(): boolean {
  const device = loadDevice()
  if (lateChanges.length > 0 && trySave(DEVICE_KEY, device)) lateChanges = []
  return lateChanges.length === 0 && newcomer === null
}

function savedDevice(): Device | null {
  const saved = readSaved(DEVICE_KEY) as Partial<Device> | undefined
  if (!isVisitor(saved?.self)) return null
  newcomer = null
  return {
    self: saved.self,
    guests: Array.isArray(saved.guests) ? saved.guests.filter(isVisitor) : [],
    currentOwnerKey: saved.currentOwnerKey ?? saved.self.ownerKey,
    clockOffsetMs: typeof saved.clockOffsetMs === 'number' ? saved.clockOffsetMs : 0,
  }
}

function firstVisit(): Device {
  const self: Visitor = { ownerKey: newKey('visitor'), name: '' }
  const device = newcomer ?? {
    self,
    guests: [],
    currentOwnerKey: self.ownerKey,
    clockOffsetMs: 0,
  }
  newcomer = trySave(DEVICE_KEY, device) ? null : device
  return device
}

/** Remembers the name this browser gave on the first visit. */
export function saveVisitorName(name: string): Device {
  const trimmed = name.trim()
  return updateDevice((device) => ({
    ...device,
    self: { ...device.self, name: trimmed },
    currentOwnerKey: device.self.ownerKey,
  }))
}

/** This browser's person first, then any guests added from the menu. */
export function listVisitors(device: Device): Visitor[] {
  return [device.self, ...device.guests]
}

export function currentVisitor(device: Device): Visitor {
  return (
    listVisitors(device).find((visitor) => visitor.ownerKey === device.currentOwnerKey) ??
    device.self
  )
}

export const subscribeToDevice = onExternalChange

function isVisitor(value: unknown): value is Visitor {
  if (typeof value !== 'object' || value === null) return false
  const visitor = value as Record<keyof Visitor, unknown>
  return typeof visitor.ownerKey === 'string' && typeof visitor.name === 'string'
}
