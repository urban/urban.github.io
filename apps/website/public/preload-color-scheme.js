;(function preloadColorScheme() {
  let preference = null
  try {
    preference = localStorage.getItem("colorScheme")
  } catch {
    // Storage can be unavailable even though the page and its controls work.
  }

  const isDark =
    preference === "dark" ||
    (preference !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches)

  document.documentElement.classList.toggle("dark", isDark)
})()
