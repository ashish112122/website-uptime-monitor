let autoRefreshInterval = null;
let currentUrl = "";

async function checkSite() {
    const input = document.getElementById("urlInput");
    const url = input.value.trim();
    const resultDiv = document.getElementById("result");

    if (!url) {
        showResult("error", "Please enter a URL first");
        return;
    }

    currentUrl = url;
    document.getElementById("checkBtn").textContent = "Checking...";
    document.getElementById("checkBtn").disabled = true;

    try {
        const resp = await fetch("/check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url })
        });

        const data = await resp.json();

        if (data.error && !data.status) {
            showResult("error", data.error);
        } else if (data.error) {
            showResult("down", `Status: DOWN &nbsp;|&nbsp; ${data.error}`);
        } else if (data.status === "UP") {
            showResult("up", `Status: UP &nbsp;|&nbsp; Response Time: ${data.response_time} ms &nbsp;|&nbsp; ${data.checked_at}`);
        } else {
            showResult("down", `Status: DOWN &nbsp;|&nbsp; ${data.checked_at}`);
        }

        loadHistory(url);
        loadTrackedUrls();

    } catch (err) {
        showResult("error", "Could not reach the server. Make sure Flask is running.");
    }

    document.getElementById("checkBtn").textContent = "Check Status";
    document.getElementById("checkBtn").disabled = false;
}

function showResult(type, message) {
    const div = document.getElementById("result");
    div.className = "result " + type;
    div.innerHTML = message;
}

async function loadHistory(url) {
    const endpoint = url ? `/history?url=${encodeURIComponent(url)}` : "/history";
    const resp = await fetch(endpoint);
    const data = await resp.json();

    const container = document.getElementById("historyTable");

    if (data.length === 0) {
        container.innerHTML = '<p class="empty-msg">No history yet</p>';
        return;
    }

    let html = '<table><thead><tr><th>URL</th><th>Status</th><th>Response Time</th><th>Checked At</th></tr></thead><tbody>';

    for (const row of data) {
        const badge = `<span class="badge ${row.status.toLowerCase()}">${row.status}</span>`;
        const rt = row.response_time ? row.response_time + " ms" : "N/A";
        html += `<tr><td>${row.url}</td><td>${badge}</td><td>${rt}</td><td>${row.checked_at}</td></tr>`;
    }

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function loadTrackedUrls() {
    const resp = await fetch("/urls");
    const urls = await resp.json();

    const container = document.getElementById("urlList");

    if (urls.length === 0) {
        container.innerHTML = '<p class="empty-msg">No URLs tracked yet</p>';
        return;
    }

    let html = "";

    for (const url of urls) {
        const uptimeResp = await fetch(`/uptime?url=${encodeURIComponent(url)}`);
        const uptimeData = await uptimeResp.json();

        let uptimeBadge = "";
        if (uptimeData.uptime !== null) {
            uptimeBadge = `<span class="uptime-badge">${uptimeData.uptime}% uptime (${uptimeData.total} checks)</span>`;
        }

        html += `
            <div class="url-item">
                <span>${url} ${uptimeBadge}</span>
                <button onclick="quickCheck('${url}')">Recheck</button>
            </div>
        `;
    }

    container.innerHTML = html;
}

async function quickCheck(url) {
    document.getElementById("urlInput").value = url;
    await checkSite();
}

function toggleAutoRefresh() {
    const enabled = document.getElementById("autoRefresh").checked;

    if (enabled) {
        autoRefreshInterval = setInterval(() => {
            if (currentUrl) checkSite();
        }, 10000);
    } else {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

window.onload = function () {
    loadHistory();
    loadTrackedUrls();
};
