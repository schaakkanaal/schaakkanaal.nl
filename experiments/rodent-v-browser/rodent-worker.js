/* Dedicated Worker adapter for the isolated Rodent V WASM proof of concept. */
let pendingCommands = [];
let engineReady = false;

const originalConsoleLog = console.log.bind(console);
console.log = (...args) => {
  const line = args.map(String).join(" ");
  self.postMessage({ type: "stdout", line });
};

console.warn = (...args) => {
  self.postMessage({ type: "warning", line: args.map(String).join(" ") });
};

self.onmessage = (event) => {
  const message = event.data;
  if (message && message.type === "command") {
    sendCommand(String(message.command || ""));
  }
};

function sendCommand(command) {
  if (typeof self.rodentSend === "function" && engineReady) {
    self.rodentSend(command);
  } else {
    pendingCommands.push(command);
  }
}

async function startEngine() {
  try {
    importScripts("./wasm_exec.js");
    const go = new Go();
    const response = await fetch("./rodent.wasm");
    if (!response.ok) {
      throw new Error("Could not load rodent.wasm: HTTP " + response.status);
    }
    const bytes = await response.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes, go.importObject);

    // go.run enters the Go program. Its UCI input reader parks on a channel,
    // allowing this Worker to keep processing messages.
    const runPromise = go.run(result.instance);
    while (typeof self.rodentSend !== "function") {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    engineReady = true;
    self.postMessage({ type: "ready" });
    for (const command of pendingCommands) {
      self.rodentSend(command);
    }
    pendingCommands = [];

    await runPromise;
    self.postMessage({ type: "exit" });
  } catch (error) {
    self.postMessage({
      type: "error",
      message: error && error.stack ? error.stack : String(error)
    });
  }
}

startEngine();
