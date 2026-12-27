// Keep the native control responsible for selection, validation and submission.
document.addEventListener('DOMContentLoaded', () => {
  const selector = 'select:not(.plain-select, .select2, .select2sort, .select2-color)'
  const filters = new WeakMap()

  function enhance(select) {
    if (filters.has(select) || select.options.length < 10) return
    const search = document.createElement('input')
    search.type = 'search'
    search.disabled = select.disabled
    search.className = 'form-control form-control-sm mb-1'
    search.placeholder = 'Filter options'
    search.setAttribute('aria-label', 'Filter ' + (select.labels[0]?.textContent.trim() || select.name))
    if (select.id) search.setAttribute('aria-controls', select.id)
    select.before(search)
    filters.set(select, search)

    function filter() {
      const query = search.value.trim().toLocaleLowerCase()
      for (const option of select.options) {
        option.hidden = !!option.value && !option.label.toLocaleLowerCase().includes(query)
      }
    }

    search.addEventListener('input', filter)
    search.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        search.value = ''
        filter()
      }
    })
    search.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.isComposing) return
      event.preventDefault()
      const option = select.querySelector('option:not([hidden], :disabled, [value=""])')
      if (!option || select.disabled) return
      option.selected = true
      select.dispatchEvent(new Event('change', { bubbles: true }))
      select.focus()
    })
    select.addEventListener('change', () => {
      search.value = ''
      filter()
    })
  }

  document.querySelectorAll(selector).forEach(enhance)
  // Contact editors and dependent option lists arrive via AJAX.
  new MutationObserver(records => {
    for (const { target, addedNodes, removedNodes } of records) {
      if (target.matches(selector)) {
        enhance(target)
        const search = filters.get(target)
        if (search) {
          search.disabled = target.disabled
          search.dispatchEvent(new Event('input'))
        }
      }
      for (const node of removedNodes) {
        filters.get(node)?.remove()
        filters.delete(node)
      }
      for (const node of addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue
        if (node.matches(selector)) enhance(node)
        node.querySelectorAll(selector).forEach(enhance)
      }
    }
  }).observe(document.body, { childList: true, subtree: true, attributeFilter: ['disabled'] })
})
