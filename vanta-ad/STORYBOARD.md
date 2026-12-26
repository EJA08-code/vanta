# Vanta launch film: storyboard

**Idea:** "The trade ends. The lesson shouldn't."
**Thread:** one small glowing candle, split across the middle into two halves. It closes in shot 1. The same two halves open in shot 7 and become the two pieces of the real Vanta mark.
**Palette:** near-black `#050505`, warm ivory `#F2EADB`, one accent: the app's own result green `#4CC38A` (`--win`).
**Pulse:** 120 BPM, so every cut (3, 7, 11, 16, 22, 26 s) lands on a beat.

## Features that work in the code, and the ones used

| Feature | Where | In the film |
|---|---|---|
| Trade editor with notes | `renderSheet` | Shot 5a: "Write it down." |
| Calendar with results and a note per day | `vCalendar` | Shot 5b: "Every day, noted." |
| "From your past" brings back `Lesson:` / `Mistake:` lines | `buildQuotes` | Shot 5c: "Lessons come back." |
| Trades as a gallery of screenshots | `gallery` | Shot 6: the landscape |
| Overview: total, curve, stats | `vOverview` | Shot 4: the window that assembles |
| Insights, Playbook, Import, Notion sync, Board, Columns, themes | | Real, but not shown |

All on-screen data is an invented sample journal (`sample/journal.mjs`), labelled "Sample data".

## Shots

| # | Time | Camera | What happens | Join to the next shot |
|---|---|---|---|---|
| 1 | 0-3 | Macro push-in, long lens, shallow focus | Light pours from the open seam of the candle. "The trade" ... it snaps shut ... "ends." | Candle bolts sideways, camera whips after it |
| 2 | 3-7 | Whip pan, then FPV chase | Hundreds of candles, scribbles and timestamps. A near miss on every beat, banking into turns | Candle brakes, camera overshoots, lens slams long |
| 3 | 7-11 | Dolly zoom: camera in, lens out | Sound drops out. Candle holds its size, the chaos stretches away. Time slows to a stop | One held frame, then time resumes on the beat |
| 4 | 11-16 | 180-degree orbit around the candle, then a one-second hold | Fragments fly in and become the window, one real layer at a time; complete by 14.3 s | Candle leads the camera into the screen |
| 5 | 16-22 | Macro tracking, two rack focuses | Lesson is typed, its day is found, the lesson comes back | Candle drops from the quote to its entry below |
| 6 | 22-26 | Crane up and pull back | One entry becomes an ordered landscape of entries | Lights go out inward, back to the candle |
| 7 | 26-30 | Slow settle, locked by 28.5 | Candle opens into the Vanta mark. "Vanta / The lesson shouldn't." | Clean final note |

## Framing

Both formats run the same action with different lenses, distances, window shape and layout.
Vertical uses the app's own narrow-window layout, and keeps text inside x 90-920, y 200-1400 (clear of TikTok's buttons and caption).
