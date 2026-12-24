import { useCallback, useEffect, useRef, useState } from 'react'
import { ControlsBar } from './components/ControlsBar.tsx'
import './components/controls/title.css'
import { GardenPlot } from './components/GardenPlot.tsx'
import { NameGate } from './components/NameGate.tsx'
import { NoticeToast } from './components/NoticeToast.tsx'
import { PlantLimitAsk } from './components/PlantLimitAsk.tsx'
import { PlantModal } from './components/PlantModal.tsx'
import { Welcome } from './components/Welcome.tsx'
import './components/panel/materials.css'
import type { Selection } from './components/PlantModal.tsx'
import { ZoneSwitcher } from './components/ZoneSwitcher.tsx'
import { useGarden } from './hooks/useGarden.ts'
import type { NewPlant } from './hooks/useGarden.ts'
import { useSound } from './hooks/useSound.ts'
import { useZone } from './hooks/useZone.ts'
import { loadKeeper, saveKeeper } from './lib/keeper.ts'
import { PLANT_CATALOG } from './lib/plantCatalog.ts'
import { slotKey } from './lib/slots.ts'
import { soundEngine } from './lib/soundEngine.ts'
import { SpotTakenError } from './lib/storage.ts'
import { timeOfDayAt } from './lib/timeOfDay.ts'
import { ZONE_IDS } from './lib/types.ts'
import type { Slot, ZoneId } from './lib/types.ts'
import { plantsOwnedBy } from './lib/visitorRules.ts'
import { loadWelcome, saveWelcome } from './lib/welcome.ts'
import type { WelcomePhase } from './lib/welcome.ts'
import { ZONES } from './lib/zones.ts'

