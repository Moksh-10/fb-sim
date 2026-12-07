import type { PlayerId } from './analytics.mts';

type Position = [number,number];
export type Scene = {
  clock: string;
  title: string;
  note: string;
  carrier: PlayerId;
  positions: Partial<Record<PlayerId,Position>>;
  action?: 'restart' | 'regain';
  goal?: true;
};
export type Match = {
  title: string;
  short: string;
  upset?: true;
  home: string;
  away: string;
  score: string;
  result?: string;
  date: string;
  stage: string;
  theme: string;
  description: string;
  tactic: string;
  response: string;
  shapes: [string,string];
  featured: Partial<Record<PlayerId,string>>;
  scenes: Scene[];
  sandbox: string;
  sources: [string,string][];
};
export const scene = (
  clock: string,title: string,note: string,carrier: PlayerId,
  positions: Scene['positions'],options: Pick<Scene,'action'|'goal'> = {}
): Scene => ({clock,title,note,carrier,positions,...options});

