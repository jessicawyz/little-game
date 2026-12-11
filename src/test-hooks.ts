import { ANIMALS, AREAS, ERAS, FOODS } from './content';
import { addHearts, advanceTime, GROVE_CAP, inviteToGrove, type State, type TestHooks } from './simulation';

export function installTestHooks(getState: () => State, refresh: () => void, teleport: (area: string, era: string) => void, getFPS: () => number,
  scene: Pick<TestHooks, 'getRenderStats' | 'getWildlife' | 'getFirefly'>) {
  const hooks: TestHooks = {
    teleport,
    giveItem(id, quantity) {
      if (!FOODS.some(food => food.id === id) || !Number.isInteger(quantity) || quantity < 0) throw new Error('Invalid test inventory input');
      const state = getState();
      state.inventory[id] = (state.inventory[id] ?? 0) + quantity;
      refresh();
    },
    setHearts(id, hearts) {
      const state = getState();
      if (!ANIMALS.some(animal => animal.id === id)) throw new Error('Unknown test species');
      addHearts(state, id, hearts - state.bonds[id].hearts);
      refresh();
    },
    advanceTime({ hours = 0, days = 0 }) {
      advanceTime(getState(), hours + days * 24);
      refresh();
    },
    setWeather(weather) {
      if (!['clear', 'rain', 'mist', 'snow'].includes(weather)) throw new Error('Invalid test weather');
      getState().weather = weather;
      refresh();
    },
    getState: () => structuredClone(getState()),
    get fps() { return getFPS(); },
    ...scene,
    fillGrove() {
      const state = getState();
      state.visited = AREAS.map(a => a.id);
      state.erasVisited = ERAS.map(e => e.id);
      state.day = Math.max(15, state.day);
      for (const animal of ANIMALS) {
        addHearts(state, animal.id, 10);
        if (state.grove.length < GROVE_CAP) inviteToGrove(state, animal.id);
      }
      refresh();
    },
  };
  Object.defineProperty(window, '__wildtime', { value: hooks, configurable: true });
}
