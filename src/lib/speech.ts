"use client";

import type { TranscriptLine } from "@/types/lesson";

export type VoiceGender = "male" | "female";

export interface SpeakTextOptions {
  rate?: number;
  gender?: VoiceGender;
  lang?: string;
  pitch?: number;
  voice?: SpeechSynthesisVoice | null;
  onEnd?: () => void;
  onError?: () => void;
  cancelExisting?: boolean;
}

export interface SpeakerVoiceAssignment {
  speaker: string;
  speakerIndex: number;
  gender: VoiceGender;
  voice: SpeechSynthesisVoice | null;
  pitch: number;
  rateOffset: number;
}

export interface DialoguePlaybackController {
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setRate: (rate: number) => void;
  isPaused: () => boolean;
}

export interface PlayDialogueOptions {
  baseRate?: number;
  startIndex?: number;
  pauseBetweenMs?: number;
  onLineStart?: (index: number, assignment: SpeakerVoiceAssignment) => void;
  onComplete?: () => void;
  onError?: () => void;
}

const FEMALE_VOICE_PRIORITY = [
  "samantha",
  "google us english",
  "microsoft zira",
  "microsoft aria",
  "karen",
  "victoria",
  "moira",
  "tessa",
  "fiona",
  "female",
];

const MALE_VOICE_PRIORITY = [
  "daniel",
  "alex",
  "google uk english male",
  "microsoft david",
  "microsoft mark",
  "microsoft guy",
  "aaron",
  "fred",
  "male",
];

interface VoicePoolSlot {
  gender: VoiceGender;
  keywords: string[];
  preferredPitch: number;
}

const MULTI_SPEAKER_SLOTS: VoicePoolSlot[] = [
  {
    // Slot 1: Female A
    gender: "female",
    keywords: [
      "samantha",
      "microsoft aria",
      "google us english",
      "victoria",
      "female",
    ],
    preferredPitch: 1.1,
  },
  {
    // Slot 2: Male A
    gender: "male",
    keywords: [
      "daniel",
      "microsoft david",
      "google uk english male",
      "fred",
      "male",
    ],
    preferredPitch: 0.85,
  },
  {
    // Slot 3: Female B / Accent B
    gender: "female",
    keywords: [
      "karen",
      "moira",
      "microsoft zira",
      "google uk english female",
      "tessa",
      "fiona",
      "female",
    ],
    preferredPitch: 1.2,
  },
  {
    // Slot 4: Male B / Accent B
    gender: "male",
    keywords: [
      "alex",
      "microsoft mark",
      "microsoft guy",
      "aaron",
      "male",
    ],
    preferredPitch: 0.78,
  },
];

// Guaranteed distinct pitch & rate offsets when device only has 1–2 voices installed
const FALLBACK_PITCHES = [1.12, 0.84, 1.24, 0.75, 1.05, 0.92];
const FALLBACK_RATE_OFFSETS = [0, -0.04, 0.04, -0.03, 0.03, -0.02];

const PREFERRED_ENGLISH_LANGS = ["en-us", "en-gb", "en-au"];

const FEMALE_NAME_HINTS = new Set([
  "maya",
  "sarah",
  "emma",
  "anna",
  "lisa",
  "amy",
  "emily",
  "rachel",
  "sophia",
  "olivia",
  "mia",
  "grace",
  "claire",
  "hannah",
  "chloe",
  "julia",
  "elena",
  "nina",
  "kate",
  "laura",
  "maria",
  "jennifer",
  "jessica",
  "ashley",
  "megan",
  "waitress",
  "receptionist",
  "hostess",
  "woman",
  "girl",
  "mother",
  "mom",
  "sister",
  "aunt",
  "su",
  "may",
  "hnin",
  "thuzar",
  "aye",
  "phyu",
  "nandar",
  "wint",
  "shwe",
  "person a",
  "speaker a",
]);

const MALE_NAME_HINTS = new Set([
  "david",
  "alex",
  "john",
  "mike",
  "michael",
  "tom",
  "mark",
  "daniel",
  "james",
  "chris",
  "ben",
  "sam",
  "ryan",
  "kevin",
  "paul",
  "liam",
  "noah",
  "ethan",
  "lucas",
  "jack",
  "adam",
  "eric",
  "peter",
  "robert",
  "waiter",
  "man",
  "boy",
  "father",
  "dad",
  "brother",
  "uncle",
  "kyaw",
  "min",
  "aung",
  "ko",
  "tun",
  "zaw",
  "htet",
  "myo",
  "lin",
  "person b",
  "speaker b",
]);

