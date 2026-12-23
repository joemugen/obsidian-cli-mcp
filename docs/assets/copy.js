/* global document, navigator, window, setTimeout */
// Copy-to-clipboard for the code blocks. Buttons stay hidden when JavaScript is off.
document.querySelectorAll('[data-copy-target]').forEach((button) => {
  const label = button.textContent
  const status = document.getElementById('copy-status')

  button.hidden = false
  button.addEventListener('click', async () => {
    const text = document.getElementById(button.dataset.copyTarget).textContent.trim()
    try {
      await navigator.clipboard.writeText(text)
      button.textContent = 'Copied'
      status.textContent = 'Copied to clipboard'
    } catch {
      button.textContent = 'Press Ctrl+C'
      status.textContent = 'Copy failed, select the text and copy it manually'
      window.getSelection().selectAllChildren(document.getElementById(button.dataset.copyTarget))
    }
    setTimeout(() => {
      button.textContent = label
      status.textContent = ''
    }, 2000)
  })
})
