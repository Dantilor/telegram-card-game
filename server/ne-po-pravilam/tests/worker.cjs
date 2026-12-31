'use strict'
const { fork } = require('node:child_process')
const { join } = require('node:path')
function worker(t, directory) {
  const child = fork(join(__dirname, 'restart-worker.cjs'), [directory])
  const calls = new Map()
  let counter = 0
  child.on('message', ({ n, error, reply }) => {
    const {resolve, reject} = calls.get(n)
    calls.delete(n)
    if (error) reject(Error(error))
    else resolve(reply)
  })
  child.on('exit', () => { for(const {reject} of calls.values()) reject(Error('Worker exited')) })
  const kill = () => {
    if (!child.killed) child.kill('SIGKILL')
  }
  t.after(kill)
  return {
    kill,
    send: (action, time) => new Promise((resolve, reject) => {
      const n = ++counter
      calls.set(n, { resolve, reject })
      child.send({ n, action, time })
    })
  }
}
module.exports = { worker }
