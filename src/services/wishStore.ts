import type { SupabaseClient } from '@supabase/supabase-js'
import { isSupabaseEnabled, supabase } from '../lib/supabase'
import {
  type OrnamentType,
  type PersonalTree,
  type SceneId,
  type SupporterStatus,
  TREE_SLOTS,
  type TreeThemeId,
  type WishItem,
} from '../types/christmas'

export const COMMUNITY_TREE_ID = 'community'

const WISHES_KEY = 'wishpine_wishes_v2'
const TREES_KEY = 'wishpine_personal_trees_v1'
const REACTIONS_KEY = 'wishpine_user_reactions_v1'
const SUPPORTER_KEY = 'wishpine_supporter_v1'

const SEED_COMMUNITY_WISHES: WishItem[] = [
  {
    id: 'seed-1',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'star-wish',
    author: 'น้ำหวาน ✨',
    message: 'ขอให้ปีหน้าเป็นปีที่ใจดีกับทุกคน สุขภาพแข็งแรง นอนหลับเต็มอิ่มทุกคืน และได้เจอเรื่องราวที่ทำให้ยิ้มได้ทุกวันเลยนะ',
    slotIndex: 0,
    createdAt: '2026-12-01T14:20:00.000Z',
    hearts: 48,
    sparkles: 31,
    isVip: true,
    songTitle: 'All I Want for Christmas Is You',
    songUrl: 'https://open.spotify.com/search/All%20I%20Want%20for%20Christmas%20Is%20You',
  },
  {
    id: 'seed-2',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'gift-red',
    author: 'ต้นกล้า',
    message: 'ขอให้สอบติดคณะที่ตั้งใจไว้ และขอให้คุณพ่อคุณแม่แข็งแรงอยู่ด้วยกันไปนานๆ สุขสันต์วันคริสต์มาสครับ 🎄',
    slotIndex: 2,
    createdAt: '2026-12-01T18:45:00.000Z',
    hearts: 29,
    sparkles: 17,
  },
  {
    id: 'seed-3',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'bauble-gold',
    author: 'พลอยใส',
    message: 'ขอให้งานที่กำลังปั้นอยู่สำเร็จลุล่วงด้วยดี มีเงินเก็บไปดูหิมะที่ฮอกไกโดปลายปีหน้า!',
    slotIndex: 4,
    createdAt: '2026-12-02T03:10:00.000Z',
    hearts: 35,
    sparkles: 22,
    isVip: true,
  },
  {
    id: 'seed-4',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'gingerbread',
    author: 'ซานต้าปริศนา 🎅',
    isSecretSanta: true,
    secretHint: 'คนที่ชอบซื้อชานมไข่มุกมาฝากบ่อยๆ 🧋',
    message: 'ถึงใครก็ตามที่กำลังเหนื่อยและมาเปิดอ่านข้อความนี้ ขอส่งกอดอุ่นๆ ให้นะครับ คุณเก่งมากแล้วที่ผ่านปีนี้มาได้ ❄️',
    slotIndex: 7,
    createdAt: '2026-12-02T09:30:00.000Z',
    hearts: 61,
    sparkles: 38,
  },
  {
    id: 'seed-5',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'gift-mint',
    author: 'มายด์',
    message: 'ขอให้เจอคนน่ารักๆ เพื่อนร่วมงานที่เข้าใจกัน และมีเวลาได้ทำสิ่งที่รักมากขึ้นในปี 2027',
    slotIndex: 9,
    createdAt: '2026-12-02T14:00:00.000Z',
    hearts: 21,
    sparkles: 12,
  },
  {
    id: 'seed-6',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'stocking',
    author: 'เจ้าแมวส้ม 🐱',
    message: 'ขอขนมแมวเลียไม่จำกัด และขอให้ทาสทุกคนถูกหวยรวยเบอร์จะได้ซื้อของเล่นมาให้เยอะๆ เมี๊ยว!',
    slotIndex: 12,
    createdAt: '2026-12-03T05:15:00.000Z',
    hearts: 74,
    sparkles: 33,
  },
  {
    id: 'seed-7',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'bauble-ruby',
    author: 'ฟิล์ม',
    message: 'ขอให้โปรเจกต์ที่ซุ่มทำอยู่ปังๆ คนรักเยอะๆ และได้พักผ่อนแบบไม่ต้องกังวลเรื่องงานบ้างนะ',
    slotIndex: 14,
    createdAt: '2026-12-03T08:50:00.000Z',
    hearts: 26,
    sparkles: 15,
  },
  {
    id: 'seed-8',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'candy-cane',
    author: 'แจนนี่',
    message: 'Merry Christmas! ขอให้ความรักของเราหวานอบอุ่นและอยู่ฉลองใต้ต้นคริสต์มาสด้วยกันไปทุกปีเลย 💌',
    slotIndex: 16,
    createdAt: '2026-12-03T12:10:00.000Z',
    hearts: 38,
    sparkles: 19,
    isVip: true,
    songTitle: 'Last Christmas — Wham!',
    songUrl: 'https://open.spotify.com/search/Last%20Christmas%20Wham',
  },
  {
    id: 'seed-9',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'gift-red',
    author: 'นักเดินทางนิรนาม',
    message: 'ปีนี้ผ่านอะไรมาเยอะมาก ขอบคุณตัวเองที่ไม่ยอมแพ้ ปีหน้าขอให้ใจเบาขึ้นและยิ้มง่ายขึ้นอีกนิดนะ',
    slotIndex: 19,
    createdAt: '2026-12-03T15:40:00.000Z',
    hearts: 45,
    sparkles: 29,
  },
  {
    id: 'seed-10',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'star-wish',
    author: 'เบสท์',
    message: 'ขอให้ทุกคนที่เข้ามาห้อยของขวัญบนต้นยักษ์นี้ สมหวังในคำอธิษฐานทุกข้อเลยครับ ✨🎄',
    slotIndex: 22,
    createdAt: '2026-12-03T17:55:00.000Z',
    hearts: 33,
    sparkles: 24,
  },
  {
    id: 'seed-11',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'bauble-gold',
    author: 'ซานต้าปริศนา 🎅',
    isSecretSanta: true,
    secretHint: 'คนที่นั่งแถวหลังห้องเรียนวันอังคาร 👀',
    message: 'แอบปลื้มความตั้งใจของเธอมาทั้งเทอมเลยนะ ขอให้ปลายภาคนี้ได้ A ทุกวิชาเลย!',
    slotIndex: 25,
    createdAt: '2026-12-03T18:20:00.000Z',
    hearts: 54,
    sparkles: 27,
  },
  {
    id: 'seed-12',
    treeId: COMMUNITY_TREE_ID,
    ornamentType: 'gift-mint',
    author: 'ปันปัน',
    message: 'ขอให้มีเวลาไปเที่ยวทะเลกับแก๊งเพื่อนครบทุกคนในปีหน้า ไม่เทกันนะ!',
    slotIndex: 28,
    createdAt: '2026-12-03T19:05:00.000Z',
    hearts: 19,
    sparkles: 11,
  },
]

