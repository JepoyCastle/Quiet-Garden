import { blob } from '../cutouts.ts'
import { closedPath, cutEllipse, growSpine, leafPath, mix, ribbonPath } from '../geometry.ts'
import type { Point } from '../geometry.ts'
import { Soil } from '../parts.tsx'
import { GroundShadow } from '../Pots.tsx'
import type { Container } from './types.ts'

/** The same spot in all of these, so a vegetable can move house without being redrawn. */
const SOIL: Point = [100, 184]

/** A squat terracotta pot. The thick rim was pinched all the way round with a thumb. */
function GrowPot() {
  const dents = [
    [59.5, 199.2, -1.2],
    [71.5, 203, -0.8],
    [85.5, 205.2, -0.4],
    [100, 205.9, 0],
    [114.5, 205.2, 0.4],
    [128.5, 203, 0.8],
    [140.5, 199.2, 1.2],
  ] as const
  return (
    <>
      <GroundShadow rx={38} />
      <path
        className="ink"
        d="M58 194C58 210 62 222 70 229C81 236 119 236 130 229C138 222 142 210 142 194Z"
        fill="#bd8163"
      />
      <path
        d="M123 200C125 215 120 227 108 234.4C118 234 126 232 130 229C138 222 142 210 142 194Z"
        fill="#995f46"
      />
      <path d="M58 194C58 210 62 222 70 229L78 232.4C70 222 66.5 210 67 198Z" fill="#d29d7f" />
      <path
        d="M60.4 214C68 219 74 216.8 81 220.2C88 223.6 94 219.6 101 222.2C108 224.8 114 219.8 121 220.6C128 221.4 133 216.6 139.6 214L138 218.6C133 220.6 128 225.4 121 224.6C114 223.8 108 228.4 101 226C94 223.6 88 227.4 81 224C74 220.8 68 223.6 62 218.6Z"
        fill="#e6cfae"
        opacity="0.8"
      />
      <path
        d="M57.6 202C74 214 126 214 142.4 202L141.8 207.6C126 219 74 219 58.2 207.6Z"
        fill="#8f573f"
        opacity="0.65"
      />
      <path
        className="ink"
        d="M51.5 184C51.3 191 52 197 54 202C70 214.2 130 214.2 146 202C148 197 148.7 191 148.5 184Z"
        fill="#cb8d6a"
      />
      <path
        d="M127 193C128.8 199 128.6 204.6 126.6 209C134 207.4 141 205.4 146 202C148 197 148.7 191 148.5 184Z"
        fill="#a86c50"
      />
      <path
        d="M51.5 184C51.3 191 52 197 54 202C57 204 60.4 205.6 64 206.8C61.4 201 60.4 196 60.6 190Z"
        fill="#dfae90"
      />
      <path
        d={dents
          .map(([x, y, lean]) => leafPath([x - lean, y - 3.4], [x + lean, y + 3.6], 6.4))
          .join('')}
        fill="#a5694d"
        opacity="0.6"
      />
      <path className="ink" d={cutEllipse(100, 184, 48.5, 13.4, 201, 0.012)} fill="#dda985" />
      <path d={cutEllipse(100, 183.8, 42.6, 10.6, 202, 0.012)} fill="#6f4433" />
      <Soil at={[100, 185.2]} rx={41} ry={9.2} />
    </>
  )
}

/** Pale roots under the net cup: where each one starts, how it sets off and how long it is. */
const ROOTS = [
  [80, -128, 34, 60],
  [86, -148, 26, -40],
  [92, -160, 24, 46],
  [99, 178, 22, -34],
  [106, 164, 24, 38],
  [113, 150, 26, 36],
  [120, 126, 33, -58],
] as const

