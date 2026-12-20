/**
 * hoard_map_float.js
 * Only for the look: on the findspot page the NumisMaps map (the "Mapas" section) is shown as a small
 * section of the sheet (title + card), placed on the point of this findspot.
 * It is the page /mapas itself in "embed" mode (see map/js/map_popup.js), so nothing of the map code is changed.
 * The old map of the page stays hidden. If something fails the old map is shown as before.
 */
(function () {
	'use strict';

	function build() {
		const old_map = document.querySelector('#row_detail .map_container');
		if (!old_map) return false;

		const match = window.location.pathname.match(/findspot\/(\d+)/);
		if (!match) return true; // unknown id: the page keeps its own map

		const root = ((typeof page_globals !== 'undefined' && page_globals.__WEB_ROOT_WEB__) || '/web_numisdata').replace(/\/+$/, '');
		const card = document.createElement('div');
		card.className = 'numismap_section';

		const frame = document.createElement('iframe');
		frame.src = root + '/mapas?embed=1&findspot=' + match[1];
		frame.title = 'NumisMaps';
		frame.loading = 'lazy';
		card.appendChild(frame);

		const open = document.createElement('a');
		open.className = 'numismap_open';
		open.href = root + '/mapas';
		open.textContent = 'NumisMaps';
		open.title = 'NumisMaps';
		card.appendChild(open);

		// the map is a section of the sheet: title + card, right after the old map (which stays hidden)
		const head = document.createElement('div');
		head.className = 'info_line separator numismap_heading';
		const label = document.createElement('label');
		label.className = 'big_label';
		label.textContent = (typeof tstring !== 'undefined' && tstring.map) ? tstring.map : 'Mapa';
		head.appendChild(label);
		old_map.parentNode.insertBefore(head, old_map.nextSibling);
		old_map.parentNode.insertBefore(card, head.nextSibling);
		old_map.style.display = 'none';
		return true;
	}

	function init() {
		const target = document.getElementById('row_detail');
		if (!target) return;
		if (build()) return;
		const observer = new MutationObserver(function () {
			if (build()) observer.disconnect();
		});
		observer.observe(target, { childList: true, subtree: true });
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
