# PitchLab

PitchLab runs locally. The Vite dev server listens on the loopback interface and reloads when you edit files in `src/`.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Run `npm test` for the simulator and archive checks, or `npm run build` to type-check and build into the ignored `dist/` directory. Use Node 22.18 or later.

Famous games use sourced results and schematic recreations of selected phases. The sandbox uses its own simulated events and metrics.

## Live match

The default view is a five-minute simulation with two autonomous teams. Change either side’s tactics mid-match, or pause by dragging a player to a new position. Turn on **Passing lanes** to see the current ball carrier’s options. **Start control run** copies the current state and advances it beside your edits. **Rewind 10s** restores a recent checkpoint so you can try a different intervention.

In Famous Games, **Simulate from here** starts a live match from the current illustrated frame.
