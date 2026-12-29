/**
 * The people of the story, drawn from the waist up in a 320 x 440 box.
 *
 * They are puppets: the CSS in globals.css moves them. `--mouth` (0 to 1) is how
 * loud the voice is right now, `--gaze` (-1 to 1) is where the eyes look.
 */
import type { Emotion } from "@/lib/sarvam";
import type { Character } from "@/lib/story";

export type Mood = Emotion | "calm";
export type Person = Character | "savita";

/** Turn of the brows in degrees (inner end down is positive) and their lift. */
export const BROWS: Record<Mood, [left: number, right: number, lift: number]> =
  {
    calm: [0, 0, 0],
    happy: [-3, -3, -5],
    sad: [-16, -16, -1],
    angry: [15, 15, 5],
    fear: [-15, -15, -7],
    confused: [-10, 9, -3],
    lust: [-3, 6, -2],
    whisper: [6, 6, 2],
    shout: [18, 18, 4],
  };

/** How far the upper lids hang. Below zero opens the eyes wide. */
export const LIDS: Partial<Record<Mood, number>> = {
  happy: 0.22,
  sad: 0.3,
  angry: 0.2,
  fear: -0.18,
  confused: 0.08,
  whisper: 0.32,
  shout: -0.08,
};

const LIPS: Record<"smile" | "flat" | "down" | "press", string> = {
  smile: "M-19 -3C-9 9 9 9 19 -3",
  flat: "M-15 0C-6 3 6 3 15 0",
  down: "M-15 5C-7 -4 7 -4 15 5",
  press: "M-13 1L13 -1",
};
const lipsFor = (mood: Mood) =>
  mood === "happy" || mood === "lust"
    ? LIPS.smile
    : mood === "sad" || mood === "fear"
      ? LIPS.down
      : mood === "angry" || mood === "shout"
        ? LIPS.press
        : LIPS.flat;

type Rig = {
  mood: Mood;
  skin: string;
  shade: string;
  lip: string;
  eyes: { x: number; y: number; size: number; lash?: boolean };
  brow: { y: number; width: number; colour: string };
  mouth: { y: number; size: number };
};

/** Eyes, brows and mouth, the parts that act. */
function Face({ mood, skin, shade, lip, eyes, brow, mouth }: Rig) {
  const [left, right, lift] = BROWS[mood];
  const lid = LIDS[mood] ?? 0.05;
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${160 + side * eyes.x} ${eyes.y})`}>
          <g transform={`scale(${eyes.size * -side} ${eyes.size})`}>
            <g style={{ transform: `scaleY(${1 - lid})` }} className="fig-eye">
              <path
                d="M-16 1C-9 -11 8 -11 16 -1C9 9 -8 10 -16 1Z"
                fill="#fff8ea"
              />
              <g className="fig-gaze" transform={`scale(${-side} 1)`}>
                <g className="fig-iris">
                  <circle r="7.4" fill="#3a1f12" />
                  <circle r="3.6" fill="#120a06" />
                  <circle cx="2.4" cy="-2.6" r="1.9" fill="#fff8ea" />
                </g>
              </g>
              <path
                d="M-17 2C-9 -12 8 -12 17 -1"
                fill="none"
                stroke="#1d120c"
                strokeWidth={eyes.lash ? 4 : 3}
                strokeLinecap="round"
              />
              {eyes.lash && (
                <path
                  d="M-15 -1L-21 -6"
                  stroke="#1d120c"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              )}
            </g>
            <path
              className="fig-lid"
              d="M-18 2C-10 -14 9 -14 18 -1C10 11 -9 12 -18 2Z"
              fill={skin}
            />
            <path
              className="fig-lid"
              d="M-17 3C-8 10 8 10 17 1"
              fill="none"
              stroke="#1d120c"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        </g>
      ))}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${160 + side * eyes.x} ${brow.y})`}>
          <path
            className="fig-brow"
            style={{
              transform: `translateY(${lift}px) rotate(${side === -1 ? left : -right}deg)`,
            }}
            d={
              side === -1
                ? "M-19 3C-10 -6 6 -6 16 0"
                : "M19 3C10 -6 -6 -6 -16 0"
            }
            fill="none"
            stroke={brow.colour}
            strokeWidth={brow.width}
            strokeLinecap="round"
          />
        </g>
      ))}
      <g transform={`translate(160 ${mouth.y}) scale(${mouth.size})`}>
        <g className="fig-rest">
          <path
            d={lipsFor(mood)}
            fill="none"
            stroke={lip}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M-7 12C-3 14 3 14 7 12"
            fill="none"
            stroke={shade}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <g className="fig-talk">
          <path
            d="M-17 0C-10 -7 10 -7 17 0C13 17 -13 17 -17 0Z"
            fill="#431410"
          />
          <path
            d="M-11 -2C-6 -5 6 -5 11 -2L10 2C5 4 -5 4 -10 2Z"
            fill="#fff8ea"
          />
          <path d="M-9 10C-4 6 4 6 9 10C5 14 -5 14 -9 10Z" fill="#b5483d" />
          <path
            d="M-17 0C-10 -7 10 -7 17 0C13 17 -13 17 -17 0Z"
            fill="none"
            stroke={lip}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </>
  );
}

