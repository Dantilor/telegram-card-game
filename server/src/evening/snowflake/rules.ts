export const snowflakeRules = {
  avatars: ['fox', 'hare', 'bear', 'wolf', 'deer', 'squirrel', 'owl', 'hedgehog', 'cat', 'lynx', 'badger', 'raven'] as const,
  minPlayers: 3,
  maxPlayers: 8,
  startingBalance: 10,
  maxRounds: 10,
  turnSeconds: 30,
}

export type SnowflakeAvatar = (typeof snowflakeRules.avatars)[number]
