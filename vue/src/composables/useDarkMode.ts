import { ref, watch } from 'vue'

const isDark = ref(localStorage.getItem('theme') !== 'light')

function apply(v: boolean) {
  document.documentElement.classList.toggle('dark', v)
  localStorage.setItem('theme', v ? 'dark' : 'light')
}

apply(isDark.value)
watch(isDark, apply)

export function useDarkMode() {
  function toggle() {
    isDark.value = !isDark.value
  }

  return { isDark, toggle }
}
