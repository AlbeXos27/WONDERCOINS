/*
* COLLAB_CAROUSEL
* Turns the logos of each country (page /fellows) into a carousel: arrows, finger swipe and slow autoplay.
* To go back, remove the line that loads this file in generic.php
*/
(function(){
	"use strict";

	const DELAY = 3000 // ms between automatic steps

	const set_up = function() {
		const box = document.getElementById("oculto2")
		if (!box || !window.location.pathname.includes("fellows")) return

		const still = window.matchMedia("(prefers-reduced-motion: reduce)")

		box.querySelectorAll("table").forEach(function(table){
			const track = table.tBodies[0]

			const wrap = document.createElement("div")
			wrap.className = "collab_carousel"
			table.parentNode.insertBefore(wrap, table)
			wrap.appendChild(table)

			const step = function(direction) {
				const cards	= track.querySelectorAll("td")
				const size	= cards.length>1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth
				const max	= track.scrollWidth - track.clientWidth
				let left	= track.scrollLeft + direction * size
				// at one end, continue from the other
				if (direction>0 && track.scrollLeft>=max-8) left = 0
				if (direction<0 && track.scrollLeft<=8) left = max
				track.scrollTo({left: left, behavior: still.matches ? "auto" : "smooth"})
			}

			const buttons = [["prev",-1,"Anterior"], ["next",1,"Siguiente"]].map(function(item){
				const button = document.createElement("button")
				button.type			= "button"
				button.className	= "collab_arrow " + item[0]
				button.setAttribute("aria-label", item[2])
				button.addEventListener("click", function(){ step(item[1]) })
				wrap.appendChild(button)
				return button
			})

			// no arrows when every logo is already in sight
			const check = function() {
				const fits = track.scrollWidth - track.clientWidth < 3
				// vertical middle of the cards, measured: the title above has no fixed height
				const card		= track.querySelector("td").getBoundingClientRect()
				const middle	= card.top - wrap.getBoundingClientRect().top + card.height/2
				buttons.forEach(function(button){
					button.hidden		= fits
					button.style.bottom	= "auto"
					button.style.top	= (middle - button.offsetHeight/2) + "px"
				})
			}
			window.addEventListener("resize", check)
			check()

			// autoplay, stopped while the pointer, the keyboard or a finger is on it
			let paused = false
			const pause		= function(){ paused = true }
			const resume	= function(){ paused = false }
			wrap.addEventListener("mouseenter", pause)
			wrap.addEventListener("mouseleave", resume)
			wrap.addEventListener("focusin", pause)
			wrap.addEventListener("focusout", resume)
			wrap.addEventListener("touchstart", pause, {passive: true})
			wrap.addEventListener("touchend", function(){ setTimeout(resume, DELAY) })
			setInterval(function(){
				if (!paused && !still.matches && !document.hidden && track.scrollWidth - track.clientWidth >= 3) step(1)
			}, DELAY)
		})
	}

	// after url-handler has shown the block
	window.addEventListener("load", set_up)
})();