export default function App() {
  const garden = useGarden()
  const sound = useSound(false)
  const [zone, setZone] = useZone()
  const [selected, setSelected] = useState<Slot | null>(null)
  const [found, setFound] = useState<{ plantId: string } | null>(null)
  const [coveredBelow, setCoveredBelow] = useState(0)
  const [welcome, setWelcome] = useState<WelcomePhase>(loadWelcome)
  const [keeper, setKeeper] = useState(loadKeeper)
  const [pendingSlot, setPendingSlot] = useState<Slot | null>(null)
  const closePanel = useCallback(() => setSelected(null), [])

  function finishWelcome(next: WelcomePhase) {
    saveWelcome(next)
    setWelcome(next)
  }

  function unlockKeeper() {
    saveKeeper(true)
    setKeeper(true)
  }

  function lockKeeper() {
    saveKeeper(false)
    setKeeper(false)
  }

  // Light follows the visitor's own timezone clock.
  const timeOfDay = timeOfDayAt(new Date())

  // A panel belongs to a place in one zone, so it closes when the visitor walks on to another.
  // A plant that was pointed out is done with then, too.
  if (selected && selected.zoneId !== zone) setSelected(null)
  const foundPlant = garden.plants.find((plant) => plant.id === found?.plantId)
  if (foundPlant && foundPlant.zoneId !== zone) setFound(null)

  const selectedKey = selected && slotKey(selected)
  const plantHere = garden.plants.find((plant) => slotKey(plant) === selectedKey)
  let selection: Selection | null = null
  if (plantHere) selection = { kind: 'inspect', plant: plantHere }
  else if (selected) selection = { kind: 'claim', slot: selected }

  // If a neighbour takes the spot while the form is open, say so: the form is about to vanish.
  const { say } = garden
  const plantedHere = useRef<string | null>(null)
  const wasClaiming = useRef<string | null>(null)
  const claiming = selection?.kind === 'claim' ? selectedKey : null
  const taken = plantHere ? selectedKey : null
  useEffect(() => {
    if (taken && wasClaiming.current === taken) {
      if (plantedHere.current !== taken) say(new SpotTakenError().message)
      plantedHere.current = null
    }
    wasClaiming.current = claiming
  }, [claiming, taken, say])

  async function claimSpot(slot: Slot, input: NewPlant) {
    plantedHere.current = slotKey(slot)
    const planted = await garden.claimSpot(slot, input)
    if (planted) soundEngine.chime()
    else plantedHere.current = null
    return planted
  }

  function water(plantId: string) {
    soundEngine.plink()
    return garden.water(plantId, keeper)
  }

  async function removePlant(plantId: string) {
    const removed = await garden.removePlant(plantId)
    if (removed) closePanel()
    return removed
  }

  function chooseSpot(slot: Slot) {
    const plant = garden.plants.find((item) => slotKey(item) === slotKey(slot))
    if (plant) {
      setSelected(slot)
      return
    }
    if (mine.length > 0) {
      setPendingSlot(slot)
      return
    }
    setSelected(slot)
  }

  function walkTo(next: ZoneId) {
    if (next !== zone) soundEngine.chime(ZONE_IDS.indexOf(next))
    setZone(next)
  }

  const mine = plantsOwnedBy(garden.plants, garden.me.ownerKey)
  function jumpToMine() {
    const next = mine[(mine.findIndex((plant) => plant.id === found?.plantId) + 1) % mine.length]
    if (!next) return
    closePanel()
    walkTo(next.zoneId)
    setFound({ plantId: next.id })
  }

  function announceFound(freeEnd: 'top' | 'foot') {
    if (!foundPlant) return
    const [plant, place] = [PLANT_CATALOG[foundPlant.type].label, ZONES[foundPlant.zoneId].name]
    say(`Your ${plant.toLowerCase()} is here, at the ${place}.`, freeEnd)
  }

  // Nothing to click until the garden has loaded, so nobody can claim a spot that is taken.
  if (!garden.ready) {
    return (
      <main className="h-dvh bg-meadow">
        <NoticeToast notice={garden.notice} />
      </main>
    )
  }

  const named = garden.me.name.trim().length > 0

  return (
    <main className="relative h-dvh overflow-hidden" data-time={timeOfDay}>
      {/* All the controls come before the garden, so the keyboard need not pass every plant. */}
      <h1 className="garden-title">
        The Quiet <br className="md:hidden" />
        Garden
      </h1>
      <ZoneSwitcher
        zone={zone}
        counts={countByZone(garden.plants)}
        myPlantCount={mine.length}
        onVisit={walkTo}
        onJumpToMine={jumpToMine}
      />
      <ControlsBar
        me={garden.me}
        soundOn={sound.on}
        musicOn={sound.musicOn}
        mood={sound.mood}
        keeper={keeper}
        onToggleSound={sound.toggle}
        onToggleMusic={sound.toggleMusic}
        onMood={sound.setMood}
        onUnlockKeeper={unlockKeeper}
        onLockKeeper={lockKeeper}
      />
      <GardenPlot
        zone={zone}
        plants={garden.plants.filter((plant) => plant.zoneId === zone)}
        now={garden.now}
        raining={false}
        timeOfDay={timeOfDay}
        myOwnerKey={garden.me.ownerKey}
        keeper={keeper}
        splashes={garden.splashes}
        selected={selected}
        found={found}
        onArrive={announceFound}
        coveredBelow={coveredBelow}
        onSelect={chooseSpot}
        onWaterTouched={() => soundEngine.plink()}
      />
      <PlantModal
        selection={selection}
        me={garden.me}
        now={garden.now}
        raining={false}
        splashes={garden.splashes}
        keeper={keeper}
        onClose={closePanel}
        onCover={setCoveredBelow}
        onClaim={claimSpot}
        onWater={water}
        onUpdateNote={garden.updateNote}
        onRemove={removePlant}
      />
      {garden.plants.length === 0 && welcome === 'done' && named && (
        <p className="garden-empty cut">The beds are waiting. Choose a place and plant the first seed.</p>
      )}
      {welcome !== 'done' && (
        <Welcome
          phase={welcome}
          onWalkIn={() => finishWelcome('tutorial')}
          onSkip={() => finishWelcome('done')}
          onFinishTutorial={() => finishWelcome('done')}
        />
      )}
      {welcome === 'done' && !named && <NameGate onSave={garden.introduce} />}
      {pendingSlot && (
        <PlantLimitAsk
          mine={mine}
          onKeepAndPlant={() => {
            setSelected(pendingSlot)
            setPendingSlot(null)
          }}
          onRemoveThenPlant={(plantId) => {
            const slot = pendingSlot
            setPendingSlot(null)
            void garden.removePlant(plantId).then((removed) => {
              if (removed) setSelected(slot)
            })
          }}
          onCancel={() => setPendingSlot(null)}
        />
      )}
      <NoticeToast notice={garden.notice} />
    </main>
  )
}

function countByZone(plants: readonly Slot[]): Record<ZoneId, number> {
  const counts = Object.fromEntries(ZONE_IDS.map((id) => [id, 0])) as Record<ZoneId, number>
  for (const { zoneId } of plants) counts[zoneId] += 1
  return counts
}
