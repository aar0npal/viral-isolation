# React lessons from our 2023 code

The first version of Viral Isolation was handwritten for a class. It worked, and we shipped it. It also has most of the classic React mistakes, which makes it a good teacher.

Every "before" below is real code from the `legacy` branch, shortened only where marked `…`. Read any file with `git show legacy:src/pages/Game/Game.tsx`.

**The one idea behind most of these:** rendering is a calculation. Given the same props and state, a component returns the same screen and changes nothing else. Things that _do_ something belong in event handlers, or in effects.

| If you want to…                                                      | Use                              |
| -------------------------------------------------------------------- | -------------------------------- |
| Work something out from props or state                               | A plain variable during render   |
| React to a click, key press or submit                                | An event handler                 |
| Stay in sync with something outside React, such as a socket or timer | `useEffect` with a cleanup       |
| Change several related values together                               | `useReducer` with a pure reducer |
| Remember a value that never affects the screen                       | `useRef`                         |

## 1. Turn repeated blocks into data

`src/pages/Game/Game.tsx:297`. This is the famous comment.

```tsx
{/* TODO: refactor this monstrosity … */}
<LongPressButton
  text={gameConfig.viral.skill.mindsEye ? "Mind's Eye ✓" : "Mind's Eye"}
  callback={() => {
    dispatch({ type: GameConfigActionType.VIRAL_SKILL_MINDSEYE })
    socket.emit("viral-skill", { code: code, skill: "mindsEye", … })
  }}
  disabled={gameConfig.viral.skill.mindsEye || gameConfig.viral.skillPoints < ViralConfig.MINDSEYE_COST}
/>
{/* …and the same again for the other six skills */}
```

**Why it hurts.** Seven copies means seven places to fix one bug. The reducer had seven matching branches too. Only the names and costs differ, and those are data.

**Better.** Put the differences in a table, then loop.

```tsx
export const SKILLS = {
  mindsEye: { name: "Mind's Eye", requires: [], … },
  tank: { name: "Tank", requires: ["mindsEye"], … },
};

{SKILL_IDS.map((id) => (
  <Skill key={id} skill={SKILLS[id]} onLearn={() => act({ type: "learn", skill: id })} />
))}
```

**When.** Loop when the pieces share a shape. If two things only look alike today and will change for different reasons, keep them apart.

## 2. Share the component, not the copy

`src/pages/Game/RandomEvent.tsx:67`, `:145` and `:223`.

```tsx
export function GeneralEvent() {
  /* 77 lines */
}
export function ViralEvent() {
  /* the same 77 lines */
}
export function SurvivorEvent() {
  /* the same 77 lines */
}
```

**Why it hurts.** Only the title and the event list change. A fix to one dialog is easy to forget in the other two.

**Better.** Pass the differences as props.

```tsx
<EventButton title="Viral Event" events={viralEvents} />
<EventButton title="Survivor Event" events={survivorEvents} />
```

**When.** Use props for different values. Use `children` for different content inside the same frame.

## 3. Never do things while rendering

`src/pages/Game/Game.tsx:160`, called in the component body at line 179.

```tsx
function manageGame() {
  if (gameConfig.status === GameStatus.ONGOING && gameConfig.survivors.every(…)) {
    dispatch({ type: GameConfigActionType.END_GAME });
    socket.emit("game-end", { code: code });
    navigate(`/results/${code}`);
  }
  …
  socket.emit("next-turn", { code: code, turn: gameConfig.turn, round: gameConfig.round });
}

manageGame();
return ( … );
```

**Why it hurts.** React may render at any time, more than once, and may throw a render away. Every render here sent a network message and wrote to the database. In development, Strict Mode renders twice, so it sent two.

**Better.** Decide inside the reducer, because "is the game over?" is part of the rules. The screen then only shows the answer.

```tsx
function endTurn(state) {
  const next = advance(state);
  return isOver(next) ? { ...next, phase: "over" } : next;
}

if (game.phase === "over") return <Results game={game} />;
```

