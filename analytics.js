// Basic, cookieless Umami analytics. The public Website ID belongs to this site.
(() => {
	"use strict";
	const hosts = ["www.ibrahimkhawar.com", "ibrahimkhawar.com"];
	if (location.protocol !== "https:" || !hosts.includes(location.hostname)) return;

	const exclude = document.getElementById("exclude-visits");
	const status = document.querySelector(".site-privacy [role=status]");
	if (!exclude || !status) return;
	const key = "umami.disabled";
	const privacySignal = () => navigator.globalPrivacyControl || ["1", "yes"].includes(navigator.doNotTrack);
	const labels = new Set(Array.from(document.querySelectorAll("a[data-metric]"), link => link.dataset.metric));
	let requested = false;
	let state = "";

	// Only report the page path, the referring origin and fixed event names.
	window.portfolioMetrics = (type, event) => {
		if (exclude.checked || privacySignal() || type !== "event") return false;
		if (event.name && !labels.has(event.name)) return false;
		state = "Analytics are on in this browser.";
		status.textContent = state;
		const data = {
			website: event.website,
			hostname: location.hostname,
			url: location.pathname.replace(/\/index\.html$/, "/")
		};
		if (event.name) data.name = event.name;
		else if (document.referrer) {
			try {
				const ref = new URL(document.referrer);
				if (["https:", "http:"].includes(ref.protocol) && !hosts.includes(ref.hostname))
					data.referrer = ref.origin;
			} catch { /* Leave unknown referrers out of the report. */ }
		}
		return data;
	};

	function refresh() {
		if (privacySignal()) {
			exclude.checked = true;
			exclude.parentElement.hidden = true;
			status.textContent = "Analytics are off because of your browser’s privacy settings.";
			return;
		}
		try {
			exclude.checked = Boolean(localStorage.getItem(key));
		} catch {
			exclude.checked = true;
			status.textContent = "Analytics are off because this browser cannot save your choice.";
			return;
		}
		exclude.parentElement.hidden = false;
		status.textContent = exclude.checked ? "Your future visits are excluded in this browser." : state;
		if (exclude.checked || requested) return;
		requested = true;
		const script = document.createElement("script");
		script.defer = true;
		script.src = "https://cloud.umami.is/script.js";
		script.referrerPolicy = "no-referrer";
		Object.assign(script.dataset, {
			websiteId: "f90c67e1-1b77-4687-bf47-3d04a539ebcb",
			excludeSearch: "true", excludeHash: "true", doNotTrack: "true",
			beforeSend: "portfolioMetrics"
		});
		script.onerror = () => {
			state = "Analytics did not load in this browser.";
			if (!exclude.checked) status.textContent = state;
		};
		document.head.appendChild(script);
	}

	exclude.addEventListener("change", () => {
		try {
			if (exclude.checked) localStorage.setItem(key, "1");
			else localStorage.removeItem(key);
		} catch {
			exclude.checked = true;
			status.textContent = "Analytics are off for this page. Your browser could not save this choice.";
			return;
		}
		refresh();
	});
	window.addEventListener("storage", e => { if (!e.key || e.key === key) refresh(); });
	window.addEventListener("pageshow", e => { if (e.persisted) refresh(); });
	// Observe selected links without intercepting navigation or the image viewer.
	document.addEventListener("click", e => {
		if (!e.isTrusted || exclude.checked) return;
		const link = e.target.closest?.("a[data-metric]");
		if (link) window.umami?.track(link.dataset.metric);
	}, true);
	refresh();
})();
