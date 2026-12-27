import { type ComponentType, lazy, Suspense, useEffect, useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  Camera,
  Check,
  Cloud,
  Coffee,
  Copy,
  Gift,
  Heart,
  Image as ImageIcon,
  List,
  LoaderPinwheel,
  Lock,
  MapPin,
  MessageCircle,
  Music,
  Plus,
  Search,
  Share2,
  Shuffle,
  Snowflake,
  Sparkles,
  Trash2,
  TreePine,
  Unlock,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { FloatingWishesLayer } from './components/FloatingWishesLayer'
import { OrnamentIcon } from './components/OrnamentIcon'
import { SnowCanvas } from './components/SnowCanvas'
import type { TreeStage3DProps } from './components/TreeStage3D'
import { WishDetailModal } from './components/WishDetailModal'
import { isSupabaseEnabled } from './lib/supabase'
import {
  buildShareUrl,
  COMMUNITY_TREE_ID,
  createPersonalTreeAsync,
  createWish,
  fetchPersonalTreeById,
  fetchTotalWishesCount,
  fetchWishesByTree,
  getPersonalTrees,
  getTotalWishesCount,
  getTreeIdFromUrl,
  getUserReactions,
  getWishesByTree,
  isChristmasUnlocked,
  parseSharedTreeFromUrl,
  savePersonalTreeLocal,
  subscribeToTreeWishes,
  toggleWishReactionAsync,
  unlockSupporterVipAsync,
  updatePersonalTreeAppearanceAsync,
  uploadBackgroundToCloud,
  type UserReactions,
} from './services/wishStore'
import {
  type MusicTrackId,
  type OrnamentType,
  type PersonalTree,
  SCENE_BACKGROUNDS,
  type SceneId,
  type SnowStyle,
  TREE_THEMES,
  type TreeThemeId,
  type WishItem,
} from './types/christmas'
import {
  clearCustomBackground,
  compressAndSaveCustomBackground,
  loadCustomBackground,
} from './utils/imageUpload'
import { MUSIC_TRACKS, musicPlayer, playSparkleChime } from './utils/musicBox'

// Only devices without WebGL (or a failed 3D download) ever fetch the 2D tree
const loadFlatTree = () =>
  import('./components/ChristmasTree').then((m) => ({ default: m.ChristmasTree }))
const ChristmasTree = lazy(loadFlatTree)
const TreeStage3D = lazy<ComponentType<TreeStage3DProps>>(() =>
  import('./components/TreeStage3D').then((m) => ({ default: m.TreeStage3D })).catch(loadFlatTree),
)

// Code-split heavy modals so mobile initial load is blazingly fast
const CreateTreeModal = lazy(() =>
  import('./components/CreateTreeModal').then((m) => ({ default: m.CreateTreeModal })),
)
const DonateModal = lazy(() =>
  import('./components/DonateModal').then((m) => ({ default: m.DonateModal })),
)
const HangWishModal = lazy(() =>
  import('./components/HangWishModal').then((m) => ({ default: m.HangWishModal })),
)
const LuckyWheelModal = lazy(() =>
  import('./components/LuckyWheelModal').then((m) => ({ default: m.LuckyWheelModal })),
)
const ShareStoryModal = lazy(() =>
  import('./components/ShareStoryModal').then((m) => ({ default: m.ShareStoryModal })),
)

function getDaysUntilChristmas(): { days: number; isToday: boolean } {
  const now = new Date()
  const year = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear()
  const christmas = new Date(year, 11, 25)
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffDays = Math.round((christmas.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24))
  return {
    days: Math.max(0, diffDays),
    isToday: now.getMonth() === 11 && now.getDate() === 25,
  }
}

function getInitialTreeState(): {
  initialMode: 'community' | 'personal'
  initialTrees: PersonalTree[]
  initialActiveId: string | null
  initialScene: SceneId
  urlTreeId: string | null
  sharedToast: string | null
} {
  const urlTreeId = getTreeIdFromUrl()
  if (urlTreeId) {
    const existing = getPersonalTrees()
    const match = existing.find((t) => t.id === urlTreeId)
    return {
      initialMode: 'personal',
      initialTrees: existing,
      initialActiveId: urlTreeId,
      initialScene: match?.scene ?? 'winter-aurora',
      urlTreeId,
      sharedToast: match ? `เปิดต้นคริสต์มาส "${match.name}" แล้ว 🎄` : null,
    }
  }

  const shared = parseSharedTreeFromUrl()
  if (shared) {
    savePersonalTreeLocal(shared)
    return {
      initialMode: 'personal',
      initialTrees: getPersonalTrees(),
      initialActiveId: shared.id,
      initialScene: shared.scene ?? 'winter-aurora',
      urlTreeId: null,
      sharedToast: `เปิดต้นคริสต์มาส "${shared.name}" แล้ว 🎄`,
    }
  }
  const existing = getPersonalTrees()
  return {
    initialMode: 'community',
    initialTrees: existing,
    initialActiveId: existing[0]?.id ?? null,
    initialScene: 'winter-aurora',
    urlTreeId: null,
    sharedToast: null,
  }
}

export function App() {
  const initialState = useMemo(() => getInitialTreeState(), [])
  const [mode, setMode] = useState<'community' | 'personal'>(initialState.initialMode)
  const [communityTheme, setCommunityTheme] = useState<TreeThemeId>('classic-pine')
  const [activeScene, setActiveScene] = useState<SceneId>(initialState.initialScene)
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(() => loadCustomBackground())
  const [useCustomBg, setUseCustomBg] = useState<boolean>(() => Boolean(loadCustomBackground()))
  const [isUploadingBg, setIsUploadingBg] = useState(false)

  const [personalTrees, setPersonalTrees] = useState<PersonalTree[]>(initialState.initialTrees)
  const [activePersonalTreeId, setActivePersonalTreeId] = useState<string | null>(
    initialState.initialActiveId,
  )
  const [wishes, setWishes] = useState<WishItem[]>(() =>
    getWishesByTree(
      initialState.initialMode === 'community'
        ? COMMUNITY_TREE_ID
        : initialState.initialActiveId ?? COMMUNITY_TREE_ID,
    ),
  )
  const [totalCloudWishes, setTotalCloudWishes] = useState<number>(() => getTotalWishesCount())
  const [reactions, setReactions] = useState<UserReactions>(() => getUserReactions())

  // Interactive UI states
  const [treePage, setTreePage] = useState(0)
  const [treeZoom, setTreeZoom] = useState(1)
  const [use3d, setUse3d] = useState(true)
  const [riding, setRiding] = useState(false)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isScenePopoverOpen, setIsScenePopoverOpen] = useState(false)
  const [isHangModalOpen, setIsHangModalOpen] = useState(false)
  const [isCreateTreeOpen, setIsCreateTreeOpen] = useState(false)
  const [isDonateOpen, setIsDonateOpen] = useState(false)
  const [storyModal, setStoryModal] = useState<{
    open: boolean
    mode: 'tree' | 'wish'
    wish?: WishItem | null
  }>({ open: false, mode: 'tree', wish: null })
  const [isWheelOpen, setIsWheelOpen] = useState(false)
  const [selectedWish, setSelectedWish] = useState<WishItem | null>(null)
  const [justHungWish, setJustHungWish] = useState<WishItem | null>(null)
  const [highlightedWishId, setHighlightedWishId] = useState<string | null>(null)
  const [pickMode, setPickMode] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
  const [previewUnlocked, setPreviewUnlocked] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedLink, setCopiedLink] = useState(false)

  // Ambience toggles
  const [snowStyle, setSnowStyle] = useState<SnowStyle>('white')
  const [floatingWishesEnabled, setFloatingWishesEnabled] = useState(true)
  const [musicEnabled, setMusicEnabled] = useState(false)
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>('jingle')
  const [toast, setToast] = useState<string | null>(initialState.sharedToast)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr))
    }, 3200)
  }

  useEffect(() => {
    if (!initialState.sharedToast) return
    const timer = window.setTimeout(() => {
      setToast((curr) => (curr === initialState.sharedToast ? null : curr))
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [initialState.sharedToast])

  // If opened via short cloud link ?tree=<id>, fetch personal tree metadata from Supabase
  useEffect(() => {
    if (!initialState.urlTreeId) return
    let active = true
    fetchPersonalTreeById(initialState.urlTreeId).then((loaded) => {
      if (!active) return
      if (loaded) {
        setPersonalTrees(getPersonalTrees())
        setActivePersonalTreeId(loaded.id)
        if (loaded.scene) setActiveScene(loaded.scene)
        if (loaded.customBgUrl) {
          setCustomBgUrl(loaded.customBgUrl)
          setUseCustomBg(true)
        }
        setMode('personal')
        showToast(`เปิดต้นคริสต์มาส "${loaded.name}" แล้ว 🎄`)
      } else {
        setMode('community')
        showToast('ไม่พบต้นคริสต์มาสตามลิงก์นี้ พากลับมาที่ต้นส่วนกลางนะ 🎄')
      }
    })
    return () => {
      active = false
    }
  }, [initialState.urlTreeId])

  useEffect(() => {
    musicPlayer.onTrackChange = setMusicTrack
    musicPlayer.onStop = () => setMusicEnabled(false)
    return () => musicPlayer.stop()
  }, [])

  const activePersonalTree = useMemo(() => {
    if (!activePersonalTreeId) return personalTrees[0] ?? null
    return personalTrees.find((t) => t.id === activePersonalTreeId) ?? personalTrees[0] ?? null
  }, [personalTrees, activePersonalTreeId])

  const activeTreeId =
    mode === 'community' ? COMMUNITY_TREE_ID : activePersonalTree?.id ?? COMMUNITY_TREE_ID

  const activeThemeId: TreeThemeId =
    mode === 'community'
      ? communityTheme
      : activePersonalTree?.theme ?? 'classic-pine'

  const sceneConfig = SCENE_BACKGROUNDS[activeScene]
  const treeCustomBg = mode === 'personal' ? activePersonalTree?.customBgUrl : null
  const effectiveCustomBg = useCustomBg ? customBgUrl || treeCustomBg || null : null
  const activeBgImage = effectiveCustomBg || sceneConfig.imageSrc

  const isTreeLocked = Boolean(
    mode === 'personal' &&
      activePersonalTree?.unlockOnChristmas &&
      !isChristmasUnlocked() &&
      !previewUnlocked,
  )

  // Fetch wishes from Supabase (or localStorage fallback) & subscribe to Realtime updates
  useEffect(() => {
    let active = true
    const startedAt = Date.now()
    // Show this tree's local copy at once instead of the previous tree's gifts
    // oxlint-disable-next-line react/set-state-in-effect
    setWishes(getWishesByTree(activeTreeId))

    fetchWishesByTree(activeTreeId).then((list) => {
      if (!active) return
      // A slow response must not wipe a gift hung while it was loading
      const known = new Set(list.map((w) => w.id))
      setWishes((prev) => [
        ...prev.filter((w) => !known.has(w.id) && new Date(w.createdAt).getTime() > startedAt - 5000),
        ...list,
      ])
    })

    fetchTotalWishesCount().then((cnt) => {
      if (active) setTotalCloudWishes(cnt)
    })

    const unsubscribe = subscribeToTreeWishes(activeTreeId, (incoming) => {
      setWishes((prev) => {
        if (prev.some((w) => w.id === incoming.id)) return prev
        return [incoming, ...prev]
      })
      setTotalCloudWishes((c) => c + 1)
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [activeTreeId])

  const totalGlobalWishes = isSupabaseEnabled ? totalCloudWishes : 1230 + totalCloudWishes

  const resetTreeViewState = () => {
    setTreePage(0)
    setSelectedSlot(null)
    setPickMode(false)
    setPreviewUnlocked(false)
    setRiding(false)
  }

  const filteredWishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return wishes
    return wishes.filter(
      (w) =>
        w.author.toLowerCase().includes(q) ||
        (w.secretHint && w.secretHint.toLowerCase().includes(q)) ||
        (!isTreeLocked && w.message.toLowerCase().includes(q)),
    )
  }, [wishes, searchQuery, isTreeLocked])

  const countdown = useMemo(() => getDaysUntilChristmas(), [])

  const handleUploadCustomBackground = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setIsUploadingBg(true)
    try {
      const compressed = await compressAndSaveCustomBackground(file)
      let finalUrl = compressed

      if (isSupabaseEnabled) {
        const cloudUrl = await uploadBackgroundToCloud(compressed)
        if (cloudUrl) finalUrl = cloudUrl
      }

      setCustomBgUrl(finalUrl)
      setUseCustomBg(true)

      if (mode === 'personal' && activePersonalTree) {
        await updatePersonalTreeAppearanceAsync(activePersonalTree, {
          customBgUrl: finalUrl,
        })
        setPersonalTrees(getPersonalTrees())
      }

      showToast('เปลี่ยนเป็นรูปฉากหลังของคุณแล้ว! 📸✨')
    } catch {
      showToast('ไม่สามารถอ่านไฟล์รูปนี้ได้ ลองเลือกรูปอื่นดูนะ')
    } finally {
      setIsUploadingBg(false)
    }
  }

  const handleClearCustomBackground = async () => {
    clearCustomBackground()
    setCustomBgUrl(null)
    setUseCustomBg(false)
    if (mode === 'personal' && activePersonalTree) {
      await updatePersonalTreeAppearanceAsync(activePersonalTree, {
        customBgUrl: null,
      })
      setPersonalTrees(getPersonalTrees())
    }
    showToast('ลบรูปฉากหลังส่วนตัวแล้ว')
  }

  const handleToggleMusic = () => {
    if (musicEnabled) {
      musicPlayer.stop()
      setMusicEnabled(false)
    } else {
      musicPlayer.start(musicTrack)
      setMusicEnabled(true)
      const trackLabel = MUSIC_TRACKS.find((t) => t.id === musicTrack)?.label
      showToast(`เปิดเพลงคริสต์มาส: ${trackLabel} 🎵`)
    }
  }

  const handleSelectTrack = (id: MusicTrackId) => {
    const info = MUSIC_TRACKS.find((t) => t.id === id)
    setMusicTrack(id)
    musicPlayer.start(id)
    setMusicEnabled(true)
    showToast(`เปลี่ยนเพลงเป็น ${info?.label} 🎵`)
  }

  const handleCycleSnow = () => {
    if (snowStyle === 'white') {
      setSnowStyle('gold')
      showToast('เปลี่ยนเป็นหิมะประกายทอง ✨❄️')
    } else if (snowStyle === 'gold') {
      setSnowStyle('off')
    } else {
      setSnowStyle('white')
    }
  }

  const fireFestiveConfetti = (goldOnly = false) => {
    const isMobile = window.innerWidth < 640
    confetti({
      particleCount: isMobile ? 35 : goldOnly ? 70 : 52,
      spread: 68,
      origin: { y: 0.58 },
      colors: goldOnly
        ? ['#FFD166', '#FEF08A', '#F59E0B', '#FFFBEB']
        : ['#FFD166', '#EF476F', '#2EC4B6', '#FFF8EE', '#FDE047'],
    })
  }

  const handleHangWish = async (data: {
    ornamentType: OrnamentType
    author: string
    message: string
    slotIndex?: number
    isSecretSanta: boolean
    secretHint?: string
    songTitle?: string
    songUrl?: string
    useGoldGlow: boolean
  }) => {
    const created = await createWish(
      {
        treeId: activeTreeId,
        ornamentType: data.ornamentType,
        author: data.author,
        message: data.message,
        slotIndex: data.slotIndex,
        isSecretSanta: data.isSecretSanta,
        secretHint: data.secretHint,
        songTitle: data.songTitle,
        songUrl: data.songUrl,
        isVip: data.useGoldGlow,
      },
      wishes,
    )

    setWishes((prev) => (prev.some((w) => w.id === created.id) ? prev : [created, ...prev]))
    setTotalCloudWishes((c) => c + 1)
    setIsHangModalOpen(false)
    setSelectedSlot(null)
    setPickMode(false)
    setTreePage(0)
    setHighlightedWishId(created.id)
    setJustHungWish(created)
    playSparkleChime()
    fireFestiveConfetti(data.useGoldGlow)
    showToast(
      created.pendingSync
        ? 'ระบบออนไลน์ขัดข้อง เก็บของขวัญไว้ในเครื่องนี้ก่อน คนอื่นยังไม่เห็น จะส่งให้ใหม่ครั้งหน้าที่เปิดเว็บ'
        : 'ห้อยของขวัญขึ้นต้นคริสต์มาสยักษ์แล้ว! ✨🎄',
    )

    window.setTimeout(() => {
      setHighlightedWishId((curr) => (curr === created.id ? null : curr))
    }, 4500)
  }

  const handleDonateThankYou = async (amount: number) => {
    await unlockSupporterVipAsync({ amount })
    setIsDonateOpen(false)
    playSparkleChime()
    fireFestiveConfetti(true)
    showToast('ขอบคุณที่สนับสนุนเว็บมากนะครับ ขอให้มีความสุขในวันคริสต์มาส! ❤️🎄')
  }

  const handleReact = async (wishId: string, kind: 'hearts' | 'sparkles') => {
    const target = wishes.find((w) => w.id === wishId) ?? selectedWish
    if (!target) return
    const { updated } = await toggleWishReactionAsync(target, kind)
    setReactions(getUserReactions())
    setWishes((prev) => prev.map((w) => (w.id === updated.id ? updated : w)))
    setSelectedWish(updated)
  }

  // Auto-pause background music box when opening a wish card that has an attached song
  const openWishCard = (w: WishItem) => {
    if (musicEnabled && (w.songUrl || w.songTitle)) {
      musicPlayer.stop()
      setMusicEnabled(false)
    }
    setSelectedWish(w)
    setHighlightedWishId(w.id)
  }

  const handleRandomWish = () => {
    if (wishes.length === 0) {
      showToast('ยังไม่มีของขวัญบนต้นนี้ มาเป็นคนแรกที่ห้อยกันเถอะ 🎁')
      return
    }
    const candidates =
      selectedWish && wishes.length > 1
        ? wishes.filter((w) => w.id !== selectedWish.id)
        : wishes
    const picked = candidates[Math.floor(Math.random() * candidates.length)]
    openWishCard(picked)
  }

  const handleCreatePersonalTree = async (data: {
    ownerName: string
    name: string
    greeting: string
    theme: TreeThemeId
    scene: SceneId
    unlockOnChristmas: boolean
  }) => {
    const created = await createPersonalTreeAsync(data)
    setPersonalTrees(getPersonalTrees())
    setActivePersonalTreeId(created.id)
    setActiveScene(created.scene ?? 'winter-aurora')
    setUseCustomBg(false)
    setMode('personal')
    resetTreeViewState()
    setIsCreateTreeOpen(false)
    setJustHungWish(null)
    playSparkleChime()
    fireFestiveConfetti()

    // Update address bar to clean short share link right away
    const shareUrl = buildShareUrl(created)
    window.history.replaceState({}, '', shareUrl)
    showToast(`สร้าง "${created.name}" สำเร็จแล้ว! กดคัดลอกลิงก์หรือแชร์ลง IG Story ได้เลย 🎄`)
  }

  const handleCopyShareLink = async () => {
    if (!activePersonalTree) return
    const url = buildShareUrl({ ...activePersonalTree, scene: activeScene })
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      showToast('คัดลอกลิงก์ต้นคริสต์มาสส่วนตัวแล้ว! ส่งให้เพื่อนได้เลย 🔗')
      window.setTimeout(() => setCopiedLink(false), 2500)
    } catch {
      showToast('คัดลอกไม่สำเร็จ กรุณาก็อปปี้จากช่อง URL ด้านบนครับ')
    }
  }

  const handleStarClick = () => {
    playSparkleChime()
    confetti({
      particleCount: 28,
      spread: 56,
      origin: { y: 0.16 },
      colors: ['#FFD166', '#FFFBEB', '#F59E0B'],
    })
    showToast('ดาวยอดต้นยักษ์ส่องแสงแล้ว! ขอให้พรทุกข้อบนต้นนี้เป็นจริงนะ ⭐✨')
  }

  const handleSelectSlotOnTree = (slotIdx: number) => {
    setSelectedSlot(slotIdx)
    setPickMode(false)
    setIsHangModalOpen(true)
  }

  const handleSwitchMode = (nextMode: 'community' | 'personal') => {
    setMode(nextMode)
    resetTreeViewState()
    setJustHungWish(null)
    if (nextMode === 'personal' && activePersonalTree) {
      if (activePersonalTree.scene) setActiveScene(activePersonalTree.scene)
      if (activePersonalTree.customBgUrl) {
        setCustomBgUrl(activePersonalTree.customBgUrl)
        setUseCustomBg(true)
      }
    }
    if (nextMode === 'community') {
      const url = new URL(window.location.href)
      if (url.searchParams.has('share') || url.searchParams.has('tree')) {
        url.searchParams.delete('share')
        url.searchParams.delete('tree')
        window.history.replaceState({}, '', url.toString())
      }
    }
  }

  const currentTreeTitle =
    mode === 'community'
      ? 'ต้นคริสต์มาสยักษ์คำอธิษฐานส่วนกลาง'
      : activePersonalTree?.name ?? 'ต้นคริสต์มาสส่วนตัว'

  const currentTreeSubtitle =
    mode === 'community'
      ? 'คลิกที่ของขวัญแต่ละชิ้นบนต้นยักษ์เพื่ออ่านคำอธิษฐาน หรือห้อยกล่องของขวัญของคุณขึ้นต้นนี้'
      : activePersonalTree?.greeting ?? 'สร้างต้นคริสต์มาสของคุณเองแล้วแชร์ให้เพื่อนมาห้อยของขวัญ'

  const treeProps = {
    wishes,
    themeId: activeThemeId,
    page: treePage,
    onPageChange: setTreePage,
    onSelectWish: openWishCard,
    pickMode,
    selectedSlot,
    onSelectSlot: handleSelectSlotOnTree,
    lockedMessages: isTreeLocked,
    onStarClick: handleStarClick,
    highlightedWishId,
    onZoomChange: setTreeZoom,
  }

  // Nothing to animate behind a full-screen modal: stop rendering and let the phone rest
  const isSceneCovered =
    isDrawerOpen ||
    isHangModalOpen ||
    isCreateTreeOpen ||
    isDonateOpen ||
    isWheelOpen ||
    storyModal.open ||
    selectedWish !== null

  return (
    <div
      className={`fixed inset-0 overflow-hidden flex flex-col bg-[#060910] ${use3d ? 'scene-3d' : ''}`}
    >
      {/* Single-Mount Active Photorealistic / Custom User Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src={activeBgImage}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="w-full h-full object-cover scale-[1.02] transition-opacity duration-500"
        />

        <div
          className="absolute inset-0 transition-all duration-500"
          style={{
            background: effectiveCustomBg
              ? 'radial-gradient(ellipse 80% 75% at 50% 48%, rgba(6, 9, 16, 0.16) 0%, rgba(6, 9, 16, 0.62) 100%)'
              : sceneConfig.overlayGradient,
          }}
        />

        {!effectiveCustomBg && sceneConfig.warmFireGlow && (
          <div
            className="absolute inset-0 animate-fireplace-flicker"
            style={{
              background:
                activeScene === 'fireplace'
                  ? 'radial-gradient(circle at 18% 66%, rgba(255, 146, 43, 0.24), transparent 50%)'
                  : 'radial-gradient(circle at 50% 55%, rgba(251, 191, 36, 0.14), transparent 60%)',
            }}
          />
        )}
      </div>

      {/* Mobile-Optimized White / VIP Golden Snow Canvas */}
      {!use3d && <SnowCanvas styleMode={snowStyle} />}

      {/* Ultra-Clean Locked Single-Row Top Navigation (360px-390px iPhone Safe!) */}
      <header className="relative shrink-0 z-30 backdrop-blur-md bg-black/55 border-b border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1440px] mx-auto px-2 sm:px-5 h-12 sm:h-14 flex items-center justify-between gap-1 sm:gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleSwitchMode('community')}
            className="flex items-center gap-2 text-left cursor-pointer group shrink-0"
            aria-label="WishPine หน้าหลัก"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 border border-amber-200/40 flex items-center justify-center shadow-lg">
              <TreePine className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-200" />
            </div>
            <div className="hidden sm:block">
              <span className="font-display text-base font-bold tracking-tight text-amber-100 block leading-none">
                WishPine
              </span>
              <span className="text-[10px] text-amber-200/75">Giant Wish Tree</span>
            </div>
          </button>

          {/* Compact Mode Switcher */}
          <nav className="flex items-center p-0.5 sm:p-1 rounded-full bg-black/55 border border-white/12 shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchMode('community')}
              className={`flex items-center gap-1 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                mode === 'community'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>ส่วนกลาง</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('personal')}
              className={`flex items-center gap-1 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                mode === 'personal'
                  ? 'bg-emerald-400 text-slate-950 shadow'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <Gift className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>ส่วนตัว</span>
              {personalTrees.length > 0 && (
                <span
                  className={`px-1 rounded-full text-[10px] ${
                    mode === 'personal'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-white/15 text-amber-200'
                  }`}
                >
                  {personalTrees.length}
                </span>
              )}
            </button>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsDonateOpen(true)}
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border bg-amber-400/18 hover:bg-amber-400/28 border-amber-300/50 text-amber-100 text-[11px] sm:text-xs font-semibold transition cursor-pointer"
              title="โดเนทสนับสนุนเว็บ"
            >
              <Coffee className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />
              <span>โดเนท</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMusic}
              className={`p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                musicEnabled
                  ? 'bg-amber-400/25 border-amber-300/60 text-amber-200'
                  : 'bg-white/8 border-white/15 text-slate-200 hover:bg-white/15'
              }`}
              title={musicEnabled ? 'ปิดเพลงคริสต์มาส' : 'เปิดเพลงคริสต์มาส'}
              aria-label="สลับเพลงคริสต์มาส"
            >
              {musicEnabled ? <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setFloatingWishesEnabled((v) => !v)}
              className={`p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                floatingWishesEnabled
                  ? 'bg-emerald-400/25 border-emerald-300/55 text-emerald-100'
                  : 'bg-white/8 border-white/15 text-slate-300 hover:bg-white/15'
              }`}
              title={floatingWishesEnabled ? 'ซ่อนแถบคำอธิษฐาน' : 'แสดงแถบคำอธิษฐาน'}
              aria-label="สลับแถบคำอธิษฐาน"
            >
              <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={handleCycleSnow}
              className={`p-1.5 sm:p-2 rounded-full border transition cursor-pointer ${
                snowStyle === 'gold'
                  ? 'bg-amber-400/30 border-amber-300 text-amber-200'
                  : snowStyle === 'white'
                    ? 'bg-sky-400/25 border-sky-300/55 text-sky-100'
                    : 'bg-white/8 border-white/15 text-slate-300 hover:bg-white/15'
              }`}
              title="สลับโหมดหิมะตก"
              aria-label="สลับโหมดหิมะตก"
            >
              <Snowflake className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsCreateTreeOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-300/45 text-xs font-medium text-emerald-100 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>สร้างต้นของฉัน</span>
            </button>
          </div>
        </div>
      </header>

      {/* Single Clean Marquee Row right beneath header */}
      <FloatingWishesLayer
        wishes={wishes}
        enabled={floatingWishesEnabled && !riding && (mode === 'community' || Boolean(activePersonalTree))}
        isLocked={isTreeLocked}
        featuredWishId={justHungWish?.id ?? null}
        onSelectWish={openWishCard}
      />

      {/* Main Locked Full-Viewport Giant Mall Tree Stage */}
      <main className="relative z-20 flex-1 min-h-0 w-full overflow-hidden">
        {mode === 'personal' && !activePersonalTree ? (
          <div className="w-full h-full flex items-center justify-center p-4 overflow-y-auto">
            <section className="max-w-xl w-full p-6 sm:p-8 rounded-3xl bg-black/65 border border-amber-200/25 backdrop-blur-xl text-center space-y-5 shadow-2xl">
              <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-emerald-500/20 border border-emerald-400/35 flex items-center justify-center">
                <TreePine className="w-9 h-9 sm:w-10 sm:h-10 text-emerald-300" />
              </div>
              <div className="space-y-2">
                <h1 className="text-xl sm:text-3xl font-bold text-amber-50">
                  สร้างต้นคริสต์มาสยักษ์ส่วนตัวของคุณ 🎄
                </h1>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  ตั้งชื่อต้น เลือกฉากหรืออัปรูปห้องตัวเอง เลือกต้นสนยักษ์ที่ชอบ พร้อมสร้างการ์ด
                  IG Story แชร์ให้เพื่อนเข้ามาห้อยของขวัญได้เลย!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateTreeOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 text-slate-950 font-semibold shadow-[0_10px_30px_rgba(52,211,153,0.3)] hover:brightness-105 transition cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>เริ่มสร้างต้นคริสต์มาสของฉัน</span>
              </button>
            </section>
          </div>
        ) : (
          <div className="relative w-full h-full">
            {/* Ultra-compact Mobile Top Pill */}
            <div
              className={`sm:hidden absolute top-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 border border-amber-200/25 backdrop-blur-md text-[11px] text-amber-50 whitespace-nowrap max-w-[90vw] transition-opacity duration-300 ${
                treeZoom > 1.25 || riding ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
            >
              <span className="truncate font-semibold">{currentTreeTitle}</span>
              <span className="opacity-40">•</span>
              <span className="text-amber-300 shrink-0">{wishes.length} 🎁</span>
            </div>

            {/* Desktop Floating HUD Info */}
            <div
              className={`hidden sm:block absolute top-3 left-5 z-20 max-w-xs space-y-1.5 transition-opacity duration-300 ${
                treeZoom > 1.25 || riding ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 border border-amber-200/25 backdrop-blur-md text-[11px] text-amber-100 shadow-lg">
                <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                <span>{totalGlobalWishes.toLocaleString('th-TH')} พร</span>
                <span className="opacity-35">•</span>
                <span>
                  {countdown.isToday ? 'Merry Xmas! 🎄' : `อีก ${countdown.days} วัน`}
                </span>
              </div>

              <div className="px-3.5 py-2.5 rounded-2xl bg-black/45 border border-white/12 backdrop-blur-md shadow-xl">
                <h1 className="text-base font-bold text-amber-50 leading-snug">
                  {currentTreeTitle}
                </h1>
                <p className="text-[11px] text-amber-50/80 mt-0.5 line-clamp-2 leading-relaxed">
                  {currentTreeSubtitle}
                </p>

                {mode === 'personal' && activePersonalTree && (
                  <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-300/50 text-[10px] font-medium text-emerald-100 transition cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedLink ? 'คัดลอกแล้ว' : 'ลิงก์ต้นนี้'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStoryModal({ open: true, mode: 'tree', wish: null })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/25 hover:bg-amber-400/35 border border-amber-300/55 text-[10px] font-medium text-amber-100 transition cursor-pointer"
                    >
                      <Camera className="w-3 h-3" />
                      <span>IG Story</span>
                    </button>

                    {activePersonalTree.unlockOnChristmas && !isChristmasUnlocked() && (
                      <button
                        type="button"
                        onClick={() => setPreviewUnlocked((v) => !v)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/55 border border-amber-300/35 text-[10px] text-amber-200 cursor-pointer"
                      >
                        {previewUnlocked ? <Unlock className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                        <span>{previewUnlocked ? 'ล็อกกลับ' : 'พรีวิว'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Post-Hang Viral Celebration Banner */}
            {justHungWish && !riding && (
              <div className="absolute top-10 sm:top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-2xl bg-black/82 border border-amber-300/55 backdrop-blur-xl shadow-2xl flex flex-wrap items-center justify-center gap-2 animate-float-up max-w-[94vw]">
                <span className="text-xs text-amber-50 font-medium">
                  {justHungWish.pendingSync ? '🎁 เก็บไว้ในเครื่องนี้ รอส่งขึ้นต้น' : '🎁 ห้อยแล้ว!'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setStoryModal({ open: true, mode: 'wish', wish: justHungWish })
                  }
                  className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-bold hover:brightness-105 cursor-pointer inline-flex items-center gap-1"
                >
                  <Camera className="w-3 h-3" />
                  <span>แชร์ Story</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreateTreeOpen(true)}
                  className="px-2.5 py-1 rounded-full bg-emerald-400 text-slate-950 text-[11px] font-bold hover:brightness-105 cursor-pointer"
                >
                  + สร้างต้นฉัน
                </button>
                <button
                  type="button"
                  onClick={() => setJustHungWish(null)}
                  className="p-0.5 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="ปิดแถบแจ้งเตือน"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* ZOOMABLE & PANNABLE MONUMENTAL CHRISTMAS TREE */}
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-sm text-amber-100/85 animate-pulse">
                  กำลังประดับไฟต้นคริสต์มาส...
                </div>
              }
            >
              {use3d ? (
                <TreeStage3D
                  {...treeProps}
                  backdropUrl={activeBgImage}
                  outdoors={!effectiveCustomBg && activeScene === 'winter-aurora'}
                  snowStyle={snowStyle}
                  paused={isSceneCovered}
                  riding={riding}
                  onRidingChange={setRiding}
                  onUnsupported={() => setUse3d(false)}
                />
              ) : (
                <ChristmasTree {...treeProps} />
              )}
            </Suspense>
          </div>
        )}
      </main>

      {!riding && !pickMode && (mode === 'community' || activePersonalTree) && (
        <button
          type="button"
          onClick={() => setIsWheelOpen(true)}
          className="fixed bottom-32 left-2.5 sm:left-5 sm:bottom-37 z-20 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1b5238] hover:bg-[#236846] border border-amber-300/60 text-amber-50 text-xs sm:text-sm font-semibold shadow-lg transition cursor-pointer whitespace-nowrap"
        >
          <LoaderPinwheel className="w-4 h-4 text-amber-300" />
          <span>จับสลาก</span>
        </button>
      )}

      {/* Safe-Area Floating Bottom Action Dock */}
      {!riding && (mode === 'community' || activePersonalTree) && (
        <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 w-max max-w-[96vw]">
          {isScenePopoverOpen && (
            <div className="mb-2.5 p-4 rounded-3xl bg-black/88 border border-amber-200/25 backdrop-blur-xl shadow-2xl w-[92vw] max-w-[390px] max-h-[68dvh] overflow-y-auto mx-auto space-y-3.5 animate-float-up">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>ฉากหลัง ต้นสน และเพลง</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsScenePopoverOpen(false)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Upload Your Own Photo Background */}
              <div className="space-y-2">
                <label className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400/20 via-amber-300/15 to-emerald-400/20 hover:from-amber-400/30 hover:to-emerald-400/30 border border-dashed border-amber-300/60 text-xs font-semibold text-amber-100 cursor-pointer transition">
                  <Upload className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>
                    {isUploadingBg
                      ? 'กำลังย่อขนาดและอัปโหลดรูป...'
                      : effectiveCustomBg
                        ? 'เปลี่ยนรูปฉากหลังที่อัปโหลด 📸'
                        : 'อัปรูปของคุณเป็นฉากหลัง 📸'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCustomBackground}
                    className="hidden"
                  />
                </label>

                {(customBgUrl || treeCustomBg) && (
                  <div className="flex items-center gap-2 p-2 rounded-2xl bg-white/8 border border-white/15">
                    <button
                      type="button"
                      onClick={() => setUseCustomBg(true)}
                      className={`relative flex-1 h-12 rounded-xl overflow-hidden border text-left cursor-pointer ${
                        useCustomBg ? 'border-amber-300 ring-2 ring-amber-300/35' : 'border-white/15'
                      }`}
                    >
                      <img
                        src={customBgUrl || treeCustomBg || ''}
                        alt="ฉากหลังที่อัปโหลด"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <span className="relative h-full px-2.5 pb-1 flex items-end text-[11px] font-medium text-amber-100">
                        {useCustomBg ? '✓ รูปของคุณ (กำลังใช้อยู่)' : 'ใช้รูปของคุณ'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearCustomBackground}
                      className="p-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 cursor-pointer"
                      title="ลบรูปฉากหลังของฉัน"
                      aria-label="ลบรูปฉากหลังของฉัน"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* 4 Preset Realistic Scenes */}
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(SCENE_BACKGROUNDS) as SceneId[]).map((sid) => {
                  const s = SCENE_BACKGROUNDS[sid]
                  const active = !useCustomBg && activeScene === sid
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={async () => {
                        setActiveScene(sid)
                        setUseCustomBg(false)
                        if (mode === 'personal' && activePersonalTree) {
                          await updatePersonalTreeAppearanceAsync(activePersonalTree, {
                            scene: sid,
                          })
                          setPersonalTrees(getPersonalTrees())
                        }
                      }}
                      className={`relative overflow-hidden h-12 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'border-amber-300 ring-2 ring-amber-300/35'
                          : 'border-white/15 hover:border-white/35'
                      }`}
                    >
                      <img
                        src={s.imageSrc}
                        alt={s.label}
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                      <span className="relative h-full px-2.5 pb-1 flex items-end text-[11px] font-medium text-amber-50">
                        {s.shortLabel}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* 3 Giant Tree Styles */}
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/10">
                {(Object.keys(TREE_THEMES) as TreeThemeId[]).map((tid) => {
                  const active = activeThemeId === tid
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={async () => {
                        if (mode === 'community') {
                          setCommunityTheme(tid)
                        } else if (activePersonalTree) {
                          await updatePersonalTreeAppearanceAsync(activePersonalTree, {
                            theme: tid,
                          })
                          setPersonalTrees(getPersonalTrees())
                        }
                      }}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-medium border transition cursor-pointer ${
                        active
                          ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                          : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                      }`}
                    >
                      🎄 {TREE_THEMES[tid].label}
                    </button>
                  )
                })}
              </div>

              {/* Music Tracks */}
              <div className="pt-1 border-t border-white/10 space-y-1.5">
                <p className="text-[11px] text-amber-200/80 flex items-center gap-1">
                  <Music className="w-3 h-3" />
                  <span>เพลงคริสต์มาส</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MUSIC_TRACKS.map((t) => {
                    const active = musicTrack === t.id && musicEnabled
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTrack(t.id)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] border flex items-center gap-1 transition cursor-pointer ${
                          active
                            ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                            : 'bg-white/6 border-white/12 text-slate-200 hover:bg-white/12'
                        }`}
                      >
                        <span>{t.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Main Floating Action Bar */}
          <div className="px-2 py-1.5 sm:px-2.5 sm:py-2 rounded-full bg-black/78 border border-amber-200/25 backdrop-blur-xl shadow-[0_14px_45px_rgba(0,0,0,0.75)] flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setPickMode(false)
                setIsHangModalOpen(true)
              }}
              className="px-3.5 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 active:scale-[0.97] text-slate-950 font-bold text-xs sm:text-sm shadow-[0_6px_24px_rgba(251,191,36,0.45)] flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>ห้อยของขวัญ</span>
            </button>

            <button
              type="button"
              onClick={() => setPickMode((p) => !p)}
              className={`p-2.5 sm:px-3.5 sm:py-2.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                pickMode
                  ? 'bg-amber-400/30 border-amber-300 text-amber-100'
                  : 'bg-white/8 hover:bg-white/15 border-white/12 text-amber-50'
              }`}
              title="เลือกกิ่งห้อยเอง"
            >
              <MapPin className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline">{pickMode ? 'ยกเลิก' : 'เลือกกิ่ง'}</span>
            </button>

            <button
              type="button"
              onClick={() => setStoryModal({ open: true, mode: 'tree', wish: null })}
              className="p-2.5 sm:px-3.5 sm:py-2.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 text-amber-50 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              title="สร้างการ์ดแชร์ลง IG Story"
            >
              <Camera className="w-4 h-4 text-pink-300" />
              <span className="hidden sm:inline">IG Story</span>
            </button>

            <button
              type="button"
              onClick={handleRandomWish}
              className="p-2.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 text-emerald-300 transition cursor-pointer"
              title="สุ่มอ่านคำอธิษฐาน"
              aria-label="สุ่มอ่านคำอธิษฐาน"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsScenePopoverOpen((v) => !v)}
              className={`p-2.5 sm:px-3.5 sm:py-2.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                isScenePopoverOpen
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100'
                  : 'bg-white/8 hover:bg-white/15 border-white/12 text-amber-50'
              }`}
              title="เปลี่ยนฉากหลัง / อัปรูป / ต้นสน / เพลง"
            >
              <ImageIcon className="w-4 h-4 text-sky-300" />
              <span className="hidden sm:inline">ฉาก / ต้น</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="p-2.5 sm:px-3.5 sm:py-2.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 text-amber-50 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              title="เปิดดูรายการคำอธิษฐานทั้งหมด"
            >
              <List className="w-4 h-4 text-amber-200" />
              <span className="hidden sm:inline">คำอธิษฐาน ({wishes.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Slide-Over Wish Feed & Personal Trees Drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs flex justify-end"
          onClick={() => setIsDrawerOpen(false)}
        >
          <aside
            className="w-full max-w-md h-full bg-[#120f0d]/96 border-l border-amber-200/20 backdrop-blur-xl p-5 flex flex-col gap-4 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-amber-100 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>คำอธิษฐานบนต้นนี้ ({wishes.length})</span>
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="truncate max-w-[210px]">{currentTreeTitle}</span>
                  <span>•</span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isSupabaseEnabled ? 'text-emerald-300' : 'text-amber-300/80'
                    }`}
                  >
                    <Cloud className="w-3 h-3" />
                    <span>{isSupabaseEnabled ? 'Online Realtime' : 'Local Mode'}</span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="ปิดรายการ"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {mode === 'personal' && activePersonalTree && (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-200 flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5" />
                    <span>ต้นส่วนตัวของคุณ</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDrawerOpen(false)
                      setIsCreateTreeOpen(true)
                    }}
                    className="text-[11px] text-emerald-300 hover:underline cursor-pointer"
                  >
                    + สร้างต้นใหม่
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/25 border border-emerald-300/45 text-xs font-medium text-emerald-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                  </button>
                  {activePersonalTree.unlockOnChristmas && !isChristmasUnlocked() && (
                    <button
                      type="button"
                      onClick={() => setPreviewUnlocked((v) => !v)}
                      className="py-2 px-3 rounded-xl bg-black/50 border border-amber-300/40 text-xs text-amber-200 flex items-center gap-1 cursor-pointer"
                    >
                      {previewUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{previewUnlocked ? 'ล็อกกลับ' : 'พรีวิว'}</span>
                    </button>
                  )}
                </div>

                {personalTrees.length > 1 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {personalTrees.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setActivePersonalTreeId(t.id)
                          if (t.scene) setActiveScene(t.scene)
                          if (t.customBgUrl) {
                            setCustomBgUrl(t.customBgUrl)
                            setUseCustomBg(true)
                          } else {
                            setUseCustomBg(false)
                          }
                          resetTreeViewState()
                        }}
                        className={`px-2.5 py-1 rounded-xl text-xs border transition cursor-pointer ${
                          t.id === activePersonalTree.id
                            ? 'bg-amber-400/20 border-amber-300 text-amber-100'
                            : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        🎄 {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {mode === 'community' && (
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false)
                  setIsCreateTreeOpen(true)
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-300/40 text-xs font-semibold text-emerald-100 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>สร้างต้นคริสต์มาสส่วนตัวของฉัน 🎄</span>
              </button>
            )}

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ คำใบ้ หรือคำอธิษฐาน..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-base sm:text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
              />
            </div>

            {/* Wish List */}
            <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
              {filteredWishes.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  ไม่พบคำอธิษฐานที่ค้นหา 🎁
                </div>
              ) : (
                filteredWishes.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      openWishCard(w)
                      setIsDrawerOpen(false)
                    }}
                    className={`w-full text-left p-3 rounded-2xl border transition flex items-start gap-3 cursor-pointer ${
                      w.isVip
                        ? 'bg-amber-400/12 border-amber-300/45 hover:bg-amber-400/20'
                        : 'bg-white/5 border-white/10 hover:bg-white/12'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-black/50 border border-white/12 flex items-center justify-center shrink-0 p-1">
                      <OrnamentIcon type={w.ornamentType} className="w-full h-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-amber-100 truncate">
                          {w.author}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-300 shrink-0">
                          <span className="inline-flex items-center gap-0.5">
                            <Heart className="w-3 h-3 text-rose-400" />
                            {w.hearts}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            {w.sparkles}
                          </span>
                        </div>
                      </div>
                      {w.isSecretSanta && w.secretHint && (
                        <p className="text-[10px] text-orange-300 mt-0.5 truncate">
                          🕵️ คำใบ้: {w.secretHint}
                        </p>
                      )}
                      {isTreeLocked ? (
                        <p className="mt-1 text-xs text-amber-200/80 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          <span>เปิดอ่านได้วันที่ 25 ธันวาคม</span>
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-slate-200 font-hand line-clamp-2 leading-relaxed">
                          {w.message}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Code-split Modals */}
      <Suspense fallback={null}>
        {isHangModalOpen && (
          <HangWishModal
            isOpen={isHangModalOpen}
            treeName={currentTreeTitle}
            isPersonalTree={mode === 'personal'}
            selectedSlot={selectedSlot}
            onClose={() => setIsHangModalOpen(false)}
            onRequestPickSlot={() => {
              setIsHangModalOpen(false)
              setPickMode(true)
                          }}
            onSubmit={handleHangWish}
          />
        )}

        {isCreateTreeOpen && (
          <CreateTreeModal
            isOpen={isCreateTreeOpen}
            onClose={() => setIsCreateTreeOpen(false)}
            onCreate={handleCreatePersonalTree}
          />
        )}

        {isDonateOpen && (
          <DonateModal
            isOpen={isDonateOpen}
            onClose={() => setIsDonateOpen(false)}
            onThankYou={handleDonateThankYou}
          />
        )}

        {isWheelOpen && (
          <LuckyWheelModal
            wishes={wishes}
            onClose={() => setIsWheelOpen(false)}
            onWin={() => {
              playSparkleChime()
              fireFestiveConfetti()
            }}
          />
        )}

        {storyModal.open && (
          <ShareStoryModal
            isOpen={storyModal.open}
            mode={storyModal.mode}
            title={currentTreeTitle}
            subtitle={currentTreeSubtitle}
            wishes={wishes}
            wish={storyModal.wish}
            themeId={activeThemeId}
            sceneId={activeScene}
            customBgUrl={effectiveCustomBg}
            onClose={() => setStoryModal((s) => ({ ...s, open: false }))}
          />
        )}
      </Suspense>

      <WishDetailModal
        wish={selectedWish}
        isLocked={isTreeLocked}
        hasHearted={selectedWish ? Boolean(reactions.hearts[selectedWish.id]) : false}
        hasSparkled={selectedWish ? Boolean(reactions.sparkles[selectedWish.id]) : false}
        onClose={() => setSelectedWish(null)}
        onReact={handleReact}
        onShareStory={(w) => {
          setSelectedWish(null)
          setStoryModal({ open: true, mode: 'wish', wish: w })
        }}
        onNextRandom={wishes.length > 1 ? handleRandomWish : undefined}
        canPreviewUnlock={mode === 'personal' && Boolean(activePersonalTree?.unlockOnChristmas)}
        onTogglePreviewUnlock={() => setPreviewUnlocked(true)}
      />

      {/* Floating Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-black/90 border border-amber-300/50 text-amber-100 text-xs sm:text-sm shadow-2xl backdrop-blur-md w-max max-w-[92vw] text-center">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
