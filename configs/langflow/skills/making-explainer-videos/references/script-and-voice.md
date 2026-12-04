# Script and voice

## The file

```json
{
  "voice": "af_heart",
  "lang": "en-us",
  "speed": 1.0,
  "say": { "evals": "E-vals" },
  "scenes": [
    {
      "id": "orders", "lead": 0.8, "tail": 0.9,
      "beats": [
        { "id": "a", "text": "Every order starts as a message." },
        { "id": "b", "text": "Now it becomes a task on its own.", "hold": 1.2 }
      ]
    }
  ]
}
```

- A **scene** is one place on the canvas. Its `id` matches the scene in code. Chapters are `ch1`, `ch2`, and so on.
- A **beat** is one sentence that something on screen reacts to. In the scene's code, `b.b.at` is when beat `b` starts and `b.b.dur` is how long it takes to say.
- `lead` is the quiet time before the first word, while the camera arrives. `tail` is the quiet time after the last. Use 0.8 and 0.9, and more for the intro and the outro.
- `hold` adds silence after a sentence, so the animation can finish before the next idea. Add it when a picture needs longer than its sentence.
- `say` respells words for the voice only. The written text stays as it is.

The ready-made scenes expect these beats:

| Scene | Beats |
|---|---|
| `intro` | `a` what this is (the opening screenshot is up), `b` announces the parts (their blocks arrive), `c` names each part |
| `ch1`, `ch2`, ... | `a` |
| `outro` | `a` sums up each part, `b` the closing line |

`intro` `c` and `outro` `a` are divided evenly among the parts, so write one phrase per part, of similar length.

## Writing

Structure that works for most films: one sentence on what this is, one on why it matters to the viewer, the parts, each part as scenes, a three-phrase recap, and an invitation.

Inside a scene: the situation today, what changes, what that looks like, what the viewer gets.

- One idea per sentence, up to 18 words. If a sentence has two verbs that need two pictures, split it.
- Write for someone from another team. Replace internal names and jargon with what they do.
- Say the concrete thing: "a bad answer becomes a test in one click", not "improved quality workflows".
- Start from the problem people recognize, not from the feature's name.
- No slogans, no "revolutionary", no lists of five things. Nobody remembers the fourth.
- Plan 130 to 140 words per minute of film. The voice itself is faster, but the pictures need room.

Read the script in order before recording. If a sentence could be removed without anyone noticing, remove it.

## Checking the voice

1. `npm run narrate` prints the length of every scene. Over 25 seconds usually means two scenes.
2. `npm run listen` prints the sentences that were heard differently. "Step 1" for "Step one" and "right" for "write" are harmless. A product name or an acronym that came out as another word is not.
3. For a suspicious word, `npm run narrate -- --phonemes "the QA team runs evals"` prints how it is pronounced. Try spellings until it reads right, then put the winner in `say`. Acronyms usually work as written, and invented words often need a hyphen: `E-vals`.
4. When two words melt into one ("Spoke sends" heard as "Spokes and"), respelling doesn't help. Rewrite the sentence so they no longer touch.

Tell the user you checked by transcription and haven't heard it.

## Hitting one exact word

`b.b.at` is the start of a sentence. To light up three columns while the voice names them, run `npm run listen -- --words orders`. It prints the second each word is said, counted from the start of its beat: `stand 1.42` becomes `b.b.at + 1.42`. Run it again after changing the sentence.

## Other voices and languages

The first letter of a voice is its language, the second is female or male.

| Language | `lang` | Voices to start with |
|---|---|---|
| American English | `en-us` | `af_heart` (default), `af_bella`, `am_michael`, `am_fenrir` |
| British English | `en-gb` | `bf_emma`, `bm_george` |
| Brazilian Portuguese | `pt-br` | `pf_dora`, `pm_alex` |
| Spanish | `es` | `ef_dora`, `em_alex` |
| French | `fr-fr` | `ff_siwis` |
| Italian | `it` | `if_sara`, `im_nicola` |
| Hindi | `hi` | `hf_alpha`, `hm_omega` |

English sounds the most natural. For another language, send the user one narrated scene before building the rest, and write the on-screen text in the same language.

To use a person's own recording instead, record one file for the whole script, replace `audio/narration.wav`, and set each beat's `at` and `dur` in `src/timing.json` to match it.