/** A round jar of water. The plant sits in a net cup of clay pebbles in its neck. */
function NetCupJar() {
  const roots = ROOTS.map(([x, heading, length, wave], index) =>
    ribbonPath(
      growSpine([x, 209], heading, length, (t) => wave * Math.sin(t * 5 + index), 8),
      (t) => mix(2.6, 1, t),
    ),
  )
  const pebbles = (rows: readonly (readonly [number, number, number])[], seed: number) =>
    rows.map(([x, y, r], index) => blob(x, y, r, r * 0.74, seed + index, 0.16)).join('')
  return (
    <>
      <GroundShadow rx={46} />
      <path
        className="ink"
        d="M60 188C60 194 57 197 52 201C41 208 39 220 47 227.6C55 234.6 73 236 100 236C127 236 145 234.6 153 227.6C161 220 159 208 148 201C143 197 140 194 140 188Z"
        fill="#dbe5d8"
      />
      <path
        d="M140 192C141 196.6 145 200 149.6 203C158 209 158 220 151 226.6L146 229C152 221 151.6 211 145 206C139 201 136.6 197 137 192Z"
        fill="#b9cbbf"
      />
      <path
        d="M46.6 207C41.6 214 42.6 221.6 48.6 226.4C57 232.6 74 233.4 100 233.4C126 233.4 143 232.6 151.4 226.4C157.4 221.6 158.4 214 153.4 207Z"
        fill="#9dc3bb"
      />
      <path
        d="M141 208C147 218 137 229 112 233.2C131 233 144.6 231.4 151.4 226.4C157.4 221.6 158.4 214 153.4 207Z"
        fill="#80aca8"
      />
      <path d={cutEllipse(100, 207, 53.6, 6.8, 211, 0.008)} fill="#c3dcd2" />
      <path d={roots.join('')} fill="#f1e8d2" />
      <path
        d="M66 190C67 200 70 208 76 213.4C88 217.4 112 217.4 124 213.4C130 208 133 200 134 190Z"
        fill="#5b5f50"
      />
      <path
        d={[72, 81, 90.4, 100, 109.6, 119, 128]
          .map((x) => {
            const inward = (100 - x) * 0.16
            return leafPath([x + inward * 0.5, 197], [x + inward * 1.4, 208.6 - Math.abs(x - 100) * 0.06], 5.4)
          })
          .join('')}
        fill="#97745a"
      />
      <path d="M69.4 204.4C81 210 119 210 130.6 204.4L129.4 207.4C118 212.2 82 212.2 70.6 207.4Z" fill="#5b5f50" />
      <path
        d="M50.4 208.6C45.6 213.6 45.4 219.4 49.4 224C51.6 226.4 54.6 227 55.4 225.4C52 220.6 52 214.6 55.4 209.6C56.4 206.8 53 206 50.4 208.6Z"
        fill="#f4f8ec"
      />
      <path d="M58.4 201C61.6 199 63.4 196.6 64 194L66 194.6C65.4 198.6 62.6 202 59.2 203.6Z" fill="#f4f8ec" />
      <path
        className="ink"
        d="M57.6 184.6C57.4 187.4 57.8 189.6 59 191.4C74 201 126 201 141 191.4C142.2 189.6 142.6 187.4 142.4 184.6Z"
        fill="#c9d8cc"
      />
      <path d="M57.6 185C57.4 187.4 57.8 189.6 59 191.4C62.6 193.6 67.6 195.2 73 196.4C70 193.6 69 191.6 68.6 189Z" fill="#f4f8ec" />
      <path className="ink" d={cutEllipse(100, 183.6, 42.4, 11.4, 212, 0.012)} fill="#6d7262" />
      <path d={cutEllipse(100, 183.4, 38, 9.2, 213, 0.012)} fill="#43473c" />
      <path d={cutEllipse(100, 184.6, 37, 8.8, 214, 0.03)} fill="var(--soil-deep)" />
      <path
        d={pebbles(
          [
            [73, 181, 5],
            [92, 178, 4.8],
            [111, 178.4, 5],
            [129, 183, 5],
            [89, 184.6, 5],
            [110, 185, 5.2],
            [70, 187.4, 4.6],
            [89, 191.6, 5],
            [115, 191, 5],
          ],
          221,
        )}
        fill="var(--soil-light)"
      />
      <path
        d={pebbles(
          [
            [82, 179, 4.6],
            [102, 177.4, 4.4],
            [121, 180, 4.8],
            [79, 187.4, 4.8],
            [100, 188.8, 5],
            [125, 188, 5],
            [102, 193, 4],
          ],
          231,
        )}
        fill="#ab7b61"
      />
      <path
        d={pebbles(
          [
            [81, 178, 2.6],
            [101, 176.4, 2.4],
            [120, 179, 2.6],
            [78, 186.4, 2.7],
            [99, 187.8, 2.8],
            [124, 187, 2.8],
            [101, 192.2, 2.1],
          ],
          241,
        )}
        fill="#c69a7e"
      />
    </>
  )
}