**When.** A click causes it? Event handler. The rules cause it? Reducer. The screen must match an outside system? Effect. During render? Never.

## 4. Reducers must return new objects

`src/pages/Game/gameConfigReducer.ts:34`.

```ts
houses[houseIndex] = { ...houses[houseIndex], numOfItems: … };
survivors[survivorIndex].housesEntered.push(id);
return { ...state, houses, survivors };
```

**Why it hurts.** `houses` and `survivors` are the _old_ arrays, changed in place. React may run a reducer twice to check that it is pure. The second run pushes the same house again.

**Better.** Copy each level you change.

```ts
return {
  ...state,
  survivors: state.survivors.map((s) => (s.id === id ? { ...s, housesEntered: [...s.housesEntered, house] } : s)),
};
```

**When.** Always, for React state. For deep state, clone once at the door and change the clone. Our new engine does that with `structuredClone` in `applyAction`.

## 5. Do not edit state in an event handler either

`src/pages/Lobby/Lobby.tsx:195`.

```tsx
<input defaultValue={player.name} onChange={(e) => (player.name = e.target.value)} />
```

**Why it hurts.** `player` lives in state, but React is never told it changed. Anything else showing the name stays out of date. It seemed to work only because the input remembers its own text.

**Better.** A controlled input. State goes in, changes come out.

```tsx
<input value={player.name} onChange={(e) => renamePlayer(player.id, e.target.value)} />
```

**When.** Use `value` + `onChange` when anything else needs the text as it is typed. Use `defaultValue` when you only read the form on submit.

## 6. A shallow copy is still shared inside

`src/pages/Lobby/Lobby.tsx:102`.

```tsx
let newList = [...playerList];
newList[0].image == viralImages[0] ? (newList[0].image = viralImages[1]) : (newList[0].image = viralImages[0]);
setPlayerList(newList);
```

**Why it hurts.** `[...playerList]` copies the list, not the players in it. `newList[0]` is the same object as `playerList[0]`, so this still changes old state. It also uses `? :` as an `if`, which hides that it assigns.

**Better.** Replace the object you change.

```tsx
setPlayerList((list) => list.map((player, i) => (i === 0 ? { ...player, image: next } : player)));
```

**When.** Use the `(list) => …` form when the new value depends on the old one.

## 7. Calculate it, do not copy it into state

`src/pages/Game/House.tsx:16`.

```tsx
const [entered, setEntered] = useState(false);

useEffect(() => {
  setEntered(survivor!.housesEntered.includes(id));
}, [survivor]);
```

**Why it hurts.** The same fact now lives in two places. For one moment after each turn, the button shows the previous survivor's answer. Then the effect runs and it renders again.

**Better.** One line, always right.

```tsx
const entered = survivor.housesEntered.includes(id);
```

**When.** If you can work it out from props or state, do not store it. Reach for `useMemo` only when measuring shows the calculation is slow.

## 8. Effects: list what you use, clean up what you start

`src/pages/Game/Game.tsx:21`.

```tsx
useEffect(() => {
  socket.emit("join", { code: code });
  socket.on("error", (data) => { … });
  socket.on("game-config", (data) => { … });
  return () => {
    socket.off("error");
    socket.off("game-config");
  };
}, []);
```

**Why it hurts.** The effect uses `code`, `socket` and `navigate`, but the empty list says it uses nothing. Go from one game to another and it stays joined to the first. Also, `socket.off("error")` with no function removes _every_ error listener, including ones other components added.

**Better.** List the values, and remove exactly the listener you added.

```tsx
useEffect(() => {
  const onConfig = (data) => dispatch({ type: "set", payload: data });
  socket.on("game-config", onConfig);
  socket.emit("join", { code });
  return () => {
    socket.off("game-config", onConfig);
  };
}, [socket, code]);
```

**When.** `[]` is right only if the effect truly uses nothing from the component. Let the linter check with `react/exhaustive-deps`. To read live data from outside React, `useSyncExternalStore` is usually simpler. Our new game screen uses it.

