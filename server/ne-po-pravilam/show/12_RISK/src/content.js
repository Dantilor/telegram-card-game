const RiskBank={
  "boards": [
    {
      "players": [
        3
      ],
      "side": 5,
      "empty": 6,
      "ordinary": 11,
      "rare": 6,
      "legendary": 2
    },
    {
      "players": [
        4
      ],
      "side": 6,
      "empty": 9,
      "ordinary": 16,
      "rare": 8,
      "legendary": 3
    },
    {
      "players": [
        5,
        6
      ],
      "side": 7,
      "empty": 12,
      "ordinary": 22,
      "rare": 11,
      "legendary": 4
    },
    {
      "players": [
        7,
        8
      ],
      "side": 8,
      "empty": 16,
      "ordinary": 29,
      "rare": 14,
      "legendary": 5
    }
  ],
  "values": {
    "empty": 0,
    "ordinary": 1,
    "rare": 2,
    "legendary": 3
  },
  "picks": 4,
  "rounds": 3,
  "score_by_total": {
    "0": 0,
    "1-2": 1,
    "3-4": 2,
    "5-6": 3,
    "7+": 4
  }
};if(typeof module!=='undefined')module.exports=RiskBank;