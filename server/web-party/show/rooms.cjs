'use strict'
const { createService } = require('../../ne-po-pravilam/room-service.cjs')
module.exports = createService({
  platform: 'web',
  Lobby: require('./01_LOBBY/shared/room.js'),
  showFlow: require('./join/rounds.js'),
  progress: require('./27_PROGRESS/store.cjs'),
  folder: process.env.GNH_SHOW_DATA_DIR || null
})
