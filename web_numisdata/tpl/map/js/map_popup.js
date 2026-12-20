/*
* MAP_POPUP
* Only layout, in the style of other web maps: no header, side bar, floating search, layer filters
* and results in a window at the bottom. The footer stays below the map.
* It does not change map.js. To go back, remove the line that loads this file in map.php
*/
(function(){
	"use strict";

	const set_up = function() {

		const rows_container	= document.getElementById("rows_container")
		const form_container	= document.getElementById("form_container")
		const search_icon		= document.getElementById("search_icon")
		if (!rows_container || !form_container || !search_icon) return

		document.body.classList.add("map_fullpage", "map_search_closed") // the search form starts folded

		// embed mode (?embed=1&findspot=ID): used by the small floating map of the findspot page.
		// Only the map is shown, placed on the point of that findspot
			const params = new URLSearchParams(window.location.search)
			if (params.get("embed")==="1") {
				document.body.classList.add("map_embed")
				// the point can be a findspot (?findspot=ID), a mint (?mint=ID) or a hoard (?hoard=ID)
				const mint_id		= parseInt(params.get("mint"))
				const hoard_id		= parseInt(params.get("hoard"))
				const findspot_id	= mint_id || hoard_id || parseInt(params.get("findspot"))
				const embed_table	= mint_id ? "mints" : (hoard_id ? "hoards" : "findspots")
				if (findspot_id && typeof data_manager!=="undefined") {
					data_manager.request({
						body : {
							dedalo_get	: "records",
							table		: embed_table,
							ar_fields	: ["section_id","map"],
							sql_filter	: "section_id=" + findspot_id,
							limit		: 1,
							count		: false,
							offset		: 0,
							process_result : null
						}
					}).then(function(response){
						const row = response && response.result && response.result[0]
						if (!row || !row.map) return
						const point = JSON.parse(row.map)
						let tries = 0
						const timer = setInterval(function(){
							tries++
							const instance = window.map && window.map.map_factory_instance
							if (instance && instance.map) {
								clearInterval(timer)
								instance.map.invalidateSize()
								instance.map.setView([point.lat, point.lon], 11)
							}else if (tries>60) {
								clearInterval(timer)
							}
						}, 250)
					}).catch(function(){})
				}
			}

		const create_close_button = function(class_name, parent) {
			const button = document.createElement("button")
			button.type			= "button"
			button.className	= "map_popup_close " + class_name
			button.title		= (typeof tstring!=="undefined" && tstring.close) ? tstring.close : "Cerrar"
			button.setAttribute("aria-label", button.title)
			button.textContent	= "×"
			parent.appendChild(button)
			return button
		}

		// search form: always open. The × folds it into a round magnifier button that opens it again
			create_close_button("close_search", form_container).addEventListener("click", function(){
				document.body.classList.add("map_search_closed")
			})

		// results window. rows_container is wrapped, map.js keeps using the same node
			const sheet = document.createElement("div")
			sheet.id = "map_sheet"
			rows_container.parentNode.insertBefore(sheet, rows_container)
			create_close_button("close_sheet", sheet).addEventListener("click", function(){
				sheet.classList.remove("open")
			})
			sheet.appendChild(rows_container)

			// open each time map.js writes new content
			new MutationObserver(function(){
				sheet.classList.toggle("open", rows_container.childElementCount>0)
				rows_container.scrollTop = 0
			}).observe(rows_container, {childList: true})

		// side bar instead of the site header. "Menú" opens the usual site menu
			const root	= ((typeof page_globals!=="undefined" && page_globals.__WEB_ROOT_WEB__) || "/web_numisdata").replace(/\/+$/, "")
			const rail	= document.createElement("nav")
			rail.id		= "map_rail"
			;[
				["#menu",				"fa-bars",			"Menú"],
				[root + "/",			"fa-home",			"Inicio"],
				[root + "/catalog",		"fa-book",			"Catálogo"],
				[root + "/mints",		"fa-university",	"Cecas"],
				[root + "/coins",		"fa-database",		"Monedas"],
				[root + "/findspots",	"fa-map-marker",	"Hallazgos"],
				[root + "/hoards",		"fa-cubes",			"Complejos"]
			].forEach(function(item){
				const link = document.createElement("a")
				link.href = item[0]
				const icon = document.createElement("i")
				icon.className = "fa " + item[1]
				icon.setAttribute("aria-hidden", "true")
				const label = document.createElement("span")
				label.textContent = item[2]
				link.append(icon, label)
				rail.appendChild(link)
			})
			const stage = search_icon.closest(".inner")
			stage.appendChild(rail)

		// the title is now only that magnifier button
			search_icon.parentNode.addEventListener("click", function(){
				document.body.classList.remove("map_search_closed")
			})

		// layer filters on top. Each one clicks the same entry of the map legend
			const maps	= ["map_container", "map_container_numismatic_group"].map(id => document.getElementById(id)).filter(Boolean)
			const legend_item = function(label) {
				const visible = maps.find(el => el.style.display!=="none")
				if (!visible) return null
				return Array.from(visible.querySelectorAll(".leaflet-legend-item")).find(el => el.textContent.trim()===label) || null
			}
		// NumisData logo, links to the home page
			const logo	= document.createElement("a")
			logo.id		= "map_logo"
			logo.href	= root + "/"
			logo.title	= "NumisData"
			const logo_img	= document.createElement("img")
			logo_img.src	= root + "/tpl/assets/images/Logo-2-NUMISMATA_p.png"
			logo_img.alt	= "NumisData"
			logo.appendChild(logo_img)
			rail.parentNode.appendChild(logo)

			const chips = document.createElement("div")
			chips.id = "map_chips"
			const chip_list = [["Ceca","Cecas"], ["Hallazgo","Hallazgos"], ["Complejo","Complejos"]].map(function(item){
				const chip = document.createElement("button")
				chip.type		= "button"
				chip.className	= "chip_" + item[0].toLowerCase()
				chip.textContent = item[1]
				chips.appendChild(chip)
				chip.addEventListener("click", function(){
					const entry = legend_item(item[0])
					if (entry) entry.click()
					sync_chips()
				})
				return {node: chip, label: item[0]}
			})
			const sync_chips = function() {
				chip_list.forEach(function(chip){
					const entry	= legend_item(chip.label)
					const off	= !!entry && entry.classList.contains("leaflet-legend-item-inactive")
					chip.node.classList.toggle("off", off)
					chip.node.setAttribute("aria-pressed", String(!off))
				})
			}
			stage.appendChild(chips)
			// a new search builds a new legend: keep the filters up to date
			let pending = false
			const observer = new MutationObserver(function(){
				if (pending) return
				pending = true
				requestAnimationFrame(function(){ pending = false; sync_chips() })
			})
			maps.forEach(el => observer.observe(el, {childList: true, subtree: true, attributes: true, attributeFilter: ["class","style"]}))

		// the map changed its size
			window.dispatchEvent(new Event("resize"))
	}

	if (document.readyState==="loading") {
		document.addEventListener("DOMContentLoaded", set_up)
	}else{
		set_up()
	}
})();
