<?php

// suggestions

	// page title
		$this->page_title = tstring('suggestions_title');

	// elements. Children of the menu item 'Numisdata', used in the form select
		$suggestions_elements = page::get_children('numisdata349_3', $this->get_menu_tree_plain());
		$suggestions_elements = array_filter($suggestions_elements, function($el){
			return $el->menu!=='no' && $el->web_path!=='suggestions';
		});
