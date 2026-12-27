function highlightKeywords(field) {
	if (field.parentElement.classList.contains('keyword-editor')) return;
	const help = field.closest('.form-group')?.querySelector('.help-block');
	const keywords = new Set(help?.textContent.match(/#[^#,\s]+#/g));
	if (!keywords.size) return;

	const editor = document.createElement('div');
	editor.className = 'keyword-editor';
	const mirror = document.createElement('div');
	mirror.setAttribute('aria-hidden', 'true');
	field.before(editor);
	editor.append(field, mirror);

	function syncScroll() {
		mirror.scrollTop = field.scrollTop;
		mirror.scrollLeft = field.scrollLeft;
	}
	function refresh() {
		mirror.replaceChildren();
		for (const text of field.value.split(/(#[^#,\s]+#)/g)) {
			if (keywords.has(text)) {
				const mark = document.createElement('mark');
				mark.textContent = text;
				mirror.append(mark);
			} else {
				mirror.append(text);
			}
		}
		mirror.append('\n');
		syncScroll();
	}
	new ResizeObserver(() => {
		const style = getComputedStyle(field);
		Object.assign(mirror.style, {
			top: field.offsetTop + field.clientTop + 'px',
			left: field.offsetLeft + field.clientLeft + 'px',
			width: field.clientWidth + 'px', height: field.clientHeight + 'px',
			padding: style.padding, font: style.font, lineHeight: style.lineHeight,
			letterSpacing: style.letterSpacing, whiteSpace: style.whiteSpace,
			overflowWrap: style.overflowWrap, wordBreak: style.wordBreak
		});
		syncScroll();
	}).observe(field);
	field.addEventListener('scroll', syncScroll);
	$(field).on('input change keyup', refresh);
	refresh();
}

function editPledgeColumns(field) {
	if (field.nextElementSibling?.classList.contains('column-picker')) return;
	const labels = JSON.parse(field.dataset.tags);
	const selected = field.value.split(',').filter(id => Object.hasOwn(labels, id));
	const picker = document.createElement('div');
	picker.className = 'column-picker';
	const search = document.createElement('input');
	search.type = 'search';
	search.placeholder = 'Search target columns';
	search.setAttribute('aria-label', search.placeholder);
	search.className = 'form-control';
	const choices = document.createElement('div');
	const list = document.createElement('ol');
	picker.append(search, choices, list);
	field.after(picker);

	function button(text, change) {
		const control = document.createElement('button');
		control.type = 'button';
		control.className = 'btn btn-sm btn-secondary m-1';
		control.textContent = text;
		control.addEventListener('click', () => {
			change();
			field.value = selected.join(',');
			field.dispatchEvent(new Event('change', { bubbles: true }));
			search.value = '';
			render();
			search.focus();
		});
		return control;
	}

	function filter() {
		choices.replaceChildren();
		if (selected.length >= Number(field.dataset.limit)) return;
		const query = search.value.trim().toLocaleLowerCase();
		for (const [id, label] of Object.entries(labels)) {
			if (!selected.includes(id) && label.toLocaleLowerCase().includes(query)) {
				choices.append(button('Add ' + label, () => selected.push(id)));
			}
		}
		if (!choices.childElementCount) choices.textContent = 'No matches';
	}

	function render() {
		filter();
		list.replaceChildren();
		selected.forEach((id, index) => {
			const row = document.createElement('li');
			row.append(button('Remove ' + labels[id], () => selected.splice(index, 1)));
			if (index) row.append(button('Move ' + labels[id] + ' up', () => {
				selected.splice(index, 1);
				selected.splice(index - 1, 0, id);
			}));
			list.append(row);
		});
	}
	search.addEventListener('input', filter);
	search.addEventListener('keydown', event => {
		if (event.key === 'Enter' && !event.isComposing) {
			event.preventDefault();
			choices.firstElementChild?.click();
		}
	});
	render();
}

function initRecaptcha(onLoad) {
	var recaptchas = $('#recaptcha' + (onLoad ? '.captcha-onload' : ''));
	if (recaptchas.length) {
		$.ajax({
			url: 'https://www.google.com/recaptcha/api.js?onload=onCaptchaReady&render=explicit',
			dataType: "script",
			cache: true
		});
	}
}

function onCaptchaReady() {
	var sitekey = $('#recaptcha').data('sitekey');
	$('.disable-on-captcha').prop('disabled', true);
	if (sitekey) {
		grecaptcha.render($('#recaptcha')[0], {
			sitekey: sitekey,
			callback: onCaptchaSubmit,
		});
	}
}

function onCaptchaSubmit(response) {
	var recaptcha = $('#recaptcha');
	$.ajax({
		url: recaptcha.data('url'),
		type: 'POST',
		data: [{name: 'response', value: response}],
		success: function (data) {
			if (data.success) {
				$('.disable-on-captcha').prop('disabled', false);
				recaptcha.remove();
			}
		}
	});
}

var tryEdits = function (prefix) {
	if (!prefix) {
		prefix = '';
	}
	$(prefix + 'input[data-label-source]').each(function () {
		const field = this;
		if (field.nextElementSibling?.classList.contains('privacy-preview')) return;
		const preview = document.createElement('small');
		preview.className = 'privacy-preview form-text';
		preview.setAttribute('aria-live', 'polite');
		field.after(preview);
		const substitutions = JSON.parse(field.dataset.labelSubstitutions || '{}');
		function update() {
			const source = field.value ? 'Custom' : field.dataset.labelSource;
			const wording = (field.value || field.placeholder).replace(/#DATA-OFFICER-[A-Z]+#/g,
				key => substitutions[key] ?? key);
			preview.textContent = source + ' — ' + wording.replace(/_([^_]+)_/, '$1');
		}
		$(field).on('input change', update);
		update();
	});


	$(prefix + 'textarea.markdown').each(function () {
		const field = this;
		if (field.dataset.toolbar) return;
		field.dataset.toolbar = 'ready';
		const toolbar = document.createElement('div');
		toolbar.className = 'd-flex flex-wrap mb-1';
		field.before(toolbar);

		function apply(format) {
			const start = field.selectionStart;
			const selection = field.value.slice(start, field.selectionEnd);
			const replacement = format(selection);
			if (replacement == null) return;
			field.setRangeText(replacement, start, field.selectionEnd, 'end');
			field.focus();
			field.dispatchEvent(new Event('input', { bubbles: true }));
		}
		function button(name, label, action) {
			const control = document.createElement('button');
			control.className = 'btn btn-sm btn-light';
			control.type = 'button';
			control.title = name;
			control.textContent = label;
			control.addEventListener('click', action);
			toolbar.append(control);
			return control;
		}
		for (let level = 1; level <= 6; level++) {
			button('Heading ' + level, 'H' + level, () => apply(text => '#'.repeat(level) + ' ' + (text || 'Heading')));
		}
		button('Bold', 'Bold', () => apply(text => '**' + text + '**'));
		button('Italic', 'Italic', () => apply(text => '_' + text + '_'));
		for (const [name, marker] of [['Bulleted List', '- '], ['Numeric List', ''], ['Quotes', '> ']]) {
			button(name, name, () => apply(text => text.split('\n').map((line, i) => (marker || (i + 1) + '. ') + line).join('\n')));
		}
		for (const name of ['Link', 'Picture']) {
			button(name, name, () => apply(text => {
				const url = window.prompt('URL', 'https://');
				if (!url) return;
				const title = window.prompt('Title', '');
				if (title === null) return;
				return (name === 'Picture' ? '!' : '') + '[' + (text || title || name) + '](' + url + (title ? ' "' + title + '"' : '') + ')';
			}));
		}
		for (const set of [1, 2, 3]) {
			for (const group of JSON.parse(field.dataset['markupSet-' + set] || '[]')) {
				if (!group.dropMenu?.length) continue;
				const menu = document.createElement('select');
				menu.className = 'plain-select';
				menu.setAttribute('aria-label', group.name);
				menu.add(new Option(group.name, ''));
				group.dropMenu.forEach((item, index) => menu.add(new Option(item.name, index)));
				menu.addEventListener('change', () => {
					const item = group.dropMenu[menu.value];
					if (item) apply(text => item.openWith + (text || item.placeHolder || '') + item.closeWith);
					menu.selectedIndex = 0;
				});
				toolbar.append(menu);
			}
		}

		const preview = document.createElement('iframe');
		preview.title = 'Markdown preview';
		preview.className = 'w-100';
		preview.setAttribute('sandbox', 'allow-same-origin');
		preview.hidden = true;
		let timer;
		let request;
		function update() {
			clearTimeout(timer);
			request?.abort();
			if (preview.hidden) return;
			timer = setTimeout(async () => {
				const controller = new AbortController();
				request = controller;
				try {
					const response = await fetch('/action/markdown-preview', {
						method: 'POST',
						headers: { 'X-Requested-With': 'XMLHttpRequest' },
						body: new URLSearchParams({ text: field.value }),
						signal: controller.signal,
						redirect: 'error'
					});
					if (!response.ok) throw Error();
					const { html } = await response.json();
					if (controller.signal.aborted) return;
					const content = field.classList.contains('email-template')
						? '<link rel="stylesheet" href="/css/email.css"><div class="main-out"><div class="main-in">' + html + '</div></div>'
						: '<style>body{font:14px Arial,sans-serif}</style>' + html;
					preview.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline' 'self'; img-src 'self'">` + content;
				} catch (error) {
					if (!controller.signal.aborted) preview.srcdoc = 'Preview unavailable';
				}
			}, 250);
		}

		const toggle = button('Preview', 'Preview', () => {
			if (!preview.isConnected) field.after(preview);
			preview.hidden = !preview.hidden;
			toggle.setAttribute('aria-expanded', String(!preview.hidden));
			update();
		});
		field.addEventListener('input', update);
	});

	$(prefix + 'textarea.highlight').each(function () { highlightKeywords(this); });

	$(prefix + 'input.pledge-columns').each(function () { editPledgeColumns(this); });

	$(prefix + '.add_popover').each(function () {
		var $this = $(this);
		var placement = ($this.hasClass('popover_left') || ($this.parents('.popovers_left').length)) ? 'left' : 'auto';
		var trigger = $this.hasClass('popover_hover') ? 'hover' : 'focus';
		if ($this.is('button')) {
			trigger = 'hover';
			placement = 'top';
		} else if (!$this.hasClass('popover_left') && $this.hasClass('large')) {
			placement = 'top';
		}
		$this.popover({trigger: trigger, placement: placement});
	});

	$(prefix + '.add_tooltip').tooltip();

};

var load_href = window.location.href;
var wvAjax_gen_id = 1;
var wvAjax = function (options) {
	var $this = $(this);
	var url = '';
	var cache = false;
	var data = [];
	var type = 'post';
	var add_data = function (extra_data) {
		$.each(extra_data, function (k, v) {
			data.push({'name': k, 'value': v});
		});
	};
	if (options['originalEvent'] != undefined || options['handleObj'] != undefined)
		options = {}; // ignore options when it is an event

	var propagate = $this.hasClass('submit-propagate');

	var submit_extra_data = undefined;
	if ($this.hasClass('submit')) { // submit form through a link
		submit_extra_data = $this.data('submit');
		$this = $this.parents('form');
	}

	var jq1 = $.fn.jquery.substring(0, 1) === "1";

	var file_queue = [];
	if ($this.is('form')) {
		url = $this.attr('action');
		data = $this.serializeArray();
		$(jq1 ? '.btn.active[data-submit=*]' : '.btn.active[data-submit]', $this).each(function () {
			add_data($(this).data('submit'));
		});
		type = $this.attr('method');
		if (type == undefined)
			type = 'get';
		cache = type == 'get';
		$(':file', $this).each(function() {
			if (this.files.length) {
				var file = this.files[0];
				var entry = {
					file: file,
					name: $(this).attr('name'),
					filename: file.name
				}
				file_queue.push(entry);
			}
		});
	} else if ($this.is('a')) {
		url = $this.attr('href');
		cache = true;
		type = 'get';
	} else if ($this.is('select')) {
		url = $this.data('action');
		cache = true;
		type = 'get';
		add_data({'value': $this.val()});
	}
	if ($this.hasClass('post')) {
		type = 'post';
		cache = false;
	}
	if ($this.hasClass('domid')) {
		if (!$this.attr('id'))
			$this.attr('id', 'wvAjax_gen_id_' + (++wvAjax_gen_id));
		add_data({'domin': $this.attr('id')});
	}
	if (options['extra_data'] != undefined)
		add_data(options['extra_data']);
	if ($this.data('submit') != undefined)
		add_data($this.data('submit'));
	if ($this.data('collect') != undefined) {
		$.each($this.data('collect'), function (k, v) {
			data.push({'name': k, 'value': $(v).val()});
			;
		});
	}
	if (submit_extra_data != undefined)
		add_data(submit_extra_data);
	if (options['url'] != undefined)
		url = options['url'];
	if (options['type'] != undefined)
		type = options['type'];
	if ($this.hasClass('add_href')) {
		add_data({'href': load_href});
	}

	if ($this.hasClass('captcha_modal')) {
		$this.parents('.modal').modal('hide').remove();
		return false;
	}

	// $this.addClass('progress');
	$('#waiting').show();

	var file_pos = 0;
	function work_files() {
		var pos = file_pos;
		var reader  = new FileReader();
		var filename = file_queue[pos].filename.replace(/;=/g, '_').replace(/[^\x00-\x7F]/g,'');
		reader.onloadend = function(evt) {
			data.push({name: file_queue[pos].name, value: reader.result.replace(';', ';name=' + filename + ';') });

			file_pos++;
			if (file_pos < file_queue.length) {
				work_files();
			} else {
				do_ajax();
			}
		};
		reader.readAsDataURL(file_queue[pos].file);
	}

	if (file_queue.length) {
		work_files();
	} else {
		do_ajax();
	}

	function do_ajax() {
		$.ajax({
			'url': url,
			'cache': cache,
			'dataType': 'json',
			'data': data,
			'type': type,
			'success': function (data) {
				// $this.removeClass('progress');
				$('#waiting').hide();
				$.each(data, function (index, action) {
					var action_data = action.data == undefined ? {} : action.data;
					switch (action.cmd) {
						case 'j':
							if (action_data.selector != undefined) {
								var s = jQuery(action_data.selector);
								if (action_data.args == undefined)
									s[action_data.cmd].apply(s);
								else
									s[action_data.cmd].apply(s, action_data.args);
							}
							break;
						case 'redirect':
							$this.addClass('redirect');
							$('#waiting').show();
							window.location.href = action_data.url;
							if (action_data.reload) {
								window.location.reload(true);
							}
							return;
						case 'redirect-post':
							$('#waiting').show();
							var form = $('<form style="display: none" method="post"></form>');
							$('body').append(form);
							form.attr('action', action_data.url);
							$.each(action_data.data, function (name, value) {
								var input = $('<input type="hidden"/>');
								form.append(input);
								input.attr('name', name).val(value);
							});
							form.submit();
							break;
						case 'auth':
							alert('please login');
							return;
						case 'scroll':
							$(window).scrollTop(action_data);
							break;
						case 'edits':
							tryEdits(action_data);
							break;
						case 'initRecaptcha':
							initRecaptcha();
							break;
						case 'form':
							var form_prefix = action_data.form_prefix != undefined ? action_data.form_prefix : '';
							$('.invalid-feedback.' + form_prefix + 'form_error').remove();
							$('.is-invalid.' + form_prefix + 'group_error').removeClass('is-invalid').removeClass(form_prefix + 'group_error');
							$('a.' + form_prefix + 'tab_error').removeClass('is-invalid').removeClass(form_prefix + 'tab_error');
							if (action_data.form_errors != undefined) {
								$.each(action_data.form_errors, function (error_field, error_message) {
									var fieldname = error_field;
									var target = $('#' + form_prefix + fieldname);
									while (target.length == 0 && fieldname) {
										var pos = fieldname.lastIndexOf('_');
										if (pos > 0) {
											fieldname = fieldname.substr(0, pos);
											target = $('#' + form_prefix + fieldname);
										} else
											fieldname = ''; // to abort loop
									}
									if (target.length) {
										var p = target.parent();
										if (p.is('label'))
											target = p;
										target.after($('<p class="invalid-feedback"></p>').text(error_message).addClass(form_prefix + 'form_error'));
										target.addClass('is-invalid').addClass(form_prefix + 'group_error');
										var pane = target.parents('.tab-pane');
										if (pane.length) {
											var pane_link = $('a[href="#' + pane.attr('id') + '"]', pane.parents('form'));
											pane_link.addClass('is-invalid').addClass(form_prefix + 'tab_error');
										}
									}
								});
							}
							break;
					}
				});

				if (options['success'] != undefined && $.isFunction(options['success']))
					options['success'].call($this);
			},
			'error': function (data) {
				// $this.removeClass('progress');
				$('#waiting').hide();
				var text = (typeof data == 'object' && data.responseText != undefined && data.responseText) ? data.responseText : '';
				if (!text) {
					text = data.status == 0 ? '<span>Connection to server lost. Please check your internet connection and retry</span>' : 'Unknown error';
				}
				$('#waiting').before('<div id="crit_error_modal" class="modal hide hidden_remove"><div class="modal-header"><a class="close" data-dismiss="modal">&times;</a><h3>ERROR</h3></div><div class="modal-body"> </div><div class="modal-footer"><a class="btn btn-secondary" data-dismiss="modal">Close</a></div></div>');
				if (text.indexOf('<') == 0) {
					$('#crit_error_modal .modal-body').append(text);
				} else {
					var pre = $('<pre></pre>').text(text);
					$('#crit_error_modal .modal-body').append(pre);
				}
				$('#crit_error_modal').modal('show');
			}
		});
	}

	if (!propagate) {
		return false;
	}
};

$(function ($) {
	$('.nav-collapse').collapse('hide');

	$('body')
			.on('submit', 'form.ajax_form', wvAjax)
			.on('click', 'a.ajax_link:not(.disabled), form.ajax_form .submit', wvAjax)
			.on('change', 'select.ajax_change', wvAjax)
			.on('hidden hidden.bs.modal', '.hidden_remove', function () {
				$(this).remove();
			})
			.on('click', 'a.disabled', function () {
				return false;
			})
			;
	$('.change_onload select.ajax_change').each(wvAjax);
	$('button.filter_reset').click(function () {
		var form = $(this).parents('form');
		$('select', form).val('');
		$('input', form).val('');
		$('input[type=search]', form).trigger('input');
	});

	$('select.select-update').change(function () {
		wvAjax({
			type: 'get',
			url: $(this).attr('data-update-url'),
			extra_data: {id: $(this).val(), target: $(this).attr('data-update-target')}
		});
	}).each(function () {
		if ($(this).val()) {
			var target = $(this).attr('data-update-target');
			wvAjax({
				type: 'get',
				url: $(this).attr('data-update-url'),
				extra_data: {id: $(this).val(), target: $(this).attr('data-update-target')},
				success: function () {
					if ($(target).attr('data-refresh'))
						$(target).val($(target).attr('data-refresh'));
				}
			});
		}
	});

	$('select.toggle-on-value').on('change', function () {
		var data = $(this).data('toggle-on-value');
		$(data.target).toggleClass(data.class, data.values.indexOf($(this).val()) > -1);
	}).change();

	var target_selector_1 = $('#edit_petition_target_selector_1');
	if (target_selector_1.length) {
		var target_selector_2 = $('#edit_petition_target_selector_2');
		target_selector_1.change(function () {
			var val1 = target_selector_1.val();
			var val2 = target_selector_2.val();
			if (val1 == val2) {
				target_selector_2.val('');
			}
			$('option', target_selector_2).each(function () {
				var option = $(this);
				var oval = option.val();
				if (oval && oval == val1) {
					option.prop('disabled', true);
				} else {
					option.prop('disabled', false);
				}
			});
			if (val1) {
				target_selector_2.prop('disabled', false);
			} else {
				target_selector_2.prop('disabled', true);
			}

		});

		target_selector_1.change();
	}

	$('body').on('click', '.filter_order', function () {
		$('#o').val($(this).attr('data-value'));
		$('form.filter_form').submit();
	});

	tryEdits();

	$('form.form_show_submit').on('change keyup', 'textarea, input[type=text]', function () {
		var form = $(this).parents('form');
		$('button[type=submit]', form).show();
	});

	$('.modal_show').modal('show');
	initRecaptcha(true);


	$('body').on('click', '.download-prepare', function () {
		var a = $(this);
		var href = a.attr('href');
		var submit = a.data('submit');
		var pages = submit.pages;
		var modal_body = $('#prepare-download .modal-body');


		var error = function () {
			modal_body.append('<div class="alert">Error.</div>');
		};

		a.hide();

		var progress = $('<div class="progress"></div>');
		a.after(progress);
		var bar = $('<div class="progress-bar" style="width: 0%;"></div>');
		progress.append(bar);

		var process = function (page) {
			$.ajax({
				url: href,
				cache: false,
				dataType: 'json',
				data: [{name: 'page', value: page}],
				type: 'post',
				success: function (data) {
					if (data.status === 'ok') {
						bar.css('width', Math.floor(((page + 1) * 100) / pages) + '%');
						if (page + 1 < pages) {
							process(page + 1);
						} else {
							bar.css('width', '100%');
							var ready = $('#prepare-download .download-ready');
							ready.attr('href', ready.data('href')).attr('disabled', null);
							$('#prepare-download .modal-header h3').text('Export file generated. Download ready.');
						}
					} else {
						error();
					}

				},
				error: error
			});
		};

		process(0);

		return false;
	});

	$('.select-order').each(function () {
		var options = $(this).data('options');
		var target = $(options.target);
		var option;

		if (target.length) {
			for (var i = options.keys.length - 1; i >= 0; i--) {
				option = $('option[value=' + options.keys[i] + ']', target);
				if (option.length) {
					target.prepend(option);
				}
			}

			if (options.selectFirst) {
				target.val($('option:first', target).val()).change();
			}
		}
	});

	$('input[type=checkbox].checkbox-all').on('change', function () {
		var target = $($(this).data('target'));
		if (target.length) {
			target.prop('checked', $(this).prop('checked'));
		}
	});

	function luma(hexCode) {
		hexCode = hexCode.replace('#', '');

		var r = parseInt(hexCode.substr(0, 2), 16) / 255;
		var g = parseInt(hexCode.substr(2, 2), 16) / 255;
		var b = parseInt(hexCode.substr(4, 2), 16) / 255;

		return (0.213 * r + 0.715 * g + 0.072 * b);
	}

	$('input.luma-light').on('change', function () {
		var val = $(this).val();
		var l = luma(val);
		var info = $(this).data('luma-info');
		if (!info) {
			info = $('<span style="margin-left: 5px;color: red;"></span>');
			$(this).data('luma-info', info);
			$(this).after(info);
		}

		if (l < 0.5) {
			info.text('Please select a lighter color.');
		} else {
			info.text('');
		}
	}).change();


	var registerInitRecaptchaDone = false;
	$('.login-register-switch').on('click', function () {
		$('#register_form, #login_form').toggle();
		//$('#login_modal').modal();

		if (!registerInitRecaptchaDone) {
			initRecaptcha();
			registerInitRecaptchaDone = true;
		}
	});
});
