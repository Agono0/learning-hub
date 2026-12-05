/** The app's components are written for the automatic JSX runtime; the static renderer is not. */
import React from 'react'
;(globalThis as unknown as { React: typeof React }).React = React
export {}
