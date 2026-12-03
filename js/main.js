$("operator").value = localStorage.getItem("fumi_name") || "";
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
onJenisChange(); updateNet(); tab("dash"); loadSessions().then(() => syncQueue());
