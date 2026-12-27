// Runs the engine without a window, in its own thread so that a long calculation cannot block the server.
import { parentPort, workerData } from 'node:worker_threads';
import { createEngine } from './engine.mjs';

let current = 0;
const flag = new Int32Array(workerData.stop), engine = createEngine({ stopped: () => Atomics.load(flag, 0) === current });
parentPort.on('message', ({ id, op, args, timeout }) => {
  let r; current = id;
  // The request travels as text: objects from this thread have other prototypes than those inside the engine.
  try { r = { result: JSON.parse(engine.js(`JSON.stringify(NLagent.call(${JSON.stringify(op)}, JSON.parse(${JSON.stringify(JSON.stringify(args || {}))})))`, timeout)) }; }
  catch (e) { r = { error: e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' ? 'Stopped: the time limit was exceeded.' : String(e && e.message || e) }; }
  parentPort.postMessage({ id, ...r });
});
parentPort.postMessage({ ready: true });
