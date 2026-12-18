# Can Counter

How many Red Bulls have we had since a given date? Pick a start date, pick how many a day each of us usually drinks, and it estimates the total.

## Run it

```sh
pnpm install
pnpm dev        # local dev server
pnpm test       # vitest
pnpm build      # typecheck + static build into dist/
```

`dist/` is a plain static site with relative paths, so it can be dropped on any host or in any folder.

## How the estimate works

Each option in the "per day" dropdown has an average, a minimum and a maximum:

| Option            | Average | Min | Max |
| ----------------- | ------- | --- | --- |
| 1 a day           | 1       | 1   | 1   |
| 1–2 · mostly 1    | 1.25    | 1   | 2   |
| 1–2 · half & half | 1.5     | 1   | 2   |
| 1–2 · mostly 2    | 1.75    | 1   | 2   |
| 2 a day           | 2       | 2   | 2   |
| 2–3 · half & half | 2.5     | 2   | 3   |
| 3 a day           | 3       | 3   | 3   |

- Days are counted from the start date through today, both included.
- Best guess per person = days × average, rounded to whole cans. Range = days × min to days × max.
- The total is the sum of each person's rounded numbers, so it always matches the cards.
- On the can wall, each icon stands for 1, 2, 5, 10, 20, 50… cans, whichever keeps the wall at 200 icons or fewer.

Settings are saved in the browser (`localStorage`), so the page remembers them between visits.

## Code

- `src/counter.ts` — all the maths (pure, no DOM; `today` is passed in)
- `src/settings.ts` — defaults, plus loading and validating saved settings
- `src/format.ts` — number and unit formatting
- `src/main.ts` — wires it all to the page
