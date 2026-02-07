const ALARM_NAME = "upload_html_every_5_min";
const STATE_KEY = "enabled";
const PERIOD = 5;
console.log("background loaded");


async function openOrActivate(url) {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });

  if (tabs.length) {
    const t = tabs[0];
    await browser.tabs.update(t.id, { url, active: true });
    await browser.windows.update(t.windowId, { focused: true });
    return t;
  }

  const t = await browser.tabs.create({ url, active: true });
  await browser.windows.update(t.windowId, { focused: true });
  return t;
}

openOrActivate("https://vadaszapro.net/hirdetesek/7/t%C3%A1vcs%C3%B6vek/1")
/*
browser.runtime.onInstalled.addListener(() => {
  browser.tabs.create({ url: "https://vadaszapro.net/hirdetesek/7/t%C3%A1vcs%C3%B6vek/1", active: true });
});
*/
async function isEnabled() {
  const data = await browser.storage.local.get(STATE_KEY);
  return true;
  //return Boolean(data[STATE_KEY]);
}

async function setEnabled(enabled) {
  await browser.storage.local.set({ [STATE_KEY]: enabled });
}

async function toggleEnabled() {
  const enabled = await isEnabled();
  const next = !enabled;
  await setEnabled(next);

  if (next) {
    // Create repeating alarm every 5 minutes
    browser.alarms.create(ALARM_NAME, { periodInMinutes: PERIOD });
  } else {
    await browser.alarms.clear(ALARM_NAME);
  }

  return next;
}
function ensureAlarm() {
  browser.alarms.create(ALARM_NAME, { delayInMinutes: PERIOD, periodInMinutes: PERIOD });
}
console.log("bg.js")
browser.runtime.onInstalled.addListener(ensureAlarm);
browser.runtime.onStartup.addListener(ensureAlarm);

browser.browserAction.onClicked.addListener(async () => {
  const enabled = await toggleEnabled();
  browser.browserAction.setTitle({ title: enabled ? "Uploads: ON" : "Uploads: OFF" });
});

browser.runtime.onMessage.addListener((message, _, sendResponse) => {
  console.log("onMessage", message);
  /*if (message === "ping") {
    sendResponse("pong");
  }*/
});

browser.alarms.onAlarm.addListener(async (alarm) => {
    console.log("alarm", alarm.name)
    if (alarm.name !== ALARM_NAME) return;
    // if (!(await isEnabled())) return;
    // Get the active tab
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab == null) return;
    console.log("alarm fired", tab);
    const url = tab.url || "";
    if (!url.startsWith("http://") && !url.startsWith("https://")) return;
  // Ask content script for the HTML snapshot
  let snapshot;
  try {
    await browser.tabs.sendMessage(tab.id, { type: "GET_HTML_SNAPSHOT" })
    .then((response) => {
        console.log("SNAPSHOT:", response)
        try {
            fetch("https://microservice.hu/test.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response.response)
            });
            setTimeout(function(){
              browser.tabs.reload(tab.id, { bypassCache: true });
            },1000)
        } catch (e) {
            console.log(e)
            // Network/server error; ignore or add retry logic
        }
    })
    .catch((error)=>{
        console.log(error)
    });
  } catch (e) {
    console.log("snapshot error", e)
    // Most common reason: tab URL not in matches/permissions so no content script is present
    return;
  }
  /*
  console.log("upload", snapshot)
  // Upload to your server
  try {
    await fetch("https://microservice.hu/test.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({snapshot})
    });
    //await browser.tabs.reload(tab.id, { bypassCache: true });
  } catch (e) {
    console.log(e)
    // Network/server error; ignore or add retry logic
  }*/
});

