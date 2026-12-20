import { fetchList, listStatus } from "./fetchList.ts";
import "./index.css";

async function renderList() {
  const container = document.querySelector(".list")!;
  container.innerHTML = "<p>Loading...</p>";

  const data = await fetchList();
  const fragment = document.createDocumentFragment();

  for (const { text, color } of data) {
    const li = document.createElement("li");
    li.style.setProperty("--color", color);
    li.innerHTML = `<span class="badge"></span> ${text}`;
    fragment.append(li);
  }

  container.innerHTML = "<ul></ul>";

  const ul = container.querySelector("ul")!;
  ul.append(fragment);
}

function initList() {
  document
    .querySelector("button.reload")!
    .addEventListener("click", async () => {
      renderList();
    });

  renderList();
}

// The status bar and the list are unaware of each other, but the status bar is
// still able to display the actual status of the action launched by the list.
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
