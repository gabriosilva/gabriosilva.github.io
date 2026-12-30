export const FLOCK: [x: number, facing: 1 | -1, outlined: boolean][];
export const RESTING_BIRD: string;
export function stir(bird: Element, wait?: number): void;
export function flyAway(form: Element): void;
export const TURN: number;
export function circle(bird: Element): boolean;
