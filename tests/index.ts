import {
  type ActionStatusData,
  isState,
  State,
  withActionStatus,
} from "../index.ts";

let testIndex = 0;

function assert(value: unknown, expectedValue: unknown) {
  let valid = JSON.stringify(value) === JSON.stringify(expectedValue);

  console.log(`000${++testIndex}`.slice(-3), valid ? "Passed" : "Failed");

  if (!valid) {
    console.error(`Expected: ${JSON.stringify(expectedValue)}`);
    console.error(`Got: ${JSON.stringify(value)}`);

    throw new Error("Test value mismatch");
  }
}

let state = new State(10);

let testValue = [100, -3];
let unsubscribe = [
  state.on("update", ({ current }) => {
    testValue[0] += current;
  }),
  state.on("update", ({ current }) => {
    testValue[1] *= current;
  }),
];

console.log("State");

assert(isState(state), true);
assert(isState({}), false);

assert(state.getValue(), 10);
assert(state._callbacks.update?.size, 2);
assert(testValue[0], 100);
assert(testValue[1], -3);

state.setValue(2);
assert(state.getValue(), 2);
assert(testValue[0], 102);
assert(testValue[1], -6);

state.setValue(-25);
assert(state.getValue(), -25);
assert(testValue[0], 77);
assert(testValue[1], 150);

unsubscribe[1]();
assert(state._callbacks.update?.size, 1);

state.setValue(12);
assert(state.getValue(), 12);
assert(testValue[0], 89);
assert(testValue[1], 150);

state.setValue((value) => value - 2);
assert(state.getValue(), 10);
assert(testValue[0], 99);
assert(testValue[1], 150);

async function delay(dt: number) {
  return new Promise<void>((r) => setTimeout(r, dt));
}

function transform({ initial, pending }: ActionStatusData) {
  return [initial, pending];
}

let [fetchSquare, squareStatus] = withActionStatus(async (x: number) => {
  await delay(1000);
  return x * x;
});

let statusData = squareStatus.getValue();
let xsq = -1;

console.log("\nActionStatus: default mode");

assert(transform(statusData), [true, false]);

squareStatus.on("set", ({ current }) => {
  statusData = current;
});

fetchSquare(5).then((res) => {
  xsq = res;
});

await delay(500);
assert(transform(statusData), [false, true]);
assert(xsq, -1);

await delay(550);
assert(transform(statusData), [false, false]);
assert(xsq, 25);

console.log("\nActionStatus: delayed");

xsq = -1;
squareStatus.reset();

assert(transform(statusData), [true, false]);

fetchSquare(5, { delay: 550 }).then((res) => {
  xsq = res;
});

await delay(350);
assert(transform(statusData), [true, false]);
assert(xsq, -1);

await delay(350);
assert(transform(statusData), [false, true]);
assert(xsq, -1);

await delay(350);
assert(transform(statusData), [false, false]);
assert(xsq, 25);

console.log("\nActionStatus: silent");

xsq = -1;
squareStatus.reset();

assert(transform(statusData), [true, false]);

fetchSquare(5, { silent: true }).then((res) => {
  xsq = res;
});

await delay(350);
assert(transform(statusData), [true, false]);
assert(xsq, -1);

await delay(350);
assert(transform(statusData), [true, false]);
assert(xsq, -1);

await delay(350);
assert(transform(statusData), [false, false]);
assert(xsq, 25);

console.log("\nPassed");
