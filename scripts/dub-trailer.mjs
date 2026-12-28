// Dubs the Hindi trailer into other languages with Sarvam Content Studio.
// Costs about Rs 10 a language. Needs ffmpeg.
//   node --env-file=.env.local scripts/dub-trailer.mjs trailer.mp4 ta-IN te-IN bn-IN
import { execFileSync } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";

const [source, ...languages] = process.argv.slice(2);
if (!source || languages.length === 0)
  throw new Error("Give a video file and at least one language code");

async function dubbing(method, path, body) {
  const response = await fetch(`https://api.sarvam.ai/dubbing${path}`, {
    method,
    headers: {
      "api-subscription-key": process.env.SARVAM_API_KEY,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok)
    throw new Error(`${response.status}: ${await response.text()}`);
  return (await response.json()).data;
}

const job = await dubbing("POST", "/jobs", {
  src_lang: "hi-IN",
  target_langs: languages,
  export_options: ["video"],
  voice_cloning: true, // Rao and Meera keep their own voices.
  num_speakers: 2,
  register: "modern-colloquial",
  job_name: "kahani-trailer",
});
const upload = await fetch(job.upload_url, {
  method: "PUT",
  headers: { "Content-Type": "video/mp4", "x-ms-blob-type": "BlockBlob" },
  body: await readFile(source),
});
if (!upload.ok) throw new Error(`Upload returned ${upload.status}`);
await dubbing("POST", `/jobs/${job.job_id}/start`, {});

let live;
do {
  await new Promise((resolve) => setTimeout(resolve, 5_000));
  live = await dubbing("GET", `/jobs/${job.job_id}/live-status`);
  console.log(live.current_step_label, live.progress);
  if (["failed", "deleted"].includes(live.status))
    throw new Error(live.error_message ?? live.status);
} while (!["completed", "partial_failure"].includes(live.status));

// One language comes back as `export`, more than one as `exports`.
for (const dub of live.exports ?? [live.export]) {
  if (!dub.dubbed_video_url) {
    console.error(`No dub for ${dub.target_language}`);
    continue;
  }
  const video = await fetch(dub.dubbed_video_url);
  const temporary = `trailer-${dub.target_language}.mp4`;
  await writeFile(temporary, Buffer.from(await video.arrayBuffer()));
  const sound = `public/trailer/${dub.target_language}.mp3`;
  execFileSync("ffmpeg", [
    ...["-v", "error", "-y", "-i", temporary],
    ...["-vn", "-ac", "1", "-b:a", "96k", sound],
  ]);
  await rm(temporary);
  console.log(`Saved ${sound}`);
}
