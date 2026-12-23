import { fetchList, listStatus } from "./fetchList.ts";
import "./index.css";

async function renderList() {
  const container = document.querySelector(".list")!;
  container.innerHTML = "<p>Loading...</p>";

  try {
    const items = await fetchList();
    const ul = document.createElement("ul");

    for (const { text, color } of items) {
      const li = document.createElement("li");
      li.style.setProperty("--color", color);
      li.innerHTML = `<span class="badge"></span> ${text}`;
      ul.append(li);
    }

    container.innerHTML = "";
    container.append(ul);
  } catch {
    container.innerHTML = '<p class="error">⚠️ Failed to load items.</p>';
  }
}

function initList() {
  document.querySelector("button.reload")!.addEventListener("click", () => {
    renderList();
  });

  // Wherever `fetchList()` is launched, render the "Reload items" button
  // disabled for the time the fetching is underway.
  listStatus.on("set", ({ current: { pending } }) => {
    document
      .querySelector("button.reload")!
      .toggleAttribute("disabled", pending);
  });

  renderList();
}

// The status bar and the list are unaware of each other, but the status bar is
// still able to display the actual status of the action launched by the list
// without affecting the list's code.
function initStatus() {
  listStatus.on("set", ({ current: { initial, pending, error } }) => {
    let value = "✔️ OK";

    if (initial || pending) value = "⏳ Busy";
    else if (error) value = "❌ Error";

    document.querySelector(".status")!.textContent = value;
  });
}

initList();
initStatus();
