import { Source_Serif_4 } from "next/font/google"

// Serif de lectura solo para el perfil académico (/research): la landing sigue con
// Space Grotesk. Se aplica con la clase .variable en el contenedor de la página.
export const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-source-serif",
  style: ["normal", "italic"],
})
