# plainstate

This library's core vanilla TS/JS exports:

- State management: [State](#state) · [PersistentState](#persistentstate)
- Routing: [Route](#route) [ [SPA navigation](#spa-navigation) · [Navigation options](#navigation-options) · [URL matching](#url-matching) · [Type-safe routes](#type-safe-routes) · [SPA links](#spa-links) · [Routing middleware](#navigation-events-and-middleware) ]
- Async state management: [ActionStatus](#actionstatus) [ [Silent pending state](#silent-pending-state) · [Delayed pending state](#delayed-pending-state) ]

`State` is a thin data container that allows for data changes and subscriptions to data updates. It plays a central role in general-purpose shared state management, allowing application components to share data without coupling tightly to each other.

`Route` is a kind of `State`, with its data being the URL. Its purpose is interaction with the URL in a SPA fashion, without full-page reloads, via a `window.location`-like API.

`ActionStatus` is another kind of `State` separating an action's execution status from the action itself and the data it returns.

Alongside these core exports, the library exposes a few intermediary objects, all forming the following relation tree:

```
EventEmitter
  └─► State
        ├─► PersistentState
        ├─► URLState
        │     └─► Route
        └─► ActionStatus
```

- `EventEmitter` triggers actions without tightly coupling interacting components
- `State` is `EventEmitter` that stores data and emits an event whenever the data gets updated allowing for dynamic data sharing without tight coupling
- `PersistentState` is `State` that syncs its data to the browser storage and restores it on page reload
- `URLState` is `State` that stores the URL and updates it in a SPA fashion
- `Route` is `URLState` with a `window.location`-like SPA navigation API and a URL matching API
- `ActionStatus` is `State` representing an action's status (initial, pending, error)

\+ [Annotated live demos](#annotated-live-demos) · [Integrations](#integrations)

## State

`State` is a thin data container that allows for data changes and subscriptions to data updates. It enables data sharing across multiple parts of code without making these parts directly dependent on each other.

```js
import { State } from "plainstate";

const counterState = new State(42);

document.querySelector("button.plus").addEventListener("click", () => {
  counterState.setValue((value) => value + 1);
});

document.querySelector("button.reset").addEventListener("click", () => {
  counterState.setValue(0);
});

counterState.on("set", ({ current }) => {
  document.querySelector("output").textContent = String(current);
});
```
&#x2BC8; [Live demo: Shared state](https://codesandbox.io/p/sandbox/lqt3z2?file=%252Fsrc%252Findex.ts)

In this example, a button changes a counter value and an `<output>` element shows the updating value. Both elements are decoupled from each other: they are only aware of the shared counter state, but not of each other.

⬥ A `"set"` event callback is called each time the state value changes and immediately when the callback is added. Subscribe to the `"update"` event to have the callback respond only to the subsequent state changes without the immediate invocation.

&#x2BC8; [Live demo: Shared form input state](https://codesandbox.io/p/sandbox/4q7f99?file=%252Fsrc%252Findex.ts)

⬥ Inside event handlers, read the current and previous state values via the `{ current, previous }` properties of the handler's parameter. Elsewhere, read the current value with the state's `.getValue()` method.

⬥ With TypeScript, the value type of a `State` instance is inferred from its initial value, or it can be explicitly specified with a generic type as `new State<T>(value)`.

## PersistentState

`PersistentState` is a kind of `State` that syncs its data to a browser storage, like `localStorage` or `sessionStorage`, and restores it on page reload. The way it's used is almost identical to `State`.

```diff
- import { State } from "plainstate";
+ import { PersistentState } from "plainstate";

- const counterState = new State(42);
+ const counterState = new PersistentState(42, { key: "counter" });

  document.querySelector("button.plus").addEventListener("click", () => {
    counterState.setValue((value) => value + 1);
  });

  document.querySelector("button.reset").addEventListener("click", () => {
    counterState.setValue(0);
  });

  counterState.on("set", ({ current }) => {
    document.querySelector("output").textContent = String(current);
  });
```

⬥ By default, `PersistentState` stores its data at the specified `key` in `localStorage` and transforms the data with `JSON.stringify()` and `JSON.parse()`. Switch to `sessionStorage` by setting `options.session` to `true` in `new PersistentState(value, options)`. Set custom `serialize()` and `deserialize()` in `options` to override the default data transforms. Alternatively, use custom `{ read(), write()? }` as `options` to set up custom interaction with an external storage.

⬥ Instances of `PersistentState` automatically sync their values with the browser storage when created and updated. At other times, call `.emit("sync")` on a `PersistentState` instance to sync its value from the browser storage when needed.

## Route

`Route` stores the URL and exposes a `window.location`-like API for SPA navigation with a URL matching API.

```js
import { Route } from "plainstate";

const route = new Route();
```

### SPA navigation

Navigate to other URLs in a SPA fashion similarly to the browser APIs:

```diff
- window.location.href = "/intro";
+ route.href = "/intro";

- window.location.assign("/intro");
+ route.assign("/intro");

- window.location.replace("/intro");
+ route.replace("/intro");
```

Or in a more fine-grained fashion:

```js
route.navigate({ href: "/intro", history: "replace", scroll: "off" });
```

### Navigation options

The navigation options object accepted by `route.navigate(options)` includes:

- `href`, a target URL;
- `referrer`, an original URL prior to the navigation;
- `history: "push" | "replace"`, controlling whether to save the navigation to the browser history session or not (default: `"push"`, save);
- `target`, accepting the HTML link `target` attribute values;
- `scroll: "auto" | "off"`, controlling the content scrolling behavior after the navigation:
  - `"auto"` (default), similar to the ordinary link navigation: if the `href` URL has a fragment part (the part after `#`) and the element whose `id` attribute matches the `href` fragment (or a link with a matching `name` attribute) is present, the content should be automatically scrolled to that element; otherwise, the content is scrolled to the top;
  - `"off"`: no automatic scrolling after navigation;
- `spa: "auto" | "off"`, controlling whether the navigation is in the SPA mode:
  - `"auto"` (default): the SPA mode is enabled; if `target` is not empty or `"_self"`, or `href` is not a same-origin URL, it's still a regular URL navigation with a full-page reload;
  - `"off"`: the SPA mode is off, the navigation requires a full-page reload (similarly to the ordinary link navigation);
- `id`, an optional ID that can be used in navigation handlers to identify a specific navigation;
- `source`, an underlying event type; by default, `source` is set to `"click"` for SPA link clicks, and `"popstate"` for the browser's `"popstate"` events.

### URL matching

Check the current URL value like a regular `string` with `route.href`:

```js
route.href === "/intro";
route.href.startsWith("/sections/");
/^\/sections\/\d+\/?/.test(route.href);
```

Or, alternatively, with `route.at(url)` returning `true` if the current URL matches `url`, and `false` otherwise:

```js
route.at("/intro"); // `true` at "/intro", `false` otherwise
route.at(/^\/sections\//); // `true` at "/sections/*"
```

Or with the extended form `route.at(url, x, y?)`, which acts similarly to the ternary conditional operator `atURL ? x : y`:

```js
document.querySelector("header").className = route.at("/", "full", "compact");
// at "/" ? then "full" : otherwise "compact"
```

Use `route.at(url, x, y?)` with dynamic values that require values from the URL pattern's capturing groups:

```js
document.querySelector("h1").textContent = route.at(
  /^\/sections\/(?<id>\d+)\/?/,
  ({ params }) => `Section ${params.id}`,
);
// at "/sections/:id", "Section <id>" (otherwise `undefined`)
```

&#x2BC8; [Live demo: URL-based rendering](https://codesandbox.io/p/sandbox/kt6m5l?file=%252Fsrc%252Findex.ts)

### Type-safe routes

Use `zod`, or another [Standard Schema compliant library](https://standardschema.dev/schema#what-schema-libraries-implement-the-spec), with a URL builder like `url-shape` to set up a typed URL schema:

```js
import { createURLBuilder } from "url-shape";
import { z } from "zod"; // Or another Standard Schema compliant library

export const url = createURLBuilder({
  "/sections/:id": z.object({
    // URL path placeholder parameters
    params: z.object({ id: z.coerce.number() }),
    // An optional URL `query` schema can be defined here, too
  }),
  "/": z.object({}), // No parameters, empty schema
});
```

Use the typed schema-based URLs and URL patterns to enable type-safe routing:

```js
// With the URL builder `url()` as defined above
route.href = url("/").href;
// Navigates to "/"

route.href = url("/sections/:id", { params: { id: 10 } }).href;
//                                            ^ { id: number }
// Navigates to "/sections/10"

document.querySelector("h1").textContent = route.at(
  url("/sections/:id"),
  ({ params }) => `Section ${params.id}`,
  // ^ { id: number }
);
// at "/sections/:id", "Section <id>" (otherwise `undefined`)
```

&#x2BC8; [Live demo: Type-safe routing](https://codesandbox.io/p/sandbox/qg7qg3?file=%2Fsrc%2Findex.ts)

⬥ The following expressions result in the equivalent output:

```ts
// All return "/sections/10"
url("/sections/:id", { params: { id: 10 } }).href;
url("/sections/:id", { params: { id: 10 } }).toString();
String(url("/sections/:id", { params: { id: 10 } }));
url("/sections/:id").compile({ params: { id: 10 } });
```

Stick to first pattern, unless the particular use case can benefit from another form.

### SPA links

Enable SPA navigation with regular HTML links inside a specified container (or the entire `document`) without any changes to the HTML:

```js
route.observe(document);
```

Pass the optional second parameter `elements`, which can be a selector, an element, or an array thereof, to `route.observe(container, elements?)` in order to specify what should become SPA links in a more targeted fashion. By default, the value of `elements` is all links (`"a, area"`) in the specified `container`. Apart from a specific element, the `container` parameter can be a function that dynamically returns one.

⬥ Tweak the links' navigation behavior by adding a relevant combination of `href`, `target`, and `data-` attributes corresponding to the [navigation options](#navigation-options) outlined above:

```html
<a href="/intro">Intro</a>
<a href="/intro" data-history="replace">Intro</a>
<a href="/intro" data-scroll="off">Intro</a>
<a href="/intro" data-spa="off">Intro</a>
<a href="/intro" data-id="header-intro-link">Intro</a>
```

⬥ Links covered by `route.observe(container, selector?)` also automatically receive the `data-active="true"` attribute whenever their `href` attribute matches the current URL, which can be used for additional styling. If links are added to the DOM asynchronously, call `route.emit("ready")` when the rendering is complete to mark active links. By default, the `"ready"` event is automatically emitted at the initial render and on subsequent URL changes (after the `"navigationcomplete"` event, if the navigation completes uninterrupted by routing middleware discussed below).

&#x2BC8; [Live demo: URL-based rendering, SPA links](https://codesandbox.io/p/sandbox/kt6m5l?file=%252Fsrc%252Findex.ts)

### Navigation events and middleware

Define what should be done when the URL changes:

```js
route.on("navigationcomplete", ({ href }) => {
  renderContent();
});
```

Define what should be done before the URL changes:

```js
route.on("navigationstart", ({ href }) => {
  if (hasUnsavedInput) return false; // Quit the navigation, prevent the current URL change

  if (href === "/") {
    route.href = "/intro"; // SPA redirection
    return false;
  }
});
```

The object received by the event handlers as a parameter has the shape of the [navigation options](#navigation-options) outlined above.

Effectively, the navigation event handlers act like routing middleware.

⬥ By default, handlers of both the `"navigationstart"` and `"navigationcomplete"` events are immediately called when added to a `Route` instance in order to apply the routing middleware to the initial render. To opt out from the immediate call, pass `false` as the third parameter of `.on()`.

&#x2BC8; [Live demo: Routing middleware](https://codesandbox.io/p/sandbox/rpl3gh?file=%252Fsrc%252Findex.ts)

## ActionStatus

`ActionStatus` is a kind of `State` representing an action's execution status, indicating whether it's initial, pending, or an error. It separates the action status from the action and allows for subscription to the action's status without coupling tightly to the code running the action.

```js
import { ActionStatus } from "plainstate";

const listStatus = new ActionStatus();

const fetchList = listStatus.setAction(async () => {
  const res = await fetch("/list");
  return res.json();
});
```

These two declarations can be merged into one:

```js
import { withActionStatus } from "plainstate";

const [fetchList, listStatus] = withActionStatus(async () => {
  const res = await fetch("/list");
  return res.json();
});
```

⬥ In the example below, the loading and error state handling works like a decoupled scaffolding to the happy path scenario outlined inside `renderList()`, while this main scenario remains unaffected.

```diff
+ import { withActionStatus } from "plainstate";

- async function fetchList() {
+ const [fetchList, listStatus] = withActionStatus(async () => {
    const res = await fetch("/list");
    return res.json();
- };
+ });

  async function renderList() {
    const listData = await fetchList();
    renderListContent(listData);
  }

+ listStatus.on("set", ({ current: { initial, pending, error } }) => {
+   toggleLoadingIndicator(pending);
+   toggleErrorMessage(error);
+ });
```

&#x2BC8; [Live demo: Async action status](https://codesandbox.io/p/sandbox/d4lrh5?file=%2Fsrc%2Findex.ts)

⬥ With a subscription to an action status, the activity secondary to the main flow can be concisely expressed without affecting the action's code:

```js
// Wherever `fetchList()` is launched, render the reload button disabled
// for the time the fetching is underway.
listStatus.on("set", ({ current: { pending } }) => {
  document.querySelector("button.reload").toggleAttribute("disabled", pending);
});
```

⬥ By default, `withActionStatus()` creates and returns a new instance of `ActionStatus`, unless a predefined instance of `ActionStatus` is passed as the optional second parameter (in which case the instance from the parameter is used and returned).

⬥ To override the default initial action status properties (`{ initial: true, pending: false }`), pass a custom set of action status properties `{ initial, pending, error }` as the second parameter of `withActionStatus(action, initProps?)`, or as the first parameter of `new ActionStatus(initProps?)`.

⬥ Call `.reset()` on an `ActionStatus` instance to reset its value to `{ initial: true, pending: false }`.

⬥ Although the typical use case for `ActionStatus` is tracking the status of an async action, both sync and async actions can be used with `ActionStatus`. With sync actions, the `pending` property of the action status never turns `true`.

### Silent pending state

Use case: background actions or optimistic updates.

Set `{ silent: true }` as the last parameter of the trackable action returned from `withActionStatus` to prevent the `pending` property from switching to `true` in the pending state.

```js
//                ↓ `status.pending` remains `false` in the silent mode
const [fetchList, status] = withActionStatus(async () => {
  /* ... */
});

fetchList({ silent: true });
```

If the original action passed to `withActionStatus()` has its own parameters, like, for example, `async (options) => {/* ... */}`, the trackable action `fetchList` accepts them all in the same order, too, followed by the optional invocation mode parameter shown above: `fetchList(options, { silent: true })`.

### Delayed pending state

Use case: Avoid flashing a process indicator when the action is likely to complete in a short while by delaying the pending state.

```js
//                ↓ `status.pending` remains `false` during the delay
const [fetchList, status] = withActionStatus(async () => {
  /* ... */
});

fetchList({ delay: 500 }); // in milliseconds
```

## Annotated live demos

State management:

- [Shared state](https://codesandbox.io/p/sandbox/lqt3z2?file=%252Fsrc%252Findex.ts)
- [Shared form input state](https://codesandbox.io/p/sandbox/4q7f99?file=%252Fsrc%252Findex.ts)
- [Persistent shared state](https://codesandbox.io/p/sandbox/c9gt3r?file=%252Fsrc%252Findex.ts)

Routing:

- [URL-based rendering, SPA links](https://codesandbox.io/p/sandbox/kt6m5l?file=%252Fsrc%252Findex.ts)
- [Type-safe URL-based rendering](https://codesandbox.io/p/sandbox/qg7qg3?file=%2Fsrc%2Findex.ts)
- [Routing middleware](https://codesandbox.io/p/sandbox/rpl3gh?file=%252Fsrc%252Findex.ts)

Async state management:

- [Async action status](https://codesandbox.io/p/sandbox/d4lrh5?file=%2Fsrc%2Findex.ts)

Find also the code of these examples in the repo's [`tests`](https://github.com/axtk/plainstate/tree/main/tests) directory.

## Integrations

[`react-plainstate`](https://www.npmjs.com/package/react-plainstate)
