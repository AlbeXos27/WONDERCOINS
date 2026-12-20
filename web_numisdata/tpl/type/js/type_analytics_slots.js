/**
 * type_analytics_slots.js
 * Only for the look: the three charts of the type sheet (weight, diameter, die axis) always have
 * their own fixed slot, in this order and with the same size. A part without data shows an empty white box.
 * Existing charts are only given an order, nothing is changed or removed.
 */
(function () {
	'use strict';

	const text = function (key, fallback) {
		return (typeof tstring !== 'undefined' && tstring[key]) ? tstring[key] : fallback;
	};

	function fill_slots(wrapper) {
		if (wrapper.dataset.slots === '1') return;
		const slots = [
			{ key: 'weight', label: text('weight', 'Weight') },
			{ key: 'diameter', label: text('diameter', 'Diameter') },
			{ key: 'die_position', label: text('die_position', 'Die axis') }
		];
		const components = Array.from(wrapper.querySelectorAll(':scope > .type_analytics_component'));
		if (!components.length) return;

		// which slot has each existing chart (by the title it carries)
		const found = {};
		components.forEach(function (node) {
			const label = node.querySelector('.big_label');
			const title = label ? label.textContent.trim().toLowerCase() : '';
			slots.forEach(function (slot, i) {
				if (title === slot.label.trim().toLowerCase()) {
					found[slot.key] = node;
					node.style.order = i;
				}
			});
		});
		// if any chart could not be identified, better not to touch anything
		if (Object.keys(found).length !== components.length) return;

		wrapper.dataset.slots = '1';
		slots.forEach(function (slot, i) {
			if (found[slot.key]) return;
			const empty = document.createElement('div');
			empty.className = 'type_analytics_component type_analytics_empty';
			empty.style.order = i;
			const head = document.createElement('div');
			head.className = 'info_line separator';
			const label = document.createElement('div');
			label.className = 'big_label';
			label.textContent = slot.label;
			head.appendChild(label);
			empty.appendChild(head);
			wrapper.appendChild(empty);
		});
	}

	function run() {
		const wrapper = document.getElementById('type_analytics');
		if (wrapper) fill_slots(wrapper);
	}

	function init() {
		run();
		let timer = null;
		new MutationObserver(function () {
			clearTimeout(timer);
			timer = setTimeout(run, 50);
		}).observe(document.body, { childList: true, subtree: true });
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
