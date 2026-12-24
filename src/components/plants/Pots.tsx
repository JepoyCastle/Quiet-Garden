import { closedPath, cutEllipse } from './geometry.ts'
import type { Point } from './geometry.ts'
import { Soil } from './parts.tsx'

/** Middle of the soil surface in each pot; plants grow from here. */
export const SOIL = {
  fern: [100, 182],
  succulent: [100, 198],
  wildflower: [100, 166],
  mushroom: [100, 190],
} satisfies Record<string, Point>

/** Stacked flat ellipses give the shadow a soft edge without a blur. */
export function GroundShadow({ rx }: { rx: number }) {
  return (
    <g fill="#24382b">
      <path d={cutEllipse(112, 231, rx + 16, 11, 21, 0.03)} opacity="0.1" />
      <path d={cutEllipse(110, 231, rx + 9, 9, 22, 0.03)} opacity="0.13" />
      <path d={cutEllipse(106, 231, rx + 2, 7, 23, 0.03)} opacity="0.2" />
    </g>
  )
}

/** Fern: round-bellied stoneware with moss creeping up one side. */
export function StonewarePot() {
  return (
    <>
      <GroundShadow rx={38} />
      <path
        className="ink"
        d="M60 183C52 196 52 213 67 229C79 236 122 236 134 229C148 213 149 197 140 183Z"
        fill="#a3a893"
      />
      <path
        d="M121 190C131 203 128 221 113 234C124 233 131 231 134 229C148 213 149 197 140 183Z"
        fill="#868c77"
      />
      <path d="M60 184C52 197 52 213 67 229L76 232C64 217 62 201 68 188Z" fill="#c0c4b0" />
      <path
        d="M54 206C62 201 70 209 79 206C88 203 92 210 101 209C110 208 113 203 121 206C129 209 138 203 146 206C146 209 145 212 144 215C135 211 129 216 121 213C113 210 108 217 100 216C91 215 88 210 79 213C70 216 62 209 55 213Z"
        fill="#8b937c"
        opacity="0.55"
      />
      <path
        d={closedPath([
          [146, 201],
          [139, 205],
          [135, 212],
          [128, 215],
          [126, 222],
          [118, 225],
          [113, 233],
          [124, 233],
          [134, 229],
          [142, 218],
        ])}
        fill="#6d8a52"
      />
      <path
        d={closedPath([
          [143, 207],
          [137, 213],
          [133, 219],
          [126, 226],
          [127, 231],
          [135, 226],
          [141, 217],
        ])}
        fill="#87a463"
      />
      <path d={cutEllipse(71, 224, 5, 2.6, 5, 0.2)} fill="#7f985f" />
      <g fill="#6f7d69">
        <ellipse cx="82" cy="196" rx="1.5" ry="1.1" />
        <ellipse cx="96" cy="201" rx="1.1" ry="0.9" />
        <ellipse cx="110" cy="198" rx="1.6" ry="1.2" />
        <ellipse cx="90" cy="224" rx="1.4" ry="1" />
        <ellipse cx="104" cy="227" rx="1.2" ry="0.9" />
      </g>
      <path className="ink" d={cutEllipse(100, 182, 42, 12.5, 31, 0.015)} fill="#c8cbb8" />
      <path d="M99 194.5C118 194 134 190 141.5 184C140 191 122 197 99 197Z" fill="#6f7d69" />
      <path d={cutEllipse(100, 181.5, 36, 9.6, 32, 0.015)} fill="#4d5a49" />
      <Soil at={[100, 183]} rx={34.5} ry={8} />
    </>
  )
}

/** Succulent: a low, wide bowl with a row of brushed leaf marks. */
export function LowBowl() {
  const marks = [58, 72, 86, 100, 114, 128, 142]
  return (
    <>
      <GroundShadow rx={50} />
      <path
        className="ink"
        d="M41 199C43 214 55 226 71 231C86 236 116 236 130 231C146 226 157 214 159 199Z"
        fill="#d9c6a4"
      />
      <path
        d="M133 206C130 218 122 228 109 235C118 235 125 233 130 231C146 226 157 214 159 199Z"
        fill="#b5a488"
      />
      <path d="M41 200C43 214 55 226 71 231C59 222 53 212 52 203Z" fill="#ebe0ca" />
      <g fill="#8a7a66">
        {marks.map((x, index) => {
          const drop = 217 + 5 * Math.sqrt(Math.max(0, 1 - ((x - 100) / 56) ** 2)) - 1
          const lean = index % 2 ? 2 : -1
          return (
            <path
              key={x}
              d={`M${x + lean} ${drop - 7}C${x + 4} ${drop - 3} ${x + 3} ${drop + 3} ${x} ${drop + 5}C${x - 3} ${drop + 2} ${x - 3} ${drop - 4} ${x + lean} ${drop - 7}Z`}
              opacity={x > 128 ? 0.75 : 0.55}
            />
          )
        })}
      </g>
      <path className="ink" d={cutEllipse(100, 198, 60, 16, 41, 0.012)} fill="#e9dabb" />
      <path d={cutEllipse(100, 197.5, 54, 13, 42, 0.012)} fill="#7f6d58" />
      <Soil at={[100, 199.5]} rx={52} ry={11.2} />
      <g>
        {(
          [
            [60, 201, 3.6, '#cfc8b8'],
            [70, 206, 3, '#aaa695'],
            [139, 200, 3.8, '#c4bcab'],
            [130, 206, 3, '#ded7c7'],
            [84, 208.5, 2.8, '#d8d1c0'],
            [114, 208.5, 3.2, '#aea998'],
            [52, 198, 2.6, '#a8a18f'],
            [147, 196, 2.6, '#a8a18f'],
          ] as const
        ).map(([x, y, r, fill]) => (
          <path key={x} d={cutEllipse(x, y, r, r * 0.72, x, 0.12)} fill={fill} />
        ))}
      </g>
    </>
  )
}

