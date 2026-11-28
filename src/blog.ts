/** Blog posts. Each post is a list of typed blocks rendered by `BlogReader`. */

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h2' | 'h3'; text: string; id?: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'callout'; label: string; text: string }
  | { type: 'table'; caption?: string; columns: string[]; rows: string[][] }
  | { type: 'chart'; chartId: string; caption?: string }
  | { type: 'stats'; items: { value: string; label: string }[] }
  | { type: 'divider' }

export interface BlogPost {
  slug: string
  title: string
  subtitle: string
  /** ISO date, YYYY-MM-DD. */
  date: string
  readingMinutes: number
  tags: string[]
  summary: string
  cover?: string
  blocks: Block[]
}

/** Inline syntax allowed in text blocks: **bold**, *italic*, [link](url). */

export function formatPostDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'two-models-one-8gb-laptop',
    title: 'Hard limits, honest numbers: two 27B-class models on one 8 GB laptop',
    subtitle: "Ternary Bonsai 2.5, Inkling 2 Mini, a looped-inference detour that mostly failed, and a fact check of Osaurus's SSD cache",
    date: '2026-11-28',
    readingMinutes: 18,
    tags: ['local LLMs', 'quantisation', 'KV cache', 'speculative decoding', 'mixture of experts', 'llama.cpp'],
    summary: 'I ran two small-footprint language models on one 8 GB RTX 4060 laptop GPU and measured what fit, how fast it ran, and where it broke. The weights were the easy part, and the cache that holds the conversation decided almost everything else.',
    blocks: [
      {
        type: 'p',
        text: "PrismML released Ternary Bonsai 2.5 27B on 24 November. Thinking Machines' Inkling 2 Mini, a looped mixture-of-experts model, was already on my bench. My machine has an RTX 4060 Laptop GPU with exactly 8 GB of VRAM, so that was the test bed for both.",
      },
      {
        type: 'p',
        text: "What actually runs well here, and what doesn't? The weights were the easy part. The cache, which holds what the model has already read, decided almost everything else.",
      },
      { type: 'h2', text: 'TL;DR', id: 'tl-dr' },
      {
        type: 'stats',
        items: [
          { value: '728 tok/s', label: 'Bonsai prefill at empty context, measured' },
          { value: '37 tok/s', label: 'Bonsai decode at empty context, measured' },
          { value: '33 tok/s', label: 'Inkling exact decode at 32K, Strata engine' },
          { value: '9.2 tok/s', label: 'Inkling decode with a 256K context allocated, llama.cpp' },
          { value: '172,032', label: 'most Inkling tokens I fit in VRAM before it ran out' },
        ],
      },
      {
        type: 'p',
        text: 'If you have 8 GB and want the strongest model fully on the GPU, Ternary Bonsai 2.5 is the pick. Its speed holds up reasonably well out to 32K tokens.',
      },
      {
        type: 'p',
        text: 'Inkling 2 Mini can be faster on short prompts on the same card, but its cache competes with its experts for VRAM, and speed falls away as the conversation grows.',
      },
      {
        type: 'p',
        text: 'Neither model runs well at 128K to 256K on this laptop. I never got a valid decode number for Inkling at 200K, which was the one I most wanted.',
      },
      { type: 'h2', text: 'How I measured', id: 'how-i-measured' },
      {
        type: 'p',
        text: 'The laptop has an RTX 4060 Laptop GPU (8 GB VRAM), an i7-13700HX, 15 GB of system RAM and Linux. Everything ran on CUDA. Some runs overlapped with a browser and a dashboard app using most of the CPU, so I logged other-process VRAM, GPU use, temperature and clocks for each run. In the Bonsai sweep, other-process VRAM was zero in every row.',
      },
      {
        type: 'p',
        text: 'The Bonsai sweep ran hot. Every run after the first was at 87 C or above, and clocks fell from about 2,475 MHz to 1,920 MHz. The laptop was on its balanced power profile. So these speeds are a floor for this card, not a ceiling.',
      },
      {
        type: 'p',
        text: 'Two speeds matter, and most posts blur them. Prefill is how fast the model reads your prompt. Decode is how fast it writes the answer, one token at a time. Both are in tokens per second (tok/s). Most speed numbers come from llama.cpp, the open-source inference engine many local tools use, with its own benchmark tool. Those are synthetic runs, not chat sessions.',
      },
      { type: 'divider' },
      { type: 'h2', text: 'Part 1: Ternary Bonsai 2.5 27B', id: 'part-1-ternary-bonsai-2-5-27b' },
      { type: 'h3', text: 'What it is' },
      {
        type: 'p',
        text: "Every model keeps a KV cache: the stored keys and values for each token already read, so they don't have to be recomputed for each new token. The cache grows with the conversation, and on a small GPU that growth is the thing to watch.",
      },
      {
        type: 'p',
        text: 'Bonsai 2.5 is built on the Qwen3.8 27B base and released under Apache 2.0. Its weights are ternary, meaning each one is one of three values. That, plus a packing format, is how a 27B model fits in a 5.99 GB file (5.58 GiB). I used the PTQ1_0 file.',
      },
      {
        type: 'p',
        text: 'The architecture matters too. The model has 64 layers, but only 16 are standard full attention. The other 48 are Gated DeltaNet layers, a linear-attention design that compresses history into a fixed-size state. Only a quarter of the layers grow a cache.',
      },
      { type: 'h3', text: 'Running it' },
      {
        type: 'p',
        text: "I used PrismML's llama.cpp fork, release b12220. The fork matters. The PTQ1_0 packing is the only one I found that fits in 8 GB, and its CUDA kernels exist only in the fork.",
      },
      {
        type: 'p',
        text: "I pinned the older build on purpose. A fork issue reports that the newer b12232 uses about 550 MiB more VRAM on the first request, enough to run out of memory on an 8 GB card. My own notes disagreed about which build to use, and I went with b12220, the build PrismML's demo pins.",
      },
      {
        type: 'p',
        text: 'I ran with full GPU offload, flash attention, one slot, and automatic layer fitting turned off, so the server fails loudly instead of quietly spilling layers to the CPU. A community report on another 8 GB card showed decode falling from 42.7 to 16.6 tok/s after such a spill.',
      },
      { type: 'h3', text: 'Measured results' },
      {
        type: 'p',
        text: 'These rows are mine, from llama-bench with batch 2,048 and ubatch 256. Five repetitions at empty context, three at depth.',
      },
      {
        type: 'table',
        columns: ['Cache (K/V)', 'Filled context', 'Prefill tok/s', 'Decode tok/s', 'Peak VRAM (MiB)', 'Max temp'],
        rows: [
          ['f16', 'empty', '727.9', '37.6', '6,161', '86 C'],
          ['q8_0', 'empty', '723.1', '36.9', '6,103', '87 C'],
          ['q4_0', 'empty', '721.7', '36.8', '6,071', '87 C'],
          ['q4_0', '8K', '614.2', '35.7', '6,193', '88 C'],
          ['q8_0', '8K', '614.3', '35.2', '6,329', '88 C'],
          ['q4_0', '16K', '551.6', '34.6', '6,341', '89 C'],
          ['q8_0', '16K', '551.0', '33.7', '6,605', '90 C'],
          ['q4_0', '32K', '452.7', '32.3', '6,637', '89 C'],
          ['q8_0', '32K', '457.5', '31.0', '7,157', '91 C'],
        ],
      },
      {
        type: 'p',
        text: 'At empty context, prefill barely cares about the cache type. Depth hurts prefill much more than decode: with q4_0, prefill drops about 37 percent by 32K, and decode about 12 percent. At depth, q4_0 was a few percent faster than q8_0, but the runs were hot and in a fixed order, so I call that directional. I have no f16 row at depth.',
      },
      {
        type: 'chart',
        chartId: 'bonsai-decode-depth',
        caption: 'Decode speed against filled context on the RTX 4060 Laptop, measured. Empty context to 32K, with q8_0 and q4_0 cache.',
      },
      {
        type: 'p',
        text: 'The queue was stopped after the 32K q8_0 row. Still unrun were the other depths and ubatch sizes, the server chat rows and anything at 256K, and I did not run MTP. The "SUSPECT" flags in my summary are thermal warnings, so I compare numbers only within one thermal state.',
      },
      { type: 'h3', text: 'What the cache costs' },
      {
        type: 'p',
        text: 'The model has 16 full-attention layers, four KV heads each, and 256 dimensions per head. That is 32,768 stored values per token: 64 KiB per token at f16, about 34 KiB at q8_0 and about 18 KiB at q4_0. My log confirmed the q4_0 figure. A 4,096-token context produced a 72 MiB buffer, exactly 18,432 bytes times 4,096.',
      },
      {
        type: 'p',
        text: "At 256K tokens, the cache alone is 16 GiB at f16, 8.5 GiB at q8_0 and 4.5 GiB at q4_0. The 48 linear layers add a fixed state of about 150 MiB that doesn't grow.",
      },
      {
        type: 'chart',
        chartId: 'kv-at-256k',
        caption: 'Cache size in GiB at 262,144 tokens for Bonsai and Inkling, at f16 and quantised settings. Derived from model shapes, not measured at this length.',
      },
      {
        type: 'p',
        text: 'The 256K case does not fit this card. In my 4K run the weights alone took 5,440 MiB of GPU memory. Add 4.5 GiB of q4_0 cache and the buffers, and you are past 10 GiB on an 8 GB card. That is my arithmetic. My rough estimate, from the 32K peak and free VRAM at preflight, puts the q4_0 ceiling near 100,000 tokens before any margin. I did not test that.',
      },
      { type: 'h3', text: 'Drafters' },
      {
        type: 'p',
        text: 'Speculative decoding has a small drafter guess the next few tokens and the big model verify them in one pass. Accepted guesses cost about one token each. Rejected ones are discarded, so the output should match what the big model would have written.',
      },
      {
        type: 'p',
        text: "PrismML reports 204 tok/s on an RTX 4090 with the built-in MTP head and three drafts, against 112 without. A community user reported 74.5 to 82 tok/s on an RTX 4060 Laptop with two drafts, but with a different cache type, so it doesn't compare with my table. I have no measured MTP number on this laptop.",
      },
      {
        type: 'p',
        text: "Generic DFlash2 drafters are a different case. They borrow the target's embedding and output weights. Bonsai 2.5 stores its weights in a rotated basis, so those drafted tokens are never accepted. A community report recorded 0% acceptance, with decode falling from 56 to about 23 to 25 tok/s on an RTX 4070 Ti Super. I did not run that drafter, so those figures are theirs.",
      },
      { type: 'divider' },
      { type: 'h2', text: 'Part 2: Inkling 2 Mini on the same laptop', id: 'part-2-inkling-2-mini-on-the-same-laptop' },
      { type: 'h3', text: 'What it is' },
      {
        type: 'p',
        text: 'Inkling 2 Mini has 26.4 billion parameters in total and about 3.4 billion active per token. It is a mixture-of-experts (MoE) model: each layer holds many expert networks, and a router picks a few for each token. Speed follows the active size, but memory follows the total.',
      },
      {
        type: 'p',
        text: "It is also looped. A looped transformer applies the same block of layers repeatedly, so depth grows without storing more weights. Inkling's 24 stored layers run as 48 visits per token. Eight of those visits are global attention and write a full cache. The other 40 are 1,024-token sliding windows, which keep a small fixed amount.",
      },
      {
        type: 'p',
        text: "So the global cache sees eight visits per token. That is 32,768 bytes per token at f16 and 9,216 at q4_0. At 256K tokens, by my arithmetic, that is 8 GiB at f16 and about 2.25 GiB at q4_0. Inkling's cache is smaller per token than Bonsai's, but its experts also need VRAM, and that competition shapes every result below.",
      },
      { type: 'h3', text: 'llama.cpp results' },
      {
        type: 'p',
        text: 'My first runs used stock llama.cpp, build b12815, with GSQ-RCO GGUF files in the Q2_K_XL quant, q4_0 cache and no drafter:',
      },
      {
        type: 'list',
        items: ['With a 32K context, decode was 45.2 tok/s and prefill 94.6 tok/s, with 7,525 MiB of VRAM.', 'With a 256K context allocated, decode was 9.2 tok/s and prefill 23.0 tok/s.', 'With 512K allocated and ubatch 16, decode was 11.6 tok/s.'],
      },
      {
        type: 'p',
        text: 'These are short chat prompts inside a large allocated context, not a filled one. The allocation alone costs speed, because the cache and its buffers push experts off the GPU.',
      },
      {
        type: 'p',
        text: "Every drafter made it slower. At 32K, DSpark dropped decode to 14.7 tok/s, DFlash2 to 9.9 and Intuit-DSpark to 9.7, with acceptance between 0.30 and 0.49. At 256K, DFlash2 gave 7.7 tok/s against 9.2 without. The acceptance rates were too low to pay for the drafter's reads, and the larger drafters did not load at 256K on this card at all.",
      },
      {
        type: 'chart',
        chartId: 'inkling-drafters-cost',
        caption: 'Inkling decode on llama.cpp with and without drafters, measured. Every drafter lost at 32K and at 256K.',
      },
      { type: 'h3', text: 'Strata engine' },
      {
        type: 'p',
        text: "The Strata engine is a separate inference engine. Running the same file on both was the fairest test, and the results disagreed. Q2_K_XL reached 28.8 tok/s on Strata at 32K, against 45.2 on llama.cpp. IQ3_S went the other way: 33.1 on Strata, against 16.8 on llama.cpp, and a rerun gave 16.8 again. I can't explain that gap from the logs, so I report it as measured with an unknown cause.",
      },
      {
        type: 'p',
        text: "Strata's best exact setting, IQ3_S with all eight experts, reached 33.1 tok/s at 32K. Its tail-skip option lets the router use fewer experts per token. At rank 2 it reached 66.9 tok/s, and the engine's own log says answers change slightly. One later note calls the rank-2 output garbled. At rank 3, where the text stayed coherent in my earlier runs, it reached 56.7 tok/s, and that is the tail-skip number the chart shows. I did not run a proper quality check on either, so I count tail-skip as a speed setting, not a result.",
      },
      {
        type: 'p',
        text: 'Drafters on Strata helped some packs and hurt others. The SQ-10 pack went from 28.4 to 39.7 tok/s with the drafter, a 40 percent gain. IQ3_S dropped from 33.1 to 24.7.',
      },
      {
        type: 'chart',
        chartId: 'inkling-32k-engines',
        caption: 'Inkling decode at 32K on the RTX 4060 Laptop, measured. Colour marks exact routing against approximate tail-skip routing.',
      },
      { type: 'h3', text: 'The 200K story' },
      { type: 'p', text: 'This is the section where I was most wrong.' },
      {
        type: 'p',
        text: 'An earlier run reported 46.5 tok/s at 200K. It looked like my best result. It was invalid. The follow-up request reused zero of the 200,000 tokens I had tried to fill, so the decode happened at about 28 tokens of context. The output showed the model had no access to the document. I had measured speed on an almost empty context and labelled it 200K.',
      },
      {
        type: 'callout',
        label: 'Invalid result',
        text: 'the 46.5 tok/s figure is not a decode speed at depth. Do not quote it.',
      },
      {
        type: 'p',
        text: 'After that, I checked every depth run for the number that matters: how many filled tokens the follow-up actually reused. The honest results were much slower. With the cache in host RAM, decode was 3.7 tok/s at 128K and 0.27 tok/s at 500K. At 32K filled with an elastic cache, decode fell from about 31 tok/s at short context to 16.6. The model was the same in each run. Only where the cache lived changed.',
      },
      {
        type: 'p',
        text: 'Keeping the cache in VRAM hit a wall. By default the engine filled the GPU with experts and left room for only 46,272 tokens. Capping the experts at 2.45 GB of VRAM raised that to 204,800 on paper. In practice the fill reached 172,032 tokens, and then the engine ran out of VRAM while growing the global cache, which it does in steps that briefly need room for both the old and the new buffer. The engine reported 213.6 tok/s for that fill, but it counted the full 200,000 requested tokens. The true rate over the 172,032 it actually held was 183.7 tok/s.',
      },
      {
        type: 'p',
        text: "The last 200K attempt, a fast preset with the cache on the GPU, was stopped before the fill finished. The experts that didn't fit in VRAM run on the CPU, which took 31 to 39 ms per token on a busy laptop. That caps decode at roughly 25 to 32 tok/s. Going above 30 at 200K would need an idle machine and the performance profile, and I did not try those.",
      },
      {
        type: 'p',
        text: "A llama.cpp save of 32K filled context wrote 0.46 GB in 2.1 seconds and restored in 0.29. The restored output shared no common prefix with the pre-restart output, so I don't claim persistent-cache correctness.",
      },
      {
        type: 'chart',
        chartId: 'inkling-depth',
        caption: 'Strata decode speed by filled depth on the RTX 4060 Laptop, measured. 32K, 128K and 500K filled, cache in host RAM where noted. Decode at 200K was not measured.',
      },
      {
        type: 'callout',
        label: 'Not measured',
        text: 'decode at about 200K on this laptop. There is no valid number, and I would rather leave the gap than fill it with the invalid one.',
      },
      { type: 'divider' },
      {
        type: 'h2',
        text: 'Part 3: InklingLoop, trying to make a looped MoE fit properly',
        id: 'part-3-inklingloop-trying-to-make-a-looped-moe-fit-properly',
      },
      {
        type: 'p',
        text: "Alongside this, I had a harder project, InklingLoop. Its goal was Inkling 2 Mini on 8 GB of VRAM plus 16 GB of RAM, out to a million tokens, at 80 tok/s or better, with the model's abilities unchanged. It used a custom engine with hand-written kernels, not llama.cpp. Most targets are still open.",
      },
      { type: 'h3', text: 'The gates' },
      {
        type: 'p',
        text: 'I wrote the gates down before running anything, which is why I trust the failures. KL divergence measures how far the compressed model\'s output probabilities drift from the reference, and lower is better. Top-1 agreement is how often the top prediction matches. A "token gate" here means KL at most 0.02 and top-1 at least 97 percent.',
      },
      {
        type: 'table',
        columns: ['Gate', 'What it asked', 'Result'],
        rows: [
          ['T0, cache', 'At most about 850 bytes per token', 'Not met. Best under 850 is 800 bytes, KL 0.0402, top-1 92.2%'],
          ['T2, decode', 'At least 80 tok/s on the laptop', 'Not met. Best clean result 33.1 tok/s'],
          ['T3, prefill', 'At least 1,400 tok/s', 'Not met. Best 611.5 tok/s on a 512-token bench'],
          ['G0, expert cache', 'Low miss rate at 26 to 33% residency', 'Pass at 4.5 GiB, 14.1% misses under LRU'],
          ['G1, latent cache', 'Trained 720-byte latent within 0.07 nats of the plain baseline', 'Fail. Trained +0.151 nats, plain PCA +0.135'],
          ['G4, drafter', 'Exact output and useful acceptance', 'Pass. Exact on 16 of 16 tokens, 3.03 tokens per step'],
          ['G5, 8 GiB decode', 'Decode with the GPU capped', 'Not run as defined'],
        ],
      },
      { type: 'h3', text: 'What worked' },
      {
        type: 'p',
        text: 'The expert cache was the best news. I simulated a GPU cache of experts over 49,152 tokens of traces. Least-recently-used (LRU) eviction, which drops whichever expert has gone unused longest, missed 14.1 percent of expert visits at 4.5 GiB. The traces came from document forwards, not chat decoding, so I treat that as a good guess until it is measured on real decodes.',
      },
      {
        type: 'p',
        text: 'The drafter passed its exactness check. Block size 8 means eight tokens drafted per step. On two T4 GPUs at fp16, it matched the full model on 16 of 16 test tokens and accepted 3.03 tokens per step, or 4.78 on code. That was another machine, not the laptop.',
      },
      {
        type: 'p',
        text: 'The fastest kernel was the four-bit NVFP4 expert multiply on a T4: 200.7 microseconds per call at one token, about 178 GB/s. My log calls that 107 times the first baseline, but that baseline was a naive dequantise-then-multiply, so the bandwidth is the honest number to quote.',
      },
      {
        type: 'p',
        text: 'Tiered KV also worked. The newest tokens sat in GPU memory, the next tier in RAM, and the rest on SSD. At 3,072 tokens of real context it matched the reference within bf16 noise.',
      },
      {
        type: 'p',
        text: 'The laptop speed was the weakest win. The best run reached 15.3 tok/s at short context, but a rerun of the same code gave 9.0 to 9.4 on a hot, shared machine. At 32K it reached 5.7 tok/s, and at 1M the drive throttled to 0.046. I count 15.3 as the best run, not the typical one.',
      },
      {
        type: 'chart',
        chartId: 'inklingloop-engine-progress',
        caption: 'Custom engine decode speed across versions, with the hardware for each. Best runs and reruns are both shown.',
      },
      { type: 'h3', text: 'What failed' },
      {
        type: 'p',
        text: 'Most of the effort went into shrinking the cache under 850 bytes per token, and those attempts mostly failed. My table of failed changes has 19 rows. These are the ones that taught me the most.',
      },
      {
        type: 'table',
        columns: ['Change', 'Measured result', 'Why I dropped it'],
        rows: [
          ['One shared, training-free latent for all eight global visits', '+0.135 nats at 720 bytes', 'Values are much harder to compress than keys. Fails G1'],
          ['Trained cross-pass latent, layer-local training', 'KL 0.164 at 720 bytes', 'No end-to-end loss, so the error ceiling sits far above the gate'],
          ['Sharing keys and values across loop passes, uncompressed', 'KL 0.0213, top-1 93.8% at 16,384 bytes', "Passes don't predict each other well. Top-1 misses 97%"],
          ['Streaming heads, half the heads keep a sink and a 1,024-token window', 'KL 0.0381 at 16,384 bytes', 'Worse than the plain quantised cache at every byte count tried'],
          ['Uniform low-bit K and V (int3/int2, int2/int2)', 'Top-1 under 97% at 5 to 7 KB', 'Top-1 gate missed in every variant'],
          ['Best zero-training consensus, INT2 codes', 'KL 0.0402, top-1 92.2% at 800 bytes', 'Closest under 850, and still fails both gates'],
          ['LFU and static expert caches', 'At 4.5 GiB, LFU 19.8% and static 33.7% misses', 'Static hot sets collapsed on code. LRU won at every size'],
          ['64K-vocabulary drafter', 'Acceptance about 40% lower, speed 17.7 tok/s against 29.0', 'Slower overall'],
          ['Compiled attention inside the speculative decoder', '61.6 tok/s on one run', 'Invalid, because the output was wrong. The manual path, at 30 to 36 tok/s, stayed'],
          ['Memory-mapped SSD cache', 'Expert time 2.0 s per token at 1M, against 0.42 s with direct I/O', 'Cache reads evicted the experts from the page cache'],
        ],
      },
      {
        type: 'chart',
        chartId: 'kv-compression-tradeoff',
        caption: 'Cache bytes per token against KL divergence for each compression variant, with reference lines at KL 0.02 (the gate) and 850 bytes (the target). Only the 9,216-byte and 7,168-byte variants pass the token gate.',
      },
      {
        type: 'p',
        text: "The first lesson is that a looped model punishes naive cache sharing. Each visit wants its own view of the history, and passes don't stand in for each other well enough.",
      },
      {
        type: 'p',
        text: 'The second is that a KL gate can pass while generation fails. A looped-latent paper I read reports KL 0.016 at 4x compression, while GSM8K fell from 0.82 to 0.59. My gates measured per-token drift, so I had the same blind spot in a milder form.',
      },
      {
        type: 'p',
        text: 'The third is about measurement. My expert traces came from documents, not chat. And my needle test, which hides a passkey in a long document and asks for it back, was invalid. It scored 0 of 9 matches, including the fp16 baseline, and returned filler text.',
      },
      {
        type: 'callout',
        label: 'Invalid test',
        text: 'the passkey harness failed every case, the fp16 baseline included. Long-context recall is not measured on this project.',
      },
      {
        type: 'chart',
        chartId: 'expert-cache-miss',
        caption: 'Expert-cache miss rate against cache size for LRU, LFU and static policies, measured on the 49,152-token trace set. LRU is best at every size tested.',
      },
      { type: 'h3', text: "What I read but didn't run" },
      {
        type: 'p',
        text: 'These papers came from my reading notes and search summaries. I did not run any of them, and claims are as the papers state them. Where I only had the abstract, I say so.',
      },
      {
        type: 'table',
        columns: ['Paper (arXiv)', 'What it reports', 'Why it matters here'],
        rows: [
          ['Ouro, 2510.25741', 'Last-loop KV reuse, MATH-500 80.40 against 82.40', 'Disagrees with my pass-sharing losses'],
          ['BeNice!, 2610.31633', 'Post-training fix for naive sharing', 'The closest repair-after-sharing approach, and it needs training'],
          ['Looped Latent Attention, 2607.15456', 'KL 0.016 at 4x, GSM8K 0.82 to 0.59', 'Warns that KL alone can pass while generation fails'],
          ['ResidualQuant, 2610.10381', 'INT4 anchor with INT2 residuals, reported 80.7% KV cut', 'The same idea as my passing 7,168-byte variant'],
          ['LoopKV, 2611.04137', 'Naive last-loop reuse loses 44 points on MATH at 8K in their engine', 'Matches my pass-sharing finding'],
          ['CECAR, 2611.20119', 'Qwen3-30B-A3B at 12.5 tok/s with 24 of 128 experts cached, read in part', 'The closest published analogue, on a bigger card'],
        ],
      },
      { type: 'divider' },
      {
        type: 'h2',
        text: "Part 4: Fact-checking Osaurus's SSD prefix cache, and a Linux port",
        id: 'part-4-fact-checking-osaurus-s-ssd-prefix-cache-and-a-linux-port',
      },
      { type: 'h3', text: 'The claim' },
      {
        type: 'p',
        text: "Osaurus is a macOS local-AI app. On 28 November, dealign.ai, who makes the Inkling quant that Osaurus ships, posted that its SSD prefix cache kept about 11 GB of saved prefixes on disk instead of RAM, during a test that grew from about 4,800 to 230,000 tokens on a roughly 16 GB quant of Inkling 2 Mini. Without it, the post says, memory would have reached 36 to 38 GB. The headline was that RAM stays close to the model's size.",
      },
      {
        type: 'p',
        text: 'I could not run the test. The quant is MLX-only, for Apple silicon. So I checked the arithmetic, the public docs and the pull requests.',
      },
      { type: 'h3', text: 'The arithmetic' },
      {
        type: 'p',
        text: 'The model files total about 15.6 GB. The full-attention cache at 230K is eight visits, times 4 KiB per visit per token, times 230,000 tokens, about 7.0 GiB. The sliding windows add about 160 MiB. Weights plus live cache come to about 23 GB, and adding the 11 GB of saved prefixes in RAM gives 34 to 35 GB. The post says 36 to 38 GB. My number is about 2 GB short, which is probably runtime overhead. I have not measured that.',
      },
      {
        type: 'chart',
        chartId: 'osaurus-ram',
        caption: 'Estimated RAM at 230K tokens for Inkling 2 Mini: weights only, weights plus live cache, and weights plus live cache plus saved prefixes in RAM. All are estimates.',
      },
      { type: 'h3', text: 'What is true and what is overstated' },
      {
        type: 'p',
        text: "The mechanism is real. Osaurus has an SSD tier that stores prefixes and restores them on a hit, with a RAM copy in front. The disk saving is real too. A fix merged on 22 November cut the largest saved entry from 2.10 GB to 532 MB, and the footprint after one long loop from 15.47 GB to 4.21 GB. That is about 3.7 times less, by the pull request's own numbers.",
      },
      {
        type: 'p',
        text: '"RAM stays near model size" holds only at short context. At 230K, the live cache for the running conversation still sits in RAM, about 7 GiB. The SSD tier removes saved copies of other prefixes, not the live cache. The default RAM tier is also 1/16 of physical RAM, about 2 GB on a 32 GB Mac, so under default settings most of the 11 GB would sit on disk anyway.',
      },
      {
        type: 'p',
        text: 'The restore benefit is plausible but unmeasured. Reading back about 7 GB should take seconds, by my estimate, while the post\'s "minutes" for re-prefill is something I did not time.',
      },
      { type: 'h3', text: 'The Linux port' },
      {
        type: 'p',
        text: 'I wanted to see whether the same two-tier idea works on my own machine. The base was UnbiasedStrata, an open-source engine that already runs Inkling 2 Mini on CUDA. Some of its engines kept a RAM cache of parked conversations and had a manual save command, but none had an automatic disk tier, and its Inkling engine could not save its state at all. I added both.',
      },
      {
        type: 'p',
        text: 'The engine saves the exact end-of-prompt state as one checksummed, versioned file, and refuses any file from a different model or configuration. A cache manager sits above it, with an SSD layer under a size limit and a RAM layer on a memory-backed filesystem. Lookups compare the tokens exactly after the hash, so a collision cannot return the wrong state.',
      },
      {
        type: 'p',
        text: 'The port compiles for my RTX 4060 with CUDA 13.5, and its cache manager passes 66 of 66 unit tests on macOS and Linux. That is all it has done. It has not produced one restored-prefix generation on my machine, and I have no measurements of RAM, disk, restore time or output correctness.',
      },
      {
        type: 'p',
        text: "The blocker is the file format. The engine decodes only NVFP4, Q8_0, Q5_K, Q6_K, IQ3_XXS and IQ4_XS tensors. Every Inkling file small enough for 8 GB of VRAM plus about 15 GB of RAM uses other types, and the GGUF variants I could use also write a metadata prefix the engine doesn't read. The only fully supported file is 17.6 GB, which does not fit. The fix is kernel work I have not sized, so the port is compiled and tested but cannot run end to end yet.",
      },
      { type: 'divider' },
      {
        type: 'h2',
        text: 'Verdict: which model, under which circumstances',
        id: 'verdict-which-model-under-which-circumstances',
      },
      {
        type: 'table',
        columns: ['Situation', 'My pick', 'What I measured'],
        rows: [
          ['8 GB NVIDIA laptop, up to about 32K context, strongest model fully on the GPU', "Ternary Bonsai 2.5 27B (PTQ1_0, PrismML's fork, q4_0 cache)", 'About 728 tok/s prefill and 37 tok/s decode at empty context, about 32 tok/s at 32K'],
          ['Same laptop, short-to-medium chats, a large MoE, spare system RAM', 'Inkling 2 Mini, Q2_K_XL on llama.cpp, or IQ3_S exact on Strata', '45 tok/s at 32K on llama.cpp, 33 tok/s exact on Strata. Faster presets change answers'],
          ['Real 128K to 256K context on 8 GB', 'Neither, honestly', "Bonsai's weights plus a 256K cache don't fit, by my arithmetic. Inkling managed 9.2 tok/s with 256K merely allocated, 3.7 at 128K filled with the cache in RAM, and ran out of VRAM at 172,032 tokens with it on the GPU. Use a 12 to 16 GB GPU or accept slow answers"],
          ['Apple silicon, 32 GB or more, many long chats', 'An engine with a disk prefix tier, such as Osaurus', 'Untested by me. Live context still sits in RAM'],
          ['Avoid', 'Generic DFlash2 drafters on Bonsai, llama.cpp drafters for Inkling on 8 GB, RAM-hosted cache for deep decode', 'Reported 0% acceptance for generic drafters on Bonsai. Every llama.cpp Inkling drafter was slower here. 3.7 tok/s at 128K with cache in RAM'],
        ],
      },
      {
        type: 'p',
        text: 'For this laptop, Bonsai 2.5 is the model I would actually use. It fits on the GPU, and its decode stays around 30 tok/s out to 32K. Its MTP head is the obvious next experiment.',
      },
      {
        type: 'p',
        text: 'Inkling 2 Mini has the higher short-context ceiling, but only through settings that trade something away. Its exact path on Strata, at 33 tok/s, is respectable. Its drafters, tail-skip presets and long-context behaviour need more work before I would recommend them.',
      },
      {
        type: 'p',
        text: 'On both models, the cache decided what ran: how much context I asked for, and where the cache lived once it grew.',
      },
      { type: 'divider' },
      {
        type: 'h2',
        text: 'Where to head next, and should we lean on looped inference?',
        id: 'where-to-head-next-and-should-we-lean-on-looped-inference',
      },
      { type: 'p', text: 'This section is my opinion, not a result.' },
      { type: 'p', text: 'Short answer: yes, I would lean on looped inference, but not the way I tried it first.' },
      {
        type: 'p',
        text: 'The case for it is simple. A looped model reuses its own weights, so it gets more computation out of every byte it stores. On a laptop, bytes are the scarce thing. Inkling 2 Mini runs 48 layer visits from 24 stored layers, and that is exactly the trade a memory-poor device wants.',
      },
      {
        type: 'p',
        text: "The catch showed up in every one of my experiments. Each extra pass adds cache visits, and in a mixture-of-experts model each pass can also pull in experts that aren't on the GPU. The weights are shared, but the cost of using them is not. I tried to get that cost back after the fact, by sharing or compressing the cache across passes without retraining, and it failed every gate I set. The papers that make cross-pass sharing work, such as BeNice! and the shared-memory looped transformers, train or post-train the model for it. That is the part I would not skip again.",
      },
      { type: 'p', text: 'So here is where I would put effort next, roughly in order:' },
      {
        type: 'list',
        ordered: true,
        items: ["**Sharing that the model is trained for.** A frozen looped model won't share its cache cleanly. A short post-training pass that teaches it to, judged on real generations and not only on KL, is the most promising route to the small cache I wanted.", "**Expert caching plus a drafter that is exact.** An LRU expert cache already passed my gate in simulation, and Inkling's own MTP drafter was exact at about three tokens per step. A drafter makes each expert read count for several tokens, which matters most when experts live in system RAM.", '**Tiered cache placement.** Keep the recent window on the GPU, older context in RAM, and saved prefixes on SSD, as Osaurus does on the Mac. My tiered test matched the reference at short length, and the Linux port is waiting on an engine that can load a small enough file.', "**Engines that read the files people download.** Half my blockers were formats, not maths. A port that can't load a 9 GB file is a port nobody can use."],
      },
      {
        type: 'p',
        text: 'For an 8 GB laptop today, though, I would not wait for any of that. A ternary hybrid model like Bonsai 2.5 already fits, keeps a small cache because only a quarter of its layers need one, and runs at a steady speed. Looped inference is where I think the next big efficiency gain is. Hybrid ternary models are what I would ship this week.',
      },
      { type: 'h2', text: "What I'd do differently", id: 'what-i-d-do-differently' },
      {
        type: 'p',
        text: 'I would idle the laptop and set the performance profile before benchmarking. The Bonsai numbers are a floor because they came from a hot, balanced machine, and I should have fixed that first.',
      },
      {
        type: 'p',
        text: 'I would validate the benchmark before trusting the number. The 46.5 tok/s at 200K was a short-context decode with a label on it. The depth runs that reused zero tokens looked like results until I counted them. The needle harness was broken from the start. Every run should log the tokens it actually reused.',
      },
      {
        type: 'p',
        text: "I would set the quality gate before chasing speed. I spent time on tail-skip presets before I had a quality check, and those numbers can't be used as results yet.",
      },
      {
        type: 'p',
        text: "Small models have hard limits, and on an 8 GB card the cache is where they show up first. Bonsai 2.5 is the one I'd run today. Everything else here is either measured on hot hardware or missing, and I have tried to say which is which.",
      },
    ],
  },
]
