"use strict";
(() => {
  console.log("content.js loaded on", location.href);

  function getSnapshot(query) {
        let table =document.querySelectorAll("div.TableBg center table td div.newstitle a");
        let titles = [];
        table.forEach(function(item){
            let desc = item.closest("td").querySelector("div.textbox");
            let images = item.closest("td").querySelectorAll("img.img");
            let imagesUrl = [];
            images.forEach(function(img){
              imagesUrl.push(img.src)
            })
            titles.push({url: item.href, title: item.innerHTML, desc: desc.innerText, images: imagesUrl})
        })
        console.log("table", titles)
        return titles;
  }

  browser.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === "GET_HTML_SNAPSHOT") {
        console.log("snapshot requested");
        const snapshot = {
            url: location.href,
            title: document.title,
            html: getSnapshot(),
           // ts: Date.now()
        };
        console.log("snapshot:", snapshot);
        return  Promise.resolve({response: snapshot});
    }
  });
})();
