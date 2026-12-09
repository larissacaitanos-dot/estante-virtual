import { createContext, useContext, useEffect, useState } from 'react'

// Paletas inspiradas em capas de livro: cores chapadas e vivas.
export const THEMES = {
  cereja: {
    name: 'Cereja', color: '#a3212b',
    spines: [['#f5a623', '#fff6e8'], ['#f27bb3', '#a3212b'], ['#a8d5f2', '#1d3fd6'], ['#7fcf9c', '#1f4d3a'],
      ['#ffb3cf', '#d7262e'], ['#5aa9e6', '#fff6e8'], ['#fff1df', '#a3212b'], ['#ff7a45', '#fff6e8'], ['#1d1d1f', '#ffb3cf']],
  },
  rosa: {
    name: 'Rosa', color: '#f3bdd6',
    spines: [['#d7262e', '#fff1df'], ['#1d3fd6', '#ffd23f'], ['#f7b21b', '#c2272d'], ['#1d1d1f', '#f3bdd6'],
      ['#fff1df', '#d7262e'], ['#2e8b6a', '#ffe7f1'], ['#ff7a45', '#1d1d1f'], ['#7b4fd6', '#fff1df'], ['#ffd23f', '#1d3fd6']],
  },
  mostarda: {
    name: 'Mostarda', color: '#f7b21b',
    spines: [['#c2272d', '#fff1df'], ['#f27bb3', '#c2272d'], ['#1d1d1f', '#f7b21b'], ['#1d3fd6', '#fff1df'],
      ['#fff1df', '#1d1d1f'], ['#2e8b6a', '#ffe7a8'], ['#ff7a45', '#fff1df'], ['#7b2d8b', '#ffd6ea'], ['#a8d5f2', '#c2272d']],
  },
  papel: {
    name: 'Papel', color: '#e7e3df',
    spines: [['#1b2a4a', '#f2e8d8'], ['#111111', '#ffffff'], ['#1d3fd6', '#ffffff'], ['#ff3e8a', '#ffffff'],
      ['#1f4d3a', '#c9b6ff'], ['#f5f2ec', '#111111'], ['#ff6a2b', '#111111'], ['#6d4bd8', '#f5f2ec'], ['#d9cbb2', '#1b2a4a']],
  },
}

const ThemeContext = createContext(THEMES.cereja)
export const ThemeProvider = ThemeContext.Provider
export const useThemeData = () => useContext(ThemeContext)

export function useTheme() {
  const [id, setId] = useState(() => {
    const t = localStorage.getItem('estante:theme')
    return THEMES[t] ? t : 'cereja'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = id
    localStorage.setItem('estante:theme', id)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEMES[id].color)
  }, [id])
  return [id, setId]
}