interface DbWishRow {
  id: string
  tree_id: string
  ornament_type: OrnamentType
  author: string
  message: string
  slot_index: number
  hearts: number
  sparkles: number
  is_secret_santa: boolean
  secret_hint: string | null
  song_title: string | null
  song_url: string | null
  is_vip: boolean
  created_at: string
}

interface DbTreeRow {
  id: string
  name: string
  owner_name: string
  greeting: string
  theme: TreeThemeId
  scene: SceneId
  custom_bg_url: string | null
  unlock_on_christmas: boolean
  created_at: string
}

function mapWishRow(r: DbWishRow): WishItem {
  return {
    id: r.id,
    treeId: r.tree_id,
    ornamentType: r.ornament_type,
    author: r.author,
    message: r.message,
    slotIndex: r.slot_index,
    hearts: r.hearts,
    sparkles: r.sparkles,
    isSecretSanta: r.is_secret_santa,
    secretHint: r.secret_hint ?? undefined,
    songTitle: r.song_title ?? undefined,
    songUrl: r.song_url ?? undefined,
    isVip: r.is_vip,
    createdAt: r.created_at,
  }
}

function mapTreeRow(r: DbTreeRow): PersonalTree {
  return {
    id: r.id,
    name: r.name,
    ownerName: r.owner_name,
    greeting: r.greeting,
    theme: r.theme,
    scene: r.scene,
    customBgUrl: r.custom_bg_url,
    unlockOnChristmas: r.unlock_on_christmas,
    createdAt: r.created_at,
  }
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function getAllLocalWishes(): WishItem[] {
  const existing = safeParse<WishItem[] | null>(localStorage.getItem(WISHES_KEY), null)
  if (existing && Array.isArray(existing)) {
    return existing
  }
  localStorage.setItem(WISHES_KEY, JSON.stringify(SEED_COMMUNITY_WISHES))
  return [...SEED_COMMUNITY_WISHES]
}

function saveAllLocalWishes(wishes: WishItem[]) {
  try {
    localStorage.setItem(WISHES_KEY, JSON.stringify(wishes))
  } catch {
    // ignore quota error
  }
}

export function getWishesByTree(treeId: string): WishItem[] {
  return getAllLocalWishes()
    .filter((w) => w.treeId === treeId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function getTotalWishesCount(): number {
  return getAllLocalWishes().length
}

function insertWishRow(client: SupabaseClient, wish: WishItem) {
  return client
    .from('wishes')
    .insert({
      id: wish.id,
      tree_id: wish.treeId,
      ornament_type: wish.ornamentType,
      author: wish.author,
      message: wish.message,
      slot_index: wish.slotIndex,
      hearts: 0,
      sparkles: 0,
      is_secret_santa: Boolean(wish.isSecretSanta),
      secret_hint: wish.secretHint ?? null,
      song_title: wish.songTitle ?? null,
      song_url: wish.songUrl ?? null,
      is_vip: Boolean(wish.isVip),
    })
    .select()
    .single()
}

function insertTreeRow(client: SupabaseClient, tree: PersonalTree) {
  return client.from('trees').insert({
    id: tree.id,
    name: tree.name,
    owner_name: tree.ownerName,
    greeting: tree.greeting,
    theme: tree.theme,
    scene: tree.scene ?? 'winter-aurora',
    custom_bg_url: tree.customBgUrl ?? null,
    unlock_on_christmas: tree.unlockOnChristmas,
  })
}

/** Wishes hung while the cloud was unreachable live only in localStorage (seed rows are demo data). */
function getUnsyncedWishes(treeId: string): WishItem[] {
  return getWishesByTree(treeId).filter((w) => w.id.startsWith('wish-'))
}

/** Send wishes stranded on this device now that the cloud answers. Returns those still not accepted. */
async function syncStrandedWishes(client: SupabaseClient, treeId: string): Promise<WishItem[]> {
  const left: WishItem[] = []
  for (const wish of getUnsyncedWishes(treeId)) {
    let { error } = await insertWishRow(client, wish)
    // 23503: the personal tree itself never reached the cloud either
    const tree = error?.code === '23503' ? getPersonalTrees().find((t) => t.id === treeId) : undefined
    if (tree) {
      await insertTreeRow(client, tree)
      error = (await insertWishRow(client, wish)).error
    }
    // 23505: already there, e.g. another tab got to it first
    if (error && error.code !== '23505') left.push({ ...wish, pendingSync: true })
    else saveAllLocalWishes(getAllLocalWishes().filter((w) => w.id !== wish.id))
  }
  return left
}

export async function fetchWishesByTree(treeId: string): Promise<WishItem[]> {
  if (!supabase) return getWishesByTree(treeId)

  const stranded = getUnsyncedWishes(treeId)
  const { data, error } = await supabase
    .from('wishes')
    .select('*')
    .eq('tree_id', treeId)
    .order('created_at', { ascending: false })
    .limit(120)

  if (error || !data) {
    return getWishesByTree(treeId)
  }
  const rows = (data as DbWishRow[]).map(mapWishRow)
  if (stranded.length === 0) return rows
  const left = await syncStrandedWishes(supabase, treeId)
  const known = new Set([...left, ...rows].map((w) => w.id))
  return [...left, ...stranded.filter((w) => !known.has(w.id)), ...rows]
}

export async function fetchTotalWishesCount(): Promise<number> {
  if (!supabase) return getTotalWishesCount()

  const { count, error } = await supabase
    .from('wishes')
    .select('*', { count: 'exact', head: true })

  if (error || typeof count !== 'number') {
    return getTotalWishesCount()
  }
  return count
}

function pickAvailableSlotFromList(existing: WishItem[], preferredSlot?: number): number {
  const totalSlots = TREE_SLOTS.length
  if (preferredSlot !== undefined && preferredSlot >= 0 && preferredSlot < totalSlots) {
    return preferredSlot
  }
  const usedInCurrentPage = new Set(existing.slice(0, totalSlots).map((w) => w.slotIndex))
  const freeSlots = TREE_SLOTS.map((s) => s.index).filter((idx) => !usedInCurrentPage.has(idx))
  if (freeSlots.length > 0) {
    return freeSlots[Math.floor(Math.random() * freeSlots.length)]
  }
  return Math.floor(Math.random() * totalSlots)
}

export async function createWish(
  input: {
    treeId: string
    ornamentType: OrnamentType
    author: string
    message: string
    slotIndex?: number
    isSecretSanta?: boolean
    secretHint?: string
    songTitle?: string
    songUrl?: string
    isVip?: boolean
  },
  existingWishes: WishItem[],
): Promise<WishItem> {
  const chosenSlot = pickAvailableSlotFromList(existingWishes, input.slotIndex)
  const newWish: WishItem = {
    id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    treeId: input.treeId,
    ornamentType: input.ornamentType,
    author: input.isSecretSanta
      ? 'ซานต้าปริศนา 🎅'
      : input.author.trim() || 'ผู้ไม่ประสงค์ออกนาม',
    message: input.message.trim(),
    slotIndex: chosenSlot,
    createdAt: new Date().toISOString(),
    hearts: 0,
    sparkles: 0,
    isSecretSanta: Boolean(input.isSecretSanta),
    secretHint: input.isSecretSanta ? input.secretHint?.trim() || undefined : undefined,
    songTitle: input.songTitle?.trim() || undefined,
    songUrl: input.songUrl?.trim() || undefined,
    isVip: Boolean(input.isVip),
  }

  if (supabase) {
    const { data, error } = await insertWishRow(supabase, newWish)
    if (!error && data) {
      return mapWishRow(data as DbWishRow)
    }
    console.error('Wish not saved to the cloud:', error)
    newWish.pendingSync = true
  }

  // Fallback to localStorage
  const all = getAllLocalWishes()
  saveAllLocalWishes([newWish, ...all])
  return newWish
}

export function subscribeToTreeWishes(
  treeId: string,
  onNewWish: (wish: WishItem) => void,
): () => void {
  if (!supabase) return () => {}

  const channel = supabase
    .channel(`wishes:${treeId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'wishes',
        filter: `tree_id=eq.${treeId}`,
      },
      (payload) => {
        if (payload.new) {
          onNewWish(mapWishRow(payload.new as DbWishRow))
        }
      },
    )
    .subscribe()

  return () => {
    supabase?.removeChannel(channel).catch(() => {})
  }
}

export interface UserReactions {
  hearts: Record<string, boolean>
  sparkles: Record<string, boolean>
}

export function getUserReactions(): UserReactions {
  return safeParse<UserReactions>(localStorage.getItem(REACTIONS_KEY), {
    hearts: {},
    sparkles: {},
  })
}

export async function toggleWishReactionAsync(
  wish: WishItem,
  kind: 'hearts' | 'sparkles',
): Promise<{ updated: WishItem; active: boolean }> {
  const reactions = getUserReactions()
  const alreadyActive = Boolean(reactions[kind][wish.id])
  const nextActive = !alreadyActive
  const delta = nextActive ? 1 : -1

  reactions[kind][wish.id] = nextActive
  localStorage.setItem(REACTIONS_KEY, JSON.stringify(reactions))

  const optimistic: WishItem = {
    ...wish,
    [kind]: Math.max(0, wish[kind] + delta),
  }

  if (supabase) {
    const { data, error } = await supabase.rpc('adjust_wish_reaction', {
      p_wish_id: wish.id,
      p_kind: kind,
      p_delta: delta,
    })

    if (!error && Array.isArray(data) && data[0]) {
      const row = data[0] as { hearts: number; sparkles: number }
      return {
        updated: { ...wish, hearts: row.hearts, sparkles: row.sparkles },
        active: nextActive,
      }
    }
    return { updated: optimistic, active: nextActive }
  }

  const all = getAllLocalWishes()
  saveAllLocalWishes(all.map((item) => (item.id === wish.id ? optimistic : item)))
  return { updated: optimistic, active: nextActive }
}

// VIP Santa Supporter state & donation logging
export function getSupporterStatus(): SupporterStatus {
  return safeParse<SupporterStatus>(localStorage.getItem(SUPPORTER_KEY), {
    isVip: false,
  })
}

export async function unlockSupporterVipAsync(input: {
  supporterName?: string
  amount: number
}): Promise<SupporterStatus> {
  const status: SupporterStatus = {
    isVip: true,
    supporterName: input.supporterName?.trim() || 'Santa Supporter',
    amount: input.amount,
    unlockedAt: new Date().toISOString(),
  }
  localStorage.setItem(SUPPORTER_KEY, JSON.stringify(status))

  if (supabase) {
    await supabase.from('donations').insert({
      supporter_name: status.supporterName,
      amount: input.amount,
      verified: false,
    })
  }

  return status
}

// Personal trees management (local cache + Supabase sync)
export function getPersonalTrees(): PersonalTree[] {
  return safeParse<PersonalTree[]>(localStorage.getItem(TREES_KEY), [])
}

export function savePersonalTreeLocal(tree: PersonalTree): PersonalTree {
  const list = getPersonalTrees()
  const existsIdx = list.findIndex((t) => t.id === tree.id)
  if (existsIdx >= 0) {
    list[existsIdx] = tree
  } else {
    list.unshift(tree)
  }
  try {
    localStorage.setItem(TREES_KEY, JSON.stringify(list))
  } catch {
    // ignore
  }
  return tree
}

export async function fetchPersonalTreeById(treeId: string): Promise<PersonalTree | null> {
  if (supabase) {
    const { data, error } = await supabase
      .from('trees')
      .select('*')
      .eq('id', treeId)
      .maybeSingle()

    if (!error && data) {
      const mapped = mapTreeRow(data as DbTreeRow)
      savePersonalTreeLocal(mapped)
      return mapped
    }
  }
  return getPersonalTrees().find((t) => t.id === treeId) ?? null
}

export async function createPersonalTreeAsync(input: {
  name: string
  ownerName: string
  greeting: string
  theme: TreeThemeId
  scene?: SceneId
  unlockOnChristmas: boolean
}): Promise<PersonalTree> {
  const id = `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  const tree: PersonalTree = {
    id,
    name: input.name.trim(),
    ownerName: input.ownerName.trim(),
    greeting:
      input.greeting.trim() ||
      'มาห้อยของขวัญและเขียนคำอวยพรบนต้นคริสต์มาสของฉันกันนะ 🎄✨',
    theme: input.theme,
    scene: input.scene ?? 'winter-aurora',
    customBgUrl: null,
    unlockOnChristmas: input.unlockOnChristmas,
    createdAt: new Date().toISOString(),
  }

  if (supabase) {
    await insertTreeRow(supabase, tree)
  }

  savePersonalTreeLocal(tree)

  // Add welcoming starter ornament from Santa
  await createWish(
    {
      treeId: tree.id,
      ornamentType: 'star-wish',
      author: 'ซานต้าคลอส 🎅',
      message: `ยินดีต้อนรับสู่ "${tree.name}"! กดปุ่ม "IG Story" หรือคัดลอกลิงก์ส่งให้เพื่อนมาห้อยของขวัญและคำอวยพรกันได้เลยนะ ✨`,
      slotIndex: 0,
      isVip: true,
    },
    [],
  )

  return tree
}

export async function updatePersonalTreeAppearanceAsync(
  tree: PersonalTree,
  patch: { theme?: TreeThemeId; scene?: SceneId; customBgUrl?: string | null },
): Promise<PersonalTree> {
  const updated: PersonalTree = {
    ...tree,
    theme: patch.theme ?? tree.theme,
    scene: patch.scene ?? tree.scene,
    customBgUrl: patch.customBgUrl !== undefined ? patch.customBgUrl : tree.customBgUrl,
  }
  savePersonalTreeLocal(updated)

  if (supabase && tree.id !== COMMUNITY_TREE_ID) {
    await supabase.rpc('update_tree_appearance', {
      p_tree_id: tree.id,
      p_theme: patch.theme ?? null,
      p_scene: patch.scene ?? null,
      p_custom_bg_url:
        patch.customBgUrl === null ? '__CLEAR__' : patch.customBgUrl ?? null,
    })
  }

  return updated
}

export async function uploadBackgroundToCloud(dataUrl: string): Promise<string | null> {
  if (!supabase) return null
  try {
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    const ext = blob.type.includes('webp') ? 'webp' : 'jpg'
    const path = `bg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`

    const { error } = await supabase.storage
      .from('backgrounds')
      .upload(path, blob, { contentType: blob.type || 'image/webp', upsert: false })

    if (error) return null
    const { data } = supabase.storage.from('backgrounds').getPublicUrl(path)
    return data.publicUrl
  } catch {
    return null
  }
}

/**
 * Clean short share URL when Supabase is connected (`?tree=t-xxxx`),
 * falling back to self-contained encoded URL (`?share=...`) when offline.
 */
export function buildShareUrl(tree: PersonalTree): string {
  const url = new URL(window.location.href)
  if (isSupabaseEnabled) {
    url.search = `?tree=${encodeURIComponent(tree.id)}`
    return url.toString()
  }

  const payload = JSON.stringify({
    id: tree.id,
    name: tree.name,
    ownerName: tree.ownerName,
    greeting: tree.greeting,
    theme: tree.theme,
    scene: tree.scene ?? 'winter-aurora',
    unlockOnChristmas: tree.unlockOnChristmas,
    createdAt: tree.createdAt,
  })
  const bytes = new TextEncoder().encode(payload)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  url.search = `?share=${encoded}`
  return url.toString()
}

export function getTreeIdFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search)
    const id = params.get('tree')?.trim()
    return id || null
  } catch {
    return null
  }
}

export function parseSharedTreeFromUrl(): PersonalTree | null {
  try {
    const params = new URLSearchParams(window.location.search)
    const share = params.get('share')
    if (!share) return null
    const base64 = share.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    const decoded = new TextDecoder().decode(bytes)
    const parsed = JSON.parse(decoded) as PersonalTree
    if (!parsed.id || !parsed.name) return null
    return parsed
  } catch {
    return null
  }
}

export function isChristmasUnlocked(): boolean {
  const now = new Date()
  return now.getMonth() === 11 && now.getDate() >= 25
}
