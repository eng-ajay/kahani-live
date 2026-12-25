/**
 * The four people of Blackout as silhouettes.
 *
 * Contract (the scene depends on it):
 * - Each figure is drawn in a 200 x 500 box, standing on y = 490, facing LEFT.
 * - Shapes set no colour. The parent <g> sets `fill` and `stroke`.
 *   Closed shapes use stroke="none"; open strokes (stick, handle) use fill="none".
 */
export type FigureId = "nirmal" | "hemlata" | "prabir" | "haripada";

export const FIGURE_BOX = { width: 200, height: 500, floor: 490 } as const;

export function isFigureId(id: string): id is FigureId {
  return id === "nirmal" || id === "hemlata" || id === "prabir" || id === "haripada";
}

export function Figure({ id }: { id: FigureId }) {
  switch (id) {
    case "haripada":
      return (
        <g transform="translate(200 0) scale(-1 1)">
          <path
            stroke="none"
            d="M104 62 C118 53 136 61 139 80 L142 91 L148 101 L141 105 L142 111 L137 121 C131 125 127 125 125 129 L127 141 C141 151 147 171 145 197 C143 240 139 270 137 292 L141 382 L139 470 L153 482 L153 490 L121 490 L123 402 L113 332 L105 402 L101 470 L109 482 L109 490 L79 490 L83 402 C81 342 79 302 81 272 C70 232 61 182 78 141 C84 121 94 113 100 107 C93 92 94 72 104 62 Z"
          />
          <path stroke="none" d="M110 146 C130 152 152 202 172 246 L163 254 C147 222 128 192 106 178 Z" />
          <path fill="none" strokeLinecap="round" strokeWidth="5.5" d="M166 232 L178 490" />
          <circle stroke="none" cx="166" cy="231" r="5" />
        </g>
      );
    case "hemlata":
      return (
        <g>
          <path
            stroke="none"
            d="M96 40 C78 40 66 54 66 72 L62 84 L57 92 L64 95 L64 101 L69 108 C73 112 76 113 76 119 C62 127 56 151 58 181 C60 221 56 251 54 291 C50 361 46 431 38 487 L152 490 C147 421 144 341 142 281 C146 221 148 161 138 125 C136 91 126 40 96 40 Z"
          />
          <path stroke="none" d="M136 122 C160 180 164 262 157 334 L143 322 C147 252 147 192 131 140 Z" />
        </g>
      );
    case "prabir":
      return (
        <g>
          <path
            stroke="none"
            d="M104 44 C86 35 69 45 70 62 L68 76 L60 88 L67 92 L66 98 L72 108 C78 112 80 114 80 120 L66 131 C58 161 58 201 62 241 L60 301 L74 303 L70 401 L66 470 L50 482 L50 490 L90 490 L96 401 L104 321 L112 401 L116 470 L104 482 L104 490 L142 490 L140 401 L138 303 L150 301 C152 241 150 181 142 137 C132 123 124 119 122 113 C130 97 128 56 104 44 Z"
          />
          <path stroke="none" d="M132 138 C160 170 170 212 161 242 L128 264 L119 251 L144 231 C148 205 140 177 121 160 Z" />
        </g>
      );
    case "nirmal":
      return (
        <g>
          <path
            stroke="none"
            d="M100 40 C84 38 72 48 72 64 L70 78 L63 90 L70 94 L70 100 L74 110 C80 114 82 116 82 122 L68 133 C60 171 60 241 62 331 L76 333 L74 411 L70 470 L54 482 L54 490 L94 490 L98 411 L104 341 L110 411 L114 470 L102 482 L102 490 L140 490 L138 411 L136 333 L148 331 C150 251 148 181 140 139 C130 125 124 121 122 115 C130 97 126 44 100 40 Z"
          />
          <path stroke="none" d="M86 146 C72 190 63 240 59 288 L73 291 C79 251 89 201 102 162 Z" />
          <path stroke="none" d="M34 296 h52 a5 5 0 0 1 5 5 v26 a5 5 0 0 1 -5 5 h-52 a5 5 0 0 1 -5 -5 v-26 a5 5 0 0 1 5 -5 Z" />
          <path fill="none" strokeWidth="4" d="M46 296 q14 -18 28 0" />
        </g>
      );
  }
}