/** A wide enamel basin with a rolled rim, chipped here and there, full of wet soil. */
function KangkongTub() {
  return (
    <>
      <GroundShadow rx={52} />
      <path
        className="ink"
        d="M40 191C29 188 24 193 26 200C28 207 36 209.6 44 207L43 202.6C37 204 32.4 202.6 31.6 198.6C31 195 35 194 41 196Z"
        fill="#7f9d95"
      />
      <path
        className="ink"
        d="M160 191C171 188 176 193 174 200C172 207 164 209.6 156 207L157 202.6C163 204 167.6 202.6 168.4 198.6C169 195 165 194 159 196Z"
        fill="#66847e"
      />
      <path
        className="ink"
        d="M38 188C40 207 46 221 55 229C70 236.6 130 236.6 145 229C154 221 160 207 162 188Z"
        fill="#e4dbc3"
      />
      <path
        d="M139 198C140 214 132 227 114 234.8C128 234.4 139 232.6 145 229C154 221 160 207 162 188Z"
        fill="#bdb398"
      />
      <path d="M38 188C40 207 46 221 55 229L64 232.4C54 222 49 208 49 194Z" fill="#f5eedc" />
      <path
        d="M41.6 207.4C62 219.6 138 219.6 158.4 207.4L157.2 211.6C136 223.4 64 223.4 42.8 211.6Z"
        fill="#8aa79e"
      />
      <path
        d={cutEllipse(71, 224.6, 3.2, 2, 251, 0.2) + cutEllipse(118, 209.4, 2.6, 1.7, 252, 0.2)}
        fill="#6f6b5c"
      />
      <path d="M39 194C62 208 138 208 161 194L160.4 198C138 211.6 62 211.6 39.6 198Z" fill="#a79d83" opacity="0.6" />
      <path className="ink" d={cutEllipse(100, 185, 64, 16, 253, 0.01)} fill="#8fada4" />
      <path
        d="M106 199C134 198.6 158 194 162.6 186C162 194 140 201.4 106 201.2Z"
        fill="#66847e"
      />
      <path d="M36.4 184C38 176 60 170 88 169.4L88 171.4C64 172.2 46 177 41.6 184Z" fill="#bcd0c6" />
      <path d={cutEllipse(100, 184, 57.6, 12.8, 254, 0.01)} fill="#5d5445" />
      <Soil at={[100, 185.4]} rx={55.6} ry={11} />
      <g>
        <path
          d={cutEllipse(128, 189.4, 17, 3.6, 255, 0.12) + cutEllipse(64, 183.4, 12, 2.8, 256, 0.14)}
          fill="#86a59f"
        />
        <path
          d={cutEllipse(125, 188.6, 8, 1.4, 257, 0.12) + cutEllipse(62, 182.8, 5.6, 1.1, 258, 0.12)}
          fill="#c3d9d2"
        />
      </g>
    </>
  )
}

/** The poles of the raft, back to front: height on the page, left end, right end. */
const POLES = [
  [208.6, 33, 165],
  [217.4, 25, 172],
  [227.2, 31, 177],
] as const

/** A small bamboo raft carrying a bed of wet soil in a coil of straw rope. */
function Raft() {
  const pole = (y: number, left: number, right: number, half: number) =>
    closedPath([
      [left, y - half],
      [(left + right) / 2, y - half - 0.5],
      [right, y - half],
      [right + 2, y],
      [right, y + half],
      [(left + right) / 2, y + half + 0.4],
      [left, y + half],
      [left - 2, y],
    ])
  const knots = POLES.flatMap(([y, left, right], index) =>
    [0.16, 0.48, 0.83].map((t) => {
      const x = mix(left, right, t) + (index % 2) * 9 - 4
      return leafPath([x, y - 5.2], [x + 0.6, y + 5.2], 3.2)
    }),
  )
  const lashing = (x: number, half: number) =>
    closedPath([
      [x - half, 202.6],
      [x + half, 202.6],
      [x + half + 0.7, 208.6],
      [x + half, 213],
      [x + half + 0.7, 217.4],
      [x + half, 222.2],
      [x + half + 0.7, 227.2],
      [x + half, 233],
      [x - half, 233],
      [x - half - 0.7, 227.2],
      [x - half, 222.2],
      [x - half - 0.7, 217.4],
      [x - half, 213],
      [x - half - 0.7, 208.6],
    ])
  return (
    <>
      <path d={cutEllipse(101, 231, 86, 9, 261, 0.03)} fill="#2f5653" opacity="0.2" />
      <path d={cutEllipse(101, 230, 80, 6.6, 262, 0.03)} fill="#2f5653" opacity="0.24" />
      <path
        d={leafPath([8, 232.6], [30, 235.6], 2.2, 1) + leafPath([172, 236], [193, 231.6], 2.2, 1)}
        fill="#dcebe2"
        opacity="0.75"
      />
      {POLES.map(([y, left, right], index) => (
        <path
          key={y}
          className="ink"
          d={pole(y, left, right, 4.5)}
          fill={['#aba36c', '#bdb077', '#cabc84'][index]}
        />
      ))}
      <path
        d={POLES.map(([y, left, right]) => leafPath([left + 3, y - 2], [right - 22, y - 2.2], 2.4)).join('')}
        fill="#e2d8a6"
      />
      <path d={knots.join('')} fill="#7f7a4b" />
      <path
        d={POLES.map(([y, , right]) => cutEllipse(right - 0.6, y, 2.1, 3.9, Math.round(y), 0.04)).join('')}
        fill="#e7dcb4"
      />
      <path
        d={POLES.map(([y, , right]) => cutEllipse(right - 0.6, y, 0.9, 1.8, Math.round(y), 0.04)).join('')}
        fill="#8d8656"
      />
      <path d={lashing(44, 3.2) + lashing(157, 3.2)} fill="#8d6c4c" />
      <path d={lashing(43, 1) + lashing(156, 1)} fill="#c7a67c" />
      <path d="M53 204C64 219 136 219 149 203L150 209C136 224 64 224 52 209Z" fill="#6f6b45" opacity="0.6" />
      <path
        className="ink"
        d="M53 186C50 196 53 206 60 210.6C76 219 124 219 140 210.6C147 206 150 196 147 186Z"
        fill="#c2a273"
      />
      <path
        d="M128 194C130 204 126 212 116 216.6C126 215.8 135 213.6 140 210.6C147 206 150 196 147 186Z"
        fill="#9a7b54"
      />
      <path d="M53 186C50 196 53 206 60 210.6L67 213.4C61 206 60 198 61 191Z" fill="#ddc295" />
      <path
        d="M52 196C70 208.6 130 208.6 148 196L147.8 198C130 210.8 70 210.8 52 198ZM54 204C72 215.6 128 215.6 146 204L145 205.8C128 217.4 72 217.4 55 205.8Z"
        fill="#86683f"
      />
      <path className="ink" d={cutEllipse(100, 184.6, 48, 13, 263, 0.02)} fill="#d3b685" />
      <path d={cutEllipse(100, 184, 42.4, 10.2, 264, 0.02)} fill="#5a4a38" />
      <Soil at={[100, 185.2]} rx={40.6} ry={8.8} />
      <path d={cutEllipse(121, 188.6, 12, 2.7, 265, 0.12)} fill="#86a59f" />
      <path d={cutEllipse(119, 188, 5.6, 1.1, 266, 0.12)} fill="#c3d9d2" />
    </>
  )
}

