declare module 'circomlibjs' {
  export function buildPoseidon(): Promise<
    ((inputs: bigint[]) => bigint) & {
      F: {
        toString: (value: bigint) => string;
      };
    }
  >;
}