## 9. Give list items a real key

`src/pages/Lobby/Lobby.tsx:175`.

```tsx
{playerList.map((player, index) => (
  <div className="player" key={index}>
```

**Why it hurts.** The key tells React which item is which. Remove survivor 3 and survivor 4 becomes index 3. React thinks survivor 4 was removed and keeps the wrong text in the input.

**Better.**

```tsx
{
  players.map((player) => <PlayerCard key={player.id} player={player} />);
}
```

**When.** Use an id that belongs to the item. An index is fine only if the list never changes order, grows in the middle or shrinks.

## 10. `any` switches TypeScript off

`src/pages/Game/gameConfigReducer.ts:6` and `src/pages/Game/House.tsx:9`.

```ts
interface GameConfigAction {
  type: GameConfigActionType;
  payload?: any;
}
```

**Why it hurts.** A typo in a payload compiles, then breaks in the middle of a game. The editor cannot help you either.

**Better.** Describe each action. TypeScript then knows which fields go with which type.

```ts
type Action = { type: "learn"; skill: SkillId } | { type: "cure"; target: PlayerId } | { type: "roll" };
```

**When.** If a value comes from outside, such as a network message or a saved file, type it as `unknown` and check it. We use Zod for that.

## 11. The browser is not the referee

`server/controller/gameController.js:205`.

```js
viralSkill: function (socket, data) {
  const { code, skill, skillPoints, pointsRequired } = data;
  let newSkillPoints = skillPoints - pointsRequired;
  Game.findOneAndUpdate({ code: code }, { $set: { [`viral.skill.${skill}`]: true, "viral.skillPoints": newSkillPoints } })
```

**Why it hurts.** The browser says how many points it has _and_ what the skill costs. Anyone with developer tools can send `pointsRequired: -100`. The rules also existed twice, in the client and the server, and the two drifted apart.

**Better.** Send what the player _wants_. The server knows the rest.

```ts
socket.send(JSON.stringify({ type: "learn", skill: "tank" }));

// On the server
state = applyAction(state, playerId, action); // throws if it breaks a rule
```

**When.** Always, for anything shared between players. Showing a result early in the browser is fine, as long as the server has the last word.

## 12. Flatten promise chains, and update once

`server/controller/gameController.js:113`.

```js
Game.findOneAndUpdate({ … }, { $set: { "survivors.$.isInfected": true } })
  .then((doc) => {
    if (doc) {
      Game.findOneAndUpdate({ code: code }, { $inc: { "viral.skillPoints": infectSkillPoint, … } })
        .then((doc2) => { … })
        .catch((err) => { … });
    }
  })
  .catch((err) => { … });
```

**Why it hurts.** It is hard to read. Worse, it is two separate writes. If the second fails, the survivor is infected but the Viral never gets its points.

The nesting hid a real bug as well. At `connectionController.js:69`, one call passes only a filter and no update, so the "one connection at a time" lock was never set.

**Better.** Use `await`, and save everything in one write.

```ts
const next = applyAction(state, playerId, action);
await storage.put("state", next);
```

**When.** Use `await` for steps in order. Use `Promise.all` for steps that do not depend on each other.

## 13. Keep secrets out of the code

`src/App.tsx`, `server/index.js` and three more server files contain Rollbar access tokens.

**Why it hurts.** Git remembers. Deleting a token in a new commit does not remove it from history, and it is still on the `legacy` branch. Anyone who can read the repository can use it.

**Better.** Replace the tokens in Rollbar first, because that makes the leaked ones useless. Then load new ones from the environment, and keep the real `.env` file out of Git.

**When.** Always for server secrets. Anything in browser code is public, so only put tokens there that are designed to be public, and limit what they can do.

## A short checklist

- Could I calculate this instead of storing it?
- Does this effect really talk to something outside React?
- Would it still work if React rendered twice?
- Did I make a new object, or change the old one?
- Does every key belong to the item?
- Could a player cheat by editing this message?