let cachedVoices: SpeechSynthesisVoice[] = [];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Waits cleanly for window.speechSynthesis.getVoices(), handling the
 * asynchronous `voiceschanged` event with a safe timeout fallback.
 */
export function getAvailableVoices(timeoutMs = 600): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }

  const synth = window.speechSynthesis;
  const immediate = synth.getVoices();
  if (immediate && immediate.length > 0) {
    cachedVoices = immediate;
    return Promise.resolve(immediate);
  }

  if (cachedVoices.length > 0) {
    return Promise.resolve(cachedVoices);
  }

  return new Promise((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", handleVoicesChanged);
      const voices = synth.getVoices();
      if (voices && voices.length > 0) {
        cachedVoices = voices;
      }
      resolve(voices || []);
    };

    const handleVoicesChanged = () => {
      finish();
    };

    synth.addEventListener?.("voiceschanged", handleVoicesChanged);
    window.setTimeout(finish, timeoutMs);
  });
}

function getEnglishVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const preferred = voices.filter((v) =>
    PREFERRED_ENGLISH_LANGS.includes(v.lang.toLowerCase().replace("_", "-"))
  );
  if (preferred.length > 0) return preferred;

  return voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
}

function findPriorityVoice(
  englishVoices: SpeechSynthesisVoice[],
  priorityList: string[],
  excludeVoiceURIs?: Set<string>
): SpeechSynthesisVoice | null {
  for (const keyword of priorityList) {
    const match = englishVoices.find((v) => {
      if (excludeVoiceURIs && excludeVoiceURIs.has(v.voiceURI)) return false;
      const lower = v.name.toLowerCase();
      if (keyword === "male" && lower.includes("female")) return false;
      return lower.includes(keyword);
    });
    if (match) return match;
  }
  return null;
}

interface ResolvedVoice {
  voice: SpeechSynthesisVoice | null;
  pitch: number;
}

function resolveGenderedVoice(
  voices: SpeechSynthesisVoice[],
  gender?: VoiceGender
): ResolvedVoice {
  const englishVoices = getEnglishVoices(voices);
  if (englishVoices.length === 0) {
    return {
      voice: null,
      pitch: gender === "male" ? 0.85 : gender === "female" ? 1.15 : 1.0,
    };
  }

  if (!gender) {
    const defaultVoice =
      findPriorityVoice(englishVoices, FEMALE_VOICE_PRIORITY) ?? englishVoices[0];
    return { voice: defaultVoice, pitch: 1.0 };
  }

  const femaleMatch = findPriorityVoice(englishVoices, FEMALE_VOICE_PRIORITY);
  const excludeFemale = femaleMatch ? new Set([femaleMatch.voiceURI]) : undefined;
  const maleMatch = findPriorityVoice(
    englishVoices,
    MALE_VOICE_PRIORITY,
    excludeFemale
  );

  if (femaleMatch && maleMatch && femaleMatch.voiceURI !== maleMatch.voiceURI) {
    return {
      voice: gender === "female" ? femaleMatch : maleMatch,
      pitch: 1.0,
    };
  }

  if (gender === "female" && femaleMatch) {
    const hasDistinctOther = englishVoices.some(
      (v) => v.voiceURI !== femaleMatch.voiceURI
    );
    return {
      voice: femaleMatch,
      pitch: hasDistinctOther ? 1.0 : 1.15,
    };
  }

  if (gender === "male" && maleMatch) {
    const hasDistinctOther = englishVoices.some(
      (v) => v.voiceURI !== maleMatch.voiceURI
    );
    return {
      voice: maleMatch,
      pitch: hasDistinctOther ? 1.0 : 0.85,
    };
  }

  const fallbackVoice =
    gender === "male" && englishVoices.length > 1
      ? englishVoices[1]
      : englishVoices[0];

  return {
    voice: fallbackVoice,
    pitch: gender === "male" ? 0.85 : 1.15,
  };
}

/**
 * Infers a speaker's gender from common names / role labels when not explicitly provided in JSON.
 */