/** Wildflower: a tall terracotta pot with a chalky, weathered patch. */
export function TerracottaPot() {
  return (
    <>
      <GroundShadow rx={30} />
      <path
        className="ink"
        d="M69 176L78 229C86 236 114 236 122 229L131 176Z"
        fill="#b97d5f"
      />
      <path d="M113 178C114 200 111 220 105 234.5C112 234 119 232 122 229L131 176Z" fill="#975e45" />
      <path d="M69 178L78 229L86 232C80 214 77 196 77 180Z" fill="#cf9a7c" />
      <path
        d={closedPath([
          [84, 205],
          [94, 201],
          [104, 205],
          [107, 213],
          [101, 220],
          [103, 228],
          [94, 231],
          [86, 226],
          [88, 216],
        ])}
        fill="#cda78f"
        opacity="0.75"
      />
      <path d="M70 180C82 191 118 191 130 180L129 187C116 196 84 196 71 187Z" fill="#8f573f" opacity="0.7" />
      <path className="ink" d="M64.5 166L67.5 180C78 190 122 190 132.5 180L135.5 166Z" fill="#c98a68" />
      <path d="M118 176L117 186.5C124 185 130 183 132.5 180L135.5 166Z" fill="#a0664b" />
      <path d="M64.5 167L67.5 180L76 184C74 179 73 174 73 170Z" fill="#dcab8d" />
      <path className="ink" d={cutEllipse(100, 166, 36, 10.8, 51, 0.012)} fill="#dba684" />
      <path d={cutEllipse(100, 165.5, 30.5, 8, 52, 0.012)} fill="#6f4433" />
      <Soil at={[100, 167]} rx={29} ry={6.8} />
    </>
  )
}

/** Mushroom: a short piece of hollow log with bark, moss and a broken-off twig. */
export function HollowLog() {
  return (
    <>
      <GroundShadow rx={46} />
      <path className="ink" d="M57 206C48 204 41 200 35 194L41 187C47 193 53 196 60 197Z" fill="#7a5b41" />
      <path className="ink" d={cutEllipse(38, 190.5, 5, 3.6, 61, 0.05)} fill="#d9bc92" />
      <path d={cutEllipse(38, 190.5, 2.6, 1.8, 62, 0.05)} fill="#a98663" />
      <path
        className="ink"
        d="M51 190C49 203 54 215 49 229C61 239 140 240 151 228C146 216 152 203 149 190Z"
        fill="#8f6f52"
      />
      <path
        d="M122 200C127 212 121 224 124 236.5C136 235 146 232 151 228C146 216 152 203 149 190Z"
        fill="#6f543f"
      />
      <path d="M51 192C49 204 54 215 49 229L58 233C61 219 57 206 60 197Z" fill="#9c7b5d" />
      <g fill="#573f2f">
        <path d="M68 203C71 212 66 223 70 235L66 234.5C63 224 67 213 66 203Z" />
        <path d="M82 205C80 213 85 219 82 227C80 220 78 212 80 205Z" />
        <path d="M96 206C99 216 94 226 97 237L93 237C91 226 95 216 93 206Z" />
        <path d="M112 205C110 214 115 222 111 232C109 223 108 214 110 205Z" />
      </g>
      <g fill="#9c7b5d">
        <path d="M74 205C76 214 73 222 76 231C72 223 71 214 72 205Z" />
        <path d="M104 207C106 214 102 221 105 229C101 222 100 214 102 207Z" />
      </g>
      <path className="ink" d={cutEllipse(100, 190, 50, 14.5, 63, 0.03)} fill="#9b7a5a" />
      <path d={cutEllipse(100, 189.5, 46, 12.6, 64, 0.03)} fill="#dcc09a" />
      <path
        d="M100 201C122 201 141 197 145.5 189C143 183 134 180 128 179C137 184 140 189 133 193C124 198 112 199 100 199Z"
        fill="#bd9a74"
      />
      <path d={cutEllipse(99, 189.5, 37, 9.2, 65, 0.05)} fill="#4a372f" />
      <Soil at={[99, 191]} rx={35.5} ry={7.8} />
      <path
        d={closedPath([
          [122, 200],
          [132, 197],
          [142, 192],
          [150, 188],
          [152, 195],
          [148, 204],
          [143, 201],
          [139, 210],
          [133, 204],
          [127, 207],
        ])}
        fill="#6b8a4e"
      />
      <path
        d={closedPath([
          [126, 200],
          [134, 197],
          [143, 192],
          [149, 189],
          [150, 194],
          [143, 198],
          [136, 201],
          [130, 203],
        ])}
        fill="#8fae66"
      />
    </>
  )
}
