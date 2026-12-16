/*global page, common, tstring, event_manager, psqo_factory, page_globals, WEB_AREA */
/*eslint no-undef: "error"*/
"use strict";



/**
* CREATE_SUGGESTIONS_BUTTON
* Replaces the function of page_render.js: the 'Suggestions / errors' button
* opens the suggestions page inside a popup
* @return DocumentFragment
*/
page.create_suggestions_button = function() {

	// option of the form selected by default, according to the current section
	const elements = { coin : "coins", mint : "mints", type : "catalog", catalog : "catalog", hoard : "hoards" }

	const label		= tstring.suggest_error || "Suggestions / errors"
	const fragment	= new DocumentFragment()
	let search_url	= ""

	const container = common.create_dom_element({
		element_type	: "div",
		class_name		: "form_button_container",
		parent			: fragment
	})

	const button = common.create_dom_element({
		element_type	: "input",
		type			: "button",
		value			: label,
		class_name		: "btn primary button_contact",
		parent			: container
	})

	// url of the last search, to send it with the message
	event_manager.subscribe("data_request_done", function(options) {
		if (options.filter!=null) {
			const psqo	= psqo_factory.encode_psqo( psqo_factory.build_safe_psqo(options.filter) )
			search_url	= window.location.origin + page_globals.__WEB_ROOT_WEB__ + WEB_AREA + "/?psqo=" + psqo
		}
	})

	button.addEventListener("click", function() {

		const params = new URLSearchParams({
			popup	: 1,
			element	: elements[WEB_AREA] || "",
			url		: search_url || window.location.href
		})
		// record of the current page, like mint/2
		const [area, id] = window.location.pathname.slice(page_globals.__WEB_ROOT_WEB__.length).split("/")
		if (area===WEB_AREA && /^\d+$/.test(id || "")) {
			params.set("item", id)
			// name already shown by the page (mint title)
			const title = document.querySelector("#row_detail .line-tittle")
			if (area==="mint" && title) {
				params.set("name", title.textContent.trim())
			}
		}
		const lang = new URLSearchParams(window.location.search).get("lang")
		if (lang) {
			params.set("lang", lang)
		}

		const dialog = document.createElement("dialog")
		dialog.id = "suggestions_popup"

		const close = document.createElement("button")
		close.type			= "button"
		close.className		= "suggestions_popup_close"
		close.textContent	= "×"
		close.setAttribute("aria-label", tstring.cancel || "Cerrar")
		close.addEventListener("click", function() {
			dialog.close()
		})

		const frame = document.createElement("iframe")
		frame.title	= label
		frame.src	= page_globals.__WEB_ROOT_WEB__ + "suggestions?" + params.toString()

		dialog.append(close, frame)
		// also fired by the Escape key
		dialog.addEventListener("close", function() {
			dialog.remove()
		})

		document.body.appendChild(dialog)
		dialog.showModal()
	})

	return fragment
}//end create_suggestions_button