function Rao({ mood }: { mood: Mood }) {
  const skin = "#a2673e";
  const shade = "#844d2b";
  return (
    <>
      <g className="fig-body">
        <path
          d="M160 250C108 252 36 262 14 316C0 352 -4 400 -8 450H328C324 400 320 352 306 316C284 262 212 252 160 250Z"
          fill="#b89458"
        />
        <path
          d="M230 258C270 268 296 288 306 316C320 352 324 400 328 450H262C268 380 262 310 230 258Z"
          fill="#9a7840"
        />
        <path
          d="M48 330C44 370 44 410 46 450"
          stroke="#8a6a36"
          strokeWidth="4"
          fill="none"
        />
        <path d="M160 296V450" stroke="#8a6a36" strokeWidth="4" />
        {[330, 372, 414].map((y) => (
          <circle key={y} cx="168" cy={y} r="4.5" fill="#e6c26a" />
        ))}
        <path
          d="M72 344H132V398L102 410L72 398Z"
          fill="#a98448"
          stroke="#8a6a36"
          strokeWidth="3"
        />
        <path
          d="M72 344H132V358H72Z"
          fill="#c5a267"
          stroke="#8a6a36"
          strokeWidth="3"
        />
        <path d="M196 344H252V358H196Z" fill="#1d140c" />
        <path
          d="M204 351H244"
          stroke="#f3e6c8"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M34 286L92 262L100 278L42 306Z" fill="#7b2318" />
        <path d="M286 286L228 262L220 278L278 306Z" fill="#661a11" />
        {[0, 1].map((n) => (
          <g key={n} fill="#e6c26a">
            <circle cx={58 + n * 18} cy={288 - n * 8} r="4.5" />
            <circle cx={262 - n * 18} cy={288 - n * 8} r="4.5" />
          </g>
        ))}
        {/* Whistle cord */}
        <path
          d="M44 300C60 340 88 346 100 346"
          stroke="#7b2318"
          strokeWidth="5"
          fill="none"
        />
      </g>
      <g className="fig-head">
        <path d="M126 200V262C132 286 188 286 194 262V200Z" fill={shade} />
        <path
          d="M160 300L112 250L128 238L160 270L192 238L208 250Z"
          fill="#cba96c"
          stroke="#8a6a36"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="97" cy="160" rx="11" ry="19" fill={shade} />
        <ellipse cx="223" cy="160" rx="11" ry="19" fill={shade} />
        <path
          d="M160 76C112 76 98 104 99 148C100 190 108 218 134 234C150 243 170 243 186 234C212 218 220 190 221 148C222 104 208 76 160 76Z"
          fill={skin}
        />
        <path
          d="M200 88C216 102 222 122 221 148C220 190 212 218 186 234C176 240 166 241 158 241C188 224 204 188 203 150C203 124 202 104 200 88Z"
          fill={shade}
        />
        {/* Grey at the temples */}
        <path d="M99 104L98 158C108 152 111 134 111 112Z" fill="#6f675e" />
        <path d="M221 104L222 158C212 152 209 134 209 112Z" fill="#544d46" />
        <path
          d="M122 172C128 177 140 177 147 172M173 172C180 177 192 177 198 172"
          stroke={shade}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <Face
          mood={mood}
          skin={skin}
          shade={shade}
          lip="#6d3420"
          eyes={{ x: 26, y: 158, size: 0.84 }}
          brow={{ y: 141, width: 9, colour: "#2a211b" }}
          mouth={{ y: 219, size: 0.92 }}
        />
        <path
          d="M157 152C154 168 143 180 146 188C152 196 168 196 175 188C177 181 168 170 165 158Z"
          fill={shade}
        />
        <g className="fig-moustache">
          <path
            d="M160 197C147 186 124 190 106 208C100 213 93 207 92 198C90 222 118 226 137 217C149 212 156 208 160 206C164 208 171 212 183 217C202 226 230 222 228 198C227 207 220 213 214 208C196 190 173 186 160 197Z"
            fill="#241a15"
          />
          <path
            d="M112 210C124 200 140 196 152 200M208 210C196 200 180 196 168 200"
            stroke="#5c524a"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
        {/* Peaked cap */}
        <path
          d="M80 82C70 42 112 16 160 16C208 16 250 42 240 82C236 98 84 98 80 82Z"
          fill="#c5a267"
        />
        <path
          d="M196 20C236 30 248 54 240 82C238 90 216 94 190 95C214 78 216 46 196 20Z"
          fill="#a98448"
        />
        <path
          d="M91 84C114 98 206 98 229 84L226 110C204 121 116 121 94 110Z"
          fill="#7b2318"
        />
        <path
          d="M95 108C118 119 202 119 225 108C232 124 210 138 160 138C110 138 88 124 95 108Z"
          fill="#1d140c"
        />
        <path
          d="M112 122C132 129 160 130 176 129"
          stroke="#5e5147"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="160" cy="84" r="14" fill="#e6b93f" />
        <circle
          cx="160"
          cy="84"
          r="6.5"
          fill="none"
          stroke="#7b2318"
          strokeWidth="3"
        />
      </g>
    </>
  );
}

