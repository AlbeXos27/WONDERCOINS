/*global data_manager, page_globals, __WEB_TEMPLATE_WEB__ */
/*eslint no-undef: "error"*/
"use strict";



var suggestions =  {



	/**
	* SOURCES
	* Where to search the records of each menu element. Keys are the menu web_path
	* search: columns to match, label: columns to show, path: record page (if it exists)
	*/
	sources : {
		coins			: { table : "coins",		search : ["type_full_value","mint_name"],	label : ["section_id","type_full_value"],	order : "section_id ASC",	path : "coin" },
		findspots		: { table : "findspots",	search : ["name"],							label : ["name"],							order : "name ASC",			path : "findspot" },
		mints			: { table : "mints",		search : ["name","place"],					label : ["name","place"],					order : "name ASC",			path : "mint" },
		catalog			: { table : "catalog",		search : ["term","p_mint"],					label : ["p_mint","term"],					order : "term ASC",			path : "type", filter : "term_table='types'" },
		bibliografia	: { table : "publications",	search : ["title"],							label : ["title"],							order : "title ASC",		path : null },
		hoards			: { table : "hoards",		search : ["name","place"],					label : ["name","place"],					order : "name ASC",			path : "hoard" }
	},



	// selected records. Map of 'element:section_id' => {element, label, url}
	items : new Map(),



	/**
	* SET_UP
	*/
	set_up : function(options) {

		const self		= this
		const form		= options.form
		const status	= options.status

		self.set_up_search(form)

		form.addEventListener("submit", function(event) {
			event.preventDefault()
			self.send(form, status)
		})

		return true
	},//end set_up



	/**
	* SET_UP_SEARCH
	* Record finder for the selected element
	*/
	set_up_search : function(form) {

		const self		= this
		const box		= form.querySelector("#suggestion_item_box")
		const input		= form.querySelector("#suggestion_item")
		const list		= form.querySelector("#suggestion_item_list")
		let timer		= null
		const selected	= form.querySelector("#suggestion_item_selected")
		let last_search	= 0
		let page_title	= null // title written in the search box by the popup

		// chips of the selected records, and marks in the result list
		const render_selected = function() {
			selected.replaceChildren(...Array.from(self.items, function([key, item]) {
				const li		= document.createElement("li")
				const text		= document.createElement("span")
				const button	= document.createElement("button")
				text.textContent	= `${item.element}: ${item.label}`
				button.type			= "button"
				button.textContent	= "×"
				button.title		= selected.dataset.remove
				button.setAttribute("aria-label", `${selected.dataset.remove}: ${item.label}`)
				button.addEventListener("click", function() {
					self.items.delete(key)
					render_selected()
				})
				li.append(text, button)
				return li
			}))
			selected.hidden = self.items.size<1

			for (const button of list.querySelectorAll("button")) {
				button.setAttribute("aria-pressed", self.items.has(button.dataset.key))
			}
		}

		const show_message = function(key) {
			const li = document.createElement("li")
			li.textContent = input.dataset[key]
			list.replaceChildren(li)
			list.hidden = false
		}

		const search = function() {
			const select	= form.elements.element
			const element	= select.value
			const source	= self.sources[element]
			if (!source) return
			const element_name = select.options[select.selectedIndex].text

			const current = ++last_search
			show_message("loading")

			// the title of the current page is not a search: list all
			const q = input.value===page_title ? "" : input.value.trim()

			self.search(source, q).then(function(rows) {
				// ignore answers of old searches
				if (current!==last_search) return

				if (!Array.isArray(rows)) return show_message("error")
				if (rows.length<1) return show_message("empty")

				list.replaceChildren(...rows.map(function(row) {
					const item		= self.parse_row(source, row)
					const key		= `${element}:${self.record_id(source, row)}`
					const li		= document.createElement("li")
					const button	= document.createElement("button")
					button.type			= "button"
					button.textContent	= item.label
					button.dataset.key	= key
					// click adds or removes. The list stays open to choose more
					button.addEventListener("click", function() {
						if (!self.items.delete(key)) {
							self.items.set(key, {element: element_name, ...item})
						}
						render_selected()
					})
					li.appendChild(button)
					return li
				}))
				render_selected()
				list.hidden = false
			})
		}

		const reset = function() {
			clearTimeout(timer)
			last_search++
			input.value	= ""
			list.hidden	= true
			list.replaceChildren()
		}

		form.elements.element.addEventListener("change", function() {
			reset()
			box.hidden = !self.sources[this.value]
			if (!box.hidden) search()
		})

		input.addEventListener("input", function() {
			clearTimeout(timer)
			timer = setTimeout(search, 350)
		})

		input.addEventListener("focus", function() {
			if (list.hidden) search()
		})

		// Enter searches instead of sending the form
		input.addEventListener("keydown", function(event) {
			if (event.key==="Enter") {
				event.preventDefault()
				clearTimeout(timer)
				search()
			}else if (event.key==="Escape") {
				list.hidden = true
			}
		})

		document.addEventListener("click", function(event) {
			if (!box.contains(event.target)) list.hidden = true
		})

		form.addEventListener("reset", function() {
			reset()
			self.items.clear()
			render_selected()
			box.hidden = true
		})

		// section and record sent by the popup button
		const params	= new URLSearchParams(window.location.search)
		const select	= form.elements.element
		const element	= params.get("element")
		const id		= params.get("item")
		if (element && Array.from(select.options).some(option => option.value===element)) {
			select.value = element
			const source = self.sources[element]
			if (source && /^\d+$/.test(id || "")) {
				box.hidden = false
				const key			= `${element}:${id}`
				const element_name	= select.options[select.selectedIndex].text
				// name sent by the popup. Without it, the number is shown until the record loads
				const name = params.get("name")
				self.items.set(key, {element: element_name, label: name || `#${id}`, url: self.record_url(source, id)})
				render_selected()
				const show_title = function(title) {
					page_title	= title
					input.value	= title
				}
				if (name) {
					show_title(name)
				}
				if (!name) {
					self.load_record(source, id).then(function(row) {
						if (row && self.items.has(key)) {
							const label = self.parse_row(source, row).label
							self.items.set(key, {...self.items.get(key), label: label})
							render_selected()
							// do not overwrite what the user is typing
							if (input.value==="") {
								show_title(label)
							}
						}
					})
				}
			}else{
				select.dispatchEvent(new Event("change"))
			}
		}

		return true
	},//end set_up_search



	/**
	* SEARCH
	* @return promise with the found rows, or false on error
	*/
	search : function(source, q) {

		const filters = []
		if (source.filter) {
			filters.push(source.filter)
		}
		if (q.length>0) {
			const safe_q	= q.replace(/[\\'"%_]/g, "\\$&")
			const columns	= source.search.map(column => `\`${column}\` LIKE '%${safe_q}%'`)
			if (/^\d+$/.test(q)) {
				columns.push(`section_id=${q}`)
			}
			filters.push("(" + columns.join(" OR ") + ")")
		}

		return data_manager.request({
			body : {
				dedalo_get	: "records",
				table		: source.table,
				ar_fields	: ["*"],
				sql_filter	: filters.join(" AND ") || null,
				order		: source.order,
				limit		: 30
			}
		})
		.then(function(api_response) {
			return api_response.result
		})
	},//end search



	/**
	* LOAD_RECORD
	* @return promise with the row of the record page id, or false
	*/
	load_record : function(source, id) {

		const filter = source.table==="catalog"
			? `term_data='["${parseInt(id)}"]' AND ${source.filter}`
			: `section_id=${parseInt(id)}`

		return data_manager.request({
			body : {
				dedalo_get	: "records",
				table		: source.table,
				ar_fields	: ["*"],
				sql_filter	: filter,
				limit		: 1
			}
		})
		.then(function(api_response) {
			return Array.isArray(api_response.result) ? api_response.result[0] : false
		})
	},//end load_record



	/**
	* RECORD_ID
	* Number used by the record page. In the catalog table, the type id is in term_data
	*/
	record_id : function(source, row) {

		if (source.table!=="catalog") return row.section_id

		const match = String(row.term_data || "").match(/\d+/)
		return match ? match[0] : row.section_id
	},//end record_id



	/**
	* RECORD_URL
	*/
	record_url : function(source, id) {

		return source.path
			? window.location.origin + page_globals.__WEB_ROOT_WEB__ + source.path + "/" + id
			: ""
	},//end record_url



	/**
	* PARSE_ROW
	* @return object {label, url}
	*/
	parse_row : function(source, row) {

		const label = source.label.map(column => row[column]).filter(Boolean).join(" - ") || String(row.section_id)

		const url = this.record_url(source, this.record_id(source, row))

		return {
			label	: label,
			url		: url
		}
	},//end parse_row



	/**
	* SEND
	* Uses the same mail service as the 'Suggestions / errors' popup
	*/
	send : function(form, status) {

		const button	= form.querySelector("button[type=submit]")
		const name		= form.elements.name.value.trim()
		const email		= form.elements.email.value.trim()
		const type		= form.elements.type.value
		const message	= form.elements.message.value.trim()
		const element	= form.elements.element.options[form.elements.element.selectedIndex].text
		// one line per selected record. Without selection, the typed text
		const item		= this.items.size>0
			? Array.from(this.items.values(), el => `${el.element}: ${el.label} ${el.url}`.trim()).join("\n")
			: form.querySelector("#suggestion_item").value.trim()
		const date		= new Date().toUTCString()

		const set_status = function(key, class_name) {
			status.textContent	= status.dataset[key]
			status.className	= class_name
		}

		button.disabled = true
		set_status("sending", "")

		return data_manager.request({
			url		: __WEB_TEMPLATE_WEB__ + "/assets/lib/sendmail/send.php",
			body	: {
				mail : {
					subject	: `${type} - ${element}: ${name} '${email}' NUMISDATA [${date}]`,
					message	: message
				},
				data : {
					name	: name,
					email	: email,
					type	: type,
					element	: element,
					item	: item,
					message	: message,
					lang	: page_globals.WEB_CURRENT_LANG_CODE,
					// from the popup, the page where it was opened
					web_url	: new URLSearchParams(window.location.search).get("url") || window.location.href,
					date	: date
				}
			}
		})
		.then(function(api_response) {
			button.disabled = false
			if (api_response.result) {
				form.reset()
				set_status("ok", "ok")
			}else{
				set_status("error", "error")
			}
		})
	}//end send



}//end suggestions