/** A round-bellied terracotta pot. Its wide, soft lip lets runners and berries spill over. */
function StrawberryPot() {
  const dots = [63, 75, 87.5, 100, 112.5, 125, 137].map((x) => {
    const y = 213 + 5.4 * Math.sqrt(1 - ((x - 100) / 52) ** 2)
    return cutEllipse(x, y, 2.3, 2.1, Math.round(x), 0.12)
  })
  return (
    <>
      <GroundShadow rx={42} />
      <path
        className="ink"
        d="M62 189C45 199 43 218 61 229C74 236.4 126 236.4 139 229C157 218 155 199 138 189Z"
        fill="#c98d6d"
      />
      <path
        d="M127 194C141 206 135 226 109 234.6C123 234.2 133 232.4 139 229C157 218 155 199 138 189Z"
        fill="#a4684e"
      />
      <path d="M62 190C45 200 43 218 61 229L69 232C55 220 55 205 69 194Z" fill="#dfae90" />
      <path d={dots.join('')} fill="#efdcbd" opacity="0.85" />
      <path d="M57 193C72 206 128 206 143 193L145 197C130 211 70 211 55 197Z" fill="#94593f" opacity="0.6" />
      <path
        className="ink"
        d="M49.6 184C50 189 52 192.6 56 194.6C72 203.4 128 203.4 144 194.6C148 192.6 150 189 150.4 184Z"
        fill="#d59b79"
      />
      <path
        d="M126 194C127 196.6 126.6 198.4 125.6 199.8C133 198.4 139.4 196.8 144 194.6C148 192.6 150 189 150.4 184Z"
        fill="#b0745a"
      />
      <path className="ink" d={cutEllipse(100, 183.6, 50.6, 13.4, 271, 0.018)} fill="#e5b896" />
      <path d={cutEllipse(100, 183.6, 42.6, 10.2, 272, 0.018)} fill="#754937" />
      <Soil at={[100, 185]} rx={41} ry={8.8} />
    </>
  )
}

export const NET_CUP_JAR: Container = {
  Pot: NetCupJar,
  soil: SOIL,
  twine: { left: 58, right: 142, y: 197, sag: 13 },
}

export const GROW_POT: Container = {
  Pot: GrowPot,
  soil: SOIL,
  twine: { left: 58, right: 142, y: 203, sag: 15 },
}

export const KANGKONG_TUB: Container = {
  Pot: KangkongTub,
  soil: SOIL,
  twine: { left: 41, right: 159, y: 201, sag: 17 },
}

export const RAFT: Container = {
  Pot: Raft,
  soil: SOIL,
  twine: { left: 53, right: 147, y: 203, sag: 14 },
  floats: true,
}

export const STRAWBERRY_POT: Container = {
  Pot: StrawberryPot,
  soil: SOIL,
  twine: { left: 49, right: 151, y: 211, sag: 12 },
}