export function inferSpeakerGender(
  speakerName?: string,
  fallback: VoiceGender = "female"
): VoiceGender {
  if (!speakerName) return fallback;
  const normalized = speakerName.trim().toLowerCase();

  if (FEMALE_NAME_HINTS.has(normalized)) return "female";
  if (MALE_NAME_HINTS.has(normalized)) return "male";

  const firstToken = normalized.split(/[\s\-_(]+/)[0] ?? "";
  if (FEMALE_NAME_HINTS.has(firstToken)) return "female";
  if (MALE_NAME_HINTS.has(firstToken)) return "male";

  return fallback;
}

/**
 * Assigns consistent alternating male/female genders across a multi-speaker dialogue
 * while respecting any explicit `line.gender` defined in JSON.
 */
export function assignDialogueGenders(
  lines: Array<{ speaker?: string; gender?: VoiceGender }>
): VoiceGender[] {
  const speakerMap = new Map<string, VoiceGender>();
  let lastAssigned: VoiceGender | null = null;

  return lines.map((line, index) => {
    const key = (line.speaker ?? `speaker_${index}`).trim().toLowerCase();

    if (line.gender) {
      speakerMap.set(key, line.gender);
      lastAssigned = line.gender;
      return line.gender;
    }

    const existing = speakerMap.get(key);
    if (existing) {
      lastAssigned = existing;
      return existing;
    }

    let chosen: VoiceGender;
    if (speakerMap.size === 0) {
      chosen = inferSpeakerGender(line.speaker, "female");
    } else {
      const opposite: VoiceGender = lastAssigned === "female" ? "male" : "female";
      const inferred = inferSpeakerGender(line.speaker, opposite);
      chosen = inferred === lastAssigned ? opposite : inferred;
    }

    speakerMap.set(key, chosen);
    lastAssigned = chosen;
    return chosen;
  });
}

/**
 * Builds a ranked 4-slot pool of distinct English voices (mixing en-US, en-GB, en-AU,
 * and both male/female voices) and maps every unique speaker in `transcript` (in order
 * of appearance) to a unique voice + pitch + rate offset.
 */
export async function buildSpeakerVoiceMap(
  transcript: Array<Pick<TranscriptLine, "speaker" | "gender">>,
  providedVoices?: SpeechSynthesisVoice[]
): Promise<Map<string, SpeakerVoiceAssignment>> {
  const voices = providedVoices ?? (await getAvailableVoices());
  const englishVoices = getEnglishVoices(voices);

  // Build ranked voice pool across the 4 slots (Female A, Male A, Female B, Male B)
  const usedInPool = new Set<string>();
  const slotVoices: Array<{ slot: VoicePoolSlot; voice: SpeechSynthesisVoice | null }> =
    MULTI_SPEAKER_SLOTS.map((slot) => {
      const match = findPriorityVoice(englishVoices, slot.keywords, usedInPool);
      if (match) usedInPool.add(match.voiceURI);
      return { slot, voice: match };
    });

  // Fill any unmatched slots with remaining unused English voices so 3–4 speakers get distinct voices
  for (const entry of slotVoices) {
    if (!entry.voice) {
      const spare = englishVoices.find((v) => !usedInPool.has(v.voiceURI)) ?? null;
      if (spare) {
        usedInPool.add(spare.voiceURI);
        entry.voice = spare;
      }
    }
  }

  // Extract unique speakers in order of appearance, collecting any explicit gender
  const orderedSpeakers: Array<{
    key: string;
    displayName: string;
    explicitGender?: VoiceGender;
  }> = [];
  const seenKeys = new Map<string, number>();

  for (const line of transcript) {
    const displayName = (line.speaker || "Speaker").trim();
    const key = displayName.toLowerCase();
    const existingIdx = seenKeys.get(key);
    if (existingIdx === undefined) {
      seenKeys.set(key, orderedSpeakers.length);
      orderedSpeakers.push({
        key,
        displayName,
        explicitGender: line.gender,
      });
    } else if (line.gender && !orderedSpeakers[existingIdx].explicitGender) {
      orderedSpeakers[existingIdx].explicitGender = line.gender;
    }
  }

  const map = new Map<string, SpeakerVoiceAssignment>();
  const usedSlotIndices = new Set<number>();
  const assignedVoiceURIs = new Set<string>();

  orderedSpeakers.forEach((sp, speakerIndex) => {
    const defaultGender: VoiceGender = speakerIndex % 2 === 0 ? "female" : "male";
    const desiredGender: VoiceGender =
      sp.explicitGender ?? inferSpeakerGender(sp.displayName, defaultGender);

    // 1. Prioritize an unused slot matching the speaker's gender that has a unique voice
    let chosenSlotIdx = slotVoices.findIndex(
      (entry, idx) =>
        !usedSlotIndices.has(idx) &&
        entry.slot.gender === desiredGender &&
        entry.voice !== null
    );

    // 2. Otherwise pick any unused slot with a unique voice (if no explicit gender forced)
    if (chosenSlotIdx === -1 && !sp.explicitGender) {
      chosenSlotIdx = slotVoices.findIndex(
        (entry, idx) => !usedSlotIndices.has(idx) && entry.voice !== null
      );
    }

    // 3. Otherwise pick an unused slot matching desired gender even if voice is null
    if (chosenSlotIdx === -1) {
      chosenSlotIdx = slotVoices.findIndex(
        (entry, idx) =>
          !usedSlotIndices.has(idx) && entry.slot.gender === desiredGender
      );
    }

    // 4. Wrap around if 5+ speakers
    if (chosenSlotIdx === -1) {
      chosenSlotIdx = speakerIndex % slotVoices.length;
    } else {
      usedSlotIndices.add(chosenSlotIdx);
    }

    const chosenEntry = slotVoices[chosenSlotIdx];
    let voice = chosenEntry?.voice ?? null;
    let isUniqueVoice = false;

    if (voice && !assignedVoiceURIs.has(voice.voiceURI)) {
      assignedVoiceURIs.add(voice.voiceURI);
      isUniqueVoice = true;
    } else if (englishVoices.length > 0) {
      // Try any remaining English voice not yet assigned
      const spare = englishVoices.find((v) => !assignedVoiceURIs.has(v.voiceURI));
      if (spare) {
        voice = spare;
        assignedVoiceURIs.add(spare.voiceURI);
        isUniqueVoice = true;
      } else {
        // Device only has 1–2 voices installed; cycle available voices cleanly
        voice = englishVoices[speakerIndex % englishVoices.length];
        isUniqueVoice = false;
      }
    }

    const lowVoiceDevice = englishVoices.length <= 2 || !isUniqueVoice;
    const pitch = lowVoiceDevice
      ? FALLBACK_PITCHES[speakerIndex % FALLBACK_PITCHES.length]
      : chosenEntry?.slot.preferredPitch ?? 1.0;

    const rateOffset = lowVoiceDevice
      ? FALLBACK_RATE_OFFSETS[speakerIndex % FALLBACK_RATE_OFFSETS.length]
      : 0;

    map.set(sp.key, {
      speaker: sp.displayName,
      speakerIndex,
      gender: desiredGender,
      voice,
      pitch,
      rateOffset,
    });
  });

  return map;
}

export function stopSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}

