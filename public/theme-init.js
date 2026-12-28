try {
  const preference = localStorage.getItem('scaleforge.theme')
  if (preference === 'light' || preference === 'dark') {
    document.documentElement.dataset.theme = preference
  }
} catch {
  // The default follows the system if browser storage is unavailable.
}