function Meera({ mood, thread }: { mood: Mood; thread?: boolean }) {
  const skin = "#cf9365";
  const shade = "#b37548";
  return (
    <>
      <g className="fig-body">
        <path
          d="M160 246C118 248 72 262 54 306L40 450H280L266 306C248 262 202 248 160 246Z"
          fill="#1f6660"
        />
        <path
          d="M206 254C238 262 258 282 266 306L280 450H226C232 380 230 306 206 254Z"
          fill="#164e4a"
        />
        {[0, 1, 2, 3].flatMap((row) =>
          [0, 1, 2].map((n) => (
            <path
              key={`${row}-${n}`}
              transform={`translate(${128 + n * 32 + (row % 2) * 16} ${322 + row * 32})`}
              d="M0 -6C4 -2 4 2 0 7C-4 2 -4 -2 0 -6Z"
              fill="#8fc0b2"
            />
          )),
        )}
        <path
          d="M70 206C32 262 14 350 8 450H96C92 380 98 318 118 262L104 206Z"
          fill="#e2a121"
        />
        <path
          d="M250 206C288 262 306 350 312 450H236C240 380 226 318 202 262L216 206Z"
          fill="#c58713"
        />
      </g>
      <g className="fig-head">
        <path
          d="M160 32C94 32 70 84 72 142C73 192 66 214 56 236L108 262H212L264 236C254 214 247 192 248 142C250 84 226 32 160 32Z"
          fill="#a9690c"
        />
        <path
          d="M160 54C110 54 92 94 94 146C96 184 104 210 114 226H206C216 210 224 184 226 146C228 94 210 54 160 54Z"
          fill="#241510"
        />
        <path
          d="M138 196V246C138 262 160 292 160 292C160 292 182 262 182 246V196Z"
          fill={shade}
        />
        <path
          d="M132 246L160 294L188 246"
          stroke="#e6b93f"
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
        <path
          d="M160 72C122 72 107 102 109 142C111 182 134 219 160 221C186 219 209 182 211 142C213 102 198 72 160 72Z"
          fill={skin}
        />
        <path
          d="M186 80C204 94 212 116 211 142C209 182 186 219 160 221C184 200 196 168 195 134C195 112 192 94 186 80Z"
          fill={shade}
        />
        <ellipse cx="126" cy="172" rx="11" ry="7" fill="#d9805c" opacity=".5" />
        <ellipse
          cx="194"
          cy="172"
          rx="10"
          ry="7"
          fill="#c0623f"
          opacity=".45"
        />
        <Face
          mood={mood}
          skin={skin}
          shade={shade}
          lip="#a3392c"
          eyes={{ x: 24.5, y: 148, size: 1, lash: true }}
          brow={{ y: 127, width: 5, colour: "#241510" }}
          mouth={{ y: 197, size: 0.8 }}
        />
        <path
          d="M158 150C157 163 151 170 153 175C157 180 165 179 169 175"
          stroke={shade}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="151" cy="173" r="2.6" fill="#f0c95a" />
        <circle cx="160" cy="112" r="4.6" fill="#8c1f14" />
        <path
          d="M160 64C126 64 104 94 104 152C112 128 138 112 160 82C182 112 208 128 216 152C216 94 194 64 160 64Z"
          fill="#33201a"
        />
        <path d="M160 66V84" stroke="#b37548" strokeWidth="3" />
        {[108, 212].map((x) => (
          <g key={x} className="fig-jhumka">
            <circle cx={x} cy="178" r="4" fill="#f0c95a" />
            <path
              d={`M${x - 9} 196C${x - 8} 184 ${x + 8} 184 ${x + 9} 196Z`}
              fill="#e6b93f"
            />
            <circle cx={x} cy="200" r="3" fill="#8c1f14" />
          </g>
        ))}
        {/* Dupatta over the head */}
        <path
          d="M160 30C92 30 66 84 68 142C69 194 58 218 46 240L108 268C102 236 90 190 90 144C90 92 114 54 160 54C206 54 230 92 230 144C230 190 218 236 212 268L274 240C262 218 251 194 252 142C254 84 228 30 160 30Z"
          fill="#e2a121"
        />
        <path
          d="M92 144C92 94 116 57 160 57C204 57 228 94 228 144"
          stroke="#8c1f14"
          strokeWidth="4"
          strokeDasharray="1 11"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <g className="fig-body">
        <path
          d="M62 262C48 310 40 380 38 450M92 270C76 320 70 390 68 450"
          stroke="#c58713"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M256 262C268 310 276 380 278 450"
          stroke="#a9690c"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M108 276C94 322 88 384 92 446"
          stroke="#8c1f14"
          strokeWidth="4"
          strokeDasharray="1 11"
          strokeLinecap="round"
          fill="none"
        />
        {/* The clue that the player can find on her */}
        {thread && (
          <path
            className="fig-thread"
            d="M50 330C62 322 56 346 70 340C82 334 72 358 86 354"
            stroke="#d3230f"
            strokeWidth="4.5"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {/* Her hands hold the ends together */}
        <path
          d="M118 402C122 388 146 380 164 386C186 380 204 392 204 408C206 424 192 434 172 432C150 438 120 428 118 402Z"
          fill={skin}
        />
        <path
          d="M134 396C142 392 150 392 156 396M132 410C142 406 152 406 158 410M172 394C182 392 190 396 194 402M172 410C182 408 190 410 196 416"
          stroke={shade}
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M112 416C110 402 116 392 124 388L130 430C122 430 114 426 112 416Z"
          fill="#a3392c"
        />
        <path
          d="M208 418C212 404 206 394 198 390L192 430C200 432 206 428 208 418Z"
          fill="#a3392c"
        />
      </g>
    </>
  );
}

function Chotu({ mood }: { mood: Mood }) {
  const skin = "#8d5834";
  const shade = "#6f4123";
  return (
    <>
      <defs>
        <pattern
          id="shirt"
          width="34"
          height="34"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0H34V34H0Z" fill="#e9efe2" />
          <path d="M0 0H15V34H0Z" fill="#4c8a6a" opacity=".55" />
          <path d="M0 0H34V15H0Z" fill="#4c8a6a" opacity=".55" />
        </pattern>
        <pattern
          id="gamcha"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(18)"
        >
          <path d="M0 0H16V16H0Z" fill="#f7ead2" />
          <path d="M0 0H7V16H0Z" fill="#c23a22" opacity=".6" />
          <path d="M0 0H16V7H0Z" fill="#c23a22" opacity=".6" />
        </pattern>
      </defs>
      <g className="fig-body">
        <path
          d="M160 250C122 252 86 260 70 296C60 330 56 390 54 450H266C264 390 260 330 250 296C234 260 198 252 160 250Z"
          fill="url(#shirt)"
        />
        <path
          d="M214 258C236 266 246 280 250 296C260 330 264 390 266 450H226C230 380 230 310 214 258Z"
          fill="#1d3a2c"
          opacity=".2"
        />
        <path
          d="M84 330C80 370 78 410 78 450"
          stroke="#2f6a4e"
          strokeWidth="4"
          fill="none"
        />
      </g>
      <g className="fig-head">
        <path d="M138 200V262C144 280 176 280 182 262V200Z" fill={shade} />
        <path
          d="M103 134C86 128 80 146 86 164C91 180 103 184 110 178Z"
          fill={skin}
        />
        <path
          d="M100 146C94 146 94 160 101 168"
          stroke={shade}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M217 134C234 128 240 146 234 164C229 180 217 184 210 178Z"
          fill={shade}
        />
        <path
          d="M160 78C120 78 106 108 108 148C110 190 136 224 160 225C184 224 210 190 212 148C214 108 200 78 160 78Z"
          fill={skin}
        />
        <path
          d="M190 88C206 102 213 122 212 148C210 190 184 224 160 225C184 206 197 174 197 142C197 120 195 102 190 88Z"
          fill={shade}
        />
        <Face
          mood={mood}
          skin={skin}
          shade={shade}
          lip="#5e2a1b"
          eyes={{ x: 25, y: 152, size: 0.96 }}
          brow={{ y: 131, width: 6.5, colour: "#1b120d" }}
          mouth={{ y: 200, size: 0.98 }}
        />
        <path
          d="M158 154C156 166 148 174 151 179C156 184 166 184 171 179"
          stroke={shade}
          strokeWidth="4.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M104 144C92 92 118 56 160 56C166 42 188 36 204 48C196 49 193 53 194 60C222 70 230 106 216 144C213 128 208 118 201 108C192 114 180 116 168 112C172 108 174 104 174 100C160 112 140 114 124 108C114 116 108 128 104 144Z"
          fill="#1b120d"
        />
        <path
          d="M126 86C136 74 150 68 164 68M182 72C194 76 202 84 206 94"
          stroke="#4a362b"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <g className="fig-body">
        <path
          d="M112 246C132 272 188 272 208 246L226 262C222 276 214 286 206 292L212 380L176 386L172 304C142 308 112 294 96 264Z"
          fill="url(#gamcha)"
        />
        <path d="M176 386L212 380L213 394L178 400Z" fill="#c23a22" />
        <path
          d="M112 246C132 272 188 272 208 246"
          stroke="#8f2a18"
          strokeWidth="3"
          fill="none"
          opacity=".5"
        />
        {/* Rolled sleeve and forearm */}
        <path d="M204 404L238 306L272 326L244 408Z" fill={shade} />
        <path
          d="M190 366C204 356 226 360 238 372L228 418L182 410Z"
          fill="url(#shirt)"
          stroke="#2f6a4e"
          strokeWidth="3"
        />
        {/* Kettle of chai */}
        <g className="fig-kettle">
          <path
            className="fig-steam"
            d="M322 316C314 304 330 296 322 282C316 272 328 264 324 252"
            stroke="#fffaf0"
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M226 356C224 312 298 312 296 356"
            stroke="#4b3a2c"
            strokeWidth="8"
            fill="none"
          />
          <path
            d="M288 392C308 388 306 356 326 340L334 348C322 366 324 404 292 420Z"
            fill="#9aa6a4"
          />
          <path
            d="M212 430C206 390 222 364 260 362C298 364 314 390 308 430C306 446 214 446 212 430Z"
            fill="#c9d2cf"
          />
          <path
            d="M276 364C300 370 313 392 308 430C306 440 286 443 262 443C286 430 294 392 276 364Z"
            fill="#9aa6a4"
          />
          <path d="M236 366C244 356 276 356 284 366Z" fill="#7c8886" />
          <circle cx="260" cy="354" r="6" fill="#4b3a2c" />
          <path
            d="M228 392C226 402 226 414 229 424"
            stroke="#f7fbf8"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {/* His hand on the handle */}
          <path
            d="M238 306C246 298 276 298 284 308C288 318 284 330 276 332C264 336 250 336 242 330C234 324 232 314 238 306Z"
            fill={skin}
          />
          <path
            d="M250 314V330M262 314V332M274 314V330"
            stroke={shade}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      </g>
    </>
  );
}

/** Savita, who answers the phone in the control room. */
function Savita({ mood }: { mood: Mood }) {
  const skin = "#b97b4e";
  const shade = "#985d35";
  return (
    <>
      <g className="fig-body">
        <path
          d="M160 250C112 252 66 266 50 312L38 450H282L270 312C254 266 208 252 160 250Z"
          fill="#e9dfc9"
        />
        <path
          d="M92 262C70 300 60 380 58 450H232C214 372 172 300 128 254C114 256 102 258 92 262Z"
          fill="#33478a"
        />
        <path
          d="M128 254C172 300 214 372 232 450"
          stroke="#e6b93f"
          strokeWidth="7"
          fill="none"
        />
      </g>
      <g className="fig-head">
        <circle cx="160" cy="46" r="26" fill="#241a16" />
        <path
          d="M160 52C108 52 92 92 96 150C98 176 104 190 112 200H208C216 190 222 176 224 150C228 92 212 52 160 52Z"
          fill="#241a16"
        />
        <path d="M138 198V262C146 280 174 280 182 262V198Z" fill={shade} />
        <path
          d="M160 76C120 76 107 106 109 146C111 186 134 222 160 224C186 222 209 186 211 146C213 106 200 76 160 76Z"
          fill={skin}
        />
        <path
          d="M188 86C205 100 212 120 211 146C209 186 186 222 160 224C184 204 196 172 196 140C196 118 193 100 188 86Z"
          fill={shade}
        />
        <Face
          mood={mood}
          skin={skin}
          shade={shade}
          lip="#9a3a2c"
          eyes={{ x: 24.5, y: 150, size: 0.94, lash: true }}
          brow={{ y: 130, width: 5.5, colour: "#241a16" }}
          mouth={{ y: 200, size: 0.84 }}
        />
        <path
          d="M158 152C157 166 150 173 153 178C157 182 165 182 169 178"
          stroke={shade}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M160 68C124 66 104 98 104 146C114 118 134 102 188 90C202 104 212 122 216 146C218 98 196 68 160 68Z"
          fill="#3a2a23"
        />
        <circle cx="160" cy="116" r="4.4" fill="#8c1f14" />
        <g fill="none" stroke="#2b3036" strokeLinecap="round">
          <path
            d="M98 150C92 76 124 42 160 42C196 42 228 76 222 150"
            strokeWidth="8"
          />
          <path d="M100 170C100 206 124 214 138 212" strokeWidth="5" />
        </g>
        <rect x="86" y="138" width="22" height="42" rx="11" fill="#2b3036" />
        <rect x="212" y="138" width="22" height="42" rx="11" fill="#2b3036" />
        <rect x="132" y="206" width="16" height="11" rx="5.5" fill="#2b3036" />
      </g>
    </>
  );
}

/** Goes inside an <svg>. Size and place come from the parent. */
export function Figure({
  id,
  mood = "calm",
  speaking = false,
  thread,
}: {
  id: Person;
  mood?: Mood;
  speaking?: boolean;
  thread?: boolean;
}) {
  return (
    <g className="fig" data-who={id} data-speaking={speaking || undefined}>
      {id === "rao" && <Rao mood={mood} />}
      {id === "meera" && <Meera mood={mood} thread={thread} />}
      {id === "chotu" && <Chotu mood={mood} />}
      {id === "savita" && <Savita mood={mood} />}
    </g>
  );
}