/**
 * Speaks English text via Web Speech API with smart male/female voice selection
 * and guaranteed pitch fallback on single-voice devices.
 */
export async function speakText(
  text: string,
  options: SpeakTextOptions = {}
): Promise<void> {
  const {
    rate = 0.92,
    gender,
    lang = "en-US",
    pitch: explicitPitch,
    voice: explicitVoice,
    onEnd,
    onError,
    cancelExisting = true,
  } = options;

  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  if (cancelExisting) {
    synth.cancel();
  }

  let selectedVoice = explicitVoice ?? null;
  let selectedPitch = explicitPitch ?? 1.0;

  if (!selectedVoice && explicitPitch === undefined) {
    const voices = await getAvailableVoices();
    const resolved = resolveGenderedVoice(voices, gender);
    selectedVoice = resolved.voice;
    selectedPitch = resolved.pitch;
  }

  return new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = selectedVoice?.lang || lang;
    utterance.rate = clamp(rate, 0.5, 2.0);
    utterance.pitch = clamp(selectedPitch, 0.5, 2.0);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    let finished = false;
    const done = (isError = false) => {
      if (finished) return;
      finished = true;
      if (isError && onError) {
        onError();
      } else {
        onEnd?.();
      }
      resolve();
    };

    utterance.onend = () => done(false);
    utterance.onerror = () => done(true);

    synth.speak(utterance);
  });
}

/**
 * Replays a single line from a multi-speaker transcript using that speaker's
 * assigned voice from buildSpeakerVoiceMap.
 */
