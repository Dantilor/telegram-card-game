const CoreBank={
  "coordinate_system": "row,column relative to center; negative row=up; negative column=left",
  "rules": {
    "rounds": 3,
    "turns_per_round": 6,
    "capture": "4 points if core ends any turn on own base",
    "special_effects_per_turn": 1
  },
  "arenas": [
    {
      "players": 3,
      "variant": 1,
      "grid_size": 7,
      "shape": "diamond",
      "shape_limit": 4,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          2,
          1
        ],
        [
          1,
          -2
        ],
        [
          -2,
          0
        ]
      ],
      "barriers": [
        [
          0,
          2
        ],
        [
          2,
          2
        ],
        [
          -1,
          2
        ],
        [
          0,
          -2
        ]
      ],
      "portals": {
        "A": [
          [
            1,
            0
          ],
          [
            1,
            -3
          ]
        ],
        "B": [
          [
            -2,
            1
          ],
          [
            2,
            0
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            0,
            -3
          ],
          "direction": "down"
        },
        {
          "cell": [
            3,
            0
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            1
          ],
          "direction": "up"
        },
        {
          "cell": [
            2,
            -1
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2
      ]
    },
    {
      "players": 3,
      "variant": 2,
      "grid_size": 7,
      "shape": "diamond",
      "shape_limit": 4,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          2,
          1
        ],
        [
          1,
          -2
        ],
        [
          -2,
          0
        ]
      ],
      "barriers": [
        [
          -1,
          -1
        ],
        [
          2,
          2
        ],
        [
          -1,
          2
        ],
        [
          0,
          -2
        ]
      ],
      "portals": {
        "A": [
          [
            1,
            0
          ],
          [
            1,
            -3
          ]
        ],
        "B": [
          [
            -2,
            1
          ],
          [
            2,
            0
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            0,
            -3
          ],
          "direction": "down"
        },
        {
          "cell": [
            3,
            0
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            1
          ],
          "direction": "up"
        },
        {
          "cell": [
            2,
            -1
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2
      ]
    },
    {
      "players": 3,
      "variant": 3,
      "grid_size": 7,
      "shape": "diamond",
      "shape_limit": 4,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          2,
          1
        ],
        [
          1,
          -2
        ],
        [
          -2,
          0
        ]
      ],
      "barriers": [
        [
          -1,
          -1
        ],
        [
          1,
          -1
        ],
        [
          -1,
          2
        ],
        [
          0,
          -2
        ]
      ],
      "portals": {
        "A": [
          [
            1,
            0
          ],
          [
            1,
            -3
          ]
        ],
        "B": [
          [
            -2,
            1
          ],
          [
            2,
            0
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            0,
            -3
          ],
          "direction": "down"
        },
        {
          "cell": [
            3,
            0
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            1
          ],
          "direction": "up"
        },
        {
          "cell": [
            -3,
            0
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2
      ]
    },
    {
      "players": 4,
      "variant": 1,
      "grid_size": 7,
      "shape": "diamond",
      "shape_limit": 5,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          -2,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          -1
        ],
        [
          -1,
          -2
        ]
      ],
      "barriers": [
        [
          2,
          2
        ],
        [
          2,
          -2
        ],
        [
          -2,
          -2
        ],
        [
          -2,
          2
        ]
      ],
      "portals": {
        "A": [
          [
            3,
            0
          ],
          [
            -3,
            0
          ]
        ],
        "B": [
          [
            0,
            -3
          ],
          [
            0,
            3
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            2,
            0
          ],
          "direction": "left"
        },
        {
          "cell": [
            0,
            -2
          ],
          "direction": "up"
        },
        {
          "cell": [
            -2,
            0
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            2
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 4,
      "variant": 2,
      "grid_size": 7,
      "shape": "diamond",
      "shape_limit": 5,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          -2,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          -1
        ],
        [
          -1,
          -2
        ]
      ],
      "barriers": [
        [
          3,
          2
        ],
        [
          2,
          -3
        ],
        [
          -3,
          -2
        ],
        [
          -2,
          3
        ]
      ],
      "portals": {
        "A": [
          [
            2,
            2
          ],
          [
            -2,
            -2
          ]
        ],
        "B": [
          [
            2,
            -2
          ],
          [
            -2,
            2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            2,
            0
          ],
          "direction": "left"
        },
        {
          "cell": [
            0,
            -2
          ],
          "direction": "up"
        },
        {
          "cell": [
            -2,
            0
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            2
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 4,
      "variant": 3,
      "grid_size": 7,
      "shape": "diamond",
      "shape_limit": 5,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          -2,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          -1
        ],
        [
          -1,
          -2
        ]
      ],
      "barriers": [
        [
          3,
          1
        ],
        [
          1,
          -3
        ],
        [
          -3,
          -1
        ],
        [
          -1,
          3
        ]
      ],
      "portals": {
        "A": [
          [
            2,
            2
          ],
          [
            -2,
            -2
          ]
        ],
        "B": [
          [
            2,
            -2
          ],
          [
            -2,
            2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            2,
            0
          ],
          "direction": "left"
        },
        {
          "cell": [
            0,
            -2
          ],
          "direction": "up"
        },
        {
          "cell": [
            -2,
            0
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            2
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 5,
      "variant": 1,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 5,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          -1,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ],
        [
          1,
          -2
        ],
        [
          0,
          2
        ]
      ],
      "barriers": [
        [
          0,
          -4
        ],
        [
          3,
          2
        ],
        [
          -3,
          2
        ],
        [
          0,
          3
        ]
      ],
      "portals": {
        "A": [
          [
            -3,
            0
          ],
          [
            0,
            1
          ]
        ],
        "B": [
          [
            2,
            -2
          ],
          [
            -2,
            1
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            2,
            2
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -3
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -1
          ],
          "direction": "down"
        },
        {
          "cell": [
            -2,
            0
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 5,
      "variant": 2,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 5,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          -1,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ],
        [
          1,
          -2
        ],
        [
          0,
          2
        ]
      ],
      "barriers": [
        [
          1,
          4
        ],
        [
          3,
          2
        ],
        [
          -3,
          2
        ],
        [
          0,
          3
        ]
      ],
      "portals": {
        "A": [
          [
            -3,
            0
          ],
          [
            0,
            1
          ]
        ],
        "B": [
          [
            2,
            -2
          ],
          [
            -2,
            1
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            2,
            2
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -3
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -1
          ],
          "direction": "down"
        },
        {
          "cell": [
            -2,
            0
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 5,
      "variant": 3,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 5,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          -1,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ],
        [
          1,
          -2
        ],
        [
          0,
          2
        ]
      ],
      "barriers": [
        [
          3,
          0
        ],
        [
          4,
          1
        ],
        [
          -3,
          2
        ],
        [
          0,
          3
        ]
      ],
      "portals": {
        "A": [
          [
            -3,
            0
          ],
          [
            0,
            1
          ]
        ],
        "B": [
          [
            2,
            -2
          ],
          [
            -2,
            1
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            2,
            2
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -3
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -1
          ],
          "direction": "down"
        },
        {
          "cell": [
            -2,
            0
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 6,
      "variant": 1,
      "grid_size": 9,
      "shape": "cross",
      "shape_limit": 2,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          -2
        ],
        [
          -1,
          -2
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ]
      ],
      "barriers": [
        [
          -3,
          -2
        ],
        [
          3,
          1
        ],
        [
          -4,
          1
        ],
        [
          2,
          1
        ]
      ],
      "portals": {
        "A": [
          [
            -1,
            0
          ],
          [
            1,
            0
          ]
        ],
        "B": [
          [
            0,
            4
          ],
          [
            1,
            -3
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -1,
            -4
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            1
          ],
          "direction": "left"
        },
        {
          "cell": [
            -1,
            -1
          ],
          "direction": "right"
        },
        {
          "cell": [
            -3,
            0
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 6,
      "variant": 2,
      "grid_size": 9,
      "shape": "cross",
      "shape_limit": 2,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          -2
        ],
        [
          -1,
          -2
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ]
      ],
      "barriers": [
        [
          1,
          3
        ],
        [
          3,
          1
        ],
        [
          -1,
          3
        ],
        [
          -3,
          1
        ]
      ],
      "portals": {
        "A": [
          [
            -1,
            0
          ],
          [
            1,
            0
          ]
        ],
        "B": [
          [
            -4,
            2
          ],
          [
            1,
            -3
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -1,
            -4
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            1
          ],
          "direction": "left"
        },
        {
          "cell": [
            -1,
            -1
          ],
          "direction": "right"
        },
        {
          "cell": [
            0,
            4
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 6,
      "variant": 3,
      "grid_size": 9,
      "shape": "cross",
      "shape_limit": 2,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          -2
        ],
        [
          -1,
          -2
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ],
        [
          1,
          2
        ],
        [
          2,
          0
        ]
      ],
      "barriers": [
        [
          1,
          3
        ],
        [
          3,
          1
        ],
        [
          -1,
          3
        ],
        [
          -3,
          1
        ]
      ],
      "portals": {
        "A": [
          [
            -1,
            0
          ],
          [
            1,
            0
          ]
        ],
        "B": [
          [
            -2,
            3
          ],
          [
            1,
            -3
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -1,
            -4
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            1
          ],
          "direction": "left"
        },
        {
          "cell": [
            -1,
            -1
          ],
          "direction": "right"
        },
        {
          "cell": [
            -3,
            0
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 7,
      "variant": 1,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 6,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          2
        ],
        [
          2,
          1
        ],
        [
          2,
          -1
        ],
        [
          0,
          -2
        ],
        [
          -2,
          -2
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ]
      ],
      "barriers": [
        [
          -4,
          0
        ],
        [
          -2,
          4
        ],
        [
          2,
          -2
        ],
        [
          4,
          1
        ]
      ],
      "portals": {
        "A": [
          [
            2,
            0
          ],
          [
            -4,
            -2
          ]
        ],
        "B": [
          [
            -4,
            -1
          ],
          [
            3,
            -2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -1,
            1
          ],
          "direction": "left"
        },
        {
          "cell": [
            0,
            2
          ],
          "direction": "right"
        },
        {
          "cell": [
            1,
            -2
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -4
          ],
          "direction": "right"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 7,
      "variant": 2,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 6,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          2
        ],
        [
          2,
          1
        ],
        [
          2,
          -1
        ],
        [
          0,
          -2
        ],
        [
          -2,
          -2
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ]
      ],
      "barriers": [
        [
          -4,
          0
        ],
        [
          -2,
          4
        ],
        [
          2,
          -2
        ],
        [
          4,
          1
        ]
      ],
      "portals": {
        "A": [
          [
            2,
            0
          ],
          [
            -4,
            -2
          ]
        ],
        "B": [
          [
            -4,
            -1
          ],
          [
            3,
            -2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -1,
            1
          ],
          "direction": "left"
        },
        {
          "cell": [
            0,
            2
          ],
          "direction": "right"
        },
        {
          "cell": [
            1,
            -2
          ],
          "direction": "up"
        },
        {
          "cell": [
            1,
            -4
          ],
          "direction": "down"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 7,
      "variant": 3,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 6,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          2
        ],
        [
          2,
          1
        ],
        [
          2,
          -1
        ],
        [
          0,
          -2
        ],
        [
          -2,
          -2
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ]
      ],
      "barriers": [
        [
          -4,
          0
        ],
        [
          1,
          4
        ],
        [
          2,
          -2
        ],
        [
          4,
          1
        ]
      ],
      "portals": {
        "A": [
          [
            2,
            0
          ],
          [
            -4,
            -2
          ]
        ],
        "B": [
          [
            -4,
            -1
          ],
          [
            3,
            -2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -1,
            1
          ],
          "direction": "left"
        },
        {
          "cell": [
            0,
            2
          ],
          "direction": "right"
        },
        {
          "cell": [
            1,
            -2
          ],
          "direction": "up"
        },
        {
          "cell": [
            0,
            -4
          ],
          "direction": "up"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 8,
      "variant": 1,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 7,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          -2
        ],
        [
          0,
          -2
        ],
        [
          -2,
          -1
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ],
        [
          0,
          2
        ],
        [
          2,
          1
        ],
        [
          2,
          0
        ]
      ],
      "barriers": [
        [
          -1,
          -4
        ],
        [
          -3,
          -4
        ],
        [
          3,
          0
        ],
        [
          -2,
          -4
        ]
      ],
      "portals": {
        "A": [
          [
            1,
            -4
          ],
          [
            -4,
            1
          ]
        ],
        "B": [
          [
            3,
            -4
          ],
          [
            -3,
            -2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -3,
            -3
          ],
          "direction": "right"
        },
        {
          "cell": [
            4,
            3
          ],
          "direction": "up"
        },
        {
          "cell": [
            -1,
            3
          ],
          "direction": "left"
        },
        {
          "cell": [
            2,
            2
          ],
          "direction": "left"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 8,
      "variant": 2,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 7,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          -2
        ],
        [
          0,
          -2
        ],
        [
          -2,
          -1
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ],
        [
          0,
          2
        ],
        [
          2,
          1
        ],
        [
          2,
          0
        ]
      ],
      "barriers": [
        [
          -1,
          -4
        ],
        [
          -3,
          -4
        ],
        [
          3,
          0
        ],
        [
          -2,
          -4
        ]
      ],
      "portals": {
        "A": [
          [
            1,
            -4
          ],
          [
            -4,
            1
          ]
        ],
        "B": [
          [
            3,
            -4
          ],
          [
            -3,
            -2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -3,
            -3
          ],
          "direction": "down"
        },
        {
          "cell": [
            4,
            3
          ],
          "direction": "up"
        },
        {
          "cell": [
            -1,
            3
          ],
          "direction": "left"
        },
        {
          "cell": [
            2,
            2
          ],
          "direction": "left"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2,
        2,
        2
      ]
    },
    {
      "players": 8,
      "variant": 3,
      "grid_size": 9,
      "shape": "diamond",
      "shape_limit": 7,
      "center": [
        0,
        0
      ],
      "bases": [
        [
          1,
          -2
        ],
        [
          0,
          -2
        ],
        [
          -2,
          -1
        ],
        [
          -2,
          0
        ],
        [
          -1,
          2
        ],
        [
          0,
          2
        ],
        [
          2,
          1
        ],
        [
          2,
          0
        ]
      ],
      "barriers": [
        [
          -1,
          -4
        ],
        [
          -3,
          -4
        ],
        [
          -4,
          -2
        ],
        [
          -2,
          -4
        ]
      ],
      "portals": {
        "A": [
          [
            1,
            -4
          ],
          [
            -4,
            1
          ]
        ],
        "B": [
          [
            3,
            -4
          ],
          [
            -3,
            -2
          ]
        ]
      },
      "boosts": [
        {
          "cell": [
            -3,
            -3
          ],
          "direction": "right"
        },
        {
          "cell": [
            4,
            3
          ],
          "direction": "up"
        },
        {
          "cell": [
            -1,
            3
          ],
          "direction": "left"
        },
        {
          "cell": [
            2,
            2
          ],
          "direction": "left"
        }
      ],
      "shortest_turns_to_bases": [
        2,
        2,
        2,
        2,
        2,
        2,
        2,
        2
      ]
    }
  ],
  "simulation": {
    "independent_validation_rounds": 324000,
    "rounds_per_scenario_per_player_count": 9000,
    "tactical_bot_probability": 0.8,
    "results": {
      "3": {
        "tactical": {
          "old": {
            "move": 0.9033888888888889,
            "visit": 0.8794444444444445,
            "final": 0.2768888888888889,
            "gap": 0.639,
            "mean": 2.122074074074074
          },
          "new": {
            "move": 0.9878518518518519,
            "visit": 0.9226666666666666,
            "final": 0.3046666666666667,
            "gap": 0.04855555555555539,
            "mean": 2.743592592592593,
            "multi": 0.26933333333333337
          },
          "maxgap": 0.07833333333333314,
          "minvisit": 0.916
        },
        "random": {
          "old": {
            "move": 0.937,
            "visit": 0.6347777777777778,
            "final": 0.19211111111111112,
            "gap": 0.23111111111111104,
            "mean": 2.0612962962962964
          },
          "new": {
            "move": 0.9120555555555555,
            "visit": 0.6836666666666668,
            "final": 0.1731111111111111,
            "gap": 0.30855555555555564,
            "mean": 2.402888888888889,
            "multi": 0.06688888888888889
          },
          "maxgap": 0.5166666666666666,
          "minvisit": 0.6386666666666667
        },
        "skill": {
          "random": 2.3121111111111112,
          "tactical": 2.7352222222222218
        }
      },
      "4": {
        "tactical": {
          "old": {
            "move": 0.9932962962962963,
            "visit": 0.1988888888888889,
            "final": 0.06444444444444444,
            "gap": 0.023777777777777676,
            "mean": 1.8156388888888888
          },
          "new": {
            "move": 0.9722777777777778,
            "visit": 0.9327777777777778,
            "final": 0.33922222222222226,
            "gap": 0.03566666666666659,
            "mean": 2.410833333333333,
            "multi": 0.21566666666666667
          },
          "maxgap": 0.042999999999999705,
          "minvisit": 0.924
        },
        "random": {
          "old": {
            "move": 0.9893518518518518,
            "visit": 0.21288888888888888,
            "final": 0.075,
            "gap": 0.009222222222222243,
            "mean": 1.7864166666666668
          },
          "new": {
            "move": 0.9768148148148148,
            "visit": 0.8210000000000001,
            "final": 0.2976666666666667,
            "gap": 0.03811111111111106,
            "mean": 2.288416666666667,
            "multi": 0.14933333333333335
          },
          "maxgap": 0.08099999999999996,
          "minvisit": 0.8176666666666667
        },
        "skill": {
          "random": 2.3013333333333335,
          "tactical": 3.038555555555556
        }
      },
      "5": {
        "tactical": {
          "old": {
            "move": 0.962,
            "visit": 0.18022222222222223,
            "final": 0.06244444444444444,
            "gap": 1.283777777777778,
            "mean": 1.7558222222222222
          },
          "new": {
            "move": 0.9521111111111112,
            "visit": 0.7853333333333333,
            "final": 0.2503333333333333,
            "gap": 0.19377777777777774,
            "mean": 2.2160666666666664,
            "multi": 0.2447777777777778
          },
          "maxgap": 0.2333333333333334,
          "minvisit": 0.781
        },
        "random": {
          "old": {
            "move": 0.9793148148148149,
            "visit": 0.214,
            "final": 0.08022222222222222,
            "gap": 0.502111111111111,
            "mean": 1.7246222222222223
          },
          "new": {
            "move": 0.9828518518518519,
            "visit": 0.4937777777777777,
            "final": 0.15433333333333332,
            "gap": 0.30666666666666664,
            "mean": 2.0506,
            "multi": 0.09455555555555556
          },
          "maxgap": 0.3883333333333334,
          "minvisit": 0.48966666666666664
        },
        "skill": {
          "random": 2.1977777777777776,
          "tactical": 2.6156666666666664
        }
      },
      "6": {
        "tactical": {
          "old": {
            "move": 0.9874074074074074,
            "visit": 0.22166666666666668,
            "final": 0.09644444444444444,
            "gap": 0.9488888888888891,
            "mean": 1.8292037037037037
          },
          "new": {
            "move": 0.9775925925925927,
            "visit": 0.6607777777777778,
            "final": 0.17344444444444443,
            "gap": 0.10299999999999998,
            "mean": 1.9570925925925924,
            "multi": 0.10833333333333334
          },
          "maxgap": 0.12066666666666648,
          "minvisit": 0.6226666666666667
        },
        "random": {
          "old": {
            "move": 0.9847407407407407,
            "visit": 0.15,
            "final": 0.057666666666666665,
            "gap": 0.42466666666666675,
            "mean": 1.7932037037037036
          },
          "new": {
            "move": 0.9774814814814815,
            "visit": 0.6492222222222223,
            "final": 0.15922222222222224,
            "gap": 0.3737777777777778,
            "mean": 1.8617592592592593,
            "multi": 0.0888888888888889
          },
          "maxgap": 0.5310000000000001,
          "minvisit": 0.6256666666666667
        },
        "skill": {
          "random": 2.027111111111111,
          "tactical": 2.5047777777777775
        }
      },
      "7": {
        "tactical": {
          "old": {
            "move": 0.9961111111111111,
            "visit": 0.292,
            "final": 0.12211111111111111,
            "gap": 0.7214444444444443,
            "mean": 1.5113174603174604
          },
          "new": {
            "move": 0.9920740740740741,
            "visit": 0.5052222222222222,
            "final": 0.1328888888888889,
            "gap": 0.21777777777777776,
            "mean": 1.7039841269841272,
            "multi": 0.07844444444444444
          },
          "maxgap": 0.2333333333333334,
          "minvisit": 0.49666666666666665
        },
        "random": {
          "old": {
            "move": 0.9751666666666666,
            "visit": 0.24555555555555555,
            "final": 0.10333333333333333,
            "gap": 0.22233333333333327,
            "mean": 1.5107777777777778
          },
          "new": {
            "move": 0.983425925925926,
            "visit": 0.7066666666666667,
            "final": 0.1771111111111111,
            "gap": 0.4844444444444444,
            "mean": 1.777,
            "multi": 0.13055555555555554
          },
          "maxgap": 0.5209999999999999,
          "minvisit": 0.6993333333333334
        },
        "skill": {
          "random": 1.5996666666666666,
          "tactical": 2.2224444444444447
        }
      },
      "8": {
        "tactical": {
          "old": {
            "move": 0.9960740740740741,
            "visit": 0.307,
            "final": 0.10511111111111111,
            "gap": 0.07888888888888901,
            "mean": 1.5283888888888888
          },
          "new": {
            "move": 1.0,
            "visit": 0.3867777777777777,
            "final": 0.0908888888888889,
            "gap": 0.18522222222222226,
            "mean": 1.5121805555555554,
            "multi": 0.03877777777777778
          },
          "maxgap": 0.18599999999999994,
          "minvisit": 0.38166666666666665
        },
        "random": {
          "old": {
            "move": 0.9855925925925926,
            "visit": 0.20122222222222222,
            "final": 0.06266666666666666,
            "gap": 0.13088888888888905,
            "mean": 1.5555972222222223
          },
          "new": {
            "move": 0.9950555555555556,
            "visit": 0.7866666666666667,
            "final": 0.22533333333333336,
            "gap": 0.1494444444444445,
            "mean": 1.697611111111111,
            "multi": 0.24933333333333332
          },
          "maxgap": 0.16966666666666685,
          "minvisit": 0.781
        },
        "skill": {
          "random": 1.6902222222222223,
          "tactical": 2.2776666666666667
        }
      }
    }
  }
};if(typeof module!=='undefined')module.exports=CoreBank;