export async function speakDialogueLine(
  transcript: Array<Pick<TranscriptLine, "speaker" | "en" | "gender">>,
  lineIndex: number,
  options: {
    baseRate?: number;
    voiceMap?: Map<string, SpeakerVoiceAssignment>;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): Promise<void> {
  const line = transcript[lineIndex];
  if (!line) {
    options.onEnd?.();
    return;
  }

  const map = options.voiceMap ?? (await buildSpeakerVoiceMap(transcript));
  const assignment = map.get(line.speaker.trim().toLowerCase());
  const baseRate = options.baseRate ?? 1.0;

  await speakText(line.en, {
    rate: clamp(baseRate + (assignment?.rateOffset ?? 0), 0.5, 2.0),
    pitch: assignment?.pitch ?? 1.0,
    voice: assignment?.voice ?? null,
    gender: assignment?.gender ?? line.gender,
    cancelExisting: true,
    onEnd: options.onEnd,
    onError: options.onError,
  });
}

/**
 * Plays a multi-speaker transcript sequentially using each speaker's unique voice
 * from buildSpeakerVoiceMap, with a natural 350ms pause between speakers and
 * Play / Pause / Resume / Stop control.
 */
export function playDialogue(
  transcript: Array<Pick<TranscriptLine, "speaker" | "en" | "gender">>,
  options: PlayDialogueOptions = {}
): DialoguePlaybackController {
  let baseRate = options.baseRate ?? 1.0;
  const pauseBetweenMs = options.pauseBetweenMs ?? 350;
  let currentIndex = options.startIndex ?? 0;

  let stopped = false;
  let paused = false;
  let waitingBetweenLines = false;
  let gapTimer: ReturnType<typeof setTimeout> | null = null;
  let voiceMap: Map<string, SpeakerVoiceAssignment> | null = null;

  const clearGapTimer = () => {
    if (gapTimer !== null) {
      clearTimeout(gapTimer);
      gapTimer = null;
    }
  };

  const speakCurrentLine = () => {
    if (stopped || paused) return;
    if (currentIndex >= transcript.length) {
      stopped = true;
      options.onComplete?.();
      return;
    }

    const line = transcript[currentIndex];
    const key = line.speaker.trim().toLowerCase();
    const assignment: SpeakerVoiceAssignment = voiceMap?.get(key) ?? {
      speaker: line.speaker,
      speakerIndex: currentIndex,
      gender: line.gender ?? (currentIndex % 2 === 0 ? "female" : "male"),
      voice: null,
      pitch: FALLBACK_PITCHES[currentIndex % FALLBACK_PITCHES.length],
      rateOffset: FALLBACK_RATE_OFFSETS[currentIndex % FALLBACK_RATE_OFFSETS.length],
    };

    options.onLineStart?.(currentIndex, assignment);

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      stopped = true;
      options.onComplete?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(line.en);
    utterance.lang = assignment.voice?.lang || "en-US";
    utterance.rate = clamp(baseRate + assignment.rateOffset, 0.5, 2.0);
    utterance.pitch = clamp(assignment.pitch, 0.5, 2.0);
    if (assignment.voice) {
      utterance.voice = assignment.voice;
    }

    utterance.onend = () => {
      if (stopped) return;
      currentIndex += 1;
      if (currentIndex >= transcript.length) {
        stopped = true;
        options.onComplete?.();
        return;
      }

      waitingBetweenLines = true;
      if (paused) return;

      gapTimer = setTimeout(() => {
        gapTimer = null;
        waitingBetweenLines = false;
        if (!stopped && !paused) {
          speakCurrentLine();
        }
      }, pauseBetweenMs);
    };

    utterance.onerror = () => {
      if (stopped) return;
      stopped = true;
      clearGapTimer();
      options.onError?.();
    };

    window.speechSynthesis.speak(utterance);
  };

  // Start asynchronously once voices are ready
  stopSpeech();
  void buildSpeakerVoiceMap(transcript).then((map) => {
    if (stopped) return;
    voiceMap = map;
    speakCurrentLine();
  });

  return {
    pause: () => {
      if (stopped || paused) return;
      paused = true;
      clearGapTimer();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
        }
      }
    },
    resume: () => {
      if (stopped || !paused) return;
      paused = false;
      if (waitingBetweenLines) {
        waitingBetweenLines = false;
        speakCurrentLine();
        return;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        } else if (!window.speechSynthesis.speaking) {
          speakCurrentLine();
        }
      }
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      paused = false;
      waitingBetweenLines = false;
      clearGapTimer();
      stopSpeech();
    },
    setRate: (rate: number) => {
      baseRate = rate;
    },
    isPaused: () => paused,
  };
}